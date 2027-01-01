AFRAME.registerComponent('respawn', {
    schema: {},
    init: function () {
        this.respawnTick = +new Date() + 10_000;
        this.activeRespawn = false;
        this.respawnTime = 15_000;
    },
    tick: function (t, dt) {
        // respawn 5 seconds after no more ships
        const time = +new Date();
        if (this.respawnTick < time) {
            if (this.activeRespawn) {
                this.respawnTick = time + this.respawnTime;
                this.activeRespawn = false;
                const scene = document.querySelector("a-scene");
                scene.components['coin-purse'].shipCount = 1;
                scene.components['coin-purse'].buyShips();
            } else {
                const ships = this.el.sceneEl.systems['active-unit-marker'].ships;
                if (ships.length === 0 && !!window.shipModelStr) {
                    this.respawnTick = time + this.respawnTime;
                    this.activeRespawn = true;
                }
            }
        }
    },
});

AFRAME.registerComponent('setup-cannons', {
    schema: {
        url: {type: 'string'},
    },
    init: function () {
        const updateMesh = (e) => {
            const meshes = [];
            e.traverse((x) => {
                if (x.isMesh && x.name.includes("Cylinder")) {
                    meshes.push(x);
                }
            });
            let leftCannons;
            let rightCannons;
            if (meshes.length) {
                leftCannons = meshes.filter(x => x.position.z <= 0);
                rightCannons = meshes.filter(x => x.position.z > 0);
            } else {
                e.el.components['instanced-mesh'].originalMesh.traverse((x) => {
                    if (x.isMesh && x.name.includes("Cylinder")) {
                        meshes.push(x);
                    }
                });
                leftCannons = meshes.filter(x => x.position.z <= 0);
                rightCannons = meshes.filter(x => x.position.z > 0);
            }
            leftCannons.forEach(x => {
                const entity = document.createElement("a-entity");
                entity.setAttribute("position", x.position);
                entity.setAttribute("class", "left-cannon");
                this.el.appendChild(entity);

                const positionEntity = document.createElement("a-entity");
                positionEntity.setAttribute("position", new THREE.Vector3(0, 0, 5000).add(x.position));
                positionEntity.setAttribute("class", "left-cannon-position");
                this.el.appendChild(positionEntity);
            });
            rightCannons.forEach(x => {
                const entity = document.createElement("a-entity");
                entity.setAttribute("position", x.position);
                entity.setAttribute("class", "right-cannon");
                this.el.appendChild(entity);

                const positionEntity = document.createElement("a-entity");
                positionEntity.setAttribute("position", new THREE.Vector3(0, 0, -5000).add(x.position));
                positionEntity.setAttribute("class", "right-cannon-position");
                this.el.appendChild(positionEntity);
            });
        };
        const shipMesh = document.querySelector(`#${getBuildingLodHash(this.data.url, 100, "auto")}`); // get ship mesh
        const m = shipMesh.getObject3D("mesh");
        if (m) {
            updateMesh(m);
        } else {
            shipMesh.addEventListener("model-loaded", (e) => {
                updateMesh(e.detail.model);
            });
        }
    }
});

AFRAME.registerComponent('select-cannon-side', {
    schema: {
        selector: {
            type: "string",
            default: ""
        },
    },
    init: function () {
        this.innerDebounce = debounce(this.selectCannonSide.bind(this), 1, true);
        this.innerSelectCannonSide = () => {
            this.innerDebounce.trigger();
        };
        this.el.addEventListener("click", this.innerSelectCannonSide);
        this.lastVisible = false;
    },
    remove: function () {
        this.el.removeEventListener("click", this.innerSelectCannonSide);
    },
    tick: function (t, dt) {
        const scene = document.querySelector("a-scene");
        const unit = scene.components['coin-purse'].getUnit();
        const visible = unit.startsWith("ship");
        this.el.setAttribute("visible", visible);

        let shouldEmit = false;
        if (this.lastVisible !== visible) {
            shouldEmit = true;
            this.lastVisible = visible;
        }
        if (shouldEmit) {
            this.el.emit("object3DUpdated");
        }
    },
    selectCannonSide: function () {
        if (this.data.selector === "none-cannon") {
            const cameraEl = document.querySelector("#camera-rig");
            const scene = this.el.sceneEl;
            const selector = `${scene.components['coin-purse'].getUnit()}`;
            const firstClick = cameraEl.components["look-at-box"].data.mainSelector !== selector;
            if (firstClick) {
                cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: selector});
                const globeMovementControls = document.querySelector("[globe-movement-controls]");
                if (globeMovementControls) {
                    globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
                }
            }
        } else if (this.data.selector === "wizard-tower-build") {
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.removeAttribute("show-hammer");
            buildMenuState.setAttribute("show-build", "");
            buildMenuState.setAttribute("wizard-tower-build", "");
            buildMenuState.removeAttribute("wall-build");
            buildMenuState.removeAttribute("blacksmith-build");
            buildMenuState.removeAttribute("apothecary-build");
            buildMenuState.removeAttribute("lumberjack-shed-build");

        } else if (this.data.selector === "wall-build") {
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.removeAttribute("show-hammer");
            buildMenuState.setAttribute("show-build", "");
            buildMenuState.removeAttribute("wizard-tower-build");
            buildMenuState.setAttribute("wall-build", "");
            buildMenuState.removeAttribute("blacksmith-build");
            buildMenuState.removeAttribute("apothecary-build");
            buildMenuState.removeAttribute("lumberjack-shed-build");

        } else if (this.data.selector === "blacksmith-build") {
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.removeAttribute("show-hammer");
            buildMenuState.setAttribute("show-build", "");
            buildMenuState.removeAttribute("wizard-tower-build");
            buildMenuState.removeAttribute("wall-build");
            buildMenuState.setAttribute("blacksmith-build", "");
            buildMenuState.removeAttribute("apothecary-build");
            buildMenuState.removeAttribute("lumberjack-shed-build");

        } else if (this.data.selector === "apothecary-build") {
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.removeAttribute("show-hammer");
            buildMenuState.setAttribute("show-build", "");
            buildMenuState.removeAttribute("wizard-tower-build");
            buildMenuState.removeAttribute("wall-build");
            buildMenuState.removeAttribute("blacksmith-build");
            buildMenuState.setAttribute("apothecary-build", "");
            buildMenuState.removeAttribute("lumberjack-shed-build");

        } else if (this.data.selector === "lumberjack-shed-build") {
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.removeAttribute("show-hammer");
            buildMenuState.setAttribute("show-build", "");
            buildMenuState.removeAttribute("wizard-tower-build");
            buildMenuState.removeAttribute("wall-build");
            buildMenuState.removeAttribute("blacksmith-build");
            buildMenuState.removeAttribute("apothecary-build");
            buildMenuState.setAttribute("lumberjack-shed-build", "");

        } else if (this.data.selector === "hammer-build") {
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.setAttribute("show-hammer", "");
            buildMenuState.removeAttribute("show-build");
            buildMenuState.removeAttribute("wizard-tower-build");
            buildMenuState.removeAttribute("wall-build");
            buildMenuState.removeAttribute("blacksmith-build");
            buildMenuState.removeAttribute("apothecary-build");
            buildMenuState.removeAttribute("lumberjack-shed-build");

        } else if (this.data.selector === "split-npcs") {
            const scene = document.querySelector("a-scene");
            const activeNpcsId = scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId;
            if (!activeNpcsId) {
                return;
            }

            const ret = NpcGroupDictionary.instance.split(activeNpcsId);
            if (!ret.success) {
                return;
            }

            const groupId = ret.newId;
            scene.setAttribute(`draw-npc-indicator__${groupId}`, "isSpawn: false;");
            this.el.sceneEl.systems['draw-npc-indicator'].setActiveNpcIndicator(scene.components[`draw-npc-indicator__${groupId}`]);
            scene.components[`draw-npc-indicator__${groupId}`].groupId = groupId;

        } else if (this.data.selector === "merge-npcs") {
            window.mergeNpcsNextClick = true;

        } else if (this.data.selector === "cancel-build") {
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.removeAttribute("show-hammer");
            buildMenuState.removeAttribute("show-build");
            buildMenuState.removeAttribute("wizard-tower-build");
            buildMenuState.removeAttribute("wall-build");
            buildMenuState.removeAttribute("blacksmith-build");
            buildMenuState.removeAttribute("apothecary-build");
            buildMenuState.removeAttribute("lumberjack-shed-build");
            const scene = document.querySelector("a-scene");
            if (ghostBuilding) {
                scene.removeChild(ghostBuilding);
                ghostBuilding = null;
            }

        } else if (this.data.selector === "ok-build") {
            if (!ghostBuilding) {
                return;
            }

            ghostBuilding.buildActivate();
            ghostBuilding = null;
            const buildMenuState = document.querySelector("#build-menu-state");
            buildMenuState.removeAttribute("show-hammer");
            buildMenuState.removeAttribute("show-build");
            buildMenuState.removeAttribute("wizard-tower-build");
            buildMenuState.removeAttribute("wall-build");
            buildMenuState.removeAttribute("blacksmith-build");
            buildMenuState.removeAttribute("apothecary-build");
            buildMenuState.removeAttribute("lumberjack-shed-build");

        } else if (this.data.selector === "forward-attack") {
            const selector = `${scene.components['coin-purse'].getUnit()} .wizard-area-of-effect`;
            const el = document.querySelector(selector);
            if (!el) {
                return;
            }
            if (!findParentAttribute(el, "wizard-mana")?.canAttack()) {
                return;
            }
            const firstClick = !el.components['projected-texture__forward-attack'].data.enabled;
            if (firstClick) {
                el.setAttribute("projected-texture__forward-attack", {
                    enabled: true,
                });
            } else {
                el.setAttribute("projected-texture__forward-attack", {
                    enabled: false,
                });
                el.components['obb-attack-zone__forward-attack'].attack();
            }
        } else if (this.data.selector === "area-attack") {
            const selector = `${scene.components['coin-purse'].getUnit()} .wizard-area-of-effect`;
            const el = document.querySelector(selector);
            if (!el) {
                return;
            }
            if (!findParentAttribute(el, "wizard-mana")?.canAttack()) {
                return;
            }
            const firstClick = !el.components['projected-texture__area-attack'].data.enabled;
            if (firstClick) {
                el.setAttribute("projected-texture__area-attack", {
                    enabled: true,
                });
            } else {
                el.setAttribute("projected-texture__area-attack", {
                    enabled: false,
                });
                el.components['obb-attack-zone__area-attack'].attack();
            }
        } else {
            const cameraEl = document.querySelector("#camera-rig");
            const scene = this.el.sceneEl;
            const selector = `${scene.components['coin-purse'].getUnit()} .${this.data.selector}`;
            const firstClick = cameraEl.components["look-at-box"].data.mainSelector !== selector;
            if (firstClick) {
                cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: selector});
                const globeMovementControls = document.querySelector("[globe-movement-controls]");
                if (globeMovementControls) {
                    globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
                }
            } else {
                const ships = document.querySelectorAll(`${scene.components['coin-purse'].getUnit().split(":", 2)[0]}`);
                ships.forEach(s => {
                    s.emit("fire-cannons", this.data.selector);
                });
            }
        }
    },
});

AFRAME.registerComponent('switch-to-land-camera', {
    schema: {
        enabled: {
            type: "boolean",
            default: true,
        },
        key: {
            type: "string",
            default: ""
        },
    },
    init: function () {
        this.onMouseClick = bind(this.onMouseClick, this);
    },

    onMouseClick: function (event) {
        if (!(event?.detail?.type === "gamepadbuttondown" && event?.detail?.index === GamepadButton.FACE_4) &&
            !(event?.type === "keydown" && event?.key === "r"))
        {
            return;
        }

        const scene = this.el.sceneEl;
        const isShip = scene.components['coin-purse'].getUnit().includes("ship");
        if (isShip) {
            const ships = document.querySelectorAll(`${scene.components['coin-purse'].getUnit().split(":", 2)[0]}`);
            ships.forEach(s => {
                s.setAttribute("globe-ship-controls", {enabled: false});
            });

            const cameraEl = document.querySelector("#camera-rig");
            cameraEl.setAttribute("look-at-box", {enabled: false, mainSelector: scene.components['coin-purse'].getUnit()});
            const globeMovementControls = document.querySelector("[globe-movement-controls]");
            if (globeMovementControls) {
                globeMovementControls.setAttribute("globe-movement-controls", {enabled: true})
            }

            scene.components['coin-purse'].setUnit(unitMap.get(scene.components['coin-purse'].activeUnit));
            const checkBox = document.querySelector(`#unit-selection-${scene.components['coin-purse'].activeUnit}`);
            checkBox.click();
        } else {
            const scene = document.querySelector("a-scene");
            scene.components['coin-purse'].setUnit(inverseUnitMap.get(scene.components['coin-purse'].activeUnit));
            const checkBox = document.querySelector(`#unit-selection-${scene.components['coin-purse'].activeUnit}`);
            checkBox.click();

            const cameraEl = document.querySelector("#camera-rig");
            cameraEl.setAttribute("look-at-box", {enabled: true, mainSelector: scene.components['coin-purse'].getUnit()});
            const globeMovementControls = document.querySelector("[globe-movement-controls]");
            if (globeMovementControls) {
                globeMovementControls.setAttribute("globe-movement-controls", {enabled: false})
            }

            const ships = [
                ...scene.querySelectorAll(`.ship-1`),
                ...scene.querySelectorAll(`.ship-2`),
                ...scene.querySelectorAll(`.ship-3`),
            ];
            ships.forEach((ship) => {
                ship.setAttribute("globe-ship-controls", {enabled: true});
            });
        }
    },

    update(oldData) {
        if (this.data.enabled === true && oldData.enabled === false) {
            this.play();
        }
        if (this.data.enabled === false && oldData.enabled === true) {
            this.pause();
        }
    },

    play: function () {
        this.attachKeyEventListeners();
    },

    pause: function () {
        this.removeKeyEventListeners();
    },

    attachKeyEventListeners: function () {
        window.addEventListener(`click`, this.onMouseClick);
    },

    removeKeyEventListeners: function () {
        window.removeEventListener(`click`, this.onMouseClick);
    },
});

AFRAME.registerComponent('fire-cannons', {
    schema: {},
    init: function () {
        this.innerFireCannons = this.fireCannons.bind(this);
        this.el.addEventListener("fire-cannons", this.innerFireCannons);
        this.lastFire = 0;
    },
    remove: function () {
        this.el.removeEventListener("fire-cannons", this.innerFireCannons);
    },
    fireCannons: function (e) {
        // fire every 2 seconds
        const dateValue = +new Date();
        if (this.lastFire < dateValue) {
            this.lastFire = dateValue + 2_000;
            this.el.emit('firing-cannons', e.detail);
        }
    },
});

AFRAME.registerComponent('cannonball-damage', {
    schema: {
        damage: {
            type: 'number',
            default: 10,
        },
    },
});

AFRAME.registerComponent('firing-cannons', {
    schema: {},
    init: function () {
        this.innerFiringCannons = this.firingCannons.bind(this);
        this.el.addEventListener("firing-cannons", this.innerFiringCannons);
    },
    remove: function () {
        this.el.removeEventListener("firing-cannons", this.innerFiringCannons);
    },
    firingCannons: function (e) {
        const selector = `.${e.detail}`;
        let cannons = Array.from(this.el.querySelectorAll(selector));
        if (!cannons.length) {
            cannons = Array.from(this.el.object3D.el.querySelectorAll(selector));
        }
        cannons.forEach(cannon => {
            const worldPosition = cannon.object3D.getWorldPosition(new THREE.Vector3());
            worldPosition.add(worldPosition.clone().normalize().multiplyScalar(1.2));
            const cannonBallOrientation = cannon.object3D.getWorldQuaternion(new THREE.Quaternion());
            const velocity = new THREE.Vector3(0, 0, e.detail.includes("left") ? -300 : 300).applyQuaternion(cannonBallOrientation);

            addCannonBall(worldPosition, velocity, cannon, this.el.components['cannonball-damage'].data.damage);
        });
    },
});

AFRAME.registerComponent("initial-velocity", {
    schema: {
        type: "vec3",
        default: "0 0 0",
    },
    tick: function (t, dt) {
        if (this.el.body) {
            // apply rotation force
            const localToWorld = (v) => {
                const q = this.el.object3D.getWorldQuaternion(new THREE.Quaternion());
                const v2 = new THREE.Vector3().copy(v).applyQuaternion(q);
                return v2;
            }
            const a1 = new CANNON.Vec3(this.data.x, this.data.y, this.data.z);
            const ci = localToWorld(a1).toAmmo();
            this.el.body.applyCentralImpulse(ci);
            Ammo.destroy(ci);
            this.el.removeAttribute("initial-velocity");
        }
    },
});

AFRAME.registerComponent("despawn", {
    schema: {
        type: "number",
        default: 10,
    },
    init: function () {
        this.deleteTime = +new Date() + this.data * 1000;
    },
    tick: function (t, dt) {
        if (+new Date() > this.deleteTime) {
            this.el.parentElement.removeChild(this.el);
        }
    },
});

AFRAME.registerComponent("port-show", {
    schema: {},
    tick: function (t, dt) {
        const scene = document.querySelector("a-scene");
        const activeUnit = scene.components['coin-purse'].activeUnit;
        const ship = scene.querySelector(`.${activeUnit}`);
        if (ship) {
            const position = ship.object3D.getWorldPosition(new THREE.Vector3());
            const ports = Array.from(document.querySelectorAll(".port"));
            const port = ports.find(x => {
                const xPos = x.object3D.getWorldPosition(new THREE.Vector3());
                const distance = xPos.distanceTo(position);
                return distance < 5;
            });
            const visible = !!port;
            this.el.setAttribute("visible", visible);
            if (visible && !this.el.classList.contains("clickable")) {
                this.el.classList.add("clickable");
            }
            if (!visible && this.el.classList.contains("clickable")) {
                this.el.classList.remove("clickable");
            }
        } else {
            const visible = true;
            this.el.setAttribute("visible", visible);
            if (visible && !this.el.classList.contains("clickable")) {
                this.el.classList.add("clickable");
            }
        }
    },
});

AFRAME.registerSystem("cannonball-hit-ready", {
    schema: {},
    init: function () {
        this.cannonBalls = [];
    },
    registerMe: function (el) {
        this.cannonBalls.push(el);
    },
    unregisterMe: function (el) {
        const arr = this.cannonBalls;
        const idx = arr.indexOf(el);
        if (idx >= 0) {
            arr.splice(idx, 1);
        }
    },
    getCannonBallsReady: function () {
        return this.cannonBalls;
    }
});

AFRAME.registerComponent("cannonball-hit-ready", {
    schema: {
        damage: {
            type: 'number',
            default: 10,
        },
    },
    init: function () {
        this.system = this.el.sceneEl.systems["cannonball-hit-ready"];
        this.system.registerMe(this.el);
        this.initBody = false;
    },
    tick: function () {
        if (this.el.body && !this.initBody) {
            this.el.body.setCcdMotionThreshold(0.25);
            this.el.body.setCcdSweptSphereRadius(0.25);
            this.initBody = true;
        }
    },
    remove: function () {
        this.system.unregisterMe(this.el);
    },
});

AFRAME.registerComponent("cannonball-collider", {
    schema: {},
    init: function () {
        this.innerCollision = this.collision.bind(this);
        this.cannonballHits = new Map();
    },
    tick: function (t, dt) {
        const shipPosition = this.el.object3D.getWorldPosition(new THREE.Vector3());
        const cannonballs = this.el.sceneEl.systems["cannonball-hit-ready"].getCannonBallsReady();
        cannonballs.filter(x => {
            return x.components['npc-faction'].data !== this.el.components['npc-faction'].data;
        }).forEach((cannonball) => {
            const cannonballPosition = cannonball.object3D.getWorldPosition(new THREE.Vector3());
            const distance = shipPosition.distanceTo(cannonballPosition);
            if (distance < 1.5 && !this.cannonballHits.has(cannonball)) {
                this.cannonballHits.set(cannonball, distance);
            }
            if (this.cannonballHits.has(cannonball)) {
                const oldDistance = this.cannonballHits.get(cannonball);
                if (oldDistance >= distance) {
                    // entering closer to sphere
                    this.cannonballHits.set(cannonball, distance);
                } else {
                    // leaving sphere, now hit
                    this.innerCollision(cannonball);
                    this.cannonballHits.delete(cannonball);
                    cannonball.removeAttribute("cannonball-hit-ready");
                    cannonball.removeAttribute("cannonball-collider-ground");
                    cannonball.removeAttribute("cannonball-collider-water");
                }
            }
        });
    },
    collision: function (el) {
        this.el.emit("hit", el.components['cannonball-hit-ready'].data.damage);
        addCannonballHit(el);
    },
});

AFRAME.registerComponent("cannonball-collider-ground", {
    init: function () {
        this.eventHandler = (e) => {
            if (e.detail.targetEl.body.el.components["go-on-land"]) {
                addCannonballThump(this.el);
                this.el.removeAttribute("cannonball-collider-water");
            }
        };
        this.el.addEventListener("collidestart", this.eventHandler);
    },
    remove: function () {
        this.el?.removeEventListener("collidestart", this.eventHandler);
    }
});

AFRAME.registerComponent("cannonball-collider-water", {
    init: function () {
        this.emitSound = false;
        this.startTime = +new Date();
    },
    tick: function (t, dt) {
        const time = +new Date();
        if (time < this.startTime + 500) {
            return;
        }
        if (this.emitSound) {
            return;
        }

        const center = new THREE.Vector3(0, 0, 0);
        const worldPosition = this.el.object3D.getWorldPosition(new THREE.Vector3());
        if (center.distanceTo(worldPosition) < PLANET_SIZE - 0.2) {
            addCannonballSplash(this.el);
            this.emitSound = true;
        }
    }
});
