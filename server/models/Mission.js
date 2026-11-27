import mongoose from 'mongoose';

const missionSchema = new mongoose.Schema({
  missionId:   { type: String, required: true, unique: true },
  origin:      { type: String, default: 'South Gate Dock' },
  destination: { type: String, required: true },
  train:       { type: String, required: true },
  coach:       { type: String, default: 'S3' },
  passenger:   { type: String, default: 'Walk-in Passenger' },
  status:      { type: String, enum: ['QUEUED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'FAILED'], default: 'IN_PROGRESS' },
  scheduled:   { type: String, default: 'NOW' },
  duration:    { type: String, default: '0% complete' },
  priority:    { type: String, enum: ['HIGH', 'NORMAL', 'LOW'], default: 'HIGH' },
}, { timestamps: true });

export default mongoose.model('Mission', missionSchema);
