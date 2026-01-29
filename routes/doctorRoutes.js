const express = require('express');
const router = express.Router();
const { seedDoctors, getDoctors } = require('../controllers/doctorController');

router.post('/seed', seedDoctors);
router.get('/', getDoctors);

module.exports = router;

