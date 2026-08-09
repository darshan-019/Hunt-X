// Clears backend/data/db.json back to a clean slate — run this before the
// real event (or between rehearsals) to wipe out test submissions. Round
// timers are separate: they live only in server memory and reset when the
// server process itself restarts, not via this script.
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'db.json');
fs.writeFileSync(dbPath, JSON.stringify({ submissions: [] }, null, 2) + '\n', 'utf8');
console.log(`Cleared ${dbPath}`);
