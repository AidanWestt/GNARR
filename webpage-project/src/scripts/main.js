
//#region tabs and footer
// Handles switching between Home, Leaderboard, and Missions tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        this.classList.add('active');
        document.getElementById(this.dataset.tab).classList.add('active');
        
        // Add/remove body class for home tab header visibility
        if (this.dataset.tab === 'home') {
            document.body.classList.add('home-active');
        } else {
            document.body.classList.remove('home-active');
        }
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

// Changing Tabs and Header when on Home Page
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        this.classList.add('active');
        document.getElementById(this.dataset.tab).classList.add('active');
        updateFooterPosition();
        
        // Add/remove body class for home tab header visibility
        if (this.dataset.tab === 'home') {
            document.body.classList.add('home-active');
        } else {
            document.body.classList.remove('home-active');
        }
    });
});
//#endregion

//listener 
window.addEventListener('DOMContentLoaded', () => {
    updateFooterPosition();
    updateLeaderboardDisplay();
    resetSession();
    
    // Set initial body class for home tab header visibility
    const activeTab = document.querySelector('.tab-btn.active');
    if (activeTab && activeTab.dataset.tab === 'home') {
        document.body.classList.add('home-active');
    }
    
    // Load mission limits from database
    fetchMissionLimits().then(() => {
        // Update buttons after limits are loaded
        updateMissionAddButtons();
    });
});

//#region Mission Dropdown Menus
// Handles opening/closing mission category dropdowns
    document.querySelectorAll('.mission-category.dropdown-toggle').forEach(header => {
        header.addEventListener('click', function() {
            const parent = this.parentElement;
            parent.classList.toggle('open');
        });
    });

    //Information
    document.querySelectorAll('.info-btn').forEach(btn => {
        btn.onclick = function() {
            const description = this.nextElementSibling;
            if (description && description.classList.contains('description')) {
                description.style.display = 
                    description.style.display === 'none' || description.style.display === '' ? 'block' : 'none';
            }
        };
    });

    // Create info buttons for missions that have descriptions
    document.querySelectorAll('.mission').forEach(mission => {
        const description = mission.querySelector('.description');
        if (description && !mission.querySelector('.info-btn')) {
            // Create info button
            const infoBtn = document.createElement('button');
            infoBtn.className = 'info-btn';
            infoBtn.innerHTML = 'ℹ';
            infoBtn.title = 'Show mission description';
            infoBtn.style.cssText = `
                background: #4e5d6c;
                color: white;
                border: none;
                border-radius: 50%;
                width: 24px;
                height: 24px;
                font-size: 14px;
                cursor: pointer;
                margin-left: auto;
                margin-right: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
            `;
            
            // Add hover effect
            infoBtn.addEventListener('mouseenter', function() {
                this.style.backgroundColor = '#35424a';
            });
            infoBtn.addEventListener('mouseleave', function() {
                this.style.backgroundColor = '#4e5d6c';
            });
            
            // Insert info button before the Add button
            const addBtn = mission.querySelector('.mission-add');
            if (addBtn) {
                mission.insertBefore(infoBtn, addBtn);
            } else {
                mission.appendChild(infoBtn);
            }
            
            // Add click functionality
            infoBtn.onclick = function() {
                description.style.display = 
                    description.style.display === 'none' || description.style.display === '' ? 'block' : 'none';
            };
        }
    });
//#endregion

//#region Login function
// Set initial button text for login
    const saveBtn = document.getElementById('add-point-btn');
    saveBtn.textContent = 'Login / Save';
function loginUser() {
    const username = getCurrentUsername();
    if (!username) {
        alert('Please enter your name to log in.');
        return;
    }
    
    // Add user to database and fetch their mission counts
    fetch('http://192.168.86.99:3001/api/add-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
    })
    .then(res => res.json())
    .then(data => {
        // Successfully logged in
        document.body.classList.add('logged-in');
        
        // Update button text and functionality
        saveBtn.textContent = 'Save';
        
        // Load mission limits and user's existing mission counts from database
        return Promise.all([
            fetchMissionLimits(),
            updateMissionCountersFromDB()
        ]);
    })
    .then(() => {
        // Update buttons after both limits and counts are loaded
        updateMissionAddButtons();
        // Calculate and display initial total points
        return calculateTotalPointsLocally();
    })
    .then(() => {
        //alert
        alert(`Welcome, ${username}! You can now track your missions.`);
    })
    .catch(err => {
        console.error('Login error:', err);
        alert('Error logging in. Please try again.');
    });
}

//#endregion

//#region Setting up mission values and all
// Global variables to store session and database data
let sessionPoints = 0;
let sessionMissionCounts = {};
let JointValues = {};
let databaseMissionCounts = {}; // Store database values separately
let calculatedTotalPoints = 0; // Store the calculated total points for display

