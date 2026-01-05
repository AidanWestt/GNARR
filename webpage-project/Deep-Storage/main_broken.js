
//#region tabs and footer
// Handles switching between Home, Leaderboard, and Missions tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
                    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        this.classList.add('active');
        document.getElementById(this.dataset.tab).classList.add('active');
    });
});
        // Handles adding/removing points for missions and saving user progress
function resetSession() {
    sessionPoints = 0;
    sessionMissionCounts = {};
    databaseMissionCounts = {}; // Also reset database cache
    updateCounter();
    updateMissionCounters();
    updateMissionAddButtons();
}

//#region tabs and footer
// Handles switching between Home, Leaderboard, and Missions tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        this.classList.add('active');
        document.getElementById(this.dataset.tab).classList.add('active');
    });
});


// Ensures the footer is positioned correctly based on the active tab
const footer = document.querySelector('footer');
function updateFooterPosition() {
    const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
    if (activeTab === 'home' || activeTab === 'description') {
        footer.classList.add('footer-fixed');
    } else {
        footer.classList.remove('footer-fixed');
    }
}
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        this.classList.add('active');
        document.getElementById(this.dataset.tab).classList.add('active');
        updateFooterPosition();
    });
});
window.addEventListener('DOMContentLoaded', () => {
    updateFooterPosition();
    updateLeaderboardDisplay();
    resetSession();
});

//#endregion

//#region Mission Dropdown Menus
// Handles opening/closing mission category dropdowns
    document.querySelectorAll('.mission-category.dropdown-toggle').forEach(header => {
        header.addEventListener('click', function() {
            const parent = this.parentElement;
            parent.classList.toggle('open');
        });
    });

//handles mission limits and changing add button when reached
      function updateMissionAddButtons() {
            const username = getCurrentUsername();
           // const counts = getMissionCounts(username);
            document.querySelectorAll('.mission').forEach(mission => {
                const missionKey = mission.getAttribute('data-mission');
                const limit = MISSION_LIMITS[missionKey];
                const addBtn = mission.querySelector('.mission-add');
                let limitBtn = mission.querySelector('.mission-limit-btn');
                const currentCount = counts[missionKey] || 0;

                if (limit !== undefined && currentCount >= limit) {
                    // Hide Add button and show Limit Reached button
                    if (addBtn) addBtn.style.display = 'none';
                    if (!limitBtn) {
                        limitBtn = document.createElement('button');
                        limitBtn.className = 'mission-limit-btn';
                        limitBtn.textContent = 'Limit Reached';
                        limitBtn.disabled = true;
                        limitBtn.style.marginLeft = '8px';
                        mission.appendChild(limitBtn);
                    }
                    limitBtn.style.display = '';
                } else {
                    // Show Add button and hide Limit Reached button
                    if (addBtn) addBtn.style.display = '';
                    if (limitBtn) limitBtn.style.display = 'none';
                }
            });
        }

//#endregion

// Global variables to store session and database data
let sessionPoints = 0;
let sessionMissionCounts = {};
let databaseMissionCounts = {}; // Store database values separately

// Set mission limits here: { "Mission Name": limit, ... }
const MISSION_LIMITS = {
    "Have_A_Beer": 2,
    "Have_A_Drink": 5,
    "Have_A_Shot": 1,
    "Have A cocktail": 3,
    "Dan on the cieling": 1,
    "Have one Hundred Cigarrettes": 5,
    "Vomited": 2,
    "Speak over someone": 3,
    "skull a drink": 4
};

//#endregion
//#region Save Button
// Function to save locally stored mission counts to the database
//Checks that a username is entered
function saveUserProgress() {
    const username = getCurrentUsername();
    if (!username) {
        alert('Please enter your name before saving.');
        return;
    }
    
    // Send each mission count to the backend
    const promises = [];
    for (const [missionKey, count] of Object.entries(sessionMissionCounts)) {
        if (count > 0) {
            // Convert mission key to database column format (replace spaces with underscores)
            const columnName = missionKey.replace(/ /g, "_");
            
            // Send multiple requests to increment the column by the count amount
            for (let i = 0; i < count; i++) {
                promises.push(
                    fetch('http://localhost:3001/api/increment-mission', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ username, column: columnName })
                    })
                );
            }
        }
    }
    
    // Wait for all requests to complete
    Promise.all(promises)
        .then(() => {
            // Reset local session after successful save
            resetSession();
            // Update mission counters from database
            updateMissionCountersFromDB();
            // Show success overlay
            showSavedOverlay();
        })
        .catch(err => {
            console.error('Error saving progress:', err);
            alert('Error saving progress. Please try again.');
        });
}

// Show overlay when Save button is clicked
document.getElementById('add-point-btn').onclick = function() {
    saveUserProgress();
};
// I think lets the continue button close the overlay
document.getElementById('continue-btn').onclick = () => {
    document.getElementById('saved-overlay').style.display = 'none';
};
//#endregion

// Function to read a value from the backend
function fetchUserMissionValue(username, column) {
    return fetch(`http://localhost:3001/api/user-mission-counts?username=${encodeURIComponent(username)}`)
        .then(res => {
            if (!res.ok) {
                // If user doesn't exist or other server error, return 0
                console.warn(`Error fetching mission value for ${username}: ${res.status}`);
                return 0;
            }
            return res.json();
        })
        .then(data => {
            if (typeof data === 'number') return data;
            return data && data[column] !== undefined ? data[column] : 0;
        })
        .catch(err => {
            console.error('Error fetching mission value:', err);
            return 0; // Return 0 instead of null to avoid display issues
        });
}

// Function to write a value to the backend (example: increment mission value)
function incrementUserMissionValue(username, column) {
    return fetch(`http://localhost:3001/api/increment-mission`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, column })
    })
    .then(res => res.json())
    .then(data => data.success)
    .catch(err => {
        console.error('Error incrementing mission value:', err);
        return false;
    });
}

// Updates mission counters from the database for the current user - working rn I think
function updateMissionCountersFromDB() {
    const username = getCurrentUsername();
    if (!username) return; // Don't fetch if no username
    
    document.querySelectorAll('.mission').forEach(mission => {
        const missionKey = mission.getAttribute('data-mission').replace(/ /g, "_");
        const countSpan = mission.querySelector('.count-value');
        fetchUserMissionValue(username, missionKey)
            .then(value => {
                const dbValue = value !== undefined && value !== null ? value : 0;
                databaseMissionCounts[missionKey] = dbValue; // Store database value
                // Display combined value: database + local session
                const sessionValue = sessionMissionCounts[missionKey] || 0;
                countSpan.textContent = dbValue + sessionValue;
            })
            .catch(err => {
                console.error('Error updating mission counter:', err);
                databaseMissionCounts[missionKey] = 0;
                countSpan.textContent = sessionMissionCounts[missionKey] || 0;
            });
    });
}

// Handles adding/removing points for missions and saving user progress locally
function resetSession() {
    sessionPoints = 0;
    sessionMissionCounts = {};
    updateCounter();
    updateMissionCounters();
    updateMissionAddButtons();
}

//local storage of points
document.querySelectorAll('.mission-add').forEach(btn => {
    btn.addEventListener('click', function() {
        const username = getCurrentUsername();
        if (!username) {
            alert('Please enter your name before adding points.');
            return;
        }
        const missionDiv = this.parentElement;
        const points = parseInt(missionDiv.dataset.points, 10);
        const missionKey = missionDiv.getAttribute('data-mission');
        const limit = MISSION_LIMITS[missionKey];
        const currentCount = sessionMissionCounts[missionKey] || 0;
        if (limit !== undefined && currentCount >= limit) {
            updateMissionAddButtons();
            return;
        }
        sessionPoints += points;
        sessionMissionCounts[missionKey] = currentCount + 1;
        updateCounter();
        updateMissionCounters();
    });
});

document.querySelectorAll('.mission-subtract').forEach(btn => {
    btn.addEventListener('click', function() {
        const username = getCurrentUsername();
        if (!username) {
            alert('Please enter your name before removing points.');
            return;
        }
        const missionDiv = this.parentElement;
        const points = parseInt(missionDiv.dataset.points, 10);
        const missionKey = missionDiv.getAttribute('data-mission');
        const currentCount = sessionMissionCounts[missionKey] || 0;
        if (currentCount > 0) {
            sessionPoints -= points;
            if (sessionPoints < 0) sessionPoints = 0;
            sessionMissionCounts[missionKey] = currentCount - 1;
            updateCounter();
            updateMissionCounters();
        }
    });
});

//HAVE_A_BEER
// Save button: increment Have_A_Beer column for the current user
/*
document.getElementById('add-point-btn').onclick = function() {
    const username = getCurrentUsername();
    if (!username) {
        alert('Please enter your name.');
        return;
    }
    // Send request to backend to increment Have_A_Beer column for this user
    fetch('http://localhost:3001/api/add-have-a-beer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
    })
    .then(async res => {
        // If response is not JSON, log the text for debugging
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await res.text();
            console.error('Unexpected response (not JSON):', text);
            throw new Error('Server did not return JSON. Check backend endpoint and restart server.');
        }
        return res.json();
    })
    .then(data => {
        // Optionally update UI or show a message
        updateLeaderboardDisplay();
        // Show the saved overlay
        document.getElementById('saved-overlay').style.display = 'block';
    })
    .catch(err => {
        alert('Error updating Have_A_Beer: ' + err.message);
        console.error('Error updating Have_A_Beer:', err);
    });
};
*/

document.getElementById('username').addEventListener('input', function() {
    resetSession();
});

//#region functions
//          Creating Functions
//Getting username from box I think
    function getCurrentUsername() {
        return document.getElementById('username').value.trim();
    }

//I actually am not certain what this does
function updateCounter() {
    document.getElementById('counter').textContent = sessionPoints;
}

function updateMissionCounters() {
    document.querySelectorAll('.mission').forEach(mission => {
        const missionKey = mission.getAttribute('data-mission');
        const countSpan = mission.querySelector('.count-value');
        // Display combined value: database + local session
        const dbValue = databaseMissionCounts[missionKey] || 0;
        const sessionValue = sessionMissionCounts[missionKey] || 0;
        countSpan.textContent = dbValue + sessionValue;
    });
    updateMissionAddButtons();
}

function updateMissionAddButtons() {
    document.querySelectorAll('.mission').forEach(mission => {
        const missionKey = mission.getAttribute('data-mission');
        const limit = MISSION_LIMITS[missionKey];
        const addBtn = mission.querySelector('.mission-add');
        let limitBtn = mission.querySelector('.mission-limit-btn');
        // Check combined count (database + session) against limits
        const dbValue = databaseMissionCounts[missionKey] || 0;
        const sessionValue = sessionMissionCounts[missionKey] || 0;
        const totalCount = dbValue + sessionValue;

        if (limit !== undefined && totalCount >= limit) {
            if (addBtn) addBtn.style.display = 'none';
            if (!limitBtn) {
                limitBtn = document.createElement('button');
                limitBtn.className = 'mission-limit-btn';
                limitBtn.textContent = 'Limit Reached';
                limitBtn.disabled = true;
                limitBtn.style.marginLeft = '8px';
                mission.appendChild(limitBtn);
            }
            limitBtn.style.display = '';
        } else {
            if (addBtn) addBtn.style.display = '';
            if (limitBtn) limitBtn.style.display = 'none';
        }
    });
}



// Fetches leaderboard data from the backend and updates the UI
function updateLeaderboardDisplay() {
    fetch('http://localhost:3001/api/leaderboard')
        .then(res => res.json())
        .then(data => {
            const leaderboardList = document.getElementById('leaderboard-list');
            leaderboardList.innerHTML = '';
            data.forEach((row, idx) => {
                const li = document.createElement('li');
                li.innerHTML = `<span style="font-weight:bold; margin-right:16px; border-right:2px solid #bcd0e5; padding-right:12px;">${idx + 1}</span>
                                <span style="margin-left:12px;">${row.username}: ${row.points}</span>`;
                leaderboardList.appendChild(li);
            });
        })
        .catch(err => {
            console.error('Error fetching leaderboard:', err);
        });
}
updateLeaderboardDisplay();

//#endregion
