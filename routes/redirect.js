const express = require('express');
const db = require('../lib/dbPostgres');

const router = express.Router();

// GET /:code - redirect to the original URL and increment clicks
router.get('/:code', async (req, res) => {
  const { code } = req.params;
  try {
    const link = await db.getLink(code);
    if (!link) {
      console.warn(`⚠ [${new Date().toLocaleString()}] Redirect to non-existent link: "${code}"`);
      return res.status(404).json({ error: 'not_found' });
    }
    
    // Increment clicks
    const updatedLink = await db.incrementClick(code);
    
    console.log(`\n${'═'.repeat(80)}`);
    console.log(`🔗 [${new Date().toLocaleString()}] LINK ACCESSED`);
    console.log(`   📌 Short Code: ${code}`);
    console.log(`   📌 Destination: ${link.long_url}`);
    console.log(`   📌 Click Count: ${updatedLink.total_clicks}`);
    console.log(`   📌 Last Clicked: ${new Date(updatedLink.last_clicked_at).toLocaleString()}`);
    console.log(`   📍 Redirecting...`);
    console.log(`${'═'.repeat(80)}\n`);
    
    // Redirect (302)
    res.redirect(302, link.long_url);
  } catch (err) {
    console.error(`✗ [${new Date().toLocaleString()}] Error processing redirect:`, err.message);
    res.status(500).json({ error: 'server_error' });
  }
});

module.exports = router;
