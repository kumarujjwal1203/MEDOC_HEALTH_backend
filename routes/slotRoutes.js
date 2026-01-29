const express = require('express');
const router = express.Router();
const { getSlotsForDoctor } = require('../controllers/slotController');

router.get('/:doctorId', getSlotsForDoctor);

module.exports = router;

