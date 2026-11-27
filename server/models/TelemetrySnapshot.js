import mongoose from 'mongoose';

const telemetrySchema = new mongoose.Schema({
  robotId:        { type: String, default: 'RB-01' },
  state:          { type: String, default: 'IDLE' },
  batteryVoltage: { type: Number, default: 12.4 },
  batteryPercent: { type: Number, default: 87 },
  luggageWeight:  { type: Number, default: 0 },
  frontDist:      { type: Number, default: 180 },
  leftDist:       { type: Number, default: 120 },
  rightDist:      { type: Number, default: 145 },
  speedMps:       { type: Number, default: 0 },
  yawAngle:       { type: Number, default: 0 },
  temperature:    { type: Number, default: 38 },
  currentNode:    { type: String, default: 'ENTRANCE' },
}, { timestamps: true });

export default mongoose.model('TelemetrySnapshot', telemetrySchema);
