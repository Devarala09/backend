const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const linksRouter = require('./routes/links');
const redirectRouter = require('./routes/redirect');
const healthRouter = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/links', linksRouter);
app.use('/api/redirect', redirectRouter);
app.use('/', healthRouter);
app.use('/', redirectRouter); // Also mount redirect at root for /:code

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n╔════════════════════════════════════════════╗`);
  console.log(`║        🚀 TinyLink Backend Server        ║`);
  console.log(`╚════════════════════════════════════════════╝`);
  console.log(`\n✅ Server running on: http://localhost:${PORT}`);
  console.log(`📡 API Base URL: http://localhost:${PORT}/api`);
  console.log(`🗄️  Database: ${process.env.DATABASE_URL ? 'Connected' : 'Not configured'}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`\n⏳ Ready to accept requests...\n`);
});
