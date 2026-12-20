window.spawnNpcsFlag = false;
AFRAME.registerComponent('set-building-id', {
    schema: {},
    init: function () {
        this.elId = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
        this.el.setAttribute("id", this.elId);
    },
});

AFRAME.registerComponent('npc-spawner', {
    schema: {},
    multiple: true,
    init: function () {
        if (this.el.id) {
            this.elId = this.el.id;
        } else {
            this.elId = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
            this.el.setAttribute("id", this.elId);
        }
        this.currentNpcId = null;
        this.initFiniteStateMachine();
        this.innerInitFiniteStateMachine = this.initFiniteStateMachine.bind(this)
        this.innerTransition = this.transition.bind(this);
        this.innerHandleDead = this.handleDead.bind(this);
        this.el.addEventListener('found-nearest-building', this.innerInitFiniteStateMachine);
        this.el.addEventListener('transition', this.innerTransition);
        this.el.addEventListener('dead', this.innerHandleDead);
    },
    initFiniteStateMachine: function () {
        const building = this.el.components['building'];
        if (!building.nearestBuildingType || this.isReady) {
            return;
        }
        this.isHome = true;
        this.otherBuildings = new Map();
        for (const [key, value] of building.nearestBuildingType.entries()) {
            this.otherBuildings.set(key, value);
        }
        if (this.otherBuildings.has('home')) {
            this.otherBuildings.delete('home');
        }
        this.isReady = true;
        setTimeout(() => {
            this.innerTransition();
        }, 10_000);
    },
    transition: function (evt) {
        const npcId = evt?.detail?.npcId ?? null;
        const startTime = evt?.detail?.startTime ?? null
        if (!this.isReady) {
            setTimeout(() => {
                this.innerTransition(evt);
            }, 10_000);
            return;
        }
        if (!window.spawnNpcsFlag) {
            setTimeout(() => {
                this.innerTransition(evt);
            }, 10_000);
            return;
        }
        if (npcId && npcId !== this.currentNpcId) {
            return;
        }
        if (this.isHome) {
            const arr = Array.from(this.otherBuildings.values());
            this.otherBuilding = arr[Math.floor(Math.random() * arr.length)];
            if (this.otherBuilding) {
                this.isHome = false;
                if (this.currentNpcId) {
                    updateWalkingNpc(this.currentNpcId, this.otherBuilding, startTime);
                } else {
                    this.currentNpcId = addWalkingNpc(this.elId, this.el, this.otherBuilding, startTime);
                }
            }
        } else {
            this.isHome = true;
            if (this.currentNpcId) {
                updateWalkingNpc(this.currentNpcId, this.el, startTime);
            } else {
                this.currentNpcId = addWalkingNpc(this.elId, this.otherBuilding, this.el, startTime);
            }
            this.otherBuilding = undefined;
        }
    },
    handleDead: function (evt) {
        const npcId = evt?.detail ?? null;
        if (!this.isReady) {
            setTimeout(() => {
                this.innerHandleDead(evt);
            }, 10_000);
            return;
        }
        if (npcId && npcId !== this.currentNpcId) {
            return;
        }
        if (npcId && npcId === this.currentNpcId) {
            this.el.removeAttribute(`npc-spawner__${this.id}`);
        }
    },
    remove: function () {
        this.el.removeEventListener('found-nearest-building', this.innerInitFiniteStateMachine);
        this.el.removeEventListener('transition', this.innerTransition);
        this.el.removeEventListener('dead', this.innerHandleDead);
    },
});

