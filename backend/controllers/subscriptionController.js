// controllers/subscriptionController.js
const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');
const User = require('../models/User');
const { prorateAmountInt } = require('../utils/proration');
const config = require('../config');

/** Subscribe */
async function subscribe(req, res) {
  try {
    const userId = req.user._id;
    const { planId, autoRenew = true } = req.body;
    const plan = await Plan.findById(planId);
    if (!plan || plan.status !== 'Active') return res.status(400).json({ error: 'invalid plan' });

    const sub = await Subscription.create({
      user: userId,
      plan: plan._id,
      startDate: new Date(),
      billingCycleStart: new Date(),
      priceAtSubscription: plan.pricePerMonth,
      autoRenew,
      usedGBThisCycle: 0
    });

    return res.status(201).json({ subscription: sub });
  } catch (err) {
    console.error('subscribe err', err);
    res.status(500).json({ error: 'subscribe failed', details: err.message });
  }
}

/** List subscriptions for logged-in user */
async function listMySubscriptions(req, res) {
  try {
    const userId = req.user._id;
    const subs = await Subscription.find({ user: userId }).populate('plan').lean();
    res.json(subs);
  } catch (err) {
    console.error('listMySubscriptions err', err);
    res.status(500).json({ error: 'failed to list subscriptions', details: err.message });
  }
}

/** Add usage */
async function addUsage(req, res) {
  try {
    const userId = req.user._id;
    const subId = req.params.id;
    const { usedGB } = req.body;
    if (typeof usedGB !== 'number' || usedGB <= 0) return res.status(400).json({ error: 'usedGB must be a positive number' });

    const sub = await Subscription.findById(subId);
    if (!sub) return res.status(404).json({ error: 'subscription not found' });
    if (String(sub.user) !== String(userId)) return res.status(403).json({ error: 'not your subscription' });

    sub.usedGBThisCycle = (sub.usedGBThisCycle || 0) + usedGB;
    await sub.save();
    res.json({ subscription: sub });
  } catch (err) {
    console.error('addUsage err', err);
    res.status(500).json({ error: 'failed to add usage', details: err.message });
  }
}

/** Upgrade (immediate) */
async function upgrade(req, res) {
  try {
    const userId = req.user._id;
    const subId = req.params.id;
    const { targetPlanId } = req.body;
    const sub = await Subscription.findById(subId);
    if (!sub) return res.status(404).json({ error: 'subscription not found' });
    if (String(sub.user) !== String(userId)) return res.status(403).json({ error: 'not your subscription' });

    const oldPlan = await Plan.findById(sub.plan);
    const newPlan = await Plan.findById(targetPlanId);
    if (!newPlan || newPlan.status !== 'Active') return res.status(400).json({ error: 'invalid target plan' });
    if (String(newPlan._id) === String(oldPlan._id)) return res.status(400).json({ error: 'already on this plan' });
    if (newPlan.pricePerMonth <= oldPlan.pricePerMonth) return res.status(400).json({ error: 'target plan is not an upgrade (must be higher price)' });

    const pr = prorateAmountInt(oldPlan.pricePerMonth, newPlan.pricePerMonth, sub.billingCycleStart, config.billingCycleDays);

    // Apply immediate change and reset usage (no carry-forward)
    sub.plan = newPlan._id;
    sub.priceAtSubscription = newPlan.pricePerMonth;
    sub.billingCycleStart = new Date();
    sub.usedGBThisCycle = 0;
    sub.nextPlan = undefined;
    sub.nextPlanStart = undefined;
    await sub.save();

    // update user balances (no payment integration)
    const user = await User.findById(userId);
    if (pr.net > 0) user.outstandingBalance = (user.outstandingBalance || 0) + pr.net;
    else if (pr.net < 0) user.creditBalance = (user.creditBalance || 0) + Math.abs(pr.net);
    await user.save();

    res.json({ subscription: sub, proration: pr, userBalances: { creditBalance: user.creditBalance, outstandingBalance: user.outstandingBalance } });
  } catch (err) {
    console.error('upgrade err', err);
    res.status(500).json({ error: 'upgrade failed', details: err.message });
  }
}

/** Downgrade (schedule or immediate) */
async function downgrade(req, res) {
  try {
    const userId = req.user._id;
    const subId = req.params.id;
    const { targetPlanId, effectiveImmediately = false } = req.body;
    const sub = await Subscription.findById(subId);
    if (!sub) return res.status(404).json({ error: 'subscription not found' });
    if (String(sub.user) !== String(userId)) return res.status(403).json({ error: 'not your subscription' });

    const oldPlan = await Plan.findById(sub.plan);
    const newPlan = await Plan.findById(targetPlanId);
    if (!newPlan || newPlan.status !== 'Active') return res.status(400).json({ error: 'invalid target plan' });
    if (newPlan.pricePerMonth >= oldPlan.pricePerMonth) return res.status(400).json({ error: 'target plan is not a downgrade (must be lower price)' });

    if (!effectiveImmediately) {
      // schedule for next billing cycle
      const nextStart = new Date(sub.billingCycleStart.getTime() + config.billingCycleDays * 24 * 60 * 60 * 1000);
      sub.nextPlan = newPlan._id;
      sub.nextPlanStart = nextStart;
      await sub.save();
      return res.json({ message: 'downgrade scheduled for next billing cycle', subscription: sub });
    } else {
      const pr = prorateAmountInt(oldPlan.pricePerMonth, newPlan.pricePerMonth, sub.billingCycleStart, config.billingCycleDays);
      sub.plan = newPlan._id;
      sub.priceAtSubscription = newPlan.pricePerMonth;
      sub.billingCycleStart = new Date();
      sub.usedGBThisCycle = 0;
      sub.nextPlan = undefined;
      sub.nextPlanStart = undefined;
      await sub.save();

      const user = await User.findById(userId);
      if (pr.net > 0) user.outstandingBalance = (user.outstandingBalance || 0) + pr.net;
      else if (pr.net < 0) user.creditBalance = (user.creditBalance || 0) + Math.abs(pr.net);
      await user.save();

      return res.json({ subscription: sub, proration: pr, userBalances: { creditBalance: user.creditBalance, outstandingBalance: user.outstandingBalance } });
    }
  } catch (err) {
    console.error('downgrade err', err);
    res.status(500).json({ error: 'downgrade failed', details: err.message });
  }
}

/** Cancel */
async function cancel(req, res) {
  try {
    const userId = req.user._id;
    const subId = req.params.id;
    const { atPeriodEnd = false } = req.body;
    const sub = await Subscription.findById(subId);
    if (!sub) return res.status(404).json({ error: 'subscription not found' });
    if (String(sub.user) !== String(userId)) return res.status(403).json({ error: 'not your subscription' });

    if (atPeriodEnd) {
      const cycleEnd = new Date(sub.billingCycleStart.getTime() + config.billingCycleDays * 24 * 60 * 60 * 1000);
      sub.endDate = cycleEnd;
      sub.autoRenew = false;
      await sub.save();
      return res.json({ message: 'cancellation scheduled at period end', subscription: sub });
    } else {
      sub.status = 'cancelled';
      sub.endDate = new Date();
      sub.autoRenew = false;
      sub.usedGBThisCycle = 0;
      await sub.save();
      return res.json({ message: 'subscription cancelled immediately', subscription: sub });
    }
  } catch (err) {
    console.error('cancel err', err);
    res.status(500).json({ error: 'cancel failed', details: err.message });
  }
}

module.exports = { subscribe, listMySubscriptions, addUsage, upgrade, downgrade, cancel };
