AFRAME.registerComponent('draw-ship-indicator', {
    schema: {},
    currentIndicator: null,
    dataEntity: null,
    init: function () {
        this.currentIndicator = null;
        this.dataEntity = null;
        this.setNpcIndicator = (e) => {
            const destination1 = e.detail?.point;
            const immediate = e.detail?.immediate;
            if (!this.currentIndicator) {
                this.createIndicator(destination1);
            }
            this.updateIndicator(destination1);

            if (immediate) {
                const cameraEl = document.querySelector("#camera-rig");
                const scene = this.el.sceneEl;
                cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: scene.components['coin-purse'].getUnit()});
                const globeMovementControls = document.querySelector("[globe-movement-controls]");
                if (globeMovementControls) {
                    globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
                }
                const shipEls = document.querySelectorAll(`.${scene.components['coin-purse'].activeUnit}`);
                shipEls.forEach(shipEl => {
                    const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), destination1.clone().negate());
                    const m = findParentScene(shipEl)?.systems['globe-ocean-nav'].getNavMesh();
                    if (!m) {
                        return;
                    }
                    const intersections = raycaster.intersectObject(m);
                    if (intersections[0]) {
                        const destination2 = intersections[0].point.clone();
                        shipEl.setAttribute("globe-ocean-nav-agent", `active: true; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
                    }
                });
            } else {
                const cameraEl = document.querySelector("#camera-rig");
                const scene = this.el.sceneEl;
                cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: scene.components['coin-purse'].getUnit()});
                const globeMovementControls = document.querySelector("[globe-movement-controls]");
                if (globeMovementControls) {
                    globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
                }
                setTimeout(() => {
                    const shipEls = document.querySelectorAll(`.${scene.components['coin-purse'].activeUnit}`);
                    shipEls.forEach(shipEl => {
                        const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), destination1.clone().negate());
                        const m = findParentScene(shipEl)?.systems['globe-ocean-nav'].getNavMesh();
                        if (!m) {
                            return;
                        }
                        const intersections = raycaster.intersectObject(m);
                        if (intersections[0]) {
                            const destination2 = intersections[0].point.clone();
                            shipEl.setAttribute("globe-ocean-nav-agent", `active: false; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
                        }
                    });
                }, 500);
                setTimeout(() => {
                    const shipEls = document.querySelectorAll(`.${scene.components['coin-purse'].activeUnit}`);
                    shipEls.forEach(shipEl => {
                        const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), destination1.clone().negate());
                        const m = findParentScene(shipEl)?.systems['globe-ocean-nav'].getNavMesh();
                        if (!m) {
                            return;
                        }
                        const intersections = raycaster.intersectObject(m);
                        if (intersections[0]) {
                            const destination2 = intersections[0].point.clone();
                            shipEl.setAttribute("globe-ocean-nav-agent", `active: true; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
                        }
                    });
                }, 1000);
            }
        };
        this.clearNpcIndicator = () => {
            this.removeIndicator();

            const shipEls = document.querySelectorAll(`.${scene.components['coin-purse'].activeUnit}`);
            shipEls.forEach(shipEl => {
                const destination1 = shipEl.object3D.position.clone();
                const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), destination1.clone().negate());
                const m = findParentScene(shipEl)?.systems['globe-ocean-nav'].getNavMesh();
                if (!m) {
                    return;
                }
                const intersections = raycaster.intersectObject(m);
                if (intersections[0]) {
                    const destination2 = intersections[0].point.clone();
                    shipEl.setAttribute("globe-ocean-nav-agent", `active: false; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
                }
            });
        };
        this.el.addEventListener('set-ship-indicator', this.setNpcIndicator);
        this.el.addEventListener('clear-ship-indicator', this.clearNpcIndicator);
    },
    remove: function () {
        this.el.removeEventListener('set-ship-indicator', this.setNpcIndicator);
        this.el.removeEventListener('clear-ship-indicator', this.clearNpcIndicator);
        if (this.currentIndicator) {
            this.removeIndicator();
        }
    },
    createIndicator: function (p) {
        const str = characterModels.get("SHIP_DESTINATION");
        if (str) {
            const scene = document.querySelector("a-scene");
            const entity = document.createElement("a-entity");
            const data = document.createElement("a-entity");
            data.setAttribute("gltf-model", str);
            data.setAttribute("rotation", "90 0 0");
            data.addEventListener("model-loaded", buildBoundsTree);
            entity.appendChild(data);
            entity.object3D.position.copy(p.clone().normalize().setLength(p.clone().length() + 1));
            entity.object3D.up = p.clone().normalize();
            this.currentIndicator = entity;
            this.dataEntity = data;
            scene.appendChild(entity);
        }
    },
    updateIndicator: function (p) {
        if (this.currentIndicator) {
            const cameraEl = document.querySelector("#camera-rig");
            let cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());

            const entity = this.currentIndicator;
            if (!entity) { return; }
            entity.object3D.position.copy(p.clone().normalize().setLength(p.clone().length() + 1));
            entity.object3D.up = p.clone().normalize();
            entity.object3D.lookAt(cameraPos);
        }
    },
    removeIndicator: function () {
        if (this.currentIndicator) {
            const entity = this.currentIndicator;
            if (!entity) { return; }
            entity.parentElement.removeChild(this.currentIndicator);
            this.currentIndicator = null;
            this.dataEntity = null;
        }
    },
    tick: function (t, dt) {
        if (this.currentIndicator) {
            const cameraEl = document.querySelector("#camera-rig");
            let cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());

            const entity = this.currentIndicator;
            if (!entity) { return; }
            entity.object3D.lookAt(cameraPos);
        }
        if (this.dataEntity) {
            this.dataEntity.object3D.rotation.set(0, Math.PI / 2, 0, 'YXZ');
            this.dataEntity.object3D.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.PI * t / 1000) % (Math.PI * 2)));
        }
    }
});

