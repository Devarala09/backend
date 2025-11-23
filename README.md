# TinyLink Backend

Node.js + Express backend server with PostgreSQL database (Neon).

## Setup

```bash
cd backend
npm install
npm start
```

Server runs on http://localhost:5000

## API Endpoints

- `GET /healthz` - Health check
- `POST /api/links` - Create short link
- `GET /api/links` - List all links
- `GET /api/links/:code` - Get stats for a code
- `DELETE /api/links/:code` - Delete a link
- `GET /:code` - Redirect to original URL (increments clicks)

## Environment Variables

Create a `.env` file based on `.env.example`:

- `DATABASE_URL` - PostgreSQL connection string (required)
- `PORT` - Port to run on (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `BASE_URL` - Base URL for the backend

## Deployment to Render

1. Push code to GitHub
2. Create a new Web Service on Render
3. Connect your GitHub repository
4. Set build command: `npm install`
5. Set start command: `npm start`
6. Add environment variables (DATABASE_URL, NODE_ENV=production)
7. Deploy!
