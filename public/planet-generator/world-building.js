AFRAME.registerComponent('block-nav-mesh', {
    schema: {
        enabled: {
            type: "boolean",
            default: false,
        },
        destroyed: {
            type: "boolean",
            default: false,
        },
    },
    init: function () {
        this.done = false;
        this.begin = false;
    },
    update: function (oldData) {
        if (this.data.enabled && !oldData.enabled) {
            this.done = false;
            this.begin = false;
        }
        if (this.data.destroyed && !oldData.destroyed) {
            this.done = false;
            this.begin = false;
        }
    },
    tick: function () {
        if (this.done) {
            return;
        }

        const meshes = [];
        this.el.object3D.traverse((x) => {
            if (x.isMesh) {
                meshes.push(x);
            }
        });

        if (meshes.length <= 0) {
            return;
        }

        if (!this.begin && !this.data.enabled && !this.data.destroyed) {
            return;
        }

        if (!this.begin && (this.data.enabled || this.data.destroyed)) {
            this.begin = true;
        }

        if (this.begin && this.data.destroyed) {
            const scene = this.el.sceneEl;
            scene.systems['globe-nav'].removeGhostBuilding(this.el);

            this.done = true;
        }
        if (this.begin && this.data.enabled) {
            const scene = this.el.sceneEl;
            const success = scene.systems['globe-nav'].insertGhostBuilding(this.el);

            this.done = true;

            if (!success) {
                this.el.emit('sink', false);
            }
        }
    },
});

AFRAME.registerComponent("rise-out-of-ground", {
    schema: {
        position: {
            type: "vec3",
            default: new THREE.Vector3(),
        },
        stay: {
            type: "boolean",
            default: false,
        },
        tree: {
            type: "boolean",
            default: false,
        },
        teepee: {
            type: "boolean",
            default: false,
        },
    },
    init: function () {
        this.done = false;
        this.begin = false;
        this.active = false;
        this.maxHeight = -100;
        this.reverse = false;
        this.skipNavMeshDeletion = false;
        this.innerSink = this.sink.bind(this);
        this.el.addEventListener("sink", this.innerSink);
    },
    remove: function () {
        this.el.removeEventListener("sink", this.innerSink);
    },
    sink: function (evt) {
        const sinkWasSuccessInit = evt.detail;
        this.skipNavMeshDeletion = !sinkWasSuccessInit;
        this.done = false;
        this.begin = false;
        this.active = false;
        this.reverse = true;
    },
    tick: function (t, dt) {
        if (this.done) {
            return;
        }

        const meshes = [];
        this.el.object3D.traverse((x) => {
            if (x.isMesh) {
                meshes.push(x);
            }
        });

        if (meshes.length <= 0) {
            return;
        }

        if (!this.begin && !this.active) {
            this.maxHeight = meshes.reduce((acc, x) => Math.max(acc, x.geometry.boundingBox['max'][this.data.tree || this.data.teepee ? 'y' : 'z']), -100);
            this.startTime = (t / 1000);
            this.endTime = (t / 1000) + this.maxHeight;
            this.begin = true;
            this.active = true;

            if (!this.data.stay) {
                if (this.reverse && !this.skipNavMeshDeletion) {
                    if (!this.data.tree) {
                        this.el.setAttribute("block-nav-mesh", {
                            enabled: false,
                            destroyed: true,
                        });
                    }
                }
                if (this.reverse && this.skipNavMeshDeletion) {
                    if (!this.data.tree) {
                        this.el.setAttribute("despawn", "");
                    }
                }
            }
        }

        if (this.begin && this.active) {

            // grow phase
            if (!this.reverse) {
                const l = THREE.MathUtils.mapLinear(t / 1000, this.startTime, this.endTime, -this.maxHeight, 0);
                const c = THREE.MathUtils.clamp(l, -this.maxHeight, 0);
                const parent = this.el.object3D.parent;
                if (parent) {
                    const scene = this.el.sceneEl.object3D;
                    scene.attach(this.el.object3D);
                }
                this.el.object3D.position.copy(this.data.position).add(new THREE.Vector3().copy(this.data.position).normalize().multiplyScalar(c));
                if (parent) {
                    parent.attach(this.el.object3D);
                }
                this.el.object3D.updateWorldMatrix(false, true);
                if (c >= 0) {
                    this.active = false;
                    if (this.data.tree) {
                        this.el.makeHitReady();
                    }
                }
            }

            // shrink phase
            if (this.reverse && !this.data.stay) {
                const l = THREE.MathUtils.mapLinear(t / 1000, this.startTime, this.endTime, 0, -this.maxHeight);
                const c = THREE.MathUtils.clamp(l, -this.maxHeight, 0);
                const parent = this.el.object3D.parent;
                if (parent) {
                    const scene = this.el.sceneEl.object3D;
                    scene.attach(this.el.object3D);
                }
                this.el.object3D.position.copy(this.data.position).add(new THREE.Vector3().copy(this.data.position).normalize().multiplyScalar(c));
                if (parent) {
                    parent.attach(this.el.object3D);
                }
                this.el.object3D.updateWorldMatrix(false, true);
                if (c <= -this.maxHeight) {
                    this.active = false;
                    if (this.data.tree) {
                        this.el.makeHitGone();
                    }
                }
            }
        }

        if (this.begin && !this.active) {
            if (!this.reverse && !this.data.stay) {
                if (!this.data.tree) {
                    this.el.setAttribute("block-nav-mesh", {
                        enabled: true,
                        destroyed: false,
                    });
                }
            }

            this.done = true;
        }
    },
});

