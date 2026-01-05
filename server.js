const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const db = new sqlite3.Database(path.join(__dirname, 'webpage-project/src/scripts/gnarrpoints.db'));

app.use(cors());
app.use(bodyParser.json());

// Increment a mission value for a user
app.post('/api/increment-mission', (req, res) => {
    const { username, column } = req.body;
    if (!username || !column) {
        return res.status(400).json({ success: false, error: 'Username and column required.' });
    }
    // Validate column name to prevent SQL injection
    const allowedColumns = [
        'Have_A_Drink',
        'Have_A_Shot',
        'Have_A_Cocktail',
        'Have_A_Beer',
        'Skull_A_Drink',
        'Dan_On_The_Ceiling',
        'Vomited',
        'Have_One_Hundred_Cigarrettes',
        'Speak_Over_Someone'
    ];
    if (!allowedColumns.includes(column)) {
        return res.status(400).json({ success: false, error: 'Invalid column name.' });
    }
    const sql = `UPDATE users SET ${column} = COALESCE(${column}, 0) + 1 WHERE username = ?`;
    db.run(sql, [username], function(err) {
        if (err) {
            console.error('DB error:', err);
            return res.status(500).json({ success: false, error: 'Database error.' });
        }
        res.json({ success: true, changes: this.changes });
    });
});

// Decrement a mission value for a user
app.post('/api/decrement-mission', (req, res) => {
    const { username, column } = req.body;
    if (!username || !column) {
        return res.status(400).json({ success: false, error: 'Username and column required.' });
    }
    // Validate column name to prevent SQL injection (same as increment)
    const allowedColumns = [
        'Have_A_Drink',
        'Have_A_Shot',
        'Have_A_Cocktail',
        'Have_A_Beer',
        'Skull_A_Drink',
        'Dan_On_The_Ceiling',
        'Vomited',
        'Have_One_Hundred_Cigarrettes',
        'Speak_Over_Someone'
    ];
    if (!allowedColumns.includes(column)) {
        return res.status(400).json({ success: false, error: 'Invalid column name.' });
    }
    // Decrement but don't allow negative values
    const sql = `UPDATE users SET ${column} = MAX(0, COALESCE(${column}, 0) - 1) WHERE username = ?`;
    db.run(sql, [username], function(err) {
        if (err) {
            console.error('DB error:', err);
            return res.status(500).json({ success: false, error: 'Database error.' });
        }
        res.json({ success: true, changes: this.changes });
    });
});

// Ensure tables exist
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        points INTEGER DEFAULT 0
    )`);
    
    // Add mission columns to users table if they don't exist
    db.run(`ALTER TABLE users ADD COLUMN Have_A_Beer INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Have_A_Beer column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN Have_A_Drink INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Have_A_Drink column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN Have_A_Shot INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Have_A_Shot column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN Have_A_cocktail INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Have_A_cocktail column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN Dan_on_the_cieling INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Dan_on_the_cieling column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN Have_one_Hundred_Cigarrettes INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Have_one_Hundred_Cigarrettes column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN Vomited INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Vomited column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN Speak_over_someone INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding Speak_over_someone column:', err.message);
    });
    db.run(`ALTER TABLE users ADD COLUMN skull_a_drink INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.log('Error adding skull_a_drink column:', err.message);
    });
    
    db.run(`CREATE TABLE IF NOT EXISTS missions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        points INTEGER NOT NULL
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS mission_counts (
        user_id INTEGER,
        mission_id INTEGER,
        count INTEGER DEFAULT 0,
        PRIMARY KEY (user_id, mission_id),
        FOREIGN KEY (user_id) REFERENCES users(user_id),
        FOREIGN KEY (mission_id) REFERENCES missions(id)
    )`);
});

// Add or update user
// --- USERNAME INPUT HANDLING AND DATABASE INSERTION ---
// This endpoint receives a POST request to add a new user.
// It expects a JSON body with a 'username' field.
app.post('/api/add-user', (req, res) => {
    // Log incoming data
    console.log('Received /api/add-user data:', req.body);
    const { username } = req.body;
    if (!username) {
        console.log('No username provided');
        return res.status(400).json({ error: 'Username is required' });
    }
        db.run(
            `INSERT OR IGNORE INTO users (username) VALUES (?)`,
            [username],
            function(err) {
                if (err) {
                   // console.log('DB error in /api/add-user:', err.message);
                    return res.status(500).json({ error: err.message });
                }
                // Output username to terminal if successful
                console.log('Successfully added user:', username);
                res.json({ message: `User "${username}" added or already exists.` });
            }
        );
});
// --- END USERNAME INPUT HANDLING ---

// Save user progress (points and mission counts)
app.post('/api/save-user-progress', (req, res) => {
    // Log incoming data
    console.log('Received /api/save-user-progress data:', req.body);
    const { username, points, missionCounts } = req.body;
    if (!username || typeof points !== 'number' || !missionCounts) {
        console.log('Missing data in /api/save-user-progress');
        return res.status(400).json({ error: 'Missing data' });
    }
    db.serialize(() => {
        db.run(`INSERT OR IGNORE INTO users (username) VALUES (?)`, [username]);
        db.run(`UPDATE users SET points = ? WHERE username = ?`, [points, username], function(err) {
            if (err) console.log('DB error updating points:', err.message);
        });
        Object.entries(missionCounts).forEach(([missionName, count]) => {
            db.run(`INSERT OR IGNORE INTO missions (name, points) VALUES (?, ?)`, [missionName, 0], function(err) {
                if (err) console.log('DB error inserting mission:', err.message);
            });
            db.get(`SELECT user_id FROM users WHERE username = ?`, [username], (err, userRow) => {
                if (err || !userRow) {
                    console.log('DB error getting user user_id:', err ? err.message : 'No userRow');
                    return;
                }
                db.get(`SELECT id FROM missions WHERE name = ?`, [missionName], (err, missionRow) => {
                    if (err || !missionRow) {
                        console.log('DB error getting mission id:', err ? err.message : 'No missionRow');
                        return;
                    }
                    db.run(`
                        INSERT INTO mission_counts (user_id, mission_id, count)
                        VALUES (?, ?, ?)
                        ON CONFLICT(user_id, mission_id) DO UPDATE SET count = excluded.count
                    `, [userRow.user_id, missionRow.id, count], function(err) {
                        if (err) console.log('DB error updating mission_counts:', err.message);
                    });
                });
            });
        });
        console.log('Progress saved for user:', username);
        res.json({ message: 'Progress saved!' });
    });
});

// Leaderboard endpoint
app.get('/api/leaderboard', (req, res) => {
    db.all('SELECT username, points FROM users ORDER BY points DESC', (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Missions endpoint - get all missions with their limits
app.get('/api/missions', (req, res) => {
    db.all('SELECT * FROM missions ORDER BY Mission_ID', (err, rows) => {
        if (err) {
            console.error('DB error fetching missions:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Update user points endpoint
app.post('/api/update-user-points', (req, res) => {
    const { username, points } = req.body;
    if (!username || typeof points !== 'number') {
        return res.status(400).json({ error: 'Username and points (number) required' });
    }
    
    // Update user's points in the database
    const sql = 'UPDATE users SET points = ? WHERE username = ?';
    db.run(sql, [points, username], function(err) {
        if (err) {
            console.error('DB error updating points:', err.message);
            return res.status(500).json({ error: 'Database error updating points' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        console.log(`Updated points for ${username}: ${points} (${this.changes} rows affected)`);
        res.json({ 
            success: true, 
            username, 
            points, 
            changes: this.changes 
        });
    });
});

// Test endpoint to verify server is running updated code
app.get('/api/test', (req, res) => {
    res.json({ message: 'Server updated and running!', timestamp: new Date().toISOString() });
});

// User mission counts - simplified for direct column access
app.get('/api/user-mission-counts', (req, res) => {
    const username = req.query.username;
    if (!username) return res.status(400).json({ error: 'Username required' });
    
    // Simply get all columns for the user - let SQLite return whatever exists
    db.get('SELECT * FROM users WHERE username = ?', [username], (err, row) => {
        if (err) {
            console.error('DB error:', err.message);
            return res.status(500).json({ error: err.message });
        }
        
        if (!row) {
            // User doesn't exist, return empty object
            return res.json({});
        }
        
        // Remove user_id and username from the result, keep only mission columns
        const { user_id, username: uname, points, ...missionData } = row;
        res.json(missionData);
    });
});

//mission logging for Have_A_Beer
app.post('/api/add-have-a-beer', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    const { username } = req.body;
    if (!username) {
        return res.status(400).json({ error: 'Username required' });
    }
    db.run(
        `UPDATE users SET Have_A_Beer = COALESCE(Have_A_Beer, 0) + 1 WHERE username = ?`,
        [username],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ message: 'Have_A_Beer incremented.' });
        }
    );
});

// Serve static files (optional, if you want to serve frontend from backend)
app.use(express.static(path.join(__dirname, 'webpage-project', 'src')));

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