// Handles adding/removing points for missions and saving user progress
function resetSession() {
    sessionPoints = 0;
    sessionMissionCounts = {};
    
    // Initialize JointValues with database values only (no session values)
    document.querySelectorAll('.mission').forEach(mission => {
        const missionKey = mission.getAttribute('data-mission');
        const columnName = missionKey.replace(/ /g, "_");
        const dbValue = databaseMissionCounts[columnName] || 0;
        JointValues[columnName] = dbValue;
    });
    
    // Recalculate total points after reset
    calculateTotalPointsLocally();
    
    // Don't reset databaseMissionCounts - keep database values intact
    updateCounter();
    updateMissionCounters();
    updateMissionAddButtons();
}
// Mission limits will be loaded from database
let MISSION_LIMITS = {};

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
    
    // Send each SESSION mission count to the backend (not total values)
    const promises = [];

    for (const [missionKey, sessionCount] of Object.entries(sessionMissionCounts)) {
        // Only save if there are session changes (positive or negative)
        if (sessionCount !== 0) {
            // Convert mission key to database column format (replace spaces with underscores)
            const columnName = missionKey.replace(/ /g, "_");
            
            if (sessionCount > 0) {
                // Positive session count - increment the database
                for (let i = 0; i < sessionCount; i++) {
                    promises.push(
                        fetch('http://192.168.86.99:3001/api/increment-mission', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ username, column: columnName })
                        })
                    );
                }
            } else {
                // Negative session count - decrement the database
                for (let i = 0; i < Math.abs(sessionCount); i++) {
                    promises.push(
                        fetch('http://192.168.86.99:3001/api/decrement-mission', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ username, column: columnName })
                        })
                    );
                }
            }
        }
    }
    
    // Wait for all requests to complete
    Promise.all(promises)
        .then(() => {
            // Reset local session after successful save
            resetSession();
            // Update mission counters from database and wait for completion
            return updateMissionCountersFromDB();
        })
        .then(() => {
            // Calculate and update user points based on updated mission counts
            return calculateAndUpdateUserPoints(username);
        })
        .then(() => {
            // Show success overlay after points are updated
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

// Refresh button functionality - same as save button
document.getElementById('refresh-leaderboard-btn').onclick = function() {
        updateLeaderboardDisplay();
};

// I think lets the continue button close the overlay
document.getElementById('continue-btn').onclick = () => {
    document.getElementById('saved-overlay').style.display = 'none';
};
//#endregion

// Function to fetch mission limits from the database
function fetchMissionLimits() {
    return fetch('http://192.168.86.99:3001/api/missions')
        .then(res => {
            if (!res.ok) {
                console.warn('Error fetching mission limits:', res.status);
                return [];
            }
            return res.json();
        })
        .then(missions => {
            // Convert missions array to limits object
            const limits = {};
            missions.forEach(mission => {
                // Convert database Mission_Name to display format (underscores to spaces)
                const displayName = mission.Mission_Name.replace(/_/g, ' ');
                limits[displayName] = mission.Mission_Limit || 999; // Default to 999 if no limit set
            });
            MISSION_LIMITS = limits;
            //console.log('Mission limits loaded:', MISSION_LIMITS);
            
            // Update mission points in HTML with database values
            updateMissionPointsFromDB(missions);
            
            return limits;
        })
        .catch(err => {
            console.error('Error fetching mission limits:', err);
            // Fallback to empty object
            MISSION_LIMITS = {};
            return {};
        });
}

// Function to update mission points in HTML with database values
function updateMissionPointsFromDB(missions) {
    missions.forEach(mission => {
        const missionName = mission.Mission_Name.replace(/_/g, ' ');
        const missionValue = mission.Mission_Value || 0;
        
        // Find the corresponding HTML mission element
        const missionElements = document.querySelectorAll('.mission');
        missionElements.forEach(missionElement => {
            const dataMission = missionElement.getAttribute('data-mission');
            if (dataMission === missionName) {
                // Update the mission-points span
                const pointsSpan = missionElement.querySelector('.mission-points');
                if (pointsSpan) {
                    pointsSpan.textContent = `(${missionValue} pts)`;
                }
                // Also update the data-points attribute to match
                missionElement.setAttribute('data-points', missionValue);
            }
        });
    });
    console.log('Mission points updated from database');
}

// Function to read a value from the backend
function fetchUserMissionValue(username, column) {
    return fetch(`http://192.168.86.99:3001/api/user-mission-counts?username=${encodeURIComponent(username)}`)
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
    return fetch(`http://192.168.86.99:3001/api/increment-mission`, {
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
    if (!username) return Promise.resolve(); // Return resolved promise if no username
    
    const missions = document.querySelectorAll('.mission');
    const promises = [];
    
    missions.forEach(mission => {
        const missionKey = mission.getAttribute('data-mission').replace(/ /g, "_");
        const countSpan = mission.querySelector('.count-value');
        
        const promise = fetchUserMissionValue(username, missionKey)
            .then(value => {
                const dbValue = value !== undefined && value !== null ? value : 0;
                databaseMissionCounts[missionKey] = dbValue; // Store database value
                
                // Update JointValues with database + session values
                const sessionValue = sessionMissionCounts[mission.getAttribute('data-mission')] || 0;
                JointValues[missionKey] = dbValue + sessionValue;
                
                // Display the joint value
                countSpan.textContent = JointValues[missionKey];
                
                //console.log(`Updated JointValues[${missionKey}] = ${JointValues[missionKey]} (db: ${dbValue}, session: ${sessionValue})`);
            })
            .catch(err => {
                console.error('Error updating mission counter:', err);
                databaseMissionCounts[missionKey] = 0;
                JointValues[missionKey] = sessionMissionCounts[mission.getAttribute('data-mission')] || 0;
                countSpan.textContent = JointValues[missionKey];
            });
            
        promises.push(promise);
    });
    
    // Return a promise that resolves when all missions are updated
    return Promise.all(promises).then(() => {
        console.log('All mission counters updated, JointValues:', JointValues);
        // Update buttons after all values are loaded
        updateMissionAddButtons();
    });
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
        const columnName = missionKey.replace(/ /g, "_");
        const currentvalue = databaseMissionCounts[columnName];
        const dbValue = currentvalue !== undefined && currentvalue !== null ? currentvalue : 0;
        const sessionValue = sessionMissionCounts[missionKey] || 0;
        const currentJointValue = dbValue + sessionValue;
        
        // Check limit before adding
        if (limit !== undefined && currentJointValue >= limit) {
            updateMissionAddButtons();
            return;
        }
        
        // Add to session
        sessionPoints += points;
        sessionMissionCounts[missionKey] = sessionValue + 1;
        
        // Update joint values to reflect new total
        JointValues[columnName] = dbValue + sessionMissionCounts[missionKey];
        
        updateCounter();
        updateMissionCounters();
        // Recalculate total points and update counter
        calculateTotalPointsLocally();
    });
});

//Subtract points button 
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
        const columnName = missionKey.replace(/ /g, "_");
        const currentvalue = databaseMissionCounts[columnName];
        const dbValue = currentvalue !== undefined && currentvalue !== null ? currentvalue : 0;
        const sessionValue = sessionMissionCounts[missionKey] || 0;
        const currentJointValue = dbValue + sessionValue;

        // Only subtract if we have any counts to subtract from (total > 0)
        if (currentJointValue > 0) {
            // If we have session values, subtract from session first
            if (currentJointValue > 0) {
                sessionPoints -= points;
                if (sessionPoints < 0) sessionPoints = 0;
                
                sessionMissionCounts[missionKey] = sessionValue - 1;
            } else {
                // If no session values but we have database values, 
                // we need to create a negative session value to offset the database
                sessionPoints -= points;
                if (sessionPoints < 0) sessionPoints = 0;
                
                sessionMissionCounts[missionKey] = -1; // This will offset one database count
            }
            
            // Update joint values to reflect new total
            JointValues[columnName] = dbValue + sessionMissionCounts[missionKey];
            
            updateCounter();
            updateMissionCounters();
            // Recalculate total points and update counter
            calculateTotalPointsLocally();
        }
    });
});

