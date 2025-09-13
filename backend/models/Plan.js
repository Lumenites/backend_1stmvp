const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },  // e.g. BASIC
  name: { type: String, required: true },                // e.g. Basic Plan
  type: { type: String, enum: ['Prepaid', 'Postpaid'], required: true },
  pricePerMonth: { type: Number, required: true },       // stored in smallest unit (paise/cents)
  dataQuotaGB: { type: Number, required: true },
  speedMbps: { type: Number, required: true },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
}, { timestamps: true });

module.exports = mongoose.model('Plan', planSchema);
