const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

router.get('/', sessionController.getSessions);
router.get('/:id', sessionController.getSession);
router.post('/', sessionController.createSession);
router.put('/:id', sessionController.updateSession);
router.delete('/:id', sessionController.deleteSession);

// Match routes
router.post('/:sessionId/matches', sessionController.addMatch);
router.delete('/:sessionId/matches/:matchId', sessionController.deleteMatch);

module.exports = router;
