const express = require('express');
const router = express.Router();
const { simulateDay } = require('../controllers/simulateController');

router.post('/day', simulateDay);

module.exports = router;

