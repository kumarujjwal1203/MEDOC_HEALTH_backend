const express = require('express');
const router = express.Router();
const {
  createToken,
  createEmergencyToken,
  cancelTokenHandler,
  getDayView,
} = require('../controllers/tokenController');

router.post('/', createToken);
router.post('/emergency', createEmergencyToken);
router.post('/cancel/:id', cancelTokenHandler);
router.get('/day', getDayView);

module.exports = router;

