const express = require('express');
const router = express.Router();
const { listPlans } = require('../controllers/planController');

router.get('/', listPlans);

module.exports = router;
