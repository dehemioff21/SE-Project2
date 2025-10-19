const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const mediaController = require('../controllers/mediaController');

// Public list & get
router.get('/', mediaController.listMediaItems);
router.get('/:id', mediaController.getMediaItem);

// Admin protected create, update & delete
router.post('/', authMiddleware, roleMiddleware(['admin']), mediaController.createMediaItem);
router.put('/:id', authMiddleware, roleMiddleware(['admin']), mediaController.updateMediaItem);
router.delete('/:id', authMiddleware, roleMiddleware(['admin']), mediaController.deleteMediaItem);
router.delete('/:mediaId/files/:fileIndex', authMiddleware, roleMiddleware(['admin']), mediaController.deleteFileFromMediaItem);

module.exports = router;
