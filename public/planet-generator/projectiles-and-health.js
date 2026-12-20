AFRAME.registerComponent('projectile-flight', {
    schema: {
        target: {type: 'selector'},
        speed: {type: 'number', default: 10},
    },
    init: function () {
    },
    tick: function (t, dt) {
        const vDelta = new THREE.Vector3();
        const vNext = new THREE.Vector3();

        const el = this.el;
        const data = this.data;
        const speed = data.speed * dt / 1000;

        if (!this.data.target) {
            this.el.emit('miss');
            this.el.parentNode.removeChild(this.el);
            return;
        }

        // Current segment is a vector from current position to next waypoint.
        const vCurrent = el.object3D.position;
        let vWaypoint = this.data.target.object3D.position.clone();
        vWaypoint = vWaypoint.add(vWaypoint.clone().normalize());
        vDelta.subVectors(vWaypoint, vCurrent);

        const distance = vDelta.length();
        let gazeTarget;

        if (distance <= speed) {
            vNext.copy(vCurrent);
            gazeTarget = vWaypoint;

            this.data.target.emit('hit', 40);
            this.el.parentNode.removeChild(this.el);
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
});

AFRAME.registerComponent('cannon-ball-flight', {
    schema: {
        speed: {type: 'number', default: 10},
    },
    init: function () {
    },
});

AFRAME.registerComponent('health', {
    schema: {
        health: { type: 'number', default: 100 }
    },
    init: function () {
        this.innerHandleHit = this.handleHit.bind(this);
        this.el.addEventListener('hit', this.innerHandleHit);

        this.maxHealth = this.data.health;
        this.healTickDelay = 10;
        this.healTickCount = this.healTickDelay;
        this.healTickAmount = this.maxHealth / 10;
        this.el.setAttribute("set-follow-id", "");
    },
    remove: function () {
        this.el.removeEventListener('hit', this.innerHandleHit);
    },
    tick: function (t, dt) {
        if (this.data.health >= this.maxHealth) {
            return;
        }

        if (this.healTickCount >= 0) {
            this.healTickCount -= dt / 1000;
            return;
        }

        const oldHealth = this.data.health;
        const newHealth = Math.min(oldHealth + this.healTickAmount, this.maxHealth);
        this.el.setAttribute("health", `health: ${newHealth}`);
        addHealSound(this.el);
    },
    update(oldData) {
        this.healTickCount = this.healTickDelay;
    },
    handleHit: function (evt) {
        const hit = evt.detail;
        const oldHealth = this.data.health;
        const newHealth = this.data.health - hit;
        this.el.setAttribute("health", `health: ${newHealth}`);

        if (newHealth <= 0 && oldHealth > 0) {
            this.el.emit('dead');
            addWilhelmScream(this.el);
            NpcGroupDictionary.instance.removeNpc(this.el);
            this.el.parentNode.removeChild(this.el);
        }
    },
});

AFRAME.registerComponent('networked-health', {
    schema: {
    },
    init: function () {
        this.innerHandleHit = this.handleHit.bind(this);
        this.el.addEventListener('hit', this.innerHandleHit);
    },
    remove: function () {
        this.el.removeEventListener('hit', this.innerHandleHit);
    },
    handleHit: function (evt) {
        const hit = evt.detail;
        const senderId = this.el.components['networked'].data.owner;
        const networkId = this.el.components['networked'].data.networkId;
        NAF.connection.sendDataGuaranteed(senderId, "networkedHealth", {
            networkId,
            hit,
        });
    },
});

AFRAME.registerComponent('building-npc-node', {
    schema: {},
    init: function () {
        this.building = this.el.parentNode;
        this.innerHandleHit = this.handleHit.bind(this);
        this.el.addEventListener('hit', this.innerHandleHit);
    },
    remove: function () {
        this.el.removeEventListener('hit', this.innerHandleHit);
    },
    handleHit: function (evt) {
        this.building.emit('hit', evt.detail);
    },
});

AFRAME.registerComponent('building-health', {
    schema: {
        health: { type: 'number', default: 4000 }
    },
    init: function () {
        this.innerHandleHit = this.handleHit.bind(this);
        this.el.addEventListener('hit', this.innerHandleHit);

        this.maxHealth = this.data.health;
        this.healTickDelay = 10;
        this.healTickCount = this.healTickDelay;
        this.healTickAmount = this.maxHealth / 30;
        this.el.setAttribute("set-follow-id", "");
    },
    remove: function () {
        this.el.removeEventListener('hit', this.innerHandleHit);
    },
    tick: function (t, dt) {
        if (this.data.health >= this.maxHealth) {
            return;
        }

        if (this.healTickCount >= 0) {
            this.healTickCount -= dt / 1000;
            return;
        }

        const oldHealth = this.data.health;
        const newHealth = Math.min(oldHealth + this.healTickAmount, this.maxHealth);
        this.el.setAttribute("building-health", `health: ${newHealth}`);
        addRepairSound(this.el);
    },
    update(oldData) {
        this.healTickCount = this.healTickDelay;
    },
    handleHit: function (evt) {
        const hit = evt.detail;
        const oldHealth = this.data.health;
        const newHealth = this.data.health - hit;
        this.el.setAttribute("building-health", `health: ${newHealth}`);

        if (newHealth <= 0 && oldHealth > 0) {
            this.el.emit('dead');
        }
    },
});

AFRAME.registerComponent('networked-building-health', {
    schema: {
    },
    init: function () {
        this.innerHandleHit = this.handleHit.bind(this);
        this.el.addEventListener('hit', this.innerHandleHit);
    },
    remove: function () {
        this.el.removeEventListener('hit', this.innerHandleHit);
    },
    handleHit: function (evt) {
        const hit = evt.detail;
        const senderId = this.el.components['networked'].data.owner;
        const networkId = this.el.components['networked'].data.networkId;
        NAF.connection.sendDataGuaranteed(senderId, "networkedBuildingHealth", {
            networkId,
            hit,
        });
    },
});

AFRAME.registerComponent("building-death", {
    schema: {},
    init: function () {
        this.innerHandleDeath = this.handleDeath.bind(this);
        this.el.addEventListener('dead', this.innerHandleDeath);
    },
    remove: function () {
        this.el.removeEventListener('dead', this.innerHandleDeath);
    },
    handleDeath: function () {
        this.el.emit('sink', true);
        if (this.el.classList.contains("tree")) {
            return;
        }
        this.el.setAttribute("despawn", "");
    },
});

AFRAME.registerComponent('ship-health', {
    schema: {
        health: { type: 'number', default: 4000 }
    },
    init: function () {
        this.innerHandleHit = this.handleHit.bind(this);
        this.el.addEventListener('hit', this.innerHandleHit);

        this.maxHealth = this.data.health;
        this.healTickDelay = 10;
        this.healTickCount = this.healTickDelay;
        this.healTickAmount = this.maxHealth / 10;
        this.el.setAttribute("set-follow-id", "");
    },
    remove: function () {
        this.el.removeEventListener('hit', this.innerHandleHit);
    },
    tick: function (t, dt) {
        if (this.data.health >= this.maxHealth) {
            return;
        }

        if (this.healTickCount >= 0) {
            this.healTickCount -= dt / 1000;
            return;
        }

        const oldHealth = this.data.health;
        const newHealth = Math.min(oldHealth + this.healTickAmount, this.maxHealth);
        this.el.setAttribute("ship-health", `health: ${newHealth}`);
        addRepairSound(this.el);
    },
    update(oldData) {
        this.healTickCount = this.healTickDelay;
    },
    handleHit: function (evt) {
        const hit = evt.detail;
        const oldHealth = this.data.health;
        const newHealth = this.data.health - hit;
        this.el.setAttribute("ship-health", `health: ${newHealth}`);

        if (newHealth <= 0 && oldHealth > 0) {
            this.el.emit('dead');
        }
    },
});

AFRAME.registerComponent('networked-ship-health', {
    schema: {
    },
    init: function () {
        this.innerHandleHit = this.handleHit.bind(this);
        this.el.addEventListener('hit', this.innerHandleHit);
    },
    remove: function () {
        this.el.removeEventListener('hit', this.innerHandleHit);
    },
    handleHit: function (evt) {
        if (!this?.el?.components?.hasOwnProperty("networked")) {
            return;
        }

        const hit = evt.detail;
        const senderId = this.el.components['networked'].data.owner;
        const networkId = this.el.components['networked'].data.networkId;
        NAF.connection.sendDataGuaranteed(senderId, "networkedShipHealth", {
            networkId,
            hit,
        });
    },
});

AFRAME.registerComponent("ship-death", {
    schema: {},
    init: function () {
        this.innerHandleDeath = this.handleDeath.bind(this);
        this.el.addEventListener('dead', this.innerHandleDeath);
    },
    remove: function () {
        this.el.removeEventListener('dead', this.innerHandleDeath);
    },
    handleDeath: function () {
        this.el.setAttribute("despawn", "");
        this.el.setAttribute("globe-gravity", "ship: true; buoyancy: false; activeObject: false;");
    },
});

AFRAME.registerComponent("spawn-gold", {
    schema: {},
    init: function () {
        this.innerHandleDead = this.handleDead.bind(this);
        this.innerHandleRaze = this.handleRaze.bind(this);
        this.el.addEventListener('dead', this.innerHandleDead);
        this.el.addEventListener('raze', this.innerHandleRaze);
    },
    remove: function () {
        this.el.removeEventListener('dead', this.innerHandleDead);
        this.el.removeEventListener('raze', this.innerHandleRaze);
    },
    handleDead: function () {
        for (let i = 0; i < 3; i++) {
            addGoldCoin(this.el);
        }
    },
    handleRaze: function () {
        for (let i = 0; i < 1; i++) {
            addPirateArr(this.el);
            addGoldCoin(this.el);
        }
    },
});

AFRAME.registerComponent("gold-coin-movement", {
    schema: {},
    init: function () {
        this.interval = setTimeout(this.applyImpulse.bind(this), 100);
    },
    remove: function () {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    },
    applyImpulse: function () {
        if (this.el.body) {
            const localToWorld = (v) => {
                const q = this.el.object3D.getWorldQuaternion(new THREE.Quaternion());
                const v2 = new THREE.Vector3().copy(v).applyQuaternion(q);
                return v2;
            }
            const getRandom1to1 = () => (Math.random() * 2) - 1;
            const bPos = convertAmmoToThree(this.el.body.getWorldTransform().getOrigin()).clone();
            const impulse = new CANNON.Vec3().set(getRandom1to1(), getRandom1to1(), getRandom1to1());
            const bPosNorm = bPos.clone();
            bPosNorm.normalize();
            impulse.normalize();
            impulse.vadd(bPosNorm, impulse);
            impulse.scale(30, impulse);
            const ci = localToWorld(impulse).toAmmo();
            this.el.body.applyCentralImpulse(ci);
            Ammo.destroy(ci);
            this.interval = setTimeout(this.removeGoldCoin.bind(this), 10_000);
        } else {
            this.interval = setTimeout(this.applyImpulse.bind(this), 100);
        }
    },
    removeGoldCoin: function () {
        this.el.parentNode.removeChild(this.el);
    },
});

AFRAME.registerComponent("handle-shadow-parameter", {
    schema: {},
    tick: function (t, dt) {
        const cameraEl = document.querySelector("#camera-rig");
        const cameraPos = cameraEl.object3D.getWorldPosition(new THREE.Vector3());

        const size = 30;
        const shadowCameraBottom = -cameraPos.z - size;
        const shadowCameraTop = -cameraPos.z + size;
        const shadowCameraLeft = cameraPos.x - size;
        const shadowCameraRight = cameraPos.x + size;

        const el = this.el;
        el.setAttribute("light", {
            shadowCameraBottom,
            shadowCameraTop,
            shadowCameraLeft,
            shadowCameraRight,
        });
    },
});

AFRAME.registerComponent("set-follow-id", {
    schema: {},
    init: function () {
        this.delay = 1;
    },
    tick: function (t, dt) {
        if (this.delay >= 0) {
            this.delay -= dt / 1000;
            return;
        }

        if (!this.el.id) {
            this.el.id = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
        }
        this.el.removeAttribute("set-follow-id");
    },
});

AFRAME.registerComponent('follow-entity', {
    schema: {
        target: { type: 'selector' }, // Selector for the entity to follow
        offset: { type: 'vec3', default: { x: 0, y: 0, z: -1 } }, // Offset from the target
        speed: { type: 'number', default: 0.1 } // Speed of following
    },

    tick: function (time, deltaTime) {
        const targetEl = this.data.target;
        if (!targetEl) return;

        const targetPosition = targetEl.object3D.position;
        const followerPosition = this.el.object3D.position;

        // Calculate desired position with offset
        const desiredPosition = new THREE.Vector3();
        desiredPosition.copy(targetPosition).add(this.data.offset);

        // Lerp towards the desired position for smooth following
        followerPosition.lerp(desiredPosition, this.data.speed);

        // Optional: Make the follower look at the target
        // this.el.object3D.lookAt(targetPosition);
    }
});
