const express = require('express');
const router = express.Router();
const subCtrl = require('../controllers/subscriptionController');
const { authMiddleware } = require('../middleware/auth');
const { requireUserRole } = require('../middleware/role');

router.use(authMiddleware);
router.use(requireUserRole);

router.post('/subscriptions', subCtrl.subscribe);
router.get('/subscriptions', subCtrl.listMySubscriptions);
router.post('/subscriptions/:id/usage', subCtrl.addUsage);
router.post('/subscriptions/:id/upgrade', subCtrl.upgrade);
router.post('/subscriptions/:id/downgrade', subCtrl.downgrade);
router.post('/subscriptions/:id/cancel', subCtrl.cancel);

module.exports = router;