//Updates UI??
document.getElementById('username').addEventListener('input', function() {
    resetSession();
    databaseMissionCounts = {}; // Clear database cache when username changes
});

//#region functions
//          Creating Functions
//Getting username from box I think
    function getCurrentUsername() {
        return document.getElementById('username').value.trim();
    }

//Updates the big counter display with calculated total points
function updateCounter() {
    document.getElementById('counter').textContent = calculatedTotalPoints;
}

// Calculate total points locally without API call
async function calculateTotalPointsLocally() {
    try {
        // Fetch missions data if we don't have it or if MISSION_LIMITS is empty
        if (Object.keys(MISSION_LIMITS).length === 0) {
            await fetchMissionLimits();
        }
        
        // Fetch all missions with their values from the database
        const missionsResponse = await fetch('http://192.168.86.99:3001/api/missions');
        if (!missionsResponse.ok) {
            throw new Error('Failed to fetch missions');
        }
        const missions = await missionsResponse.json();
        
        // Calculate total points for the user
        let totalPoints = 0;
        
        missions.forEach(mission => {
            const missionName = mission.Mission_Name;
            const missionValue = mission.Mission_Value !== undefined && mission.Mission_Value !== null ? mission.Mission_Value : 0;
            const jointCount = JointValues[missionName] !== undefined && JointValues[missionName] !== null ? JointValues[missionName] : 0;
            
            // Calculate points for this mission
            const missionPoints = jointCount * missionValue;
            totalPoints += missionPoints;
        });
        
        calculatedTotalPoints = totalPoints;
        updateCounter();
        
        return totalPoints;
    } catch (error) {
        console.error('Error calculating total points locally:', error);
        return calculatedTotalPoints; // Return current value on error
    }
}