class NpcGroupDictionary {
    static {
        NpcGroupDictionary.instance = new NpcGroupDictionary();
    }
    constructor() {
        this.data = new Map();
    }
    generateNewId() {
        return 'npc-group-' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }
    removeNpc(npc) {
        const removeKeys = [];
        Array.from(this.data.entries()).forEach(([key, value]) => {
            const {
                knights,
                wizards,
                lumberjacks,
            } = value;
            {
                const idx = knights.indexOf(npc);
                if (idx >= 0) {
                    knights.splice(idx, 1);
                }
            }
            {
                const idx = wizards.indexOf(npc);
                if (idx >= 0) {
                    wizards.splice(idx, 1);
                }
            }
            {
                const idx = lumberjacks.indexOf(npc);
                if (idx >= 0) {
                    lumberjacks.splice(idx, 1);
                }
            }

            if (knights === 0 && wizards === 0 && lumberjacks === 0) {
                removeKeys.push(key);
            }
        });

        for (const key of removeKeys) {
            this.data.delete(key);
        }
    }
    addNpc(id, npc) {
        if (npc.classList.contains("knight")) {
            npc.classList.add(id);
            this.data.get(id).knights.push(npc);
        }
        if (npc.classList.contains("lumberjacks")) {
            npc.classList.add(id);
            this.data.get(id).lumberjacks.push(npc);
        }
        if (npc.classList.contains("wizard")) {
            npc.classList.add(id);
            const positionEl = npc.querySelector(`.${scene.components['coin-purse'].activeUnit}-wizard-position`);
            positionEl.classList.add(id);
            this.data.get(id).wizards.push(npc);
        }
    }
    addDefaultGroup() {
        const scene = document.querySelector("a-scene");
        const raiderAmount = scene.components['coin-purse'].getRaiderAmount();
        const npcs = [addWizardNpc(), ...new Array(raiderAmount).fill(0).map(() => addNpc())];
        const id = this.addNpcMarkerData({
            wizards: [],
            knights: [],
            lumberjacks: [],
        });
        npcs.forEach(n => this.addNpc(id, n));
        return id;
    }
    addNpcMarkerData(npcs) {
        const {
            knights,
            wizards,
            lumberjacks,
        } = npcs;
        const id = this.generateNewId();
        this.data.set(id, {
            knights,
            wizards,
            lumberjacks,
        });
        return id;
    }
    split(id) {
        const {
            knights,
            wizards,
            lumberjacks,
        } = this.data.get(id);

        const aKnights = Math.round(knights.length / 2);
        const bKnights = knights.length - aKnights;
        const aWizards = Math.round(wizards.length / 2);
        const bWizards = wizards.length - aWizards;
        const aLumberjacks = Math.round(lumberjacks.length / 2);
        const bLumberjacks = lumberjacks.length - aLumberjacks;

        // if ((aWizards === 0) || (bWizards === 0)) {
        //     return {
        //         success: false,
        //     };
        // }

        const newKnights = knights.splice(0, bKnights);
        const newWizards = wizards.splice(0, bWizards);
        const newLumberjacks = wizards.splice(0, bLumberjacks);
        const newId = this.addNpcMarkerData({
            knights: newKnights,
            wizards: newWizards,
            lumberjacks: newLumberjacks,
        });
        return {
            success: true,
            newId,
        };
    }
    merge(aId, bId) {
        const {
            knights: aKnights,
            wizards: aWizards,
            lumberjacks: aLumberjacks,
        } = this.data.get(aId);
        const {
            knights: bKnights,
            wizards: bWizards,
            lumberjacks: bLumberjacks,
        } = this.data.get(bId);

        bKnights.push(...aKnights.splice(0, aKnights.length));
        bWizards.push(...aWizards.splice(0, aWizards.length));
        bLumberjacks.push(...aLumberjacks.splice(0, aLumberjacks.length));
        this.data.delete(aId);

        return {
            success: true,
            newId: bId,
        };
    }
}

AFRAME.registerSystem('draw-npc-indicator', {
    schema: {},
    init: function () {
        this.npcIndicatorGroups = [];
        this.activeNpcIndicator = null;
        this.skipMessage = false;
    },
    registerMe: function (el) {
        this.npcIndicatorGroups.push(el);
    },
    unregisterMe: function (el) {
        const arr = this.npcIndicatorGroups;
        const idx = arr.indexOf(el);
        if (idx >= 0) {
            arr.splice(idx, 1);
        }
    },
    setActiveNpcIndicator: function (el) {
        const idx = this.npcIndicatorGroups.indexOf(el);
        if (idx >= 0) {
            this.activeNpcIndicator = el;
            this.skipMessage = false;
        }
    },
});

AFRAME.registerComponent('draw-npc-indicator', {
    schema: {
        isSpawn: {
            type: "boolean",
            default: false,
        },
    },
    createIndicator: function (p) {
        const str = characterModels.get("NPC_DESTINATION");
        if (str) {
            const scene = this.el.sceneEl;
            const entity = document.createElement("a-entity");
            const data = document.createElement("a-entity");
            data.setAttribute("gltf-model", str);
            data.setAttribute("rotation", "90 0 0");
            data.addEventListener("model-loaded", buildBoundsTree);
            entity.appendChild(data);
            entity.setAttribute("ui-clicked", "");
            const clickFunc = () => {
                if (!this.data.isSpawn) {
                    const activeNpcsId = this.el.sceneEl.systems['draw-npc-indicator'].activeNpcIndicator?.groupId;
                    scene.systems['draw-npc-indicator'].setActiveNpcIndicator(this);

                    if (window.mergeNpcsNextClick && activeNpcsId) {
                        const newActiveNpcsId = this.el.sceneEl.systems['draw-npc-indicator'].activeNpcIndicator?.groupId;
                        if (activeNpcsId && newActiveNpcsId && activeNpcsId !== newActiveNpcsId) {
                            const ret = NpcGroupDictionary.instance.merge(activeNpcsId, newActiveNpcsId);
                            const groupId = ret.newId;
                            scene.setAttribute(`draw-npc-indicator__${groupId}`, "isSpawn: false;");
                            window.mergeNpcsNextClick = false;
                        }
                    }
                }
                if (this.data.isSpawn) {
                    const activeNpcsId = this.el.sceneEl.systems['draw-npc-indicator'].activeNpcIndicator?.groupId;
                    scene.systems['draw-npc-indicator'].setActiveNpcIndicator(this);

                    if (window.mergeNpcsNextClick && activeNpcsId) {
                        const newActiveNpcsId = this.el.sceneEl.systems['draw-npc-indicator'].activeNpcIndicator?.groupId;
                        if (activeNpcsId && newActiveNpcsId && activeNpcsId !== newActiveNpcsId) {
                            const ret = NpcGroupDictionary.instance.merge(activeNpcsId, newActiveNpcsId);
                            const groupId = ret.newId;
                            scene.setAttribute(`draw-npc-indicator__${groupId}`, "isSpawn: false;");
                            window.mergeNpcsNextClick = false;
                        }
                    }

                    Array.from(document.querySelectorAll("[ghost-building]")).map(el => el.components['ghost-building']).forEach(c => {
                        if (c.currentSpawnIndicator === this) {
                            c.currentSpawnIndicator = null;
                            c.npcMarkerId = "";
                        }
                    });

                    const groupId = this.groupId;
                    scene.setAttribute(`draw-npc-indicator__${groupId}`, "isSpawn: false;");
                }
            };
            entity.addEventListener("click", clickFunc);
            entity.addEventListener("npc-trigger", clickFunc);
            entity.addEventListener("npc-switch", clickFunc);
            entity.object3D.position.copy(p.clone().normalize().setLength(p.clone().length() + 1));
            entity.object3D.up = p.clone().normalize();
            this.currentIndicator = entity;
            this.dataEntity = data;
            scene.appendChild(entity);
            if (!scene.systems['draw-npc-indicator'].activeNpcIndicator && !this.data.isSpawn) {
                scene.systems['draw-npc-indicator'].setActiveNpcIndicator(this);
            }
        }
    },
    currentIndicator: null,
    dataEntity: null,
    init: function () {
        this.system = this.el.sceneEl.systems['draw-npc-indicator'];
        this.currentIndicator = null;
        this.dataEntity = null;
        this.groupId = null;
        this.setNpcIndicator = (e) => {
            const destination1 = e.detail?.point;
            const immediate = e.detail?.immediate;
            const self = e.detail?.self;
            let groupId = e.detail?.groupId;
            if (groupId !== this.groupId) return;
            if (!this.currentIndicator) {
                this.createIndicator(destination1);
            }
            this.updateIndicator(destination1);

            if (this.system.activeNpcIndicator === null && this.system.activeNpcIndicator !== this && !this.data.isSpawn) {
                this.system.setActiveNpcIndicator(this);
            }

            if (immediate) {
                self.walkToDestination(destination1, true, true, groupId);
            } else {
                setTimeout(() => {
                    self.walkToDestination(destination1, false, false, groupId);
                }, 500);
                setTimeout(() => {
                    self.walkToDestination(destination1, true, false, groupId);
                }, 750);
                setTimeout(() => {
                    self.walkToDestination(destination1, true, true, groupId);
                }, 1000);
            }
        };
        this.clearNpcIndicator = () => {
            if (this.system.activeNpcIndicator !== this) {
                return;
            }
            this.removeIndicator();
        };
        this.el.addEventListener('set-npc-indicator', this.setNpcIndicator);
        this.el.addEventListener('clear-npc-indicator', this.clearNpcIndicator);
        this.system.registerMe(this);
    },
    remove: function () {
        this.el.removeEventListener('set-npc-indicator', this.setNpcIndicator);
        this.el.removeEventListener('clear-npc-indicator', this.clearNpcIndicator);
        if (this.currentIndicator) {
            this.removeIndicator();
        }
        this.system.unregisterMe(this);
    },
    removeIndicator: function () {
        if (this.currentIndicator) {
            const entity = this.currentIndicator;
            if (!entity) { return; }
            entity.parentElement.removeChild(this.currentIndicator);
            this.currentIndicator = null;
            this.dataEntity = null;
        }
        NpcGroupDictionary.instance.data.delete(this.groupId);
        this.groupId = null;
    },
    multiple: true,
    tick: function (t) {
        if (this.currentIndicator) {
            const cameraEl = document.querySelector("#camera-rig");
            let cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());

            const entity = this.currentIndicator;
            if (!entity) { return; }
            entity.object3D.lookAt(cameraPos);
        }
        if (this.dataEntity) {
            this.dataEntity.object3D.rotation.set(0, Math.PI / 2, 0, 'YXZ');
            this.dataEntity.object3D.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.PI * t / 1000) % (Math.PI * 2)));
        }
        if (!NpcGroupDictionary.instance.data.has(this.groupId)) {
            if (this.system.activeNpcIndicator === this) {
                this.system.activeNpcIndicator = this.system.npcIndicatorGroups.find(x => !x.data.isSpawn && x !== this) ?? null;
            }
            Array.from(document.querySelectorAll("[ghost-building]")).map(el => el.components['ghost-building']).forEach(c => {
                if (c.currentSpawnIndicator === this) {
                    c.currentSpawnIndicator = null;
                }
            });
            this.el.removeAttribute(`draw-npc-indicator__${this.groupId}`);
        }
        if (!this.system.activeNpcIndicator && !this.system.skipMessage) {
            this.system.skipMessage = true;
            const scene = document.querySelector("a-scene");
            scene.components['coin-purse'].setUnit(inverseUnitMap.get(scene.components['coin-purse'].activeUnit));
            const checkBox = document.querySelector(`#unit-selection-${scene.components['coin-purse'].activeUnit}`);
            checkBox.click();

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
    updateIndicator: function (p) {
        if (this.currentIndicator) {
            const cameraEl = document.querySelector("#camera-rig");
            let cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());

            const entity = this.currentIndicator;
            if (!entity) { return; }
            entity.object3D.position.copy(p.clone().normalize().setLength(p.clone().length() + 1));
            entity.object3D.up = p.clone().normalize();
            entity.object3D.lookAt(cameraPos);
        }
    }
});

AFRAME.registerComponent('go-on-land', {
    schema: {
        raze: {
            type: 'boolean',
            default: false,
        },
    },
    init: function () {
        this.system = this.el.sceneEl.systems['globe-nav'];
        this.activeUnitMarker = this.el.sceneEl.systems['active-unit-marker'];

        const el = this.el;
        const activeUnitMarker = this.activeUnitMarker;
        const self = this;

        this.fn = (e) => {
            ClickManager.addToQueue(() => {
                const scene = el.sceneEl;

                let intersection = null;
                if (e?.detail?.intersection) {
                    intersection = e?.detail?.intersection;
                }
                if (!intersection && e?.detail?.detail?.intersection) {
                    intersection = e?.detail?.detail?.intersection;
                }
                if (!intersection) {
                    return;
                }

                const destination1 = intersection.point.clone();

                const isGamepadLeft = (e?.detail?.detail?.gamepadEvent ?? e?.detail?.gamepadEvent)?.index === GamepadButton.L_SHOULDER_1;
                const isMouseLeft = (e?.detail?.detail?.mouseEvent ?? e?.detail?.mouseEvent)?.button === 2;
                if (isGamepadLeft || isMouseLeft) {
                    const c = new THREE.Vector3();
                    const forward = new THREE.Vector3();
                    this.el.sceneEl.camera.getWorldPosition(c);
                    this.el.sceneEl.camera.getWorldDirection(forward);
                    forward.normalize();
                    const npcMarkers = this.el.sceneEl.systems['draw-npc-indicator'].npcIndicatorGroups;
                    const arr = npcMarkers.map(x => {
                        const pos = new THREE.Vector3();
                        const xObj = x.currentIndicator?.object3D;
                        if (!xObj) {
                            return [null, -1];
                        }
                        xObj.getWorldPosition(pos);
                        const diff = pos.sub(c.clone());
                        diff.normalize();
                        const angle = diff.dot(forward.clone());
                        return [x, angle];
                    });
                    const bestMatch = arr.reduce((acc, x) => x[1] > acc[1] ? x : acc, [null, -1])[0];
                    if (bestMatch) {
                        bestMatch.dataEntity.emit(e.type, e);
                    }
                    return;
                }

                const ships = activeUnitMarker.ships;
                ships.forEach((ship) => {
                    ship.setAttribute("globe-ship-controls", {enabled: false});
                });

                scene.components['coin-purse'].setUnit(unitMap.get(scene.components['coin-purse'].activeUnit));
                const checkBox = document.querySelector(`#unit-selection-${scene.components['coin-purse'].activeUnit}`);
                checkBox.click();

                let addedNpcs = false;
                const noShoreParties = !NpcGroupDictionary.instance.data.has(this.el.sceneEl.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "");
                if (noShoreParties) {
                    const groupId = NpcGroupDictionary.instance.addDefaultGroup();
                    scene.setAttribute(`draw-npc-indicator__${groupId}`, "isSpawn: false;");
                    this.el.sceneEl.systems['draw-npc-indicator'].setActiveNpcIndicator(scene.components[`draw-npc-indicator__${groupId}`]);
                    scene.components[`draw-npc-indicator__${groupId}`].groupId = groupId;
                    addedNpcs = true;
                }

                if (addedNpcs) {
                    scene.emit("clear-ship-indicator");
                    const groupId = scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId;
                    scene.emit("set-npc-indicator", {
                        point: destination1.clone(),
                        immediate: false,
                        self,
                        groupId,
                    });
                } else {
                    scene.emit("clear-ship-indicator");
                    const groupId = scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId;
                    scene.emit("set-npc-indicator", {
                        point: destination1.clone(),
                        immediate: true,
                        self,
                        groupId,
                    });

                    const buildMenuState = document.querySelector("#build-menu-state");
                    if (buildMenuState.hasAttribute("wizard-tower-build")) {
                        addGhostBuilding(destination1.clone(), "WIZARD_TOWER");
                    }
                    if (buildMenuState.hasAttribute("wall-build")) {
                        addGhostBuilding(destination1.clone(), "WALL");
                    }
                    if (buildMenuState.hasAttribute("blacksmith-build")) {
                        addGhostBuilding(destination1.clone(), "BLACKSMITH");
                    }
                    if (buildMenuState.hasAttribute("apothecary-build")) {
                        addGhostBuilding(destination1.clone(), "APOTHECARY");
                    }
                    if (buildMenuState.hasAttribute("lumberjack-shed-build")) {
                        addGhostBuilding(destination1.clone(), "LUMBERJACK_SHED");
                    }
                }
            }, "go-on-land");
        };
        this.fn = debounce(this.fn, 100, true);
        this.el.addEventListener('click', this.fn);
        this.el.addEventListener('mousedown', this.fn);
        this.el.addEventListener('npc-trigger', this.fn);
        this.el.addEventListener('npc-switch', this.fn);
    },
    walkToDestination: function (destination1, active, wizardWalk, groupId) {
        const scene = this.el.sceneEl;
        const currentGroup = scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId === groupId;
        console.assert("active npc indicator has group", scene.systems['draw-npc-indicator'].activeNpcIndicator && scene.systems['draw-npc-indicator'].activeNpcIndicator.groupId);
        if (active && currentGroup) {
            const cameraEl = document.querySelector("#camera-rig");
            const scene = this.el.sceneEl;
            cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: scene.components['coin-purse'].getUnit()});
            const globeMovementControls = document.querySelector("[globe-movement-controls]");
            if (globeMovementControls) {
                globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
            }
        }

        const knights = (NpcGroupDictionary.instance.data.get(groupId ?? "")?.knights ?? []);
        knights.forEach(npcEl => {
            npcEl.components['globe-nav-agent'].walkToDestination(destination1, active, false);
        });

        if (wizardWalk && currentGroup) {
            const wizards = (NpcGroupDictionary.instance.data.get(groupId ?? "")?.wizards ?? []);
                wizards.forEach(wizardEl => {
                wizardEl.components['globe-nav-agent'].walkToDestination(destination1, active, wizardWalk);
            });
        }
    }
});