AFRAME.registerComponent('pirate-spawner', {
    schema: {},
    multiple: true,
    init: function () {
        if (this.el.id) {
            this.elId = this.el.id;
        } else {
            this.elId = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
            this.el.setAttribute("id", this.elId);
        }
        this.currentNpcId = null;
        this.initFiniteStateMachine();
        this.innerInitFiniteStateMachine = this.initFiniteStateMachine.bind(this)
        this.innerTransition = this.transition.bind(this);
        this.innerHandleDead = this.handleDead.bind(this);
        this.el.addEventListener('found-nearest-building', this.innerInitFiniteStateMachine);
        this.el.addEventListener('transition', this.innerTransition);
        this.el.addEventListener('dead', this.innerHandleDead);
    },
    initFiniteStateMachine: function () {
        const building = this.el.components['pirate-port'];
        if (!building.nearestPorts || this.isReady) {
            return;
        }
        this.isHome = true;
        this.otherPorts = [...building.nearestPorts];
        this.isReady = true;
        setTimeout(() => {
            this.innerTransition();
        }, 10_000);
    },
    transition: function (evt) {
        const npcId = evt?.detail ?? null;
        if (!this.isReady) {
            setTimeout(() => {
                this.innerTransition(evt);
            }, 10_000);
            return;
        }
        if (!window.spawnNpcsFlag) {
            setTimeout(() => {
                this.innerTransition(evt);
            }, 10_000);
            return;
        }
        if (npcId && npcId !== this.currentNpcId) {
            return;
        }
        if (this.isHome) {
            const arr = this.otherPorts;
            this.otherPort = arr[Math.floor(Math.random() * arr.length)];
            if (this.otherPort) {
                this.isHome = false;
                if (this.currentNpcId) {
                    updatePirateShip(this.currentNpcId, this.otherPort);
                } else {
                    this.currentNpcId = addPirateShip(this.elId, this.el, this.otherPort);
                }
            }
        } else {
            this.isHome = true;
            if (this.currentNpcId) {
                updatePirateShip(this.currentNpcId, this.el);
            } else {
                this.currentNpcId = addPirateShip(this.elId, this.otherPort, this.el);
            }
            this.otherPort = undefined;
        }
    },
    handleDead: function (evt) {
        const npcId = evt?.detail ?? null;
        if (!this.isReady) {
            setTimeout(() => {
                this.innerHandleDead(evt);
            }, 10_000);
            return;
        }
        if (npcId && npcId !== this.currentNpcId) {
            return;
        }
        if (npcId && npcId === this.currentNpcId) {
            this.el.removeAttribute(`pirate-spawner__${this.id}`);
        }
    },
    remove: function () {
        this.el.removeEventListener('found-nearest-building', this.innerInitFiniteStateMachine);
        this.el.removeEventListener('transition', this.innerTransition);
        this.el.removeEventListener('dead', this.innerHandleDead);
    },
});

AFRAME.registerComponent('npc-agent', {
    schema: {
        building: {type: 'selector'}
    },
    init: function () {
        this.startTime = null;
        this.innerBeginTransition = this.beginTransition.bind(this);
        this.innerHandleDead = this.handleDead.bind(this);
        this.el.addEventListener("navigation-end", this.innerBeginTransition);
        this.el.addEventListener("dead", this.innerHandleDead);
    },
    tick: function (t, dt) {
        this.startTime = t;
    },
    beginTransition: function () {
        if (!this.data.building) {
            return;
        }
        this.data.building.emit('transition', {
            npcId: this.el.id,
            startTime: this.startTime,
        });
    },
    handleDead: function () {
        if (!this.data.building) {
            return;
        }
        this.data.building.emit('dead', this.el.id);
    },
    remove: function () {
        this.el.removeEventListener("navigation-end", this.innerBeginTransition);
        this.el.removeEventListener("dead", this.innerHandleDead);
    },
});

AFRAME.registerComponent('npc-faction', {
    schema: {
        type: 'string',
        default: ''
    },
});

