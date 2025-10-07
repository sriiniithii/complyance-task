const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./scenarios.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS scenarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scenario_name TEXT,
    inputs TEXT,
    results TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

module.exports = db;