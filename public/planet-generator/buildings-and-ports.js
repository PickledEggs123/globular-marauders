AFRAME.registerSystem('building', {
    schema: {},
    init: function () {
        this.seaPorts = new Map();
        this.ports = [];
        this.updatePorts = debounce(this.innerUpdatePorts.bind(this), 1000);
    },
    innerUpdatePorts: function () {
        this.ports.forEach(el => {
            const building = el.components['building'];
            const group = this.el.sceneEl.systems['globe-nav'].getGroup(el.components['position'].data);
            const arr = this.seaPorts.get(group);
            if (arr) {
                building.locateNearestBuilding(arr);
            }
        });
    },
    registerMe: function (el) {
        if (this.el.sceneEl.systems['globe-nav'].navMesh) {
            const group = this.el.sceneEl.systems['globe-nav'].getGroup(el.components['position'].data);
            if (this.seaPorts.has(group)) {
                this.seaPorts.get(group).push(el);
            } else {
                this.seaPorts.set(group, [el]);
            }
            this.ports.push(el);
            this.updatePorts();
        } else {
            setTimeout(this.registerMe.bind(this, el), 100);
        }
    },
    unregisterMe: function (el) {
        const group = this.el.sceneEl.systems['globe-nav'].getGroup(el.components['position'].data);
        if (this.seaPorts.has(group)) {
            const arr = this.seaPorts.get(group);
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
        {
            const arr = this.ports;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
    },
});

AFRAME.registerComponent('ghost-building', {
    schema: {
        npcType: {
            type: "string",
            default: "",
        },
        maxNpcs: {
            type: "number",
            default: 10,
        },
        timeBetweenSpawns: {
            type: "number",
            default: 10,
        },
        spawnPoint: {
            type: "vec3",
            default: new THREE.Vector3(0, 0, 0),
        },
    },
    init: function () {
        this.startTimer = null;
        this.npcMarkerId = null;
        this.currentSpawnIndicator = null;
    },
    tick: function (t) {
        if (!this.data.npcType || new THREE.Vector3().copy(this.data.spawnPoint).length() === 0) {
            return;
        }
        if (!this.npcMarkerId || !NpcGroupDictionary.instance.data.has(this.npcMarkerId)) {
            this.npcMarkerId = NpcGroupDictionary.instance.addNpcMarkerData({knights: [], wizards: [], lumberjacks: []});
        }

        const npcElsData = NpcGroupDictionary.instance.data.get(this.npcMarkerId) ?? {wizards: [], knights: [], lumberjacks: []};
        const npcEls = [
            ...(this.data.npcType === "WIZARD" ? npcElsData.wizards : this.data.npcType === "LUMBERJACK" ? npcElsData.lumberjacks : npcElsData.knights),
        ];

        if (npcEls.length < this.data.maxNpcs && this.startTimer === null) {
            this.startTimer = t / 1000;
        }
        if (npcEls.length >= this.data.maxNpcs) {
            this.startTimer = null;
        }

        if (this.startTimer === null) {
            return;
        }

        const time = t / 1000;
        const elapsedTime = time - this.startTimer;
        if (elapsedTime >= this.data.timeBetweenSpawns) {
            this.startTimer = null;
            const hasWizard = !!NpcGroupDictionary.instance.data.get(this.npcMarkerId)?.wizards.length;
            let npc = this.data.npcType === "LUMBERJACK" ? addLumberjackNpc() : null;
            if (!npc) {
                npc = this.data.npcType === "WARRIOR" ? hasWizard ? addNpc() : addWizardNpc() : addWizardNpc();
            }
            NpcGroupDictionary.instance.addNpc(this.npcMarkerId, npc);
            const spawnPoint = new THREE.Vector3().copy(this.data.spawnPoint);
            npc.components['globe-nav-agent'].walkToDestination(spawnPoint, true, false);
            setTimeout(() => {
                const scene = npc.sceneEl;
                if (!this.currentSpawnIndicator && this.npcMarkerId) {
                    const groupId = this.npcMarkerId;
                    scene.setAttribute(`draw-npc-indicator__${groupId}`, "isSpawn: true;");
                    this.currentSpawnIndicator = scene.components[`draw-npc-indicator__${groupId}`];
                    scene.components[`draw-npc-indicator__${groupId}`].groupId = groupId;
                }
                const self = document.querySelector("[go-on-land]")?.components['go-on-land'];
                if (self) {
                    this.currentSpawnIndicator.setNpcIndicator({detail: { point: spawnPoint, immediate: true, self, groupId: this.npcMarkerId }});
                }
            }, 500);
        }
    }
})

AFRAME.registerComponent('building', {
    schema: {
        type: "string",
        default: "house",
    },
    init: function () {
        this.system.registerMe(this.el);
        const tempType = this.data?.toString()?.toLowerCase() ?? "";
        let buildingTypes;
        switch (tempType) {
            case "port": {
                buildingTypes = [
                    "port"
                ];
                break;
            }
            case "temple": {
                buildingTypes = [
                    "temple"
                ];
                break;
            }
            case "tree": {
                buildingTypes = [
                    "tree"
                ];
                break;
            }
            default: {
                buildingTypes = [
                    "house",
                    "house",
                    "tavern",
                    "workshop",
                ];
            }
        }
        this.buildingType = buildingTypes[Math.floor(Math.random() * buildingTypes.length)];
        if (this.buildingType === "house") {
            const numNpcs = Math.floor(4 * Math.random()) + 1;
            for (let i = 0; i < numNpcs; i++) {
                this.el.setAttribute(`npc-spawner__${i}`, "");
            }
        }
    },
    locateNearestBuilding: function (islandBuildings) {
        const buildingTypes = new Map();
        for (const el of islandBuildings) {
            const building = el.components['building'];
            const buildingType = building.buildingType;
            if (buildingTypes.has(buildingType)) {
                const arr = buildingTypes.get(buildingType);
                arr.push(el);
            } else {
                const arr = [el];
                buildingTypes.set(buildingType, arr);
            }
        }

        this.nearestBuildingType = new Map();
        for (const [buildingType, els] of buildingTypes.entries()) {
            const nearestBuilding = els.reduce((el, v) => {
                if (!el) {
                    return v;
                }

                const start = new THREE.Vector3().copy(this.el.components['position'].data);
                const endNew = new THREE.Vector3().copy(v.components['position'].data);
                const endOld = new THREE.Vector3().copy(el.components['position'].data);
                const distanceNew = start.distanceTo(endNew);
                const distanceOld = start.distanceTo(endOld);
                if (distanceNew < distanceOld) {
                    return v;
                }
                return el;
            }, undefined);
            if (nearestBuilding) {
                this.nearestBuildingType.set(buildingType, nearestBuilding);
            }
        }
        this.el.emit("found-nearest-building");
    },
    remove: function () {
        this.system.unregisterMe(this.el);
    },
});

AFRAME.registerSystem('pirate-port', {
    schema: {},
    init: function () {
        this.seaPorts = new Map();
        this.ports = [];
        this.updatePorts = debounce(this.innerUpdatePorts.bind(this), 1000);
    },
    innerUpdatePorts: function () {
        this.ports.forEach(el => {
            const port = el.components['pirate-port'];
            const group = this.el.sceneEl.systems['globe-ocean-nav'].getGroup(el.components['position'].data);
            const arr = this.seaPorts.get(group);
            if (arr) {
                port.locateNearestPort(arr);
            }
        });
    },
    registerMe: function (el) {
        if (this.el.sceneEl.systems['globe-ocean-nav'].navMesh) {
            const group = this.el.sceneEl.systems['globe-ocean-nav'].getGroup(el.components['position'].data);
            if (this.seaPorts.has(group)) {
                this.seaPorts.get(group).push(el);
            } else {
                this.seaPorts.set(group, [el]);
            }
            this.ports.push(el);
            this.updatePorts();
        } else {
            setTimeout(this.registerMe.bind(this, el), 100);
        }
    },
    unregisterMe: function (el) {
        const group = this.el.sceneEl.systems['globe-ocean-nav'].getGroup(el.components['position'].data);
        if (this.seaPorts.has(group)) {
            const arr = this.seaPorts.get(group);
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
        {
            const arr = this.ports;
            const idx = arr.indexOf(el);
            if (idx >= 0) {
                arr.splice(idx, 1);
            }
        }
    },
});

AFRAME.registerComponent('pirate-port', {
    schema: {},
    init: function () {
        this.system.registerMe(this.el);
        this.el.setAttribute(`pirate-spawner__1`, "");
    },
    locateNearestPort: function (ports) {
        const els = [];
        for (const el of ports) {
            els.push(el);
        }

        this.nearestPorts = [];
        for (let i = 0; i < 5; i++) {
            const nearestBuilding = els.reduce((el, v) => {
                if (!el) {
                    return v;
                }
                if (this.nearestPorts.includes(el) || el === this.el) {
                    return v;
                }

                const start = new THREE.Vector3().copy(this.el.components['position'].data);
                const endNew = new THREE.Vector3().copy(v.components['position'].data);
                const endOld = new THREE.Vector3().copy(el.components['position'].data);
                const distanceNew = start.distanceTo(endNew);
                const distanceOld = start.distanceTo(endOld);
                if (distanceNew < distanceOld) {
                    return v;
                }
                return el;
            }, undefined);
            if (nearestBuilding) {
                this.nearestPorts.push(
                    nearestBuilding
                );
            }
        }
        this.el.emit("found-nearest-building");
    },
    remove: function () {
        this.system.unregisterMe(this.el);
    },
});