let ghostBuilding = null;
// Function to convert a string to Pascal Case
function toPascalCase(input) {
    return input
        .match(/[a-zA-Z0-9]+/g) // Match words (alphanumeric sequences)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // Capitalize first letter
        .join(''); // Concatenate without spaces
}
function addGhostBuilding(position, type) {
    const scene = document.querySelector("a-scene");

    const rootHouse = document.createElement("a-entity");
    rootHouse.setAttribute("class", type.toLowerCase().replace("_", "-"));
    rootHouse.setAttribute("position", position);
    rootHouse.setAttribute("orthographic-camera-building", "");
    rootHouse.setAttribute("projected-texture__building", `image: /meshes/${toPascalCase(type).replace("_", "")}Projection.png; enabled: true`);
    rootHouse.setAttribute("npc-faction", "player");
    rootHouse.setAttribute("building-health", "");
    rootHouse.setAttribute("building-death", "");
    rootHouse.setAttribute("shadow", "");

    scene.appendChild(rootHouse);
    if (ghostBuilding) {
        scene.removeChild(ghostBuilding);
        ghostBuilding = null;
    }
    ghostBuilding = rootHouse;

    rootHouse.buildActivate = () => {
        rootHouse.setAttribute("projected-texture__building", {
            enabled: false,
        });

        const str = characterModels.get(type).split("|")[0];
        const point = new THREE.Vector3(position.x, position.y, position.z);
        const cameraRig = document.querySelector("[camera]");
        const lookAt = new THREE.Vector3(0, 0, -1).applyQuaternion(cameraRig.object3D.getWorldQuaternion(new THREE.Quaternion())).add(point.clone());
        rootHouse.setAttribute("rise-out-of-ground", {
            position,
        });
        rootHouse.setAttribute("block-nav-mesh", {
            enabled: false,
            destroyed: false,
        });

        const rootModel = document.createElement("a-entity");
        rootModel.setAttribute("class", "data");
        getBuildingLodHash(str, 1000, "auto"); // global culling for user played buildings
        rootModel.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true; ghostBuilding: true;`);
        rootModel.setAttribute("scale", "1 1 1");
        rootModel.setAttribute("rotation", "0 0 0");
        rootModel.setAttribute("position", "0 0 0");
        rootHouse.appendChild(rootModel);
        rootHouse.setAttribute("networked", `template: #${type.toLowerCase().replace("_", "-")}-template; attachTemplateToLocal: false;`);
        if (type === "BLACKSMITH") {
            rootHouse.setAttribute("ghost-building", {
                npcType: "WARRIOR",
                maxNpcs: 20,
                timeBetweenSpawns: 10
            });
        }
        if (type === "LUMBERJACK_SHED") {
            rootHouse.setAttribute("ghost-building", {
                npcType: "LUMBERJACK",
                maxNpcs: 4,
                timeBetweenSpawns: 10
            });
        }
        if (type === "APOTHECARY") {
            rootHouse.setAttribute("ghost-building", {
                npcType: "WIZARD",
                maxNpcs: 4,
                timeBetweenSpawns: 10
            });
        }

        rootHouse.object3D.up = point.clone().normalize();
        rootHouse.object3D.lookAt(lookAt.normalize().multiplyScalar(point.length()));
    };
}

