const express = require('express');
const {
  runFullAuditController,
  startAuditController,
  streamAuditEventsController,
} = require('../controllers/fullAuditController');

const router = express.Router();

router.post('/full', runFullAuditController);
router.post('/start', startAuditController);
router.get('/events/:auditId', streamAuditEventsController);

module.exports = router;
