const fs = require('fs').promises;
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');

async function ensureDb() {
  const dir = path.dirname(DB_FILE);
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {}
  try {
    await fs.access(DB_FILE);
  } catch (e) {
    await fs.writeFile(DB_FILE, JSON.stringify({ links: [] }, null, 2));
  }
}

async function readDb() {
  await ensureDb();
  const raw = await fs.readFile(DB_FILE, 'utf8');
  return JSON.parse(raw);
}

async function writeDb(obj) {
  const tmp = DB_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(obj, null, 2));
  await fs.rename(tmp, DB_FILE);
}

function nowISO() {
  return new Date().toISOString();
}

function validateCode(code) {
  return /^[A-Za-z0-9]{6,8}$/.test(code);
}

function makeRandomCode(len = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

async function getAllLinks() {
  const db = await readDb();
  return db.links;
}

async function getLink(code) {
  const db = await readDb();
  return db.links.find(l => l.code === code) || null;
}

async function createLink({ code, url }) {
  const db = await readDb();
  
  // Validate URL (basic check)
  if (!url || typeof url !== 'string') {
    const err = new Error('invalid_url');
    err.code = 'invalid_url';
    throw err;
  }

  if (!code) {
    // Generate random code
    let attempt = 0;
    do {
      code = makeRandomCode(6);
      attempt++;
    } while (db.links.find(l => l.code === code) && attempt < 10);
  } else {
    if (!validateCode(code)) {
      const err = new Error('invalid_code');
      err.code = 'invalid_code';
      throw err;
    }
    if (db.links.find(l => l.code === code)) {
      const err = new Error('exists');
      err.code = 'exists';
      throw err;
    }
  }

  const now = nowISO();
  const link = {
    code,
    url,
    clicks: 0,
    created_at: now,
    last_clicked: null
  };
  db.links.push(link);
  await writeDb(db);
  return link;
}

async function incrementClick(code) {
  const db = await readDb();
  const idx = db.links.findIndex(l => l.code === code);
  if (idx === -1) return null;
  db.links[idx].clicks = (db.links[idx].clicks || 0) + 1;
  db.links[idx].last_clicked = nowISO();
  await writeDb(db);
  return db.links[idx];
}

async function deleteLink(code) {
  const db = await readDb();
  const lenBefore = db.links.length;
  db.links = db.links.filter(l => l.code !== code);
  if (db.links.length === lenBefore) return false;
  await writeDb(db);
  return true;
}

module.exports = {
  ensureDb,
  getAllLinks,
  getLink,
  createLink,
  incrementClick,
  deleteLink,
  validateCode,
};
