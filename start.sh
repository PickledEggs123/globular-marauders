#!/bin/sh
set -e

# Forward SIGTERM/SIGINT to background processes on Cloud Run shutdown
cleanup() {
    echo "Shutting down services..."
#    kill -TERM "$NEXT_PID" "$WS_PID" 2>/dev/null || true
    kill -TERM "$NEXT_PID" 2>/dev/null || true
    nginx -s quit
    wait
}
trap cleanup TERM INT

# Start Next.js on internal port 3000
PORT=3000 npm run start my_app.js > my_app_log.log 2> my_app_err.log &
NEXT_PID=$!

## Start WebSocket server on internal port 3001
#PORT=3001 node ws-server.js &
#WS_PID=$!

# Start Nginx in the foreground on port 8080
nginx -g "daemon off;" &
NGINX_PID=$!

# Wait for any process to exit; if one crashes, exit container so Cloud Run restarts it
wait -n
exit $?
