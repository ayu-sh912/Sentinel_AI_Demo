const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now, index: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  attackType: { type: String, required: true },
  sourceIP: { type: String, required: true },
  targetURL: { type: String, required: true },
  details: { type: String },
  resolved: { type: Boolean, default: false }
});

module.exports = mongoose.model('Alert', AlertSchema);
