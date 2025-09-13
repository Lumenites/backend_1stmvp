// scripts/seedPlans.js
const mongoose = require('mongoose');
const path = require('path');
const Plan = require(path.join(__dirname, '..', 'models', 'Plan'));
const config = require(path.join(__dirname, '..', 'config'));

async function run() {
  await mongoose.connect(config.mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB for seeding plans');

  const plans = [
    { code: 'BASIC', name: 'Basic Plan', type: 'Prepaid', pricePerMonth: 19900, dataQuotaGB: 10, speedMbps: 10, status: 'Active' },
    { code: 'STD', name: 'Standard Plan', type: 'Prepaid', pricePerMonth: 39900, dataQuotaGB: 50, speedMbps: 50, status: 'Active' },
    { code: 'PREMIUM', name: 'Premium Plan', type: 'Postpaid', pricePerMonth: 79900, dataQuotaGB: 200, speedMbps: 200, status: 'Active' }
  ];

  await Plan.deleteMany({});
  await Plan.insertMany(plans);

  console.log('Seeded plans:', plans.map(p => p.code).join(', '));
  await mongoose.disconnect();
  console.log('Done');
}

run().catch(err => { console.error('Error:', err); process.exit(1); });
