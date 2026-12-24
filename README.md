## Play Planet

A 3d planet with ships firing cannon balls and knights marching on the islands attacking villagers. Press WASD to move
ship, QE to aim and fire cannons, F to go back to normal movement mode. You can also click on water to sail to that
position or click on land to move about with knights. The game is also multiplayer so multiple people can fight each
other as long they login with 5 minutes of each other and a maximum of 8 players per room.

The game is available as a live website at [https://playplanet.io](https://playplanet.io)

Next.js forwards `/api`, `/socket`, and `/three` requests to `localhost:8080`,
including WebSocket upgrades. These proxy routes take precedence over local Next.js routes.
To test the proxy, start Next.js, ensure port 8080 is free, and run
`node --test tests/proxy.test.cjs`. Set `NEXT_PORT` if Next.js is not listening on port 3000.

Server logs are written to the console and appended to `app.log` in the working directory.
Set `LOG_FILE` to change the file path; its directory must be writable. Container-local
logs are ephemeral unless the path is backed by persistent storage.

### A-Frame component events

[Open the event graph (SVG)](docs/aframe-component-events.svg). Read left to right: emitter → event and dispatch target → listener.
The graph covers the planet-generator scene and shared spherical controls. It marks browser, engine and network boundaries,
and distinguishes missing listeners from components that communicate by direct calls rather than events.

To update it, edit the routes in `docs/generate-aframe-event-graph.mjs` and run `node docs/generate-aframe-event-graph.mjs`.
Use `--check` to check literal event coverage and verify the committed SVG without rewriting it. Dynamic names and target selection are traced by hand.

# The game
![Near Homeworld](images/MainGame1.png)
![Near County Level World](images/MainGame2.png)
![Invasion of French Space](images/MainGame3.png)