AFRAME.registerSystem('active-unit-marker', {
    schema: {},
    init: function () {
        this.ships = [];
        this.wizards = [];
        this.knights = [];
        this.lumberjacks = [];
    },
    registerMe: function (el) {
        if (el.className.includes("ship")) {
            this.ships.push(el);
        } else if (el.className.includes("wizard")) {
            this.wizards.push(el);
        } else if (el.className.includes("knight")) {
            this.knights.push(el);
        } else if (el.className.includes("lumberjack")) {
            this.lumberjacks.push(el);
        }
    },
    unregisterMe: function (el) {
        if (el.className.includes("ship")) {
            const arr = this.ships;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        } else if (el.className.includes("wizard")) {
            const arr = this.wizards;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        } else if (el.className.includes("knight")) {
            const arr = this.knights;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        } else if (el.className.includes("lumberjack")) {
            const arr = this.lumberjacks;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
    },
});

AFRAME.registerComponent("active-unit-marker", {
    schema: {},
    init: function () {
        this.system = this.el.sceneEl.systems['active-unit-marker'];
        this.system.registerMe(this.el);
    },
    remove: function () {
        this.system.unregisterMe(this.el);
    },
});

AFRAME.registerComponent('coin-purse', {
    schema: {},
    init: function () {
        this.activeUnit = 'ship-1';
        this.goldCoins = 30;
        this.shipCount = 0;
        this.raiderCount = 0;
        this.raiderAmount = new Map([
            ['raider-1', 10],
            ['raider-2', 0],
            ['raider-3', 0],
        ]);
        this.updateUi();
    },
    updateUi: function () {
        const goldAmount = document.querySelector("#gold-amount");
        const shipAmount = document.querySelector("#ship-amount");
        const raiderAmount = document.querySelector("#raider-amount");
        goldAmount.innerText = this.goldCoins;
        shipAmount.innerText = this.shipCount;
        raiderAmount.innerText = this.raiderCount;
    },
    addGoldCoins: function (goldCoins) {
        this.goldCoins += goldCoins;
        this.updateUi();
    },
    addShip: function () {
        const ships = Array.from(scene.querySelectorAll(`.${scene.components['coin-purse'].activeUnit}`));
        const existingShips = ships.length;
        if (this.goldCoins >= 30 && this.shipCount + existingShips < 5) {
            this.shipCount += 1;
            this.goldCoins -= 30;
            this.updateUi();
        }
    },
    removeShip: function () {
        if (this.shipCount > 0) {
            this.shipCount -= 1;
            this.goldCoins += 30;
            this.updateUi();
        }
    },
    getRaiderAmount: function () {
        return this.raiderAmount.get(unitMap.get(this.activeUnit));
    },
    setRaiderAmount: function (amount) {
        this.raiderAmount.set(unitMap.get(this.activeUnit), amount);
    },
    addRaider: function () {
        if (this.goldCoins >= 30 && this.raiderCount + this.getRaiderAmount() < 50) {
            this.raiderCount += 10;
            this.goldCoins -= 30;
            this.updateUi();
        }
    },
    removeRaider: function () {
        if (this.raiderCount > 0) {
            this.raiderCount -= 10;
            this.goldCoins += 30;
            this.updateUi();
        }
    },
    setUnit: function(u) {
        this.activeUnit = u;
    },
    getUnit: function () {
        const scene = this.el.sceneEl;
        const npcIndicatorId = scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "";
        const postfix = this.activeUnit.startsWith("ship") ? ":first-of-type" : `-wizard`;
        const dd = `${npcIndicatorId ? "." : ""}${npcIndicatorId}.${this.activeUnit}${postfix}`;
        if (dd.startsWith("..")) {
            return dd.replace("..", ".");
        }
        return dd;
    },
    buyShips: function () {
        const numShips = this.shipCount;
        this.shipCount = 0;
        const numRaiders = this.raiderCount;
        this.raiderCount = 0;
        this.updateUi();

        const ships = Array.from(document.querySelectorAll(this.activeUnit));
        const point = ships.reduce((acc, x) => acc.add(x.object3D.position), new THREE.Vector3());
        if (point.length() === 0) {
            point.copy(window.shipSpawnPoint);
        } else {
            point.divideScalar(ships.length);
        }

        for (let i = 0; i < numShips; i++) {
            addShip(JSON.stringify({data: window.shipModelStr, point: [point.x, point.y, point.z]}));
        }

        const initialRaiderAmount = this.getRaiderAmount();
        this.setRaiderAmount(initialRaiderAmount + numRaiders);
    }
});

function openStoreMenu() {
    const menu1 = document.querySelector("#over-world-menu");
    const menu2 = document.querySelector("#store-menu");
    menu1.style.visibility = "collapse";
    menu1.style.display = "none";
    menu2.style.visibility = "visible";
    menu2.style.display = "inline-block";
}

function closeStoreMenu() {
    const menu1 = document.querySelector("#over-world-menu");
    const menu2 = document.querySelector("#store-menu");
    menu1.style.visibility = "visible";
    menu1.style.display = "inline-block";
    menu2.style.visibility = "collapse";
    menu2.style.display = "none";
}

function decrementShipAmount() {
    const scene = document.querySelector("a-scene");
    scene.components['coin-purse'].removeShip();
}

function incrementShipAmount() {
    const scene = document.querySelector("a-scene");
    scene.components['coin-purse'].addShip();
}

function decrementRaiderAmount() {
    const scene = document.querySelector("a-scene");
    scene.components['coin-purse'].removeRaider();
}

function incrementRaiderAmount() {
    const scene = document.querySelector("a-scene");
    scene.components['coin-purse'].addRaider();
}

function handleCheckbox(t) {
    const scene = document.querySelector("a-scene");
    scene.components['coin-purse'].setUnit(t.value);

    setTimeout(() => {
        const scene = document.querySelector("a-scene");
        const cameraEl = document.querySelector("#camera-rig");
        const ships = Array.from(scene.querySelectorAll(`.${scene.components['coin-purse'].activeUnit}`));
        const existingShips = ships.length;
        if (existingShips) {
            cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: scene.components['coin-purse'].getUnit()});
            const globeMovementControls = document.querySelector("[globe-movement-controls]");
            if (globeMovementControls) {
                globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
            }
        }
    }, 0);
}

function buyShips() {
    const scene = document.querySelector("a-scene");
    scene.components['coin-purse'].buyShips();
}

AFRAME.registerSystem('npc-finder', {
    schema: {},
    init: function () {
        this.islandNpcList = new Map();
        this.npcs = [];
        this.findNpc = this.findNpc.bind(this);
    },
    registerMe: function (el) {
        const pos = el.object3D.position;
        if (pos.length() === 0) {
            setTimeout(this.registerMe.bind(this, el), 100);
            return;
        }

        if (this.el.sceneEl.systems['globe-nav'].navMesh) {
            const group = this.el.sceneEl.systems['globe-nav'].getGroup(pos);
            if (this.islandNpcList.has(group)) {
                this.islandNpcList.get(group).push(el);
            } else {
                this.islandNpcList.set(group, [el]);
            }
            this.npcs.push(el);
        } else {
            setTimeout(this.registerMe.bind(this, el), 100);
        }
    },
    unregisterMe: function (el) {
        const group = this.el.sceneEl.systems['globe-nav'].getGroup(el.object3D.position);
        if (this.islandNpcList.has(group)) {
            const arr = this.islandNpcList.get(group);
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
        {
            const arr = this.npcs;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
    },
    findNpc: function (checkingNpc) {
        const factionName = checkingNpc.components['npc-faction'].data;
        const isLumberjack = checkingNpc.components['npc-finder'].data.lumberjack;
        const position = new THREE.Vector3().copy(checkingNpc.object3D.position);
        const radius = 20;
        const group = this.el.sceneEl.systems['globe-nav'].getGroup(position);
        if (this.islandNpcList.has(group)) {
            const list = this.islandNpcList.get(group);
            const els = list.filter(x => {
                const pos = x.object3D.position;
                const dist = position.distanceTo(pos);
                return dist <= radius;
            });
            let filterFunc = x => x && x.components['npc-faction'].data !== "nature" && x.components['npc-faction'].data !== factionName;
            if (isLumberjack) {
                filterFunc = x => x && x.components['npc-faction'].data === "nature";
            }
            const filtered = els.filter(filterFunc);
            return filtered.sort((a, b) => {
                const distA = new THREE.Vector3().copy(a.object3D.position).distanceTo(position);
                const distB = new THREE.Vector3().copy(b.object3D.position).distanceTo(position);
                return distA - distB;
            });
        }
        return [];
    },
});

AFRAME.registerComponent('npc-finder', {
    schema: {
        active: {type: 'boolean', default: false},
        lumberjack: {type: 'boolean', default: false},
    },
    init: function () {
        this.system = this.el.sceneEl.systems['npc-finder'];
        this.system.registerMe(this.el);
        this.tickCounter = 0;
        this.findTickCount = 2;
        this.innerHandleNavigationGroupChange = this.navigationGroupChange.bind(this);
        this.innerHandleNavigationGroupChanged = this.navigationGroupChanged.bind(this);
        this.el.addEventListener("navigation-group-change", this.innerHandleNavigationGroupChange);
        this.el.addEventListener("navigation-group-changed", this.innerHandleNavigationGroupChanged);
    },
    tick: function (t, dt) {
        if (!this.data.active) {
            return;
        }

        if (this.tickCounter < this.findTickCount) {
            this.tickCounter += dt / 1000;
            return;
        }
        this.tickCounter = 0;

        const els = this.system.findNpc(this.el);
        this.el.emit('npc-attack', els);
    },
    remove: function () {
        this.system.unregisterMe(this.el);
        this.tickCounter = null;
        this.findTickCount = null;
        this.el.removeEventListener("navigation-group-change", this.innerHandleNavigationGroupChange);
        this.el.removeEventListener("navigation-group-changed", this.innerHandleNavigationGroupChanged);
    },
    navigationGroupChange: function () {
        this.system.unregisterMe(this.el);
    },
    navigationGroupChanged: function () {
        this.system.registerMe(this.el);
    },
});

AFRAME.registerSystem('pirate-finder', {
    schema: {},
    init: function () {
        this.seaNpcList = new Map();
        this.npcs = [];
        this.findNpc = this.findNpc.bind(this);
    },
    registerMe: function (el) {
        const pos = el.object3D.position;
        if (pos.length() === 0) {
            setTimeout(this.registerMe.bind(this, el), 1000);
            return;
        }

        if (this.el.sceneEl.systems['globe-ocean-nav'].navMesh) {
            const group = this.el.sceneEl.systems['globe-ocean-nav'].getGroup(pos);
            if (this.seaNpcList.has(group)) {
                this.seaNpcList.get(group).push(el);
            } else {
                this.seaNpcList.set(group, [el]);
            }
            this.npcs.push(el);
        } else {
            setTimeout(this.registerMe.bind(this, el), 100);
        }
    },
    unregisterMe: function (el) {
        const group = this.el.sceneEl.systems['globe-ocean-nav'].getGroup(el.object3D.position);
        if (this.seaNpcList.has(group)) {
            const arr = this.seaNpcList.get(group);
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
        {
            const arr = this.npcs;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
    },
    findNpc: function (checkingNpc) {
        const factionName = checkingNpc.components['npc-faction'].data;
        const position = new THREE.Vector3().copy(checkingNpc.object3D.position);
        const radius = 20;
        const group = this.el.sceneEl.systems['globe-ocean-nav'].getGroup(position);
        if (this.seaNpcList.has(group)) {
            const list = this.seaNpcList.get(group);
            const els = list.filter(x => {
                const pos = x.object3D.position;
                const dist = position.distanceTo(pos);
                return dist <= radius;
            });
            const filtered = els.filter(x => x && x.components['npc-faction'].data !== factionName);
            return filtered.sort((a, b) => {
                const distA = new THREE.Vector3().copy(a.object3D.position).distanceTo(position);
                const distB = new THREE.Vector3().copy(b.object3D.position).distanceTo(position);
                return distA - distB;
            })
        }
        return [];
    },
});

AFRAME.registerComponent('pirate-finder', {
    schema: {
        active: {type: 'boolean', default: false},
    },
    init: function () {
        this.system = this.el.sceneEl.systems['pirate-finder'];
        this.system.registerMe(this.el);
        this.tickCounter = Math.random() * 10;
        this.tickFindCount = 10;
        this.innerHandleNavigationGroupChange = this.navigationGroupChange.bind(this);
        this.innerHandleNavigationGroupChanged = this.navigationGroupChanged.bind(this);
    },
    tick: function (t, dt) {
        if (!this.data.active) {
            return;
        }

        if (this.tickCounter < this.tickFindCount) {
            this.tickCounter += dt / 1000;
            return;
        }
        this.tickCounter = 0;

        const els = this.system.findNpc(this.el);
        this.el.emit('pirate-attack', els);
    },
    remove: function () {
        this.system.unregisterMe(this.el);
        this.tickCounter = null;
        this.findTickCount = null;
        this.el.removeEventListener("navigation-group-change", this.innerHandleNavigationGroupChange);
        this.el.removeEventListener("navigation-group-changed", this.innerHandleNavigationGroupChanged);
    },
    navigationGroupChange: function () {
        this.system.unregisterMe(this.el);
    },
    navigationGroupChanged: function () {
        this.system.registerMe(this.el);
    },
});

AFRAME.registerComponent('play-all-animations', {
    schema: {},
    init: function () {
        this.el.setAttribute("animation-mixer", {timeScale: 1});
    },
});

AFRAME.registerComponent('ui-clicked', {
    schema: {
        rayOrigin: {
            default: 'mouse',
            oneOf: ['mouse', 'entity', 'xrselect'],
        },
        debug: {
            type: 'boolean',
            default: false,
        },
    },
    init: function () {
        this.eventDetail = {};
        this.intersectedEventDetail = {cursorEl: this.el};

        this.onMouseMove = this.onMouseMove.bind(this);
        this.onCursorDown = this.onCursorDown.bind(this);

        this.intersections = [];
        this.raycaster = new THREE.Raycaster();

        // Debounce.
        this.updateCanvasBounds = debounce(() => {
            this.canvasBounds = this.el.sceneEl.canvas.getBoundingClientRect();
        }, 500);

        this.el.addEventListener("model-loaded", buildBoundsTree);
    },
    remove: function () {
        this.el.removeEventListener("model-loaded", buildBoundsTree);
    },
    play: function () {
        this.canvasBounds = this.el.sceneEl.canvas.getBoundingClientRect()
        this.el.sceneEl.addEventListener('rendererresize', this.updateCanvasBounds);
        window.addEventListener('resize', this.updateCanvasBounds);
        window.addEventListener('scroll', this.updateCanvasBounds);

        this.el.sceneEl.canvas.addEventListener('touchstart', this.onMouseMove);
        this.el.sceneEl.canvas.addEventListener('touchmove', this.onMouseMove);
        this.el.sceneEl.canvas.addEventListener('mousemove', this.onMouseMove);
        this.el.sceneEl.canvas.addEventListener('click', this.onCursorDown);
    },
    pause: function () {
        this.el.sceneEl.removeEventListener('rendererresize', this.updateCanvasBounds);
        window.removeEventListener('resize', this.updateCanvasBounds);
        window.removeEventListener('scroll', this.updateCanvasBounds);

        this.el.sceneEl.canvas.removeEventListener('touchstart', this.onMouseMove);
        this.el.sceneEl.canvas.removeEventListener('touchmove', this.onMouseMove);
        this.el.sceneEl.canvas.removeEventListener('mousemove', this.onMouseMove);
        this.el.sceneEl.canvas.removeEventListener('click', this.onCursorDown);
    },
    onMouseMove: function (evt) {
        const direction = new THREE.Vector3();
        const mouse = new THREE.Vector2();
        const origin = new THREE.Vector3();
        const rayCasterConfig = {origin: origin, direction: direction};
        const self = this;
        let bounds = self.canvasBounds;
        let camera = self.el.sceneEl.camera;
        let cameraElParent;
        let left;
        let point;
        let top;

        let frame;
        let inputSource;
        let referenceSpace;
        let pose;
        let transform;

        camera.parent.updateMatrixWorld();

        // Calculate mouse position based on the canvas element
        if (evt.type === 'touchmove' || evt.type === 'touchstart') {
            // Track the first touch for simplicity.
            point = evt.touches.item(0);
        } else {
            point = evt;
        }

        if (!bounds) {
            return;
        }

        left = point.clientX - bounds.left;
        top = point.clientY - bounds.top;
        mouse.x = (left / bounds.width) * 2 - 1;
        mouse.y = -(top / bounds.height) * 2 + 1;

        if (this.data.rayOrigin === 'xrselect' && (evt.type === 'selectstart' || evt.type === 'fakeselectevent')) {
            frame = evt.frame;
            inputSource = evt.inputSource;
            referenceSpace = self.el.sceneEl.renderer.xr.getReferenceSpace();
            pose = frame.getPose(inputSource.targetRaySpace, referenceSpace);
            if (pose) {
                transform = pose.transform;
                direction.set(0, 0, -1);
                direction.applyQuaternion(transform.orientation);
                origin.copy(transform.position);

                // Transform XRPose into world space
                cameraElParent = camera.el.object3D.parent;
                cameraElParent.localToWorld(origin);
                direction.transformDirection(cameraElParent.matrixWorld);
            }
        } else if (evt.type === 'fakeselectout') {
            direction.set(0, 1, 0);
            origin.set(0, 9999, 0);
        } else if (camera && camera.isPerspectiveCamera) {
            origin.setFromMatrixPosition(camera.matrixWorld);
            direction.set(mouse.x, mouse.y, 0.5).unproject(camera).sub(origin).normalize();
        } else if (camera && camera.isOrthographicCamera) {
            origin.set(mouse.x, mouse.y, (camera.near + camera.far) / (camera.near - camera.far)).unproject(camera); // set origin in plane of camera
            direction.set(0, 0, -1).transformDirection(camera.matrixWorld);
        } else {
            console.error('AFRAME.Raycaster: Unsupported camera type: ' + camera.type);
        }

        //this.el.setAttribute('raycaster', rayCasterConfig);
        self.raycaster.ray.origin.copy(rayCasterConfig.origin);
        self.raycaster.ray.direction.copy(rayCasterConfig.direction);
        if (evt.type === 'touchmove') { evt.preventDefault(); }
    },

    /**
     * Trigger mousedown and keep track of the mousedowned entity.
     */
    onCursorDown: function (evt) {
        if (!this.el.object3D.visible) {
            return;
        }

        this.isCursorDown = true;
        // Raycast again for touch.
        if (this.data.rayOrigin === 'mouse' && (evt.type === 'touchstart' || evt.type === 'click')) {
            this.onMouseMove(evt);
            this.intersections.length = 0;

            const meshes = [];
            this.el.object3D.traverse((node) => {
                if (node.isMesh) {
                    meshes.push(node);
                }
            });

            this.raycaster.intersectObjects(meshes, true, this.intersections);
            this.intersectedEl = this.intersections[0] || null;
            evt.preventDefault();
        }

        if (this.data.rayOrigin === 'xrselect' && evt.type === 'selectstart') {
            this.activeXRInput = evt.inputSource;
            this.onMouseMove(evt);
            this.raycaster.checkIntersections();

            // if something was tapped on don't do ar-hit-test things
            if (
                this.raycaster.intersectedEls.length &&
                this.el.sceneEl.components['ar-hit-test'] !== undefined &&
                this.el.sceneEl.getAttribute('ar-hit-test').enabled
            ) {
                // Cancel the ar-hit-test behaviours and disable the ar-hit-test
                this.el.sceneEl.setAttribute('ar-hit-test', 'enabled', false);
                this.reenableARHitTest = true;
            }
        }

        if (this.data.debug) {
            console.log("INTERSECTED", !!this.intersectedEl);
        }

        this.cursorDownEl = this.intersectedEl;
        this.twoWayEmit('click', evt);
    },

    /**
     * Helper to emit on both the cursor and the intersected entity (if exists).
     */
    twoWayEmit: function (evtName, originalEvent) {
        var el = this.el;
        var intersectedEl = this.intersectedEl;
        var intersection;

        function addOriginalEvent (detail, evt) {
            if (originalEvent instanceof MouseEvent) {
                detail.mouseEvent = originalEvent;
            } else if (typeof TouchEvent !== 'undefined' &&
                originalEvent instanceof TouchEvent) {
                detail.touchEvent = originalEvent;
            } else if (typeof GamepadButtonEvent !== 'undefined' &&
                originalEvent instanceof GamepadButtonEvent) {
                detail.gamepadEvent = originalEvent;
            }
        }

        intersection = this.intersections[0] || null;
        this.eventDetail.intersectedEl = intersectedEl;
        this.eventDetail.intersection = intersection;
        addOriginalEvent(this.eventDetail, originalEvent?.detail ?? originalEvent);
        // el.emit(evtName, this.eventDetail);

        if (!intersectedEl) { return; }

        this.intersectedEventDetail.intersection = intersection;
        addOriginalEvent(this.intersectedEventDetail, originalEvent?.detail ?? originalEvent);
        ClickManager.addToQueue(() => {
                intersectedEl.object.el.emit(evtName, this.intersectedEventDetail);
            }, "ui-clicked"
        );
    }
});

AFRAME.components.cursor.Component.prototype.twoWayEmit = function (evtName, originalEvent) {
    var el = this.el;
    var intersectedEl = this.intersectedEl;
    var intersection;

    function addOriginalEvent (detail, evt) {
        if (originalEvent instanceof MouseEvent) {
            detail.mouseEvent = originalEvent;
        } else if (typeof TouchEvent !== 'undefined' &&
            originalEvent instanceof TouchEvent) {
            detail.touchEvent = originalEvent;
        } else if (typeof GamepadButtonEvent !== 'undefined' &&
            (originalEvent?.detail?.detail ?? originalEvent?.detail ?? originalEvent) instanceof GamepadButtonEvent) {
            detail.gamepadEvent = originalEvent?.detail?.detail ?? originalEvent?.detail ?? originalEvent;
        }
    }

    intersection = this.el.components.raycaster.getIntersection(intersectedEl);
    this.eventDetail.intersectedEl = intersectedEl;
    this.eventDetail.intersection = intersection;
    addOriginalEvent(this.eventDetail, originalEvent);
    el.emit(evtName, this.eventDetail);

    if (!intersectedEl) { return; }

    this.intersectedEventDetail.intersection = intersection;
    addOriginalEvent(this.intersectedEventDetail, originalEvent);
    intersectedEl.emit(evtName, this.intersectedEventDetail);
}

const clickQueue = [];
const ClickManager = {
    addToQueue: function (fn, type) {
        clickQueue.push({
            fn,
            type,
            tick: 3,
        });
    },
    iterateQueue: function () {
        const uiClick = clickQueue.find(x => x.type === "ui-clicked");
        const readyClick = clickQueue.find(x => x.tick <= 0);
        const readyClickIndex = clickQueue.findIndex(x => x.tick <= 0);

        if (uiClick) {
            uiClick.fn();
            clickQueue.length = 0;
            return;
        }
        if (readyClick) {
            readyClick.fn();
            clickQueue.splice(readyClickIndex, 1);
            return;
        }

        clickQueue.forEach(x => x.tick -= 1);
    },
};

AFRAME.registerComponent("click-manager", {
    schema: {},
    tick: function() {
        ClickManager.iterateQueue();
    },
});

AFRAME.registerComponent("health-bar", {
    schema: {},
    tick: function() {
        const scene = this.el.sceneEl;
        const shipEls = [
            ...(NpcGroupDictionary.instance.data.get(scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "")?.wizards ?? []),
            ...scene.systems['active-unit-marker'].ships,
        ];
        const ship = shipEls.slice(0, 1)[0];

        const meshes = [];
        this.el.object3D.traverse((node) => {
            if (node.isMesh) {
                meshes.push(node);
            }
        });
        const mesh = meshes[0];

        if (mesh) {
            if (ship) {
                const healthComponent = ship.components['ship-health'] || ship.components['health'];
                const maxHealth = healthComponent.maxHealth;
                const health = healthComponent.data.health;
                mesh.morphTargetInfluences[0] = health / maxHealth;
            } else {
                mesh.morphTargetInfluences[0] = 0;
            }
        }
    },
});

AFRAME.registerComponent("mana-bar", {
    schema: {},
    tick: function() {
        const scene = this.el.sceneEl;
        const shipEls = [
            ...(NpcGroupDictionary.instance.data.get(scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "")?.wizards ?? []),
        ];
        const ship = shipEls.slice(0, 1)[0];

        const meshes = [];
        this.el.object3D.traverse((node) => {
            if (node.isMesh) {
                meshes.push(node);
            }
        });
        const mesh = meshes[0];

        if (mesh) {
            if (ship) {
                const healthComponent = ship.components['wizard-mana'];
                const endTime = healthComponent.endTime;
                const startTime = healthComponent.startTime;
                const time = +new Date();
                mesh.morphTargetInfluences[0] = Math.min((time - startTime) / (endTime - startTime), 1);
            } else {
                mesh.morphTargetInfluences[0] = 0;
            }
        }
    },
});
