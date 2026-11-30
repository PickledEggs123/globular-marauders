const assert = require('node:assert/strict');
const http = require('node:http');
const { test } = require('node:test');
const { WebSocket, WebSocketServer } = require('ws');

test('Next forwards HTTP and WebSocket traffic to the backend', { timeout: 10000 }, async () => {
    const port = process.env.NEXT_PORT || '3000';
    const backend = http.createServer((request, response) => {
        response.end(JSON.stringify({ url: request.url, method: request.method, host: request.headers.host }));
    });
    const sockets = new WebSocketServer({ server: backend });
    sockets.on('connection', (socket, request) => socket.send(request.url));
    await new Promise((resolve, reject) => backend.once('error', reject).listen(8080, resolve));

    try {
        for (const path of ['/api/planet?test=1', '/three/model?test=2', '/socket?test=3']) {
            const response = await fetch(`http://localhost:${port}${path}`, { method: 'POST' });
            assert.deepEqual(await response.json(), { url: path, method: 'POST', host: 'localhost:8080' });
        }
        const message = await new Promise((resolve, reject) => {
            const socket = new WebSocket(`ws://localhost:${port}/socket?test=4`);
            socket.once('message', data => { resolve(data.toString()); socket.close(); });
            socket.once('error', reject);
        });
        assert.equal(message, '/socket?test=4');
    } finally {
        for (const socket of sockets.clients) socket.terminate();
        sockets.close();
        await new Promise(resolve => backend.close(resolve));
    }
});