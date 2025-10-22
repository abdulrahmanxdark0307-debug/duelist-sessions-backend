const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

router.get('/sessions/:sessionId', analyticsController.getSessionAnalytics);
router.get('/global', analyticsController.getGlobalAnalytics);
router.post('/predictions', analyticsController.getPredictions);

module.exports = router;