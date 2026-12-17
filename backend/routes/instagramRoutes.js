/**
 * BakeUrCurls — Instagram Feed Routes
 */

const express = require('express');
const {
  getInstagramFeed,
  refreshInstagramFeed,
  getInstagramStatus,
} = require('../controllers/instagramController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', getInstagramFeed);
router.get('/status', protect, authorize('admin'), getInstagramStatus);
router.post('/refresh', protect, authorize('admin'), refreshInstagramFeed);

module.exports = router;
