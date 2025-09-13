const config = require('../config');

// Calculate proration when switching plans mid-cycle
function prorateAmountInt(oldPriceInt, newPriceInt, billingStart, cycleLengthDays = config.billingCycleDays) {
  const now = new Date();
  const cycleStart = new Date(billingStart);
  const cycleEnd = new Date(cycleStart.getTime() + cycleLengthDays * 24 * 60 * 60 * 1000);

  const remainingMs = Math.max(0, cycleEnd - now);
  const remainingDays = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));

  const perDayOld = oldPriceInt / cycleLengthDays;
  const perDayNew = newPriceInt / cycleLengthDays;

  const credit = Math.round(perDayOld * remainingDays);  // refund from old plan
  const charge = Math.round(perDayNew * remainingDays);  // charge for new plan
  const net = charge - credit;  // positive = user owes, negative = user gets credit

  return { credit, charge, net, remainingDays, cycleStart, cycleEnd };
}

module.exports = { prorateAmountInt };
