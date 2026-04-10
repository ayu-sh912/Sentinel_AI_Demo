const mongoose = require('mongoose');

const RequestSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now, index: true },
  ip: { type: String, required: true },
  method: { type: String, required: true },
  url: { type: String, required: true },
  headers: { type: Object },
  body: { type: Object },
  query: { type: Object },
  isMalicious: { type: Boolean, default: false },
  attackType: { type: String, default: 'none' },
  riskScore: { type: Number, default: 0 },
  ruleBasedResult: { type: Object },
  mlResult: { type: Object },
  blocked: { type: Boolean, default: false }
});

module.exports = mongoose.model('RequestLog', RequestSchema);
