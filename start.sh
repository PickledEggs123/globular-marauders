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

# gzip the glb meshes
find /app/public/meshes -type f \
    \( -name "*.glb" \) \
    -exec gzip -9 -k -f {} +

# gzip web content
find /app/public -type f \
    \( -name "*.js" -name "*.cjs" -name "*.js.map" -name "*.html" \) \
    -exec gzip -9 -k -f {} +

npx precompress /app/public -t br

# Start Next.js on internal port 3000
PORT=3000 node server.js &
NEXT_PID=$!
echo "$NEXT_PID NEXT.JS PID"

## Start WebSocket server on internal port 3001
#PORT=3001 node ws-server.js &
#WS_PID=$!

# Start Nginx in the foreground on port 8080
nginx -g "daemon off;" &
NGINX_PID=$!
echo "$NGINX_PID NGINX PID"

# Wait for any process to exit; if one crashes, exit container so Cloud Run restarts it
wait -n
exit $?
