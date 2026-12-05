#include "fire_logic.h"

MovingAverage::MovingAverage() : samples_{0}, index_(0), count_(0), sum_(0) {}

void MovingAverage::add(int value) {
  if (count_ == WINDOW_SIZE) {
    sum_ -= samples_[index_];
  } else {
    count_++;
  }
  samples_[index_] = value;
  sum_ += value;
  index_ = (index_ + 1) % WINDOW_SIZE;
}

int MovingAverage::average() const {
  if (count_ == 0) {
    return 0;
  }
  return static_cast<int>(sum_ / count_);
}

FireController::FireController(int gasWarnThreshold, int gasAlarmThreshold, float tempThreshold)
    : gasWarnThreshold_(gasWarnThreshold),
      gasAlarmThreshold_(gasAlarmThreshold),
      tempThreshold_(tempThreshold),
      lastInput_{0, 0.0f, 0.0f, false, false},
      state_{MODE_AUTO, LEVEL_SAFE, false, false, false, true, false, false, false, false, "NONE"},
      manualFan_(false),
      manualBuzzer_(false) {}

void FireController::evaluateSensors(const SystemInput& in) {
  lastInput_ = in;
  recomputeOutputs();
}

void FireController::onRedSosPressed() {
  if (state_.mode == MODE_SOS) {
    state_.mode = MODE_AUTO;
  } else {
    state_.mode = MODE_SOS;
  }
  state_.muted = false;
  recomputeOutputs();
}

void FireController::onWhiteMutePressed() {
  if (state_.mode == MODE_SOS || (state_.mode == MODE_AUTO && state_.autoLevel == LEVEL_ALARM)) {
    state_.muted = true;
  } else if (state_.mode == MODE_MANUAL) {
    manualBuzzer_ = false;
  }
  recomputeOutputs();
}

void FireController::onGreenFanShortPress() {
  if (state_.mode == MODE_SOS) {
    return;
  }
  if (state_.mode == MODE_AUTO) {
    // Chuyển sang Manual và đảo trạng thái quạt hiện tại trong 1 lần bấm
    manualFan_ = !state_.fanOn;
    manualBuzzer_ = false;
    state_.mode = MODE_MANUAL;
    state_.muted = false;
  } else {
    manualFan_ = !manualFan_;
  }
  recomputeOutputs();
}

void FireController::onGreenFanLongPress() {
  if (state_.mode == MODE_MANUAL) {
    state_.mode = MODE_AUTO;
    state_.muted = false;
    recomputeOutputs();
  }
}

void FireController::setModeFromWeb(ControlMode mode) {
  if (mode == state_.mode) {
    return;
  }
  if (mode == MODE_MANUAL) {
    manualFan_ = state_.fanOn;
    manualBuzzer_ = false;
  }
  state_.mode = mode;
  state_.muted = false;
  recomputeOutputs();
}

void FireController::setManualFan(bool on) {
  if (state_.mode != MODE_MANUAL) {
    return;
  }
  manualFan_ = on;
  recomputeOutputs();
}

void FireController::setManualBuzzer(bool on) {
  if (state_.mode != MODE_MANUAL) {
    return;
  }
  manualBuzzer_ = on;
  recomputeOutputs();
}

const SystemState& FireController::state() const {
  return state_;
}

const char* FireController::modeToString(ControlMode mode) {
  switch (mode) {
    case MODE_MANUAL:
      return "MANUAL";
    case MODE_SOS:
      return "SOS";
    case MODE_AUTO:
    default:
      return "AUTO";
  }
}

const char* FireController::levelToString(AutoLevel level) {
  switch (level) {
    case LEVEL_WARNING:
      return "WARNING";
    case LEVEL_ALARM:
      return "ALARM";
    case LEVEL_SAFE:
    default:
      return "SAFE";
  }
}

void FireController::recomputeOutputs() {
  const bool gasWarn = (lastInput_.mq2Smooth >= gasWarnThreshold_);
  const bool gasHigh = (lastInput_.mq2Smooth >= gasAlarmThreshold_);
  const bool tempHigh = (lastInput_.dhtOk && lastInput_.tempC >= tempThreshold_);
  const bool flame = lastInput_.flameDetected;

  const int activeSensors = (gasWarn ? 1 : 0) + (tempHigh ? 1 : 0) + (flame ? 1 : 0);

  if (flame || gasHigh || activeSensors >= 2) {
    state_.autoLevel = LEVEL_ALARM;
  } else if (gasWarn || tempHigh) {
    state_.autoLevel = LEVEL_WARNING;
  } else {
    state_.autoLevel = LEVEL_SAFE;
  }

  state_.hazardPresent = (state_.autoLevel != LEVEL_SAFE);

  if (state_.mode == MODE_SOS) {
    state_.reason = "SOS_BUTTON";
  } else if (flame && gasWarn) {
    state_.reason = "FLAME_AND_GAS";
  } else if (flame) {
    state_.reason = "FLAME_DETECTED";
  } else if (gasWarn && tempHigh) {
    state_.reason = "GAS_AND_TEMP";
  } else if (gasHigh) {
    state_.reason = "GAS_HIGH";
  } else if (gasWarn) {
    state_.reason = "GAS_WARNING";
  } else if (tempHigh) {
    state_.reason = "TEMP_HIGH";
  } else {
    state_.reason = "NONE";
  }

  // Khi đang ở AUTO và môi trường trở về An toàn, xóa trạng thái Mute
  if (state_.mode == MODE_AUTO && state_.autoLevel == LEVEL_SAFE) {
    state_.muted = false;
  }

  state_.ledGreen = false;
  state_.ledGreenSlowBlink = false;
  state_.ledRedSlowBlink = false;
  state_.ledRedFastBlink = false;

  if (state_.mode == MODE_SOS) {
    state_.fanOn = true;
    state_.buzzerOn = !state_.muted;
    state_.ledRedFastBlink = true;
    return;
  }

  if (state_.mode == MODE_MANUAL) {
    state_.fanOn = manualFan_;
    state_.buzzerOn = manualBuzzer_;
    state_.ledGreenSlowBlink = true;
    state_.ledRedFastBlink = state_.hazardPresent;
    return;
  }

  // MODE_AUTO
  switch (state_.autoLevel) {
    case LEVEL_ALARM:
      state_.fanOn = true;
      state_.buzzerOn = !state_.muted;
      state_.ledRedFastBlink = true;
      break;
    case LEVEL_WARNING:
      state_.fanOn = true;
      state_.buzzerOn = false;
      state_.ledRedSlowBlink = true;
      break;
    case LEVEL_SAFE:
    default:
      state_.fanOn = false;
      state_.buzzerOn = false;
      state_.ledGreen = true;
      break;
  }
}
