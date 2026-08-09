const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');
const DEFAULT_DB = { submissions: [] };

function readDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return structuredClone(DEFAULT_DB);
  }
}

function writeDb(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function addSubmission(entry) {
  const db = readDb();
  const record = {
    id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
    ts: Date.now(),
    ...entry
  };
  db.submissions.unshift(record);
  writeDb(db);
  return record;
}

function listSubmissions() {
  return readDb().submissions;
}

module.exports = { addSubmission, listSubmissions };
