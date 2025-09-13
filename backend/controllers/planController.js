// controllers/planController.js
const Plan = require('../models/Plan');

async function listPlans(req, res) {
  try {
    const plans = await Plan.find({}).lean();
    res.json(plans);
  } catch (err) {
    console.error('listPlans error', err);
    res.status(500).json({ error: 'failed to list plans' });
  }
}

module.exports = { listPlans };
