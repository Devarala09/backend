const { Pool } = require('pg');
require('dotenv').config();

// Create a connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // For Neon/cloud databases with SSL
  ssl: {
    rejectUnauthorized: false
  },
  // Connection timeout settings
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  max: 20, // Connection pool size
});

// Handle connection errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Initialize database schema on startup
async function initializeDatabase() {
  try {
    // Create table if not exists with PRIMARY KEY (which enforces uniqueness)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS links (
        short_code VARCHAR(8) PRIMARY KEY NOT NULL,
        long_url TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        total_clicks INTEGER DEFAULT 0 NOT NULL,
        last_clicked_at TIMESTAMP WITH TIME ZONE NULL
      );
    `);
    
    // Create indexes for performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_long_url ON links (long_url);
      CREATE INDEX IF NOT EXISTS idx_created_at ON links (created_at);
    `);
    
    console.log('✅ Database schema initialized - PRIMARY KEY ensures short_code uniqueness');
  } catch (err) {
    console.error('❌ Error initializing database:', err);
  }
}

// Initialize on first import
initializeDatabase();

module.exports = pool;
