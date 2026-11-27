import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema({
  type:   { type: String, enum: ['info', 'success', 'warning', 'danger'], default: 'info' },
  msg:    { type: String, required: true },
  icon:   { type: String, default: '📌' },
  source: { type: String, default: 'ESP32-S3' },
  time:   { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.model('Alert', alertSchema);
