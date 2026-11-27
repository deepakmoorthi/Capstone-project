import mongoose from 'mongoose';

const passengerLogSchema = new mongoose.Schema({
  id:           { type: String, required: true, unique: true },
  name:         { type: String, required: true },
  age:          { type: Number, default: 45 },
  category:     { type: String, default: 'General Assist' },
  pnr:          { type: String, required: true },
  trainNo:      { type: String, required: true },
  trainName:    { type: String, default: 'Express' },
  coach:        { type: String, required: true },
  seat:         { type: String, default: 'Lower Berth' },
  weight:       { type: String, default: '12.0 kg' },
  bags:         { type: Number, default: 1 },
  pickup:       { type: String, default: 'South Gate Dock' },
  destination:  { type: String, default: 'Platform 5' },
  tripDuration: { type: String, default: '4 min 00 sec' },
  time:         { type: String, default: 'Just now' },
  status:       { type: String, default: 'COMPLETED' },
  remarks:      { type: String, default: 'Escort completed via RailBot #RB-01.' },
}, { timestamps: true });

export default mongoose.model('PassengerLog', passengerLogSchema);
