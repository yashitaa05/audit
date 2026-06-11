const express = require('express');
const router = express.Router();
const { addWebsite, getWebsites, verifyWebsite } = require('../controllers/websiteController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').post(protect, addWebsite).get(protect, getWebsites);
router.route('/:id/verify').post(protect, verifyWebsite);

module.exports = router;
