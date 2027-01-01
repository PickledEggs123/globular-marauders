function getRandomPointsOnMesh(mesh, origin, count) {
    const geometry = mesh.geometry;
    const positionAttribute = geometry.attributes.position;
    const vertices = positionAttribute.array;
    const indices = geometry.index ? geometry.index.array : null;

    const randomPoints = [];
    const faceCount = indices ? indices.length / 3 : vertices.length / 9;
    const rng = new Math.seedrandom(`${origin.x} ${origin.y} ${origin.z} ${faceCount} ${count}`);

    for (let i = 0; i < count; i++) {
        const faceIndex = Math.floor(rng() * faceCount);

        let vA, vB, vC;
        if (indices) {
            const offset = positionAttribute.offset;
            const itemSize = positionAttribute.data.stride;
            const i1 = indices[faceIndex * 3];
            const i2 = indices[faceIndex * 3 + 1];
            const i3 = indices[faceIndex * 3 + 2];
            vA = new THREE.Vector3().fromArray(vertices, i1 * itemSize + offset);
            vB = new THREE.Vector3().fromArray(vertices, i2 * itemSize + offset);
            vC = new THREE.Vector3().fromArray(vertices, i3 * itemSize + offset);
        } else {
            vA = new THREE.Vector3().fromArray(vertices, faceIndex * 9);
            vB = new THREE.Vector3().fromArray(vertices, faceIndex * 9 + 3);
            vC = new THREE.Vector3().fromArray(vertices, faceIndex * 9 + 6);
        }

        // Generate a random point inside the triangle
        const randomPoint = new THREE.Vector3();
        let r1 = rng();
        let r2 = rng();
        if (r1 + r2 > 1) {
            r1 = 1 - r1;
            r2 = 1 - r2;
        }
        randomPoint.add(vA);
        randomPoint.add(vB.clone().sub(vA).multiplyScalar(r1));
        randomPoint.add(vC.clone().sub(vA).multiplyScalar(r2));

        const randomNormal = new THREE.Vector3();
        randomNormal.crossVectors(vB.clone().sub(vA), vC.clone().sub(vA)).normalize();

        randomPoints.push({point: randomPoint, normal: randomNormal});
    }

    return randomPoints;
}

AFRAME.registerComponent('compute-spherical-bounding-box', {
    schema: {
        instancedCopy: { type: 'selector', default: null },
    },
    init: function () {
        this.lastGrassCount = 0;
        this.addedHandler = this.addedHandler.bind(this);
        this.el.addEventListener("child-attached", this.addedHandler);
        this.el.addEventListener("child-detached", this.addedHandler);
    },
    remove: function () {
        this.el.removeEventListener("child-attached", this.addedHandler);
        this.el.removeEventListener("child-detached", this.addedHandler);
    },
    tick: function (t, dt) {
        if (!this.data.instancedCopy) {
            return;
        }

        const mesh = this.data.instancedCopy.getObject3D("mesh");
        if (mesh instanceof THREE.Mesh) {
            const grassCount = mesh.el.querySelectorAll(".grass").length;

            // get camera
            const camera = this.el.sceneEl.camera;
            const frustum = new THREE.Frustum().setFromProjectionMatrix(
                new THREE.Matrix4().multiplyMatrices(
                    camera.projectionMatrix,
                    camera.matrixWorldInverse
                )
            );

            // update mesh if grass changed
            if (grassCount !== this.lastGrassCount || !mesh.boundingSphere) {
                this.lastGrassCount = grassCount;
                mesh.computeBoundingSphere();
                console.log(this.data.instancedCopy.id, "made bounding sphere");
            }

            // update mesh visibility
            const oldVisible = mesh.visible;
            mesh.visible = frustum.intersectsSphere(mesh.boundingSphere);
            if (oldVisible !== mesh.visible) {
                console.log(this.data.instancedCopy.id, "replaced by", mesh.visible);
            }
        }
    },
    addedHandler: function () {
        this.updateBoundingSphere();
    },
    updateBoundingSphere: function () {
        this.el.object3D.updateMatrixWorld(true);
        this.el.object3D.traverse((node) => {
            const g = node?.geometry;
            if (g) {
                g.computeBoundingSphere();
            }
        });
        if (this.data.instancedCopy?.object3D) {
            this.data.instancedCopy.object3D.traverse((node) => {
                const g = node?.geometry;
                if (g) {
                    g.computeBoundingSphere();
                }
            });
        }
    },
});

AFRAME.registerComponent('grass-particles', {
    dependencies: [
        "terrain-tile",
        "position",
        "compute-spherical-bounding-box",
    ],
    schema: {
        origin: { type: 'vec3', default: {x: 0, y: 0, z: 0} },
    },
    init: function () {
        this.innerAddGrass = this.addGrass.bind(this);
        this.innerRemoveGrass = this.removeGrass.bind(this);
        this.el.addEventListener('add-grass', this.innerAddGrass);
        this.el.addEventListener('remove-grass', this.innerRemoveGrass);
    },
    addGrass: function () {
        const meshes = [];
        this.el.object3D.traverse((node) => {
            if (node.isMesh) {
                meshes.push(node);
            }
        });
        const mesh = meshes[0];
        if (mesh) {
            const randomPoints = getRandomPointsOnMesh(mesh, this.data.origin, 512);

            const updateTerrainWithGrass = () => {
                const particles = [];
                for (const {point, normal} of randomPoints) {
                    const particle = document.createElement('a-entity');
                    particle.setAttribute('class', 'grass');
                    particle.setAttribute('position', `${point.x} ${point.y} ${point.z}`);
                    const model = document.createElement('a-entity');
                    model.setAttribute('rotation', '90 0 0');
                    const url = characterModels.get("GRASS");
                    const iModel = getBuildingLodHash(url, 24000, "auto", this.el.id); // added grass chunk
                    model.setAttribute('instanced-mesh-member', `mesh: #${iModel};`);
                    this.el.setAttribute("compute-spherical-bounding-box", {
                        instancedCopy: `#${iModel}`,
                    });

                    particle.appendChild(model);
                    particle.object3D.up = normal;
                    particle.object3D.lookAt(new THREE.Vector3().copy(point).add(new THREE.Vector3().random()));
                    this.el.appendChild(particle);
                    model.components.rotation.update({x: 0, y: 0, z: 0});
                    model.object3D.updateMatrix();
                    particle.components.position.update({x: 0, y: 0, z: 0});
                    particle.object3D.updateMatrix();
                    particles.push(particle);
                }
                this.el.object3D.parent.matrixWorldAutoUpdate = true;
                this.el.object3D.matrixWorldAutoUpdate = true;
                this.el.object3D.updateWorldMatrix(false, true);
                for (const particle of particles) {
                    particle.object3D.matrixAutoUpdate = false;
                    particle.object3D.matrixWorldAutoUpdate = false;
                }
                this.el.object3D.matrixWorldAutoUpdate = false;
                this.el.object3D.parent.matrixWorldAutoUpdate = false;
            };

            const str = characterModels.get("GRASS");
            const elId = getBuildingLodHash(str, 24000, "auto", this.el.id); // grass mode
            const shipMesh = document.querySelector(`#${elId}`);
            const m = shipMesh.getObject3D("mesh");
            if (m) {
                updateTerrainWithGrass();
            } else {
                shipMesh.addEventListener("model-loaded", (e) => {
                    updateTerrainWithGrass();
                });
            }
        } else {
            this.el.addEventListener('model-loaded', this.innerAddGrass);
        }
    },
    removeGrass: function () {
        const grasses = Array.from(this.el.querySelectorAll('.grass'));
        for (const grass of grasses) {
            grass.parentNode.removeChild(grass);
        }
    },
    remove: function () {
        this.el.removeEventListener('add-grass', this.innerAddGrass);
        this.el.removeEventListener('remove-grass', this.innerRemoveGrass);
    },
});

AFRAME.registerSystem('tree-particles', {
    schema: {},
    init: function () {
        this.treeMap = new Map();
    },
    registerTree: function (tEl, el) {
        if (!this.treeMap.has(tEl)) {
            this.treeMap.set(tEl, []);
        }
        this.treeMap.get(tEl).push(el);
    },
    unregisterTree: function (tEl, el) {
        if (!this.treeMap.has(tEl)) {
            return;
        }
        const arr = this.treeMap.get(tEl);
        const idx = arr.indexOf(el);
        if (idx >= 0) {
            arr.splice(idx, 1);
        }
    },
    getHiddenObjects(position) {
        const tEls = Array.from(this.treeMap.entries()).filter(([tEl]) => new THREE.Vector3().copy(tEl.components['tree-particles'].data.origin).distanceTo(position) <= 30);
        return tEls.reduce((acc, [,arr]) => [...acc, ...arr], []);
    },
});

AFRAME.registerComponent('tree-regrow', {
    schema: {
        trigger: {
            default: "none", oneOf: ["none", "grow", "shrink"]
        },
    },
    init: function () {
        this.lastTick = null;
        this.begin = false;
    },
    update: function (oldData) {
        if (oldData.trigger !== this.data.trigger && ["grow", "shrink"].includes(this.data.trigger)) {
            this.begin = true;
        }
    },
    tick: function (t) {
        if (this.begin === true) {
            this.lastTick = t / 1000;
            this.begin = false;
            return;
        }
        if (this.data.trigger === "shrink" && this.lastTick + 60 <= t / 1000) {
            this.el.setAttribute("tree-regrow", "trigger: grow;");
            const c = this.el.components['rise-out-of-ground'];
            c.done = false;
            c.begin = false;
            c.active = false;
            c.reverse = false;
        }
    },
});

AFRAME.registerComponent('tree-particles', {
    dependencies: ["terrain-tile", "position"],
    schema: {
        origin: { type: 'vec3', default: {x: 0, y: 0, z: 0} },
    },
    init: function () {
        this.innerAddGrass = this.addGrass.bind(this);
        this.innerRemoveGrass = this.removeGrass.bind(this);
        this.addedHandlers = false;
        this.system = this.el.sceneEl.systems['tree-particles'];
    },
    tick: function () {
        if (!this.addedHandlers && spawnTreesNow) {
            this.el.addEventListener('add-tree', this.innerAddGrass);
            this.el.addEventListener('remove-tree', this.innerRemoveGrass);
            this.addedHandlers = true;
            return
        }
        if (this.addedHandlers && !spawnTreesNow) {
            this.el.removeEventListener('add-tree', this.innerAddGrass);
            this.el.removeEventListener('remove-tree', this.innerRemoveGrass);
            this.addedHandlers = false;
        }
    },
    addGrass: function () {
        const meshes = [];
        this.el.object3D.traverse((node) => {
            if (node.isMesh) {
                meshes.push(node);
            }
        });
        const mesh = meshes[0];
        if (mesh) {
            const type = "TREE";
            const str = characterModels.get(type);
            const meshId = getBuildingLodHash(str, 2048, "auto"); // tree mesh TODO make tree mesh like grass mesh
            const randomPoints = getRandomPointsOnMesh(mesh, this.data.origin, 16);

            const updateTerrainWithGrass = () => {
                const particles = [];
                for (const {point, normal} of randomPoints) {
                    const particle = document.createElement('a-entity');
                    particle.setAttribute('class', 'tree');
                    particle.setAttribute('position', `${point.x} ${point.y} ${point.z}`);
                    const model = document.createElement('a-entity');
                    model.setAttribute("class", "data");
                    model.setAttribute('rotation', '90 0 0');
                    getBuildingLodHash(str, 2048, "auto"); // tree mode apearantly
                    model.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; memberMesh: true;`);
                    model.setAttribute('hide-from-camera', '');
                    particle.setAttribute("networked", "template: #tree-template; attachTemplateToLocal: false;");
                    particle.appendChild(model);
                    particle.object3D.up = normal;
                    particle.object3D.lookAt(new THREE.Vector3().copy(point).add(new THREE.Vector3().random()));
                    this.el.appendChild(particle);
                    model.components.rotation.update({x: 0, y: 0, z: 0});
                    model.object3D.updateMatrix();
                    particle.components.position.update({x: 0, y: 0, z: 0});
                    particle.object3D.updateMatrix();
                    this.system.registerTree(this.el, particle);

                    // make data to make tree hittable
                    particle.setAttribute("building", type.toString().toLowerCase());
                    particle.setAttribute("npc-faction", "nature");
                    particle.setAttribute("building-health", "health: 400");
                    particle.setAttribute("building-death", "");
                    particle.setAttribute("tree-regrow", "trigger: grow;");
                    particle.setAttribute("rise-out-of-ground", {
                        position: point.clone(),
                        tree: true,
                    });
                    particles.push(particle);

                    // make data to hit tree
                    particle.makeHitReady = () => {
                        const entity = document.createElement("a-entity");
                        entity.setAttribute("class", "building-hit-node");
                        entity.setAttribute("npc-faction", particle.components['npc-faction'].data);
                        entity.setAttribute("npc-finder", "active: false;"); // building node for tree
                        entity.setAttribute("building-npc-node", "");
                        entity.setAttribute("set-building-id", "");
                        particle.sceneEl.object3D.add(entity.object3D);
                        entity.object3D.position.copy(particle.object3D.position);
                        particle.sceneEl.object3D.remove(entity.object3D);
                        particle.setAttribute("building-health", "health: 400");
                        particle.setAttribute("tree-regrow", "trigger: none;");
                        particle.appendChild(entity);
                    };
                    particle.makeHitGone = () => {
                        const entities = Array.from(particle.querySelectorAll(".building-hit-node"));
                        for (const entity of entities) {
                            particle.removeChild(entity);
                        }
                        particle.setAttribute("tree-regrow", "trigger: shrink;");
                    };
                }
                this.el.object3D.parent.matrixWorldAutoUpdate = true;
                this.el.object3D.matrixWorldAutoUpdate = true;
                this.el.object3D.updateWorldMatrix(false, true);
                for (const particle of particles) {
                    particle.object3D.matrixAutoUpdate = true;
                    particle.object3D.matrixWorldAutoUpdate = true;
                }
                this.el.object3D.matrixWorldAutoUpdate = true;
                this.el.object3D.parent.matrixWorldAutoUpdate = true;
            };
            const treeMesh = document.querySelector(`#${meshId}`);
            if (treeMesh.getObject3D("mesh")) {
                updateTerrainWithGrass();
            } else {
                treeMesh.addEventListener("model-loaded", () => {
                    updateTerrainWithGrass();
                });
            }
        } else {
            this.el.addEventListener('model-loaded', this.innerAddGrass);
        }
    },
    removeGrass: function () {
        const trees = Array.from(this.el.querySelectorAll('.tree'));
        for (const tree of trees) {
            tree.parentNode.removeChild(tree);
            this.system.unregisterTree(this.el, tree);
        }
    },
    remove: function () {
        if (this.addedHandlers) {
            this.el.removeEventListener('add-tree', this.innerAddGrass);
            this.el.removeEventListener('remove-tree', this.innerRemoveGrass);
        }
    },
});

AFRAME.registerSystem('hide-from-camera', {
    dependencies: ['tree-particles'],
    schema: {},
    init: function () {
        this.hiddenObjects = [];
    },
    registerMe: function (el) {
        this.hiddenObjects.push(el);
    },
    unregisterMe: function (el) {
        const arr = this.hiddenObjects;
        const idx = arr.indexOf(el);
        if (idx >= 0) {
            arr.splice(idx, 1);
        }
    },
    getHiddenObjects: function () {
        return this.hiddenObjects;
    }
});

AFRAME.registerComponent('hide-from-camera', {
    schema: {},
    init: function () {
        this.elSet = new Set();
        this.lastVisible = false;
        this.system = this.el.sceneEl.systems['hide-from-camera'];
        this.system.registerMe(this.el);
    },
    remove: function () {
        this.system.unregisterMe(this.el);
    },
    addTree: function (el) {
        this.elSet.add(el);
        this.updateVisible();
    },
    removeTree: function (el) {
        this.elSet.delete(el);
        this.updateVisible();
    },
    updateVisible: function () {
        this.el.object3D.visible = this.elSet.size === 0;

        let shouldEmit = false;
        if (this.lastVisible !== this.el.object3D.visible) {
            shouldEmit = true;
            this.lastVisible = this.el.object3D.visible;
        }
        if (shouldEmit) {
            this.el.emit("object3DUpdated");
        }
    },
});

AFRAME.registerComponent("update-npc-position-entity", {
    schema: {},
    tick: function (t, dt) {
        const parent = this.el.parentElement;
        const center = this.el.parentElement.parentElement;
        const centerHeight = parent.object3D.getWorldPosition(new THREE.Vector3()).length();

        const scene = document.querySelector("a-scene");
        scene.object3D.attach(this.el.object3D);
        this.el.object3D.position.copy(this.el.object3D.getWorldPosition(new THREE.Vector3()).normalize().multiplyScalar(centerHeight));
        this.el.object3D.up = this.el.object3D.getWorldPosition(new THREE.Vector3()).normalize();
        this.el.object3D.lookAt(center.object3D.getWorldPosition(new THREE.Vector3()));
        parent.object3D.attach(this.el.object3D);
    },
});

AFRAME.registerComponent('hide-trees-from-camera', {
    schema: {},
    init: function () {
        this.oldIntersections = new Set();
    },
    tick: function (t, dt) {
        const origin = this.el.object3D.position.clone();
        const threeCamera = this.el.sceneEl.camera;
        const cameraDirection = threeCamera.getWorldPosition(new THREE.Vector3()).sub(origin.clone());
        const raycaster = new THREE.Raycaster(origin, cameraDirection.clone().normalize(), 0, cameraDirection.length());
        const objects = this.el.sceneEl.systems['tree-particles'].getHiddenObjects(origin).map(x => x.object3D);
        const newIntersections = raycaster.intersectObjects(objects, true).map(x => x.object);

        const newSet = new Set(newIntersections);
        const oldSet = this.oldIntersections;
        const addSet = newSet.difference(oldSet);
        const removeSet = oldSet.difference(newSet);

        for (const object of addSet) {
            findParentAttribute(object.el, 'hide-from-camera').addTree(this);
        }
        for (const object of removeSet) {
            findParentAttribute(object.el, 'hide-from-camera').removeTree(this);
        }
        this.oldIntersections = newSet;
    },
});

AFRAME.registerComponent('has-terrain-tile-physics', {
    dependencies: ["terrain-tile", "position"],
    schema: {},
    init: function () {
        this.innerAddPhysics = this.addPhysics.bind(this);
        this.innerRemovePhysics = this.removePhysics.bind(this);

        this.hasActivePhysics = false;

        // if (this.el.getObject3D("mesh")) {
        //     this.innerAddPhysics();
        // } else {
        //     this.el.addEventListener("model-loaded", this.innerAddPhysics);
        // }
        this.el.addEventListener("add-physics", this.innerAddPhysics);
        this.el.addEventListener("remove-physics", this.innerRemovePhysics);
    },
    addPhysics: function () {
        const m = this.el.getObject3D("mesh");
        if (m) {
            this.el.setAttribute("ammo-body", "type: static; gravity: 0 0 0; emitCollisionEvents: true;");
            this.el.setAttribute("ammo-shape", "type: mesh; fit: auto;");
            this.hasActivePhysics = true;
        } else {
            this.el.addEventListener("model-loaded", this.innerAddPhysics, {
                once: true,
            });
        }
    },
    removePhysics: function () {
        this.el.removeAttribute("ammo-body");
        this.el.removeAttribute("ammo-shape");
        this.hasActivePhysics = false;
    },
    remove: function () {
        this.el.removeEventListener("model-loaded", this.innerAddPhysics);
        this.el.removeEventListener("add-physics", this.innerAddPhysics);
        this.el.removeEventListener("remove-physics", this.innerRemovePhysics);
    },
});

AFRAME.registerSystem('terrain-tile', {
    schema: {},
    init: function () {
        this.cameraPos = new THREE.Vector3();
        this.terrain = new Map();
    },
    tick: function (t, dt) {
        const cameraEl = document.querySelector("#camera-rig");
        let cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());
        cameraPos = cameraPos.normalize();
        this.cameraPos = cameraPos;
    },
    getCameraPos: function () {
        return this.cameraPos.clone();
    },
    getTerrainTiles: function () {
        return this.terrain;
    },
});

AFRAME.registerComponent('terrain-tile', {
    schema: {
        position: {
            type: "string",
            default: ""
        },
        type: {
            oneOf: ['none', 'terrain', 'port'],
            default: 'none',
        },
    },
    init: function () {
        this.tilePos = null;
        this.system = this.el.sceneEl.systems['terrain-tile'];
        this.elId = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
        this.el.setAttribute("id", this.elId);
    },
    update: function (oldData) {
        if (oldData.type === "terrain" && this.data.type !== "terrain") {
            const m = this.system.getTerrainTiles();
            m.delete(this.el);
        }
        if (!this.data.position) {
            this.tilePos = null;
            if (this.data.type === "terrain") {
                const m = this.system.getTerrainTiles();
                m.set(this.el, null);
            }
            return;
        }
        let tilePos = new THREE.Vector3();
        tilePos = tilePos.set.apply(tilePos, this.data.position.split(" "));
        tilePos = tilePos.normalize();
        this.tilePos = tilePos;
        if (this.data.type === "terrain") {
            const m = this.system.getTerrainTiles();
            m.set(this.el, this.tilePos);
        }
    },
    tick: function (t, dt) {
        const data = this.tilePos;
        if (!data) {
            return;
        }

        const tilePos = data;
        const cameraPos = this.system.getCameraPos();
        const cos45 = Math.acos(Math.PI / 4);
        if (cameraPos.dot(tilePos) > cos45 && this.el.object3D.visible === false) {
            this.el.object3D.visible = true;
        }
        if (cameraPos.dot(tilePos) <= cos45 && this.el.object3D.visible === true) {
            this.el.object3D.visible = false;
        }

        // auto update clickable
        {
            const className = "clickable";
            if (cameraPos.dot(tilePos) > cos45 && !this.el.classList.contains(className)) {
                this.el.classList.add(className);
                if (this.el.components['has-terrain-tile-physics']) {
                    this.el.emit("add-physics");
                }
                if (this.el.components['grass-particles']) {
                    this.el.emit("add-grass");
                }
            }
            if (cameraPos.dot(tilePos) <= cos45 && this.el.classList.contains(className)) {
                this.el.classList.remove(className);
                if (this.el.components['has-terrain-tile-physics']) {
                    this.el.emit("remove-physics");
                }
                if (this.el.components['grass-particles']) {
                    this.el.emit("remove-grass");
                }
            }
        }
        {
            const className = "tree-active";
            if (!this.el.classList.contains(className) && spawnTreesNow) {
                this.el.classList.add(className);
                if (this.el.components['tree-particles']) {
                    this.el.emit("add-tree");
                }
            }
            // if (this.el.classList.contains(className) && spawnTreesNow) {
            //     this.el.classList.remove(className);
            //     if (this.el.components['tree-particles']) {
            //         this.el.emit("remove-tree");
            //     }
            // }
        }
    },
});
