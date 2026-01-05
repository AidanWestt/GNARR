// run-sqlite.js
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('gnarrpoints.db');

// Get username from command line argument
const username = process.argv[2];

if (!username) {
    console.error('Please provide a username as a command line argument.');
    process.exit(1);
}

db.serialize(() => {
    // Create users table if it doesn't exist
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL
    )`);

    // Insert username if not exists
    db.run(
        `INSERT OR IGNORE INTO users (username) VALUES (?)`,
        [username],
        function(err) {
            if (err) {
                console.error('Error inserting user:', err.message);
            } else if (this.changes === 0) {
                console.log(`User "${username}" already exists.`);
            } else {
                console.log(`User "${username}" added to the database.`);
            }
            db.close();
        }
    );
});