const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
  startDate: { type: Date, default: Date.now },
  billingCycleStart: { type: Date, default: Date.now },
  endDate: { type: Date },
  priceAtSubscription: { type: Number, required: true },
  autoRenew: { type: Boolean, default: true },
  usedGBThisCycle: { type: Number, default: 0 },
  nextPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  nextPlanStart: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
