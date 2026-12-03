#pragma once

enum ControlMode {
  MODE_AUTO = 0,
  MODE_MANUAL = 1,
  MODE_SOS = 2
};

enum AutoLevel {
  LEVEL_SAFE = 0,
  LEVEL_WARNING = 1,
  LEVEL_ALARM = 2
};

struct SystemInput {
  int mq2Smooth;
  float tempC;
  float humPct;
  bool dhtOk;
  bool flameDetected;
};

struct SystemState {
  ControlMode mode;
  AutoLevel autoLevel;
  bool muted;
  bool fanOn;
  bool buzzerOn;
  bool ledGreen;
  bool ledYellowSlowBlink;
  bool ledYellowSolid;
  bool ledRedFastBlink;
  bool hazardPresent;
  const char* reason;
};

class MovingAverage {
public:
  static constexpr int WINDOW_SIZE = 6;
  MovingAverage();
  void add(int value);
  int average() const;

private:
  int samples_[WINDOW_SIZE];
  int index_;
  int count_;
  long sum_;
};

class FireController {
public:
  FireController(int gasWarnThreshold, int gasAlarmThreshold, float tempThreshold);

  void evaluateSensors(const SystemInput& in);
  void onRedSosPressed();
  void onWhiteMutePressed();
  void onGreenFanShortPress();
  void onGreenFanLongPress();

  void setModeFromWeb(ControlMode mode);
  void setManualFan(bool on);
  void setManualBuzzer(bool on);

  const SystemState& state() const;
  static const char* modeToString(ControlMode mode);
  static const char* levelToString(AutoLevel level);

private:
  void recomputeOutputs();

  int gasWarnThreshold_;
  int gasAlarmThreshold_;
  float tempThreshold_;

  SystemInput lastInput_;
  SystemState state_;
  bool manualFan_;
  bool manualBuzzer_;
};
