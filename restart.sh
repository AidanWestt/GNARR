#!/bin/bash

echo "=== GNARR Web Server Restart Script ==="
echo "$(date): Starting restart process..."

# Stop services
echo "1. Stopping Apache2..."
sudo systemctl stop apache2

echo "2. Stopping any running Node.js processes..."
sudo pkill -f "node server.js" 2>/dev/null
sudo pkill -f "npm start" 2>/dev/null

echo "3. Stopping Tailscale Funnel..."
tailscale funnel --off 2>/dev/null

# Wait a moment
sleep 2

# Check for configuration errors
echo "4. Testing Apache2 configuration..."
sudo apache2ctl configtest

if [ $? -eq 0 ]; then
    echo "   Apache config OK!"
    
    # Start Apache2
    echo "5. Starting Apache2..."
    sudo systemctl start apache2
    sudo systemctl status apache2 --no-pager -l
    
    # Start Node.js in background
    echo "6. Starting Node.js server..."
    cd ~/New*attempt || cd ~/Newattempt
    nohup npm start > server.log 2>&1 &
    
    # Start Tailscale services
    echo "7. Starting Tailscale services..."
    sudo systemctl start tailscaled
    sleep 2
    
    echo "8. Starting Tailscale Funnel..."
    tailscale funnel --bg 80
    
    # Wait and check
    sleep 3
    
    echo "9. Checking services..."
    echo "   Apache2 port 80:"
    sudo netstat -tlnp | grep :80
    echo "   Node.js port 3001:"
    sudo netstat -tlnp | grep :3001
    echo "   Tailscale status:"
    tailscale status --json | grep -o '"Online":[^,]*'
    
    echo "10. Getting public URLs..."
    echo "    Local access: http://192.168.86.99"
    echo "    Tailscale access: Check status below"
    tailscale funnel status
    
    echo "11. Testing API connection..."
    curl -s http://localhost/api/leaderboard | head -1
    
    echo "=== Restart completed! ==="
    echo "Your site should now be accessible via Tailscale Funnel!"
else
    echo "   Apache config has errors! Check the configuration."
    exit 1
fi
