const pool = require('./postgres');

// Validate short code format
function validateCode(code) {
  return /^[A-Za-z0-9]{6,8}$/.test(code);
}

// Generate random code
function makeRandomCode(len = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// Validate URL format (basic check)
function validateUrl(url) {
  try {
    new URL(url);
    return true;
  } catch (e) {
    return false;
  }
}

// Get all links
async function getAllLinks() {
  try {
    const result = await pool.query(
      'SELECT short_code, long_url, created_at, total_clicks, last_clicked_at FROM links ORDER BY created_at DESC'
    );
    return result.rows.map(row => ({
      short_code: row.short_code,
      long_url: row.long_url,
      created_at: row.created_at,
      total_clicks: row.total_clicks,
      last_clicked_at: row.last_clicked_at,
    })) || [];
  } catch (err) {
    console.error('Error fetching links:', err);
    // Return empty array instead of throwing, so frontend doesn't break
    return [];
  }
}

// Get a single link by code
async function getLink(code) {
  try {
    const result = await pool.query(
      'SELECT short_code, long_url, created_at, total_clicks, last_clicked_at FROM links WHERE short_code = $1',
      [code]
    );
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      short_code: row.short_code,
      long_url: row.long_url,
      created_at: row.created_at,
      total_clicks: row.total_clicks,
      last_clicked_at: row.last_clicked_at,
    };
  } catch (err) {
    console.error('Error fetching link:', err);
    throw err;
  }
}

// Create a new link
async function createLink({ code, long_url }) {
  // Validate URL
  if (!long_url || !validateUrl(long_url)) {
    const err = new Error('Invalid URL');
    err.code = 'invalid_url';
    throw err;
  }

  // Check if URL already exists
  const existingUrl = await pool.query(
    'SELECT short_code FROM links WHERE long_url = $1',
    [long_url]
  );

  if (existingUrl.rows.length > 0) {
    const err = new Error('URL already exists');
    err.code = 'url_exists';
    err.existingCode = existingUrl.rows[0].short_code;
    throw err;
  }

  let finalCode = code;

  if (!finalCode) {
    // Generate random code
    let attempt = 0;
    let found = false;
    while (attempt < 10 && !found) {
      finalCode = makeRandomCode(6);
      const existing = await pool.query('SELECT short_code FROM links WHERE short_code = $1', [finalCode]);
      if (existing.rows.length === 0) {
        found = true;
      }
      attempt++;
    }
    if (!found) {
      const err = new Error('Could not generate unique code');
      err.code = 'code_generation_failed';
      throw err;
    }
  } else {
    // Validate provided code
    if (!validateCode(finalCode)) {
      const err = new Error('Invalid code format');
      err.code = 'invalid_code';
      throw err;
    }

    // Check if code already exists
    const existing = await pool.query('SELECT short_code FROM links WHERE short_code = $1', [finalCode]);
    if (existing.rows.length > 0) {
      const err = new Error('Code already exists');
      err.code = 'exists';
      throw err;
    }
  }

  try {
    const result = await pool.query(
      'INSERT INTO links (short_code, long_url, created_at, total_clicks, last_clicked_at) VALUES ($1, $2, NOW(), 0, NULL) RETURNING short_code, long_url, created_at, total_clicks, last_clicked_at',
      [finalCode, long_url]
    );
    
    const row = result.rows[0];
    return {
      short_code: row.short_code,
      long_url: row.long_url,
      created_at: row.created_at,
      total_clicks: row.total_clicks,
      last_clicked_at: row.last_clicked_at,
    };
  } catch (err) {
    // Handle PostgreSQL UNIQUE constraint violations (error code 23505)
    if (err.code === '23505') {
      // Check if it's a duplicate URL (race condition)
      if (err.constraint === 'links_long_url_key') {
        const existing = await pool.query('SELECT short_code FROM links WHERE long_url = $1', [long_url]);
        if (existing.rows.length > 0) {
          const dupErr = new Error('URL already exists');
          dupErr.code = 'url_exists';
          dupErr.existingCode = existing.rows[0].short_code;
          throw dupErr;
        }
      } else {
        const dupErr = new Error('Code already exists');
        dupErr.code = 'exists';
        console.error(`PostgreSQL UNIQUE constraint violation - Duplicate short_code: ${finalCode}`);
        throw dupErr;
      }
    }
    console.error('Error creating link:', err.message);
    throw err;
  }
}

// Increment click count for a link
async function incrementClick(code) {
  try {
    const result = await pool.query(
      'UPDATE links SET total_clicks = total_clicks + 1, last_clicked_at = NOW() WHERE short_code = $1 RETURNING short_code, long_url, created_at, total_clicks, last_clicked_at',
      [code]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      short_code: row.short_code,
      long_url: row.long_url,
      created_at: row.created_at,
      total_clicks: row.total_clicks,
      last_clicked_at: row.last_clicked_at,
    };
  } catch (err) {
    console.error('Error incrementing click:', err);
    throw err;
  }
}

// Delete a link
async function deleteLink(code) {
  try {
    const result = await pool.query(
      'DELETE FROM links WHERE short_code = $1',
      [code]
    );
    return result.rowCount > 0;
  } catch (err) {
    console.error('Error deleting link:', err);
    throw err;
  }
}

module.exports = {
  getAllLinks,
  getLink,
  createLink,
  incrementClick,
  deleteLink,
  validateCode,
};
