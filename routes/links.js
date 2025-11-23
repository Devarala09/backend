const express = require('express');
const db = require('../lib/dbPostgres');

const router = express.Router();

// Helper function for formatted logging
function logAction(action, details) {
  const timestamp = new Date().toLocaleString();
  console.log(`\n${'═'.repeat(80)}`);
  console.log(`⏰ [${timestamp}] ${action}`);
  if (details) {
    Object.entries(details).forEach(([key, value]) => {
      console.log(`   📌 ${key}: ${value}`);
    });
  }
  console.log(`${'═'.repeat(80)}\n`);
}

// GET /api/links - list all links
router.get('/', async (req, res) => {
  try {
    const links = await db.getAllLinks();
    console.log(`\n✓ [${new Date().toLocaleString()}] GET /api/links - Retrieved ${links.length} link(s)`);
    // Ensure we always return an array
    res.json(Array.isArray(links) ? links : []);
  } catch (err) {
    console.error(`✗ [${new Date().toLocaleString()}] Error fetching links:`, err.message);
    res.status(500).json({ error: 'server_error' });
  }
});

// POST /api/links - create a new link
router.post('/', async (req, res) => {
  const { long_url, short_code } = req.body || {};
  if (!long_url || typeof long_url !== 'string') {
    console.error(`✗ [${new Date().toLocaleString()}] Invalid URL provided:`, long_url);
    return res.status(400).json({ error: 'invalid_url' });
  }
  try {
    const link = await db.createLink({ code: short_code, long_url });
    
    logAction('✅ LINK CREATED', {
      'Short Code': link.short_code,
      'Destination URL': link.long_url,
      'Created At': new Date(link.created_at).toLocaleString(),
      'Total Clicks': link.total_clicks,
      'Full Link': `http://localhost:3000/${link.short_code}`
    });
    
    res.status(201).json(link);
  } catch (err) {
    if (err.code === 'url_exists') {
      console.warn(`⚠ [${new Date().toLocaleString()}] Duplicate URL attempt: "${long_url}" - Existing code: "${err.existingCode}"`);
      return res.status(409).json({ 
        error: 'url_exists', 
        message: 'This URL has already been shortened',
        existingCode: err.existingCode
      });
    }
    if (err.code === 'exists') {
      console.warn(`⚠ [${new Date().toLocaleString()}] Duplicate code attempt: "${short_code}"`);
      return res.status(409).json({ error: 'code_exists', message: `Short code "${short_code}" already exists` });
    }
    if (err.code === 'invalid_code') {
      console.warn(`⚠ [${new Date().toLocaleString()}] Invalid code format: "${short_code}"`);
      return res.status(400).json({ error: 'invalid_code', message: 'Code must be 6-8 alphanumeric characters' });
    }
    if (err.code === 'invalid_url') {
      console.error(`✗ [${new Date().toLocaleString()}] Invalid URL: "${long_url}"`);
      return res.status(400).json({ error: 'invalid_url', message: 'Please provide a valid URL' });
    }
    console.error(`✗ [${new Date().toLocaleString()}] Error creating link:`, err.message);
    res.status(500).json({ error: 'server_error', message: 'Failed to create link. Please try again.' });
  }
});

// GET /api/links/:code - get stats for a code
router.get('/:code', async (req, res) => {
  const { code } = req.params;
  try {
    const link = await db.getLink(code);
    if (!link) {
      console.warn(`⚠ [${new Date().toLocaleString()}] Link not found: "${code}"`);
      return res.status(404).json({ error: 'not_found' });
    }
    console.log(`✓ [${new Date().toLocaleString()}] GET /api/links/${code} - Stats retrieved`);
    res.json(link);
  } catch (err) {
    console.error(`✗ [${new Date().toLocaleString()}] Error fetching link stats:`, err.message);
    res.status(500).json({ error: 'server_error' });
  }
});

// DELETE /api/links/:code - delete a link
router.delete('/:code', async (req, res) => {
  const { code } = req.params;
  try {
    // First, get the link details before deleting
    const link = await db.getLink(code);
    if (!link) {
      console.warn(`⚠ [${new Date().toLocaleString()}] Delete attempted on non-existent link: "${code}"`);
      return res.status(404).json({ error: 'not_found' });
    }

    const ok = await db.deleteLink(code);
    
    if (ok) {
      logAction('🗑️  LINK DELETED', {
        'Short Code': link.short_code,
        'Destination URL': link.long_url,
        'Was Clicked': link.total_clicks + ' times',
        'Created': new Date(link.created_at).toLocaleString(),
        'Last Clicked': link.last_clicked_at ? new Date(link.last_clicked_at).toLocaleString() : 'Never'
      });
    }
    
    res.status(204).end();
  } catch (err) {
    console.error(`✗ [${new Date().toLocaleString()}] Error deleting link:`, err.message);
    res.status(500).json({ error: 'server_error' });
  }
});

module.exports = router;
