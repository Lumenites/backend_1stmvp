require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  billingCycleDays: parseInt(process.env.BILLING_CYCLE_DAYS || '30', 10)
};
