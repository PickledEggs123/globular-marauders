const pathfinder = new threePathfinding.Pathfinding();
const oceanPathfinder = new threePathfinding.Pathfinding();
const ZONE = 'level';

/**
 * nav
 *
 * Pathfinding system, using PatrolJS.
 */
AFRAME.registerSystem('globe-nav-projected', {
    navMesh: null,
    agents: new Set(),
    init: function () {
        this.navMesh = null;
    },

    /**
     * @param {THREE.Geometry} geometry
     */
    setNavMeshGeometry: function (geometry) {
        if (this.navMesh?.geometry.boundsTree) {
            this.navMesh.geometry.disposeBoundsTree();
        }
        this.navMesh = new THREE.Mesh(geometry);
        if (!this.navMesh.geometry.boundsTree) {
            this.navMesh.geometry.computeBoundsTree();
        }
    },

    /**
     * @return {THREE.Mesh}
     */
    getNavMesh: function () {
        return this.navMesh;
    },
});

AFRAME.registerComponent('model-loaded-bvh', {
    schema: {},
    init: function () {
        const updateTerrainWithGrass = () => {
            const meshes = [];
            this.el.object3D.traverse((node) => {
                if (node.isMesh) {
                    meshes.push(node);
                }
            });
            for (const mesh of meshes) {
                if (!mesh.geometry.boundsTree) {
                    mesh.geometry.computeBoundsTree();
                }
            }
        };
        const grassMesh = this.el;
        if (grassMesh.getObject3D("mesh")) {
            updateTerrainWithGrass();
        } else {
            grassMesh.addEventListener("model-loaded", () => {
                updateTerrainWithGrass();
            });
        }
    }
})

AFRAME.registerComponent('globe-nav-projected-mesh', {
    schema: {
        nodeName: {type: 'string'}
    },
    hasLoadedNavMesh: false,
    nodeName: "",
    init: function () {
        this.system = this.el.sceneEl.systems['globe-nav-projected'];
        this.hasLoadedNavMesh = false;
        this.nodeName = this.data.nodeName;
        this.el.addEventListener('object3dset', this.loadNavMesh.bind(this));
    },

    play: function () {
        if (!this.hasLoadedNavMesh) this.loadNavMesh();
    },

    loadNavMesh: function () {
        var self = this;
        const object = this.el.getObject3D('mesh');

        if (!object) return;

        let navMesh;
        object.traverse((node) => {
            if (node.isMesh &&
                (!self.nodeName || node.name === self.nodeName)) navMesh = node;
        });

        if (!navMesh) return;

        const navMeshGeometry = navMesh.geometry.clone();
        navMesh.updateWorldMatrix(true, false);
        navMeshGeometry.applyMatrix4(navMesh.matrixWorld);
        this.system.setNavMeshGeometry(navMeshGeometry);
        this.hasLoadedNavMesh = true;
        this.el.setAttribute("visible", "false");
    }
});

/**
 * nav
 *
 * Pathfinding system, using PatrolJS.
 */
AFRAME.registerSystem('globe-nav', {
    navMesh: null,
    buildingNavMesh: null,
    debugMesh: null,
    agents: new Set(),
    dynamicMap: null,
    schema: {
        debug: {
            type: "boolean",
            default: false,
        },
    },
    init: function () {
        this.navMesh = null;
        this.buildingNavMesh = null;
        this.agents = new Set();
    },

    insertGhostBuilding: function (el) {
        if (!this.dynamicMap) {
            return false;
        }

        const ret = this.dynamicMap.insertMesh(el);
        if (!ret) {
            return false;
        }
        const {
            spawnPoint,
        } = ret;
        if (el.hasAttribute("ghost-building")) {
            el.setAttribute("ghost-building", {
                spawnPoint,
            });
        }

        this.dynamicMap.innerUpdateEntireNavMesh();
        return true;
    },

    removeGhostBuilding: function (el) {
        if (!this.dynamicMap) {
            return;
        }

        this.dynamicMap.removeMesh(el);

        this.dynamicMap.innerUpdateEntireNavMesh();
    },

    /**
     * @param {THREE.Geometry | null} geometry
     */
    setNavMeshGeometry: function (geometry) {
        if (!this.dynamicMap && geometry) {
            this.dynamicMap = new window.NavMeshTriangles(geometry, this.sceneEl);
        }

        if (this.data.debug) {
            const scene = document.querySelector("a-scene").object3D;

            // draw red mesh for obb block
            if (this.debugObbMesh) {
                this.debugObbMesh.parent.remove(this.debugObbMesh);
                this.debugObbMesh?.material.dispose();
                this.debugObbMesh?.geometry.dispose();
                this.debugObbMesh = null;
            }
            const material2 = new THREE.LineBasicMaterial({ color: 0xffff0000 });
            const g2 = this.dynamicMap.getLineSegmentGeometry(true);
            this.debugObbMesh = new THREE.LineSegments(g2, material2);
            this.debugObbMesh.scale.set(1.001, 1.001, 1.001);
            scene.add(this.debugObbMesh);

            // draw blue mesh
            if (this.debugMesh) {
                this.debugMesh.parent.remove(this.debugMesh);
                this.debugMesh?.material.dispose();
                this.debugMesh?.geometry.dispose();
                this.debugMesh = null;
            }
            const material = new THREE.LineBasicMaterial({ color: 0xff0000ff });
            const g = this.dynamicMap.getLineSegmentGeometry();
            this.debugMesh = new THREE.LineSegments(g, material);
            this.debugMesh.scale.set(1.001, 1.001, 1.001);
            scene.add(this.debugMesh);

        }

        let buildingGeometry = null;
        if (!geometry) {
            geometry = this.dynamicMap.getGeometry();
            buildingGeometry = this.dynamicMap.getGeometry(true);
        }

        if (this.navMesh?.geometry.boundsTree) {
            this.navMesh.geometry.disposeBoundsTree();
        }
        this.navMesh = new THREE.Mesh(geometry);
        if (!this.navMesh.geometry.boundsTree) {
            this.navMesh.geometry.computeBoundsTree();
        }

        if (this.buildingNavMesh?.geometry.boundsTree) {
            this.buildingNavMesh.geometry.disposeBoundsTree();
        }
        if (buildingGeometry && buildingGeometry.index) {
            this.buildingNavMesh = new THREE.Mesh(buildingGeometry);
            if (!this.buildingNavMesh.geometry.boundsTree && this.buildingNavMesh.geometry.index) {
                this.buildingNavMesh.geometry.computeBoundsTree();
            } else {

            }
        } else {
            this.buildingNavMesh = new THREE.Mesh();
            if (!this.buildingNavMesh.geometry.boundsTree && this.buildingNavMesh.geometry.index) {
                this.buildingNavMesh.geometry.computeBoundsTree();
            }
        }

        geometry = geometry.clone();
        pathfinder.setZoneData(ZONE, threePathfinding.Pathfinding.createZone(geometry));
        Array.from(this.agents).forEach((agent) => agent.updateNavLocation());
    },

    /**
     * @return {THREE.Mesh}
     */
    getNavMesh: function () {
        return this.navMesh;
    },

    /**
     * @return {THREE.Mesh}
     */
    getBuildingNavMesh: function () {
        return this.buildingNavMesh;
    },

    /**
     * @param {NavAgent} ctrl
     */
    addAgent: function (ctrl) {
        this.agents.add(ctrl);
    },

    /**
     * @param {NavAgent} ctrl
     */
    removeAgent: function (ctrl) {
        this.agents.delete(ctrl);
    },

    /**
     * @param  {THREE.Vector3} start
     * @param  {THREE.Vector3} end
     * @param  {number} groupID
     * @return {Array<THREE.Vector3>}
     */
    getPath: function (start, end, groupID) {
        return this.navMesh
            ? groupID === null ? [] : pathfinder.findPath(start, end, ZONE, groupID)
            : null;
    },

    /**
     * @param {THREE.Vector3} position
     * @return {number}
     */
    getGroup: function (position) {
        return this.navMesh
            ? pathfinder.getGroup(ZONE, position)
            : null;
    },

    /**
     * @param  {THREE.Vector3} position
     * @param  {number} groupID
     * @return {Node}
     */
    getNode: function (position, groupID) {
        return this.navMesh
            ? pathfinder.getClosestNode(position, ZONE, groupID, true)
            : null;
    },

    /**
     * @param  {THREE.Vector3} start Starting position.
     * @param  {THREE.Vector3} end Desired ending position.
     * @param  {number} groupID
     * @param  {Node} node
     * @param  {THREE.Vector3} endTarget (Output) Adjusted step end position.
     * @return {Node} Current node, after step is taken.
     */
    clampStep: function (start, end, groupID, node, endTarget) {
        if (!this.navMesh) {
            endTarget.copy(end);
            return null;
        } else if (!node) {
            endTarget.copy(end);
            return this.getNode(end, groupID);
        }
        return pathfinder.clampStep(start, end, node, ZONE, groupID, endTarget);
    }
});

AFRAME.registerComponent('globe-nav-mesh', {
    schema: {
        nodeName: {type: 'string'}
    },
    hasLoadedNavMesh: false,
    nodeName: "",
    init: function () {
        this.system = this.el.sceneEl.systems['globe-nav'];
        this.hasLoadedNavMesh = false;
        this.nodeName = this.data.nodeName;
        this.el.addEventListener('object3dset', this.loadNavMesh.bind(this));
    },

    play: function () {
        if (!this.hasLoadedNavMesh) this.loadNavMesh();
    },

    loadNavMesh: function () {
        var self = this;
        const object = this.el.getObject3D('mesh');

        if (!object) return;

        let navMesh;
        object.traverse((node) => {
            if (node.isMesh &&
                (!self.nodeName || node.name === self.nodeName)) navMesh = node;
        });

        if (!navMesh) return;

        const navMeshGeometry = navMesh.geometry.clone();
        navMeshGeometry.computeBoundsTree();
        navMesh.updateWorldMatrix(true, false);
        navMeshGeometry.applyMatrix4(navMesh.matrixWorld);
        this.system.setNavMeshGeometry(navMeshGeometry);
        this.hasLoadedNavMesh = true;
        this.el.setAttribute("visible", "false");
    }
});

AFRAME.registerComponent('networked-globe-nav-agent', {
    schema: {
        start: {type: 'vec3'},
        destination: {type: 'vec3'},
        startTime: {type: 'number'},
        active: {default: false},
        speed: {default: 2},
        razeTarget: {
            type: 'selector',
            default: null,
        },
    },
    system: null,
    group: null,
    path: [],
    pathDistance: 0,
    init: function () {
        this.system = this.el.sceneEl.systems['globe-nav'];
        this.system.addAgent(this);
        this.group = null;
        this.pathDistance = 0;
        this.path = [];
    },
    remove: function () {
        this.system.removeAgent(this);
    },
    update: function () {
        this.path.length = 0;
        this.pathDistance = 0;
        this.el.object3D.position.copy(this.data.start || new THREE.Vector3());
    },
    updateNavLocation: function () {
        this.group = null;
        this.path = [];
        this.pathDistance = 0;
    },
    tick: function (t, dt) {
        const vDest = new THREE.Vector3();
        const vDelta = new THREE.Vector3();
        const vNext = new THREE.Vector3();

        const el = this.el;
        const data = this.data;
        if (!data.active) return;
        const time = t / 1000 - data.startTime / 1000;
        const pathDistance = data.speed * time;

        const object3D = this.el.object3D;
        const pos = object3D.getWorldPosition(new THREE.Vector3());

        const cameraEl = document.querySelector("#camera-rig");
        const cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());

        const cameraDistance = pos.distanceTo(cameraPos);
        object3D.visible = cameraDistance < 20;

        // Use PatrolJS pathfinding system to get the shortest path to target.
        if (!this.path.length) {
            const position = new THREE.Vector3().copy(data.start);
            object3D.position.copy(position);
            this.group = this.group || this.system.getGroup(position);
            this.path = this.system.getPath(position, vDest.copy(data.destination), this.group) || [];
            el.emit('navigation-start');
        }

        // If no path is found, exit.
        if (!this.path.length) {
            // console.warn('[nav] Unable to find path to %o.', data.destination);
            this.el.setAttribute("networked-globe-nav-agent", {
                active: false,
            });
            el.emit('navigation-end');
            el.emit('navigation-group-change');
            el.object3D.position.copy(vDest);
            this.pathDistance = pathDistance;
            this.group = null;
            el.emit('navigation-group-changed');
            return;
        }

        while (this.path.length && pathDistance >= 0 && pathDistance - this.pathDistance >= 0) {
            // Current segment is a vector from current position to next waypoint.
            const vCurrent = el.object3D.position;
            const vWaypoint = this.path[0];
            vDelta.subVectors(vWaypoint, vCurrent);

            const distance = vDelta.length();
            let gazeTarget;
            let shouldBreak = false;

            const tickDistance = pathDistance - this.pathDistance;
            if (distance <= tickDistance) {
                // If <1 step from current waypoint, discard it and move toward next.
                this.path.shift();
                this.pathDistance += distance;

                // After discarding the last waypoint, exit pathfinding.
                if (!this.path.length) {
                    this.el.setAttribute("networked-globe-nav-agent", {
                        active: false,
                    });
                    if (this.data.razeTarget) {
                        this.data.razeTarget.emit("raze");
                    }
                    el.emit('navigation-end');
                    return;
                }

                vNext.copy(vWaypoint);
                gazeTarget = this.path[0];
            } else {
                // If still far away from next waypoint, find next position for
                // the current frame.
                this.pathDistance += tickDistance;
                vNext.copy(vDelta.setLength(tickDistance)).add(vCurrent);
                gazeTarget = vWaypoint;
                shouldBreak = true;
            }

            vCurrent.copy(vNext);

            // Look at the next waypoint.
            // gazeTarget.y = vCurrent.y;
            el.object3D.up = new THREE.Vector3().copy(vCurrent).normalize();
            el.object3D.lookAt(gazeTarget);

            if (shouldBreak) {
                break;
            }
        }
    },
});

AFRAME.registerComponent('globe-nav-agent', {
    schema: {
        destination: {type: 'vec3'},
        active: {default: false},
        speed: {default: 2},
        razeTarget: {
            type: 'selector',
            default: null,
        },
    },
    system: null,
    group: null,
    path: [],
    init: function () {
        this.system = this.el.sceneEl.systems['globe-nav'];
        this.system.addAgent(this);
        this.group = null;
        this.path = [];
        this.material = new THREE.LineBasicMaterial({ color: 0xffffff });
        this.geometry = new THREE.BufferGeometry().setFromPoints([]);
        this.line = new THREE.Line(this.geometry, this.material);
        this.debugId = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
    },
    remove: function () {
        this.system.removeAgent(this);
        if (this.el.sceneEl.object3DMap[`line-debug-${this.debugId}`]) {
            this.el.sceneEl.removeObject3D(`line-debug-${this.debugId}`);
        }
    },
    update: function () {
        this.path.length = 0;
    },
    updateNavLocation: function () {
        this.group = null;
        this.path = [];
    },
    tick: function (t, dt) {
        const vDest = new THREE.Vector3();
        const vDelta = new THREE.Vector3();
        const vNext = new THREE.Vector3();

        const el = this.el;
        const data = this.data;
        if (!data.active) return;
        const speed = data.speed * dt / 1000;

        const object3D = this.el.object3D;
        const pos = object3D.getWorldPosition(new THREE.Vector3());

        const cameraEl = document.querySelector("#camera-rig");
        const cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());

        const cameraDistance = pos.distanceTo(cameraPos);
        object3D.visible = cameraDistance < 20;

        // Use PatrolJS pathfinding system to get the shortest path to target.
        if (!this.path.length) {
            const position = this.el.object3D.position;
            if (position.length() === 0) {
                position.copy(data.destination);
            }
            this.group = this.group || this.system.getGroup(position);
            this.path = this.system.getPath(position, vDest.copy(data.destination), this.group) || [];
            el.emit('navigation-start');
        }

        const scene = document.querySelector("a-scene");
        if (el.classList.contains(`${scene.components['coin-purse'].activeUnit}`)) {
            if (this.el.sceneEl.object3DMap[`line-debug-${this.debugId}`]) {
                this.el.sceneEl.removeObject3D(`line-debug-${this.debugId}`);
            }
            this.geometry.dispose();
            this.geometry = new THREE.BufferGeometry().setFromPoints([this.el.object3D.position, this.el.object3D.position, ...this.path].map(x => new THREE.Vector3().addVectors(x, x.clone().normalize())));
            this.geometry.computeBoundingSphere();
            this.line = new THREE.Line(this.geometry, this.material);
            this.el.sceneEl.setObject3D(`line-debug-${this.debugId}`, this.line);
        } else {
            if (this.el.sceneEl.object3DMap[`line-debug-${this.debugId}`]) {
                this.el.sceneEl.removeObject3D(`line-debug-${this.debugId}`);
            }
        }

        // If no path is found, exit.
        if (!this.path.length) {
            // console.warn('[nav] Unable to find path to %o.', data.destination);
            this.el.setAttribute("globe-nav-agent", "active: false;");
            el.emit('navigation-end');
            el.emit('navigation-group-change');
            el.object3D.position.copy(vDest);
            this.group = null;
            if (this.el.sceneEl.object3DMap[`line-debug-${this.debugId}`]) {
                this.el.sceneEl.removeObject3D(`line-debug-${this.debugId}`);
            }
            el.emit('navigation-group-changed');
            return;
        }

        // Current segment is a vector from current position to next waypoint.
        const vCurrent = el.object3D.position;
        const vWaypoint = this.path[0];
        vDelta.subVectors(vWaypoint, vCurrent);

        const distance = vDelta.length();
        let gazeTarget;

        if (distance <= speed) {
            // If <1 step from current waypoint, discard it and move toward next.
            this.path.shift();

            // After discarding the last waypoint, exit pathfinding.
            if (!this.path.length) {
                this.el.setAttribute("globe-nav-agent", "active: false;");
                if (this.data.razeTarget) {
                    this.data.razeTarget.emit("raze");
                }
                el.emit('navigation-end');
                return;
            }

            vNext.copy(vDelta.clone().add(vCurrent));
            gazeTarget = this.path[0];
        } else {
            // If still far away from next waypoint, find next position for
            // the current frame.
            vNext.copy(vDelta.setLength(speed)).add(vCurrent);
            gazeTarget = vWaypoint;
        }

        // Look at the next waypoint.
        // gazeTarget.y = vCurrent.y;
        el.object3D.up = new THREE.Vector3().copy(vCurrent).normalize();
        el.object3D.lookAt(gazeTarget);

        vCurrent.copy(vNext);
    },
    walkToDestination: function (destination1, active, wizardWalk) {
        const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3).add(new THREE.Vector3().random().multiplyScalar(2).subScalar(1)), destination1.clone().negate());
        const m = findParentScene(this.el)?.systems['globe-nav'].getNavMesh();
        if (!m) {
            return;
        }
        const intersections = raycaster.intersectObject(m);
        if (intersections[0]) {
            const destination2 = intersections[0].point.clone();
            if (wizardWalk) {
                this.el.emit("moba-move", destination1.clone());
            } else {
                this.el.setAttribute("globe-nav-agent", `active: ${active}; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
            }
        }
    },
});
