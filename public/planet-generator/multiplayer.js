window.shipModelStr = "";
window.shipSpawnPoint = new THREE.Vector3(0, 0, PLANET_SIZE);

async function addShip(item) {
    const scene = document.querySelector("a-scene");

    const {
        data: str, point
    } = JSON.parse(item);

    if (!window.shipModelStr) {
        window.shipModelStr = str;
        window.shipSpawnPoint = new THREE.Vector3(point[0], point[1], point[2]);
    }

    while (!scene.components['coin-purse']) {
        await new Promise((resolve) => {
            setTimeout(() => {
                resolve();
            }, 100);
        });
    }

    const rootShip = document.createElement("a-entity");
    rootShip.setAttribute("class", `${scene.components['coin-purse'].activeUnit} clickable`);
    rootShip.setAttribute("ammo-body", "mass: 10; gravity: 0 0 0; emitCollisionEvents: true;");
    rootShip.setAttribute("ammo-shape", "type: sphere; sphereRadius: 1; fit: manual;");
    rootShip.setAttribute("collision-filter", "group: player-ship; collidesWith: terrain");
    rootShip.setAttribute("globe-gravity", "ship: true; activeObject: true;");
    rootShip.setAttribute("globe-ship-controls", "enabled: true;");
    rootShip.setAttribute("ship-health", "");
    rootShip.setAttribute("ship-death", "");
    rootShip.setAttribute("cannonball-damage", "damage: 100;");
    rootShip.setAttribute("fire-cannons", "");
    rootShip.setAttribute("firing-cannons", "");
    rootShip.setAttribute("shadow", "");
    rootShip.setAttribute("position", `${point[0]} ${point[1]} ${point[2]}`);
    rootShip.setAttribute("rotation", "0 0 0");
    rootShip.setAttribute("npc-faction", "player");
    rootShip.setAttribute("cannonball-collider", "");
    rootShip.setAttribute("pirate-finder", "active: false;");
    rootShip.setAttribute("active-unit-marker", "");

    const rootModel = document.createElement("a-entity");
    rootModel.setAttribute("class", "data");
    getBuildingLodHash(str, 100, "auto"); // add playership
    rootModel.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 100; memberMesh: true`);
    rootModel.setAttribute("go-to-sea", "");
    rootModel.setAttribute("scale", "0.001 0.001 0.001");
    rootModel.setAttribute("rotation", "0 -90 0");
    rootModel.setAttribute("setup-cannons", `url: ${str}`);
    rootShip.appendChild(rootModel);
    rootShip.setAttribute("networked", "template: #ship-template; attachTemplateToLocal: false;");

    const rootPosition = document.createElement("a-entity");
    rootPosition.setAttribute("class", `${scene.components['coin-purse'].activeUnit}-position`);
    rootPosition.setAttribute("position", "0 0 5");
    rootShip.appendChild(rootPosition);

    scene.appendChild(rootShip);
    const cameraEl = document.querySelector("#camera-rig");
    cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: scene.components['coin-purse'].getUnit()});
    const globeMovementControls = document.querySelector("[globe-movement-controls]");
    if (globeMovementControls) {
        globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
    }
}

function addClientSecret(item) {
    const {
        roomId,
        clientSecret,
    } = JSON.parse(item);

    window.gmRoomId = roomId;

    if (roomId === "demo") {
        return;
    }

    const scene = document.querySelector("a-scene");
    scene.setAttribute("networked-scene", `room: ${roomId}; adapter: ws; debug: false;`);
}

window.didSpawnNpcsFlag = false;
function spawnNpcsNow() {
    if (!window.didSpawnNpcsFlag) {
        window.spawnNpcsFlag = true;
        window.didSpawnNpcsFlag = true;
        const hostSpanEle = document.getElementById("host-span");
        if (hostSpanEle.textContent === "HOST") {
            spawnHouses();
            spawnTrees();
        }
    }
}

if (window.location.href.includes("localhost:3000")) {
    setTimeout(() => {
        spawnNpcsNow();
    }, 10_000);
}

function onConnect() {
    document.body.addEventListener("clientConnected", function (evt) {
        console.log("CLIENT CONNECTED", evt.detail.clientId);
    });
    document.body.addEventListener("clientDisconnected", function (evt) {
        console.log("CLIENT DISCONNECTED", evt.detail.clientId);
    });

    NAF.connection.subscribeToDataChannel('isHost', function (sender, dataType, data, targetId) {
        const hostSpanEle = document.getElementById("host-span");
        hostSpanEle.textContent = "HOST";
        console.log("IS HOST NOW");
        spawnNpcsNow();
    });

    NAF.connection.subscribeToDataChannel('networkedHealth', function (sender, dataType, data, targetId) {
        const {
            networkId,
            hit,
        } = data;
        const entity = NAF.entities.entities[networkId];
        if (entity) {
            entity.emit("hit", hit);
        }
    });

    NAF.connection.subscribeToDataChannel('networkedBuildingHealth', function (sender, dataType, data, targetId) {
        const {
            networkId,
            hit,
        } = data;
        const entity = NAF.entities.entities[networkId];
        if (entity) {
            entity.emit("hit", hit);
        }
    });

    NAF.connection.subscribeToDataChannel('networkedShipHealth', function (sender, dataType, data, targetId) {
        const {
            networkId,
            hit,
        } = data;
        const entity = NAF.entities.entities[networkId];
        if (entity) {
            entity.emit("hit", hit);
        }
    });

    let micEnabled = true;
    const micBtnEle = document.getElementById("mic-btn");

    micBtnEle.addEventListener('click', function () {
        NAF.connection.adapter.enableMicrophone(!micEnabled);
        micEnabled = !micEnabled;
        micBtnEle.textContent = micEnabled ? 'Mute Mic' : 'Unmute Mic';
    });
}
