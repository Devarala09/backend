const express = require('express');

const router = express.Router();

// GET /healthz - health check
router.get('/healthz', (req, res) => {
  res.json({ ok: true, version: '1.0' });
});

module.exports = router;
