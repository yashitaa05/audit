const express = require('express');
const router = express.Router();
const { addWebsite, getWebsites, verifyWebsite, crawlNow, getPages, getAnalytics, streamEvents } = require('../controllers/websiteController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').post(protect, addWebsite).get(protect, getWebsites);
router.route('/events').get(protect, streamEvents);
router.route('/:id/pages').get(protect, getPages);
router.route('/:id/analytics').get(protect, getAnalytics);
router.route('/:id/crawl').post(protect, crawlNow);
router.route('/:id/verify').post(protect, verifyWebsite);

module.exports = router;