AFRAME.registerComponent('pirate-aim', {
    schema: {},
    init: function () {
        this.target = null;
        this.prevTarget = null;
    },
    tick: function (t, dt) {
        const el = this.el;
        if (!this.target) {
            if (this.prevTarget) {
                el.components['globe-ship-controls'].onKeyUp({code: "KeyW", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyD", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyA", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyE", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyQ", synthetic: true});
            }
            this.prevTarget = this.target;
            return;
        }
        this.prevTarget = this.target;

        const vPos = new THREE.Vector3().copy(convertAmmoToThree(el.components['ammo-body']?.body.getWorldTransform().getOrigin()));
        const vForward = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion().copy(convertAmmoToThree(el.components['ammo-body']?.body.getWorldTransform().getRotation())));
        const vTargetPos = new THREE.Vector3().copy(convertAmmoToThree(this.target.components['ammo-body']?.body?.getWorldTransform().getOrigin()) ?? this.target.object3D.position);

        // Look at the next waypoint.
        // gazeTarget.y = vCurrent.y;
        // |  x  y  z |
        // | ax ay az |
        // | bx by bz |
        const getDeterminant = (vCurrent, forward, gazeTarget) => {
            const a = vCurrent.clone().normalize();
            const v1 = forward.clone().normalize();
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
        const det2 = getDeterminant(vPos, vForward, vTargetPos);

        // get direction or side of boat target is on
        const vSide = new THREE.Vector3(det2 <= 0 ? 1 : -1, 0, 0)
            .applyQuaternion(new THREE.Quaternion().copy(convertAmmoToThree(el.components['ammo-body'].body.getWorldTransform().getRotation())));
        const det3 = getDeterminant(vPos, vSide, vTargetPos);
        if (det3 < 0) {
            if (Math.random() * 0.5 < Math.abs(det3)) {
                el.components['globe-ship-controls'].onKeyDown({code: "KeyD", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyA", synthetic: true});
            } else {
                el.components['globe-ship-controls'].onKeyUp({code: "KeyA", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyD", synthetic: true});
            }
        } else if (det3 > 0) {
            if (Math.random() * 0.33 < Math.abs(det3)) {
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

        if (Math.abs(det3) < 0.1) {
            if (Math.random() < 0.5) {
                el.components['globe-ship-controls'].onKeyDown({code: det2 >= 0 ? "KeyQ" : "KeyE", synthetic: true});
            } else {
                el.components['globe-ship-controls'].onKeyUp({code: "KeyQ", synthetic: true});
                el.components['globe-ship-controls'].onKeyUp({code: "KeyE", synthetic: true});
            }
        } else {
            el.components['globe-ship-controls'].onKeyUp({code: "KeyQ", synthetic: true});
            el.components['globe-ship-controls'].onKeyUp({code: "KeyE", synthetic: true});
        }
    },
});

AFRAME.registerComponent('pirate-attack', {
    schema: {
        range: {type: 'number', default: 5},
    },
    init: function () {
        this.attackEls = [];
        this.innerAttack = this.attack.bind(this);
        this.innerBeginAttack = this.beginAttack.bind(this);
        this.innerEndAttack = this.endAttack.bind(this);
        this.el.addEventListener('pirate-attack', this.innerAttack);
        this.el.addEventListener('pirate-begin-attack', this.innerBeginAttack);
        this.el.addEventListener('pirate-end-attack', this.innerEndAttack);

        this.tickCounter = 0;
        this.findTickCount = 2;
        this.wasAttacking = false;
    },
    remove: function () {
        this.el.removeEventListener('pirate-attack', this.innerAttack);
        this.el.removeEventListener('pirate-begin-attack', this.innerBeginAttack);
        this.el.removeEventListener('pirate-end-attack', this.innerEndAttack);
        this.attackEls = [];
    },
    tick: function (t, dt) {
        if (this.tickCounter < this.findTickCount) {
            this.tickCounter += dt / 1000;
            return;
        }
        this.tickCounter = 0;

        const pos = this.el.object3D.position;
        for (const el of this.attackEls) {
            const p = el.object3D.position;
            const distance = pos.distanceTo(p);
            if (distance < this.data.range) {
                this.el.emit('pirate-begin-attack', el);
                this.wasAttacking = true;
                return;
            }
        }
        if (this.wasAttacking) {
            this.wasAttacking = false;
            this.el.emit('pirate-end-attack');
        }
    },
    attack: function (evt) {
        this.attackEls = evt.detail;
    },
    beginAttack: function (evt) {
        this.el.components['pirate-aim'].target = evt.detail;
        this.el.setAttribute('globe-ocean-nav-agent', { enabled: false });
    },
    endAttack: function (evt) {
        this.el.components['pirate-aim'].target = null;
        this.el.setAttribute('globe-ocean-nav-agent', { enabled: true });
    },
});

const NPC_MELEE_STATE_ENUM = {
    IDLE: 0,
    BEGIN_ATTACK: 1,
    END_ATTACK: 2,
};

AFRAME.registerComponent('npc-melee-state', {
    init: function () {
        this.npcState = NPC_MELEE_STATE_ENUM.IDLE;
        this.innerNpcBeginAttack = this.npcBeginAttack.bind(this);
        this.innerNpcNavigationEnd = this.npcNavigationEnd.bind(this);
        this.el.addEventListener('npc-begin-attack', this.innerNpcBeginAttack);
        this.el.addEventListener('navigation-end', this.innerNpcNavigationEnd);
    },
    remove: function () {
        this.el.removeEventListener('npc-begin-attack', this.innerNpcBeginAttack);
        this.el.removeEventListener('navigation-end', this.innerNpcNavigationEnd);
    },
    npcBeginAttack: function () {
        if (this.npcState === NPC_MELEE_STATE_ENUM.IDLE) {
            // detected begin attack event, block AI
            this.npcState = NPC_MELEE_STATE_ENUM.BEGIN_ATTACK;
        }
    },
    npcNavigationEnd: function () {
        if (this.npcState === NPC_MELEE_STATE_ENUM.BEGIN_ATTACK) {
            // detected end attack event, block AI
            this.npcState = NPC_MELEE_STATE_ENUM.END_ATTACK;
        } else if (this.npcState === NPC_MELEE_STATE_ENUM.END_ATTACK) {
            // detected second end attack event, unbLOCK AI
            this.npcState = NPC_MELEE_STATE_ENUM.IDLE;
        }
    }
});

AFRAME.registerComponent('npc-melee', {
    schema: {
        origin: { type: 'vec3', default: '0 0 0' },
        target: { type: 'selector', default: null },
        speed: { type: 'number', default: 6 },
    },
    init: function () {
        this.tickCounter = 0;
        this.findTickCount = 2;
    },
    goToTarget: function (t, dt) {
        const vDelta = new THREE.Vector3();
        const vNext = new THREE.Vector3();

        const el = this.el;
        const data = this.data;
        const speed = data.speed * dt / 1000;

        // Current segment is a vector from current position to next waypoint.
        const vCurrent = el.object3D.position;
        const vWaypoint = this.data.target.object3D.position.clone();
        vDelta.subVectors(vWaypoint, vCurrent);

        const distance = vDelta.length();
        let gazeTarget;

        if (distance <= speed) {
            vNext.copy(vCurrent);
            gazeTarget = vWaypoint;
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

        const destination1 = new THREE.Vector3().copy(vCurrent);
        const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), destination1.clone().negate());
        const m = findParentScene(this.el)?.systems['globe-nav'].getNavMesh();
        if (!m) {
            return;
        }
        const intersections = raycaster.intersectObject(m);
        if (intersections[0]) {
            const destination2 = intersections[0].point.clone();
            vCurrent.copy(destination2);
        }
    },
    tick: function (t, dt) {
        if (this.data.target && (
            (this.data.target.components['health'] && this.data.target.components['health'].data.health > 0) ||
            this.data.target.components['networked-health'] ||
            (this.data.target.parentNode?.components['building-health'] && this.data.target.parentNode.components['building-health'].data.health > 0) ||
            this.data.target.parentNode?.components['networked-building-health'])
        ) {
            // go to target
            this.goToTarget.call(this, t, dt);

            // every 2 seconds
            if (this.tickCounter < this.findTickCount) {
                this.tickCounter += dt / 1000;
                return;
            }
            this.tickCounter = 0;

            // melee attack
            const pos = this.el.object3D.position;
            const p = this.data.target.object3D.position;
            const distance = pos.distanceTo(p);
            if (distance < 1) {
                this.el.emit('npc-begin-melee', this.data.target);
            }
        } else {
            // return to origin
            const destination1 = this.data.origin;
            const destination2 = this.el.object3D.position.clone();
            setTimeout(() => {
                const raycaster = new THREE.Raycaster(destination2.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), destination2.clone().negate());
                const m = findParentScene(this.el)?.systems['globe-nav'].getNavMesh();
                if (!m) {
                    return;
                }
                const intersections = raycaster.intersectObject(m);
                if (intersections[0]) {
                    const destination2 = intersections[0].point.clone();
                    this.el.setAttribute("globe-nav-agent", `active: true; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
                }
            }, 250);
            setTimeout(() => {
                this.el.setAttribute("globe-nav-agent", `active: false; destination: ${destination1.x} ${destination1.y} ${destination1.z}; speed: 2;`);
            }, 500);
            setTimeout(() => {
                this.el.setAttribute("globe-nav-agent", `active: true; destination: ${destination1.x} ${destination1.y} ${destination1.z}; speed: 2;`);
            }, 1000);
            this.el.removeAttribute("npc-melee");
        }
    }
});

AFRAME.registerComponent('npc-attack', {
    schema: {
        range: {type: 'number', default: 10},
        melee: {type: 'boolean', default: false},
        charModelId: {type: 'string', default: ''},
    },
    init: function () {
        this.attackEls = [];
        this.innerAttack = this.attack.bind(this);
        this.innerBeginAttack = this.beginAttack.bind(this);
        this.innerBeginMelee = this.beginMelee.bind(this);
        this.el.addEventListener('npc-attack', this.innerAttack);
        this.el.addEventListener('npc-begin-attack', this.innerBeginAttack);
        this.el.addEventListener('npc-begin-melee', this.innerBeginMelee);

        this.tickCounter = 0;
        this.findTickCount = 2;
    },
    remove: function () {
        this.el.removeEventListener('npc-attack', this.innerAttack);
        this.el.removeEventListener('npc-begin-attack', this.innerBeginAttack);
        this.el.removeEventListener('npc-begin-melee', this.innerBeginMelee);
        this.attackEls = [];
    },
    tick: function (t, dt) {
        if (this.tickCounter < this.findTickCount) {
            this.tickCounter += dt / 1000;
            return;
        }
        this.tickCounter = 0;

        const pos = this.el.object3D.position;
        for (const el of this.attackEls) {
            const p = el.object3D.position;
            const distance = pos.distanceTo(p);
            if (distance < this.data.range) {
                this.el.emit('npc-begin-attack', el);
                return;
            }
        }
    },
    attack: function (evt) {
        this.attackEls = evt.detail;
    },
    beginAttack: function (evt) {
        const target = evt.detail;
        if (this.data.melee && !this.el.hasAttribute('npc-melee')) {
            if ([NPC_MELEE_STATE_ENUM.IDLE, NPC_MELEE_STATE_ENUM.END_ATTACK].includes(this.el.components['npc-melee-state'].npcState)) {
                const p = this.el.components['globe-nav-agent'].data.destination;
                const pv = new THREE.Vector3().copy(p);
                if (pv.distanceTo(this.el.object3D.position) < this.data.range) {
                    this.el.setAttribute("npc-melee", `origin: ${p.x} ${p.y} ${p.z}; target: #${target.id}`);
                }
            }
        } else {
            addProjectile(this.el, target, this.data.charModelId);
        }
    },
    beginMelee: function (evt) {
        const target = evt.detail;
        addProjectile(this.el, target, this.data.charModelId);
    },
});
