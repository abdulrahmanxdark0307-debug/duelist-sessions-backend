const express = require('express');
const router = express.Router();
const deckListController = require('../controllers/deckListController');
const { authenticate } = require('../middleware/auth');
const { validateDeckList } = require('../middleware/validation');

// All routes require authentication
router.use(authenticate);

router.get('/', deckListController.getDeckLists);
router.post('/', validateDeckList, deckListController.createDeckList);
router.put('/:id', validateDeckList, deckListController.updateDeckList);
router.delete('/:id', deckListController.deleteDeckList);
router.post('/update-stats', deckListController.updateDeckListStats);

module.exports = router;