function addWizardNpc() {
    const scene = document.querySelector("a-scene");

    const rootNpc = document.createElement("a-entity");
    rootNpc.setAttribute("class", `${scene.components['coin-purse'].activeUnit}-wizard wizard`);
    rootNpc.setAttribute("globe-nav-agent", "");
    rootNpc.setAttribute("position", "0 0 0");
    rootNpc.setAttribute("rotation", "0 0 0");
    rootNpc.setAttribute("npc-faction", "player");
    rootNpc.setAttribute("npc-finder", "active: true;"); // wizard attack unit
    rootNpc.setAttribute("npc-attack", `range: 10; charModelId: FIREBALL`);
    rootNpc.setAttribute("health", "health: 1000;");
    rootNpc.setAttribute("wizard-mana", "");
    rootNpc.setAttribute("shadow", "");
    rootNpc.setAttribute("globe-moba-controls", "");
    rootNpc.setAttribute("hide-trees-from-camera", "");
    rootNpc.setAttribute("active-unit-marker", "");
    rootNpc.setAttribute("globe-nav-agent", "active: false");

    if (characterModels.has("WIZARD")) {
        const str = characterModels.get("WIZARD");
        getBuildingLodHash(str, 1000, "auto"); // wizard no gobal filter
        rootNpc.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true`);
        rootNpc.setAttribute("networked", "template: #wizard-template; attachTemplateToLocal: false;");
    } else {
        const modelNpc = document.createElement("a-sphere");
        modelNpc.setAttribute("scale", "0.1 0.1 0.1");
        modelNpc.setAttribute("position", "0 0 0");
        rootNpc.appendChild(modelNpc);
    }

    const positionCenterNpc = document.createElement("a-entity");
    positionCenterNpc.setAttribute("update-wizard-position-entity", "0 0 0");
    rootNpc.appendChild(positionCenterNpc);

    const positionNpc = document.createElement("a-entity");
    positionNpc.setAttribute("class", `${scene.components['coin-purse'].activeUnit}-wizard-position`);
    positionNpc.setAttribute("update-npc-position-entity", "");
    positionCenterNpc.appendChild(positionNpc);

    const orthographicCamera = document.createElement("a-entity");
    orthographicCamera.setAttribute("class", "wizard-area-of-effect");
    orthographicCamera.setAttribute("position", "0 0 5");
    orthographicCamera.setAttribute("orthographic-camera", "");
    orthographicCamera.setAttribute("projected-texture__forward-attack", "image: /images/attack-front.png");
    orthographicCamera.setAttribute("obb-attack-zone__forward-attack", "center: 0 0 -5; dimension: 2 50 5; debug: false;");
    orthographicCamera.setAttribute("projected-texture__area-attack", "image: /images/attack-area.png");
    orthographicCamera.setAttribute("obb-attack-zone__area-attack", "center: 0 0 0; dimension: 2 2 2; debug: false;");
    positionNpc.appendChild(orthographicCamera);

    scene.appendChild(rootNpc);

    return rootNpc;
}

/**
 * Force opacity on ocean to optimize performance
 */
AFRAME.registerComponent('debug-model-opacity', {
    schema: {type: "number", default: 1.0},
    init: function () {
        this.update = this.update.bind(this);
        this.el.addEventListener('model-loaded', this.update);
    },
    remove: function () {
        this.el.removeEventListener('model-loaded', this.update);
    },
    update: function () {
        const mesh = this.el.getObject3D('mesh');
        const data = this.data;
        if (!mesh) { return; }
        mesh.traverse(function (node) {
            if (node.isMesh) {
                node.material.opacity = data;
                node.material.transparent = data < 1.0;
                node.material.needsUpdate = true;
            }
        });
    }
});

function addTerrain(item) {
    const [base64Url, collidable, navmesh, ocean, oceanNavmesh, vertex, projected, physics] = JSON.parse(item);
    // The glTF loader needs a standard Base64 data URL, not the URL-safe transport alphabet.
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const dataUrl = `data:model/gltf-binary;base64,${base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")}`;
    const rootTerrain = document.createElement("a-entity");
    rootTerrain.setAttribute("gltf-model", dataUrl);
    rootTerrain.addEventListener("model-loaded", buildBoundsTree);
    rootTerrain.setAttribute("position", "0 0 0");
    rootTerrain.setAttribute("shadow", "");
    rootTerrain.setAttribute("terrain-tile", {
        position: (vertex ?? []).join(" "),
        type: 'terrain',
    });
    if (oceanNavmesh) {
        // ocean nav mesh
        rootTerrain.setAttribute("go-to-sea", "");
        rootTerrain.setAttribute("globe-ocean-nav-mesh", "");
    } else if (projected) {
        // land nav mesh
        rootTerrain.setAttribute("globe-nav-projected-mesh", "");
    }  else if (navmesh) {
        // land nav mesh
        rootTerrain.setAttribute("globe-nav-mesh", "");
    } else if (ocean) {
        // transparent ocean
        // do nothing
        rootTerrain.setAttribute("model-opacity", "");
        rootTerrain.setAttribute("go-to-sea", "");
    } else if (physics) {
        // physics ocean bottom
        rootTerrain.setAttribute("has-terrain-tile-physics", "");
        rootTerrain.setAttribute("collision-filter", "group: terrain; collidesWith: default");
        rootTerrain.setAttribute("go-on-land", "");
    } else if (collidable) {
        // physics land
        rootTerrain.setAttribute("go-on-land", "");
        rootTerrain.setAttribute("compute-spherical-bounding-box-grass", "");
        rootTerrain.setAttribute("compute-spherical-bounding-box-tree", "");
        rootTerrain.setAttribute("grass-particles", `origin: ${vertex[0] * PLANET_SIZE} ${vertex[1] * PLANET_SIZE} ${vertex[2] * PLANET_SIZE}`);
        rootTerrain.setAttribute("tree-particles", `origin: ${vertex[0] * PLANET_SIZE} ${vertex[1] * PLANET_SIZE} ${vertex[2] * PLANET_SIZE}`);
    }

    const scene = document.querySelector("a-scene");
    const terrainFolder = scene.querySelector("#terrain");
    terrainFolder.appendChild(rootTerrain);
}

AFRAME.registerComponent("terrain-folder-optimization", {
    schema: {},
    init: function () {
        this.el.object3D.matrixAutoUpdate = false;
        this.el.object3D.matrixWorldAutoUpdate = false;
        this.el.object3D.updateMatrixWorld = function () { /* no op */ }
    },
    tick: function () {
        this.el.object3D.matrixAutoUpdate = false;
        this.el.object3D.matrixWorldAutoUpdate = false;
        this.el.object3D.updateMatrixWorld = function () { /* no op */ }
    },
});

function clearTerrain() {
    const scene = document.querySelector("a-scene");
    const arr = Array.from(scene.querySelectorAll("[terrain-tile]"));
    arr.forEach(a => a.parentElement.removeChild(a));
}

var characterModels = new Map();

function addCharacterModel(item) {
    const {
        data: str, type, networked
    } = JSON.parse(item);

    characterModels.set(type, str);

    const makeTemplate = () => {
        const getAllTerrainTileIds = Array.from(scene.systems['terrain-tile'].getTerrainTiles().keys().filter(x => !!x));
        switch (type.toLowerCase()) {
            case "tree":
            case "house":
            case "temple":
            case "port":
                getAllTerrainTileIds.map(x => {
                    addTemplate(`${type.toLowerCase().replace("_", "-")}-${x.id}-template`, type, false);
                });
                return;
            default: {
                if (type.toLowerCase().startsWith("teepee")) {
                    getAllTerrainTileIds.map(x => {
                        addTemplate(`${type.toLowerCase().replace("_", "-")}-${x.id}-template`, type, false);
                    });
                    return;
                }
            }
        }

        addTemplate(`${type.toLowerCase().replace("_", "-")}-template`, type, false);
    };

    if (networked) {
        const sceneEl = document.querySelector("a-scene");
        if (sceneEl.readyState === 2) {
            makeTemplate();
        } else {
            sceneEl.addEventListener("loaded", makeTemplate);
        }
    }
}

/**
 * Building placement should have a ghost building moving across terrain,
 * The ghost building should appear if it is in a valid location,
 * The ghost building should disappear if it is not in a valid location,
 *
 * Clicking should spawn a building below ground level,
 * The building will rise out of the ground for a few seconds until maximum height
 * The building will then be part of the map.
 * @param item
 */
function placeBuildingBegin(item) {
    const {
        type
    } = JSON.parse(item);


}

/**
 * Flag to activate terrain trees
 * @type {boolean}
 */
let spawnTreesNow = false;
function spawnTrees() {
    spawnTreesNow = true;
}

function findClosestTerrainTile (position) {
    const scene = document.querySelector("a-scene");
    if (typeof position === "string") {
        position = new THREE.Vector3().set(...position.split(" ").map(x => parseFloat(x)));
    }
    return Array.from(scene.systems['terrain-tile'].getTerrainTiles().entries()).reduce(([acc, dist], [el, pos]) => {
        if (!pos) {
            return [acc, dist];
        }
        const d = new THREE.Vector3().copy(pos).dot(new THREE.Vector3().copy(position).normalize());
        if (d > dist) {
            return [el, d];
        }
        return [acc, dist];
    }, [null, -1])[0];
}

/**
 * A list of houses to generate when there is a host or new host,
 * the reason for this list is that now houses are a type of NPC, but they look like buildings
 *
 * They are networked over the websocket connection.
 * @type {*[]}
 */
const houseList = [];
function spawnHouses() {
    console.log("SPAWNING HOUSES");

    const sceneEl = document.querySelector("a-scene");

    for (const house of houseList) {
        const {
            type, point, lookAt
        } = house;
        const position = new THREE.Vector3(point[0], point[1], point[2]);
        const otherHouses = Array.from(document.querySelectorAll(".house"));
        const otherHousePositions = otherHouses.map(x => new THREE.Vector3().copy(x.components['position'].data));
        let skipHouse = false;
        for (const otherHousePosition of otherHousePositions) {
            if (otherHousePosition.distanceTo(position) < 4) {
                skipHouse = true;
                break;
            }
        }
        if (skipHouse) {
            continue;
        }

        let buildingType = type.toString().toLowerCase();
        if (buildingType.startsWith("teepee")) {
            buildingType = "house";
        }
        const rootHouse = document.createElement("a-entity");
        rootHouse.setAttribute("class", "house");
        rootHouse.setAttribute("position", `${point[0]} ${point[1]} ${point[2]}`);
        rootHouse.setAttribute("building", buildingType);
        rootHouse.setAttribute("npc-faction", "native");
        rootHouse.setAttribute("building-health", "");
        rootHouse.setAttribute("building-death", "");
        rootHouse.setAttribute("shadow", "");

        const str = characterModels.get(type).split("|")[0];
        rootHouse.setAttribute("rise-out-of-ground", {
            position,
            stay: type === "PORT",
            teepee: type.startsWith("TEEPEE"),
        });
        if (type !== "PORT") {
            rootHouse.setAttribute("block-nav-mesh", {
                enabled: false,
                destroyed: false,
            });
        }

        const terrainTile = findClosestTerrainTile(rootHouse.components['position'].data);

        const rootModel = document.createElement("a-entity");
        rootModel.setAttribute("class", "data");
        getBuildingLodHash(str, 100, "auto", terrainTile.id); // spawn house static good for frustum culling
        rootModel.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 100; memberMesh: true; ghostBuilding: true; tile: ${terrainTile.components['terrain-tile'].data.position}`);
        rootModel.setAttribute("scale", "1 1 1");
        rootModel.setAttribute("rotation", "-90 0 0");
        rootModel.setAttribute("position", "0 0 0");
        rootHouse.appendChild(rootModel);
        rootHouse.setAttribute("networked", `template: #${type.toLowerCase().replace("_", "-")}-${terrainTile.id}-template; attachTemplateToLocal: false;`);
        if (type === "PORT") {
            rootModel.setAttribute("scale", "0.1 0.1 0.1");
            rootModel.setAttribute("rotation", "90 0 0");
            rootModel.setAttribute("position", "0 -1.35 -0.5");

            const entity = document.createElement("a-entity");
            entity.setAttribute("class", "building-hit-node");
            entity.setAttribute("npc-faction", rootHouse.components['npc-faction'].data);
            entity.setAttribute("npc-finder", "active: false;"); // building node
            entity.setAttribute("building-npc-node", "");
            entity.setAttribute("set-building-id", "");
            sceneEl.object3D.add(entity.object3D);
            entity.object3D.position.copy(new THREE.Vector3(point[0], point[1], point[2]));
            sceneEl.object3D.remove(entity.object3D);
            rootHouse.appendChild(entity);
        } else {
            rootModel.setAttribute("scale", "1 1 1");
            rootModel.setAttribute("rotation", "90 0 0");
            rootModel.setAttribute("position", "0 0 0");
        }

        rootHouse.object3D.up = new THREE.Vector3(point[0], point[1], point[2]).normalize();
        rootHouse.object3D.lookAt(new THREE.Vector3(lookAt[0], lookAt[1], lookAt[2]));

        terrainTile.appendChild(rootHouse);
    }
}

function addHouse(item) {
    const {
        type, point, lookAt
    } = JSON.parse(item);

    houseList.push({
        type, point, lookAt
    });
}