//updating mission counters
function updateMissionCounters() {
    document.querySelectorAll('.mission').forEach(mission => {
        const missionKey = mission.getAttribute('data-mission');
        const columnName = missionKey.replace(/ /g, "_");
        const countSpan = mission.querySelector('.count-value');
        // Display combined value: database + local session
        const currentvalue = databaseMissionCounts[columnName];
        const dbValue = currentvalue !== undefined && currentvalue !== null ? currentvalue : 0;
        const sessionValue = sessionMissionCounts[missionKey] || 0;
        JointValues[columnName] = dbValue + sessionValue;
        countSpan.textContent = JointValues[columnName];
    });
    updateMissionAddButtons();
}

// update should not move remove button
function updateMissionAddButtons() {
    document.querySelectorAll('.mission').forEach(mission => {
        const missionKey = mission.getAttribute('data-mission');
        const columnName = missionKey.replace(/ /g, "_");
        const limit = MISSION_LIMITS[missionKey];
        const addBtn = mission.querySelector('.mission-add');
        
        // Use JointValues for limit checking (total count including database and session)
        const totalCount = JointValues[columnName] || 0;

        if (limit !== undefined && totalCount >= limit) {
            if (addBtn) {
                addBtn.textContent = 'Limit Reached';
                addBtn.disabled = true;
                addBtn.style.cursor = 'not-allowed';
                addBtn.style.backgroundColor = '#ccc';
                addBtn.style.color = '#666';
            }
        } else {
            if (addBtn) {
                addBtn.textContent = 'Add';
                addBtn.disabled = false;
                addBtn.style.cursor = 'pointer';
                addBtn.style.backgroundColor = '';
                addBtn.style.color = '';
            }
        }
    });
}



//#region Leaderboard

//LEaderboard stuff

// Calculate and update user points based on mission values and counts
async function calculateAndUpdateUserPoints(username) {
    if (!username) {
        console.error('Username required for calculating points');
        return;
    }

    try {
        // Fetch all missions with their values from the database
        const missionsResponse = await fetch('http://192.168.86.99:3001/api/missions');
        if (!missionsResponse.ok) {
            throw new Error('Failed to fetch missions');
        }
        const missions = await missionsResponse.json();
        
        // Calculate total points for the user
        let totalPoints = 0;
        
        // Debug: Show what's in JointValues
        //console.log('Current JointValues:', JointValues);
        //console.log('Missions from database:', missions.map(m => m.Mission_Name));
        
        missions.forEach(mission => {
            const missionName = mission.Mission_Name;
            const missionValue = mission.Mission_Value !== undefined && mission.Mission_Value !== null ? mission.Mission_Value : 0;
            const jointCount = JointValues[missionName] !== undefined && JointValues[missionName] !== null ? JointValues[missionName] : 0;
            
            // Calculate points for this mission
            const missionPoints = jointCount * missionValue;
            totalPoints += missionPoints;

            //console.log(`${missionName}: ${jointCount} × ${missionValue} = ${missionPoints} points`);
        });

        //console.log(`Total calculated points for ${username}: ${totalPoints}`);

        // Update local counter display
        calculatedTotalPoints = totalPoints;
        updateCounter();
        
        // Update the user's points in the database
        const updateResponse = await fetch('http://192.168.86.99:3001/api/update-user-points', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, points: totalPoints })
        });
        
        if (!updateResponse.ok) {
            throw new Error('Failed to update user points');
        }
        
        const result = await updateResponse.json();
        console.log(`Successfully updated points for ${username}:`, result);
        
        // Refresh the leaderboard to show updated points
        //updateLeaderboardDisplay();
        
        return totalPoints;
        
    } catch (error) {
        console.error('Error calculating/updating user points:', error);
        throw error;
    }
}

// Function to trigger point calculation for current user
function updateCurrentUserPoints() {
    const username = getCurrentUsername();
    if (!username) {
        alert('Please enter your username first');
        return;
    }
    
    calculateAndUpdateUserPoints(username)
        .then(points => {
            alert(`Points updated! Your total: ${points} points`);
        })
        .catch(error => {
            alert('Error updating points: ' + error.message);
        });
}

// Fetches leaderboard data from the backend and updates the UI
function updateLeaderboardDisplay() {
    fetch('http://192.168.86.99:3001/api/leaderboard')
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
