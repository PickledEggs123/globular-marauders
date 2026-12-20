/**
 * nav
 *
 * Pathfinding system, using PatrolJS.
 */
AFRAME.registerSystem('globe-ocean-nav', {
    navMesh: null,
    agents: new Set(),
    init: function () {
        this.navMesh = null;
        this.agents = new Set();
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
        oceanPathfinder.setZoneData(ZONE, threePathfinding.Pathfinding.createZone(geometry));
        Array.from(this.agents).forEach((agent) => agent.updateNavLocation());
    },

    /**
     * @return {THREE.Mesh}
     */
    getNavMesh: function () {
        return this.navMesh;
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
            ? groupID === null ? [] : oceanPathfinder.findPath(start, end, ZONE, groupID)
            : null;
    },

    /**
     * @param {THREE.Vector3} position
     * @return {number}
     */
    getGroup: function (position) {
        return this.navMesh
            ? oceanPathfinder.getGroup(ZONE, position)
            : null;
    },

    /**
     * @param  {THREE.Vector3} position
     * @param  {number} groupID
     * @return {Node}
     */
    getNode: function (position, groupID) {
        return this.navMesh
            ? oceanPathfinder.getClosestNode(position, ZONE, groupID, true)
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
        return oceanPathfinder.clampStep(start, end, node, ZONE, groupID, endTarget);
    }
});

AFRAME.registerComponent('globe-ocean-nav-mesh', {
    schema: {
        nodeName: {type: 'string'}
    },
    hasLoadedNavMesh: false,
    nodeName: "",
    init: function () {
        this.system = this.el.sceneEl.systems['globe-ocean-nav'];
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

AFRAME.registerComponent('globe-ocean-nav-agent', {
    schema: {
        destination: {type: 'vec3'},
        active: {default: false},
        speed: {default: 2}
    },
    system: null,
    group: null,
    path: [],
    init: function () {
        this.system = this.el.sceneEl.systems['globe-ocean-nav'];
        this.system.addAgent(this);
        this.group = null;
        this.path = [];
    },
    remove: function () {
        this.system.removeAgent(this);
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

        if (!el.components['ammo-body']?.body) {
            return;
        }
        if (!el.components['globe-ship-controls']) return;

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

        // If no path is found, exit.
        if (!this.path.length) {
            // console.warn('[nav] Unable to find path to %o.', data.destination);
            this.el.setAttribute("globe-ocean-nav-agent", "active: false;");
            el.emit('navigation-end');
            el.object3D.position.copy(vDest);
            // console.log(el.object3D.position);
            el.components['globe-ship-controls'].onKeyUp({code: "KeyW"});
            el.components['globe-ship-controls'].onKeyUp({code: "KeyD"});
            el.components['globe-ship-controls'].onKeyUp({code: "KeyA"});
            this.group = null;
            return;
        }

        // Current segment is a vector from current position to next waypoint.
        const vCurrent = new THREE.Vector3().copy(convertAmmoToThree(el.components['ammo-body']?.body.getWorldTransform().getOrigin()) ?? el.object3D.position);
        const vWaypoint = this.path[0];
        vDelta.subVectors(vWaypoint, vCurrent);

        const distance = vDelta.length();
        let gazeTarget;

        if (distance < 4) {
            // If <1 step from current waypoint, discard it and move toward next.
            this.path.shift();

            // After discarding the last waypoint, exit pathfinding.
            if (!this.path.length) {
                this.el.setAttribute("globe-ocean-nav-agent", "active: false;");
                el.emit('navigation-end');
                el.components['globe-ship-controls'].onKeyUp({code: "KeyW"});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyD"});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyA"});
                return;
            }

            vNext.copy(vCurrent);
            gazeTarget = this.path[0];
        } else {
            // If still far away from next waypoint, find next position for
            // the current frame.
            vNext.copy(vDelta.setLength(speed)).add(vCurrent);
            gazeTarget = vWaypoint;
        }

        // Look at the next waypoint.
        // gazeTarget.y = vCurrent.y;
        // |  x  y  z |
        // | ax ay az |
        // | bx by bz |
        const getDeterminant = () => {
            const a = vCurrent.clone().normalize();
            const v1 = new THREE.Vector3(0, 0, -1).applyQuaternion(convertAmmoToThree(el.components['ammo-body']?.body.getWorldTransform().getRotation()));
            const v2 = gazeTarget.clone().sub(vCurrent.clone()).normalize();

            // make two vectors for determinant
            let ax = v1.x;
            let ay = v1.y;
            let az = v1.z;
            let bx = v2.x;
            let by = v2.y;
            let bz = v2.z;

            // make basis matrix for sphere
            let aVec = new THREE.Vector3().set(ax, ay, az).normalize();
            let bVec = new THREE.Vector3().set(bx, by, bz).normalize();
            const basisY = aVec.clone().normalize();
            const basisZ = a.clone().normalize();
            const basisX = new THREE.Vector3().crossVectors(basisY, basisZ);
            const basis = new THREE.Matrix4().makeBasis(basisX, basisY, basisZ).invert();

            // apply basis matrix
            aVec = aVec.applyMatrix4(basis);
            bVec = bVec.applyMatrix4(basis);
            ax = aVec.x;
            ay = aVec.y;
            az = aVec.z;
            bx = bVec.x;
            by = bVec.y;
            bz = bVec.z;

            let det = ax * by + ay * bz + az * bx - ay * bx - az * by - ax * bz;
            if (isNaN(det)) {
                return 0;
            }
            if (aVec.dot(bVec) < 0) {
                det += Math.sign(det);
            }
            return det;
        };
        const det = getDeterminant();
        if (det < 0) {
            if (Math.random() * 0.5 < Math.abs(det)) {
                el.components['globe-ship-controls'].onKeyDown({code: "KeyD", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyA", synthetic: true});
            } else {
                el.components['globe-ship-controls'].onKeyUp({code: "KeyA", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyD", synthetic: true});
            }
        } else if (det > 0) {
            if (Math.random() * 0.33 < Math.abs(det)) {
                el.components['globe-ship-controls'].onKeyDown({code: "KeyA", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyD", synthetic: true});
            } else {
                el.components['globe-ship-controls'].onKeyUp({code: "KeyD", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyA", synthetic: true});
            }
        } else {
            el.components['globe-ship-controls'].onKeyUp({code: "KeyA", synthetic: true});
            el.components['globe-ship-controls'].onKeyUp({code: "KeyD", synthetic: true});
        }

        if (Math.abs(det) < 0.1) {
            el.components['globe-ship-controls'].onKeyDown({code: "KeyW", synthetic: true});
        } else {
            el.components['globe-ship-controls'].onKeyUp({code: "KeyW", synthetic: true});
        }
    },
});