AFRAME.registerComponent('go-to-sea', {
    init: function () {
        this.fn = (e) => {
            ClickManager.addToQueue(() => {

                let intersection = null;
                if (e?.detail?.intersection) {
                    intersection = e?.detail?.intersection;
                }
                if (!intersection && e?.detail?.detail?.intersection) {
                    intersection = e?.detail?.detail?.intersection;
                }
                if (!intersection) {
                    return;
                }

                const destination1 = intersection.point.clone();

                const isGamepadLeft = (e?.detail?.detail?.gamepadEvent ?? e?.detail?.gamepadEvent)?.index === GamepadButton.L_SHOULDER_1;
                const isMouseLeft = (e?.detail?.detail?.mouseEvent ?? e?.detail?.mouseEvent)?.button === 2;
                if (isGamepadLeft || isMouseLeft) {
                    const c = new THREE.Vector3();
                    const forward = new THREE.Vector3();
                    this.el.sceneEl.camera.getWorldPosition(c);
                    this.el.sceneEl.camera.getWorldDirection(forward);
                    forward.normalize();
                    const npcMarkers = this.el.sceneEl.systems['draw-npc-indicator'].npcIndicatorGroups;
                    const arr = npcMarkers.map(x => {
                        const pos = new THREE.Vector3();
                        const xObj = x.currentIndicator?.object3D;
                        if (!xObj) {
                            return [null, -1];
                        }
                        xObj.getWorldPosition(pos);
                        const diff = pos.sub(c.clone());
                        diff.normalize();
                        const angle = diff.dot(forward.clone());
                        return [x, angle];
                    });
                    const bestMatch = arr.reduce((acc, x) => x[1] > acc[1] ? x : acc, [null, -1])[0];
                    if (bestMatch) {
                        bestMatch.dataEntity.emit(e.type, e);
                    }
                    return;
                }

                const scene = document.querySelector("a-scene");
                scene.components['coin-purse'].setUnit(inverseUnitMap.get(scene.components['coin-purse'].activeUnit));
                const checkBox = document.querySelector(`#unit-selection-${scene.components['coin-purse'].activeUnit}`);
                checkBox.click();

                const ships = [
                    ...scene.querySelectorAll(`.ship-1`),
                    ...scene.querySelectorAll(`.ship-2`),
                    ...scene.querySelectorAll(`.ship-3`),
                ];
                ships.forEach((ship) => {
                    ship.setAttribute("globe-ship-controls", {enabled: true});
                });

                let removedNpcs = false;
                const npcs = document.querySelectorAll(`.${unitMap.get(scene.components['coin-purse'].activeUnit)}`);
                if (npcs.length !== 0) {
                    removeNpcs();
                    removedNpcs = true;
                }

                if (removedNpcs) {
                    setTimeout(() => {
                        const scene = this.el.sceneEl;
                        const cameraEl = document.querySelector("#camera-rig");
                        cameraEl.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: scene.components['coin-purse'].getUnit()});
                        const globeMovementControls = document.querySelector("[globe-movement-controls]");
                        if (globeMovementControls) {
                            globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")})
                        }
                    }, 0);
                    setTimeout(() => {
                        scene.emit("clear-npc-indicator");
                        scene.emit("set-ship-indicator", {
                            point: destination1.clone(),
                            immediate: false,
                        });
                    }, 1000);
                } else {
                    scene.emit("set-ship-indicator", {
                        point: destination1.clone(),
                        immediate: true,
                    });
                }
            }, "go-to-sea");
        };
        this.fn = debounce(this.fn, 100, true);
        this.el.addEventListener('click', this.fn);
        this.el.addEventListener('mousedown', this.fn);
        this.el.addEventListener('npc-trigger', this.fn);
        this.el.addEventListener('npc-switch', this.fn);
    }
});
