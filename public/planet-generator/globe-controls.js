const unitMap = new Map([
    ["ship-1", "raider-1"],
    ["ship-2", "raider-2"],
    ["ship-3", "raider-3"],
    ["raider-1", "raider-1"],
    ["raider-2", "raider-2"],
    ["raider-3", "raider-3"],
]);
const inverseUnitMap = new Map([
    ["ship-1", "ship-1"],
    ["ship-2", "ship-2"],
    ["ship-3", "ship-3"],
    ["raider-1", "ship-1"],
    ["raider-2", "ship-2"],
    ["raider-3", "ship-3"],
]);

const KEYCODE_TO_CODE = {
    '38': 'ArrowUp',
    '37': 'ArrowLeft',
    '40': 'ArrowDown',
    '39': 'ArrowRight',
    '87': 'KeyW',
    '65': 'KeyA',
    '83': 'KeyS',
    '68': 'KeyD',
    '81': 'KeyQ',
    '69': 'KeyE',
    '70': 'KeyF',
};
const bind = AFRAME.utils.bind;
const shouldCaptureKeyEvent = AFRAME.utils.shouldCaptureKeyEvent;
const KEYS = [
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyF',
    'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown',
];

AFRAME.registerComponent('globe-ship-controls', {
    schema: {
        acceleration: {default: 100},
        enabled: {default: true},
        npc: {default: false},
    },

    init: function () {
        // To keep track of the pressed keys.
        this.keys = {};
        this.mainKeys = {};
        this.velocity = new THREE.Vector3();
        this.rotation = new THREE.Vector3();
        this.systemMove = new THREE.Vector3();
        this.systemRotateY = 0;
        this.sceneEl = this.el.sceneEl;
        this.leftCannonFireEl = document.querySelector("#left-cannon-fire");
        this.rightCannonFireEl = document.querySelector("#right-cannon-fire");
        this.noneCannonFireEl = document.querySelector("#none-cannon-fire");

        // Bind methods and add event listeners.
        this.onBlur = bind(this.onBlur, this);
        this.onContextMenu = bind(this.onContextMenu, this);
        this.onFocus = bind(this.onFocus, this);
        this.onKeyDown = bind(this.onKeyDown, this);
        this.onKeyUp = bind(this.onKeyUp, this);
        this.moveHandler = bind(this.moveHandler, this);
        this.rotateHandler = bind(this.rotateHandler, this);
        this.onVisibilityChange = bind(this.onVisibilityChange, this);
        this.attachVisibilityEventListeners();
        this.throttle = throttle(250, function () {
            const destination1 = this.el.object3D.position.clone();
            setTimeout(() => {
                const scene = this.sceneEl;
                const shipEls = scene.systems['active-unit-marker'].ships;
                shipEls.slice(1).forEach(shipEl => {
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
            }, 125);
            setTimeout(() => {
                const scene = document.querySelector("a-scene");
                const shipEls = scene.systems['active-unit-marker'].ships;
                shipEls.slice(1).forEach(shipEl => {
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
            }, 250);
        });
    },

    moveHandler: function (event) {
        this.systemMove = event.detail.clone();
        this.el.sceneEl.emit("clear-ship-indicator");
    },

    rotateHandler: function (event) {
        this.systemRotateY = event.detail.lookStep.x;
        this.el.sceneEl.emit("clear-ship-indicator");
    },

    tick: function () {
        const body = this.el?.body;
        if (!body) {
            return;
        }

        // Update velocity.
        this.updateVelocity();

        // Get movement vector and translate position.
        const mf = this.getMovementVector().clone().multiplyScalar(1).toAmmo();
        body.applyCentralForce(mf);
        Ammo.destroy(mf);

        if (this.rotation.clone().y) {
            // apply rotation force
            const rf = new CANNON.Vec3(0, this.rotation.clone().y, 0).scale(0.03).toAmmo();
            body.applyLocalTorque(rf);
            Ammo.destroy(rf);
        }

        if (Object.keys(this.mainKeys).length) {
            this.throttle();
        }
    },

    remove: function () {
        this.removeKeyEventListeners();
        this.removeVisibilityEventListeners();
    },

    play: function () {
        this.attachKeyEventListeners();
    },

    pause: function () {
        this.keys = {};
        this.removeKeyEventListeners();
    },

    updateVelocity: function () {
        var acceleration;
        var data = this.data;
        var keys = this.keys;
        var velocity = this.velocity;
        var rotation = this.rotation;

        if (!data.enabled) { return; }

        // Update velocity using keys pressed.
        acceleration = data.acceleration;
        velocity.set(0, 0, 0);
        rotation.set(0, 0, 0);
        if (keys.KeyA || keys.ArrowLeft || (this.systemRotateY < -0.01)) { rotation.y = acceleration; }
        if (keys.KeyD || keys.ArrowRight || (this.systemRotateY > 0.01)) { rotation.y = -acceleration; }
        if (keys.KeyW || keys.ArrowUp || (this.systemMove.z < -0.01)) { velocity.z = -acceleration; }
        if (keys.KeyS || keys.ArrowDown || (this.systemMove.z > 0.01)) { velocity.z = acceleration; }
    },

    getMovementVector: (function () {
        var directionVector = new THREE.Vector3(0, 0, 0);

        return function () {
            var velocity = this.velocity;
            var rotation = this.el.object3D.getWorldQuaternion(new THREE.Quaternion());

            directionVector.copy(velocity);

            // Transform direction relative to heading.
            directionVector.applyQuaternion(rotation);
            return directionVector;
        };
    })(),

    attachVisibilityEventListeners: function () {
        window.oncontextmenu = this.onContextMenu;
        window.addEventListener('blur', this.onBlur);
        window.addEventListener('focus', this.onFocus);
        document.addEventListener('visibilitychange', this.onVisibilityChange);
    },

    removeVisibilityEventListeners: function () {
        window.removeEventListener('blur', this.onBlur);
        window.removeEventListener('focus', this.onFocus);
        document.removeEventListener('visibilitychange', this.onVisibilityChange);
    },

    attachKeyEventListeners: function () {
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
        window.addEventListener('MOVE', this.moveHandler);
        window.addEventListener('ROTATE', this.rotateHandler);
    },

    removeKeyEventListeners: function () {
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
        window.removeEventListener('MOVE', this.moveHandler);
        window.removeEventListener('ROTATE', this.rotateHandler);
    },

    onContextMenu: function () {
        var keys = Object.keys(this.keys);
        for (var i = 0; i < keys.length; i++) {
            delete this.keys[keys[i]];
        }
    },

    onBlur: function () {
        this.pause();
    },

    onFocus: function () {
        this.play();
    },

    onVisibilityChange: function () {
        if (document.hidden) {
            this.onBlur();
        } else {
            this.onFocus();
        }
    },

    onKeyDown: function (event) {
        var el = this.el;

        var code;
        if (!shouldCaptureKeyEvent(event)) { return; }
        code = event.code || KEYCODE_TO_CODE[event.keyCode];

        if (code === "KeyE") {
            if (event.synthetic) {
                this.el.emit("fire-cannons", "left-cannon");
            } else if (!this.data.npc && this.data.enabled) {
                const leftCannonFire = this.leftCannonFireEl;
                leftCannonFire.click();
            }
        }
        if (code === "KeyQ") {
            if (event.synthetic) {
                this.el.emit("fire-cannons", "right-cannon");
            } else if (!this.data.npc && this.data.enabled) {
                const rightCannonFire = this.rightCannonFireEl;
                rightCannonFire.click();
            }
        }
        if (code === "KeyF") {
            if (event.synthetic) {
                this.el.emit("fire-cannons", "none-cannon");
            } else if (!this.data.npc && this.data.enabled) {
                const noneCannonFire = this.noneCannonFireEl;
                noneCannonFire.click();
            }
        }

        const scene = el.sceneEl;
        const ships = scene.systems['active-unit-marker'].ships;
        if (el === ships[0]) {
            if (!event.synthetic) {
                if (KEYS.indexOf(code) !== -1) { this.mainKeys[code] = true; }

                scene.emit("clear-ship-indicator");
            }
        } else {
            if (!event.synthetic) {
                for (const key in this.keys) {
                    this.keys[key] = false;
                }
                return;
            }
        }

        if (KEYS.indexOf(code) !== -1) { this.keys[code] = true; }
    },

    onKeyUp: function (event) {
        const el = this.el;

        let code;
        if (!shouldCaptureKeyEvent(event)) { return; }
        code = event.code || KEYCODE_TO_CODE[event.keyCode];

        const scene = el.sceneEl;
        const ships = scene.systems['active-unit-marker'].ships;
        if (el === ships[0]) {
            if (!event.synthetic) {
                delete this.mainKeys[code];
            }
        } else {
            if (!event.synthetic) {
                for (const key in this.keys) {
                    this.keys[key] = false;
                }
                return;
            }
        }
        delete this.keys[code];
    },
    update(oldData) {
        if (this.data.enabled === true && oldData.enabled === false) {
            this.play();
        }
        if (this.data.enabled === false && oldData.enabled === true) {
            this.pause();
        }
    },
});

AFRAME.registerComponent("update-wizard-position-entity", {
    schema: {
        destination: {type: "vec3", default: new THREE.Vector3()},
    },
    tick: function () {
        const center = this.el.parentElement;
        const centerHeight = center.object3D.getWorldPosition(new THREE.Vector3()).length();

        const scene = document.querySelector("a-scene");
        scene.object3D.attach(this.el.object3D);
        const thisPos = center.object3D.getWorldPosition(new THREE.Vector3()).normalize().multiplyScalar(centerHeight);
        const destinationPos = new THREE.Vector3().copy(this.data.destination).normalize().multiplyScalar(centerHeight);
        const forward = destinationPos.clone().sub(thisPos.clone()).normalize().multiplyScalar(5);
        this.el.object3D.position.copy(center.object3D.getWorldPosition(new THREE.Vector3()).sub(forward.clone()));
        this.el.object3D.up = this.el.object3D.getWorldPosition(new THREE.Vector3()).normalize();
        this.el.object3D.lookAt(destinationPos);
        center.object3D.attach(this.el.object3D);
        if (forward.length() === 0) {
            this.el.object3D.position.set(0, 0, -5);
        }
    },
});

AFRAME.registerComponent("globe-moba-controls", {
    schema: {},
    init: function () {
        // To keep track of the pressed keys.
        this.keys = {};
        this.mainKeys = {};

        // Bind methods and add event listeners.
        this.onBlur = bind(this.onBlur, this);
        this.onContextMenu = bind(this.onContextMenu, this);
        this.onFocus = bind(this.onFocus, this);
        this.onKeyDown = bind(this.onKeyDown, this);
        this.onKeyUp = bind(this.onKeyUp, this);
        this.onVisibilityChange = bind(this.onVisibilityChange, this);
        this.attachVisibilityEventListeners();

        this.handleClick = this.handleClick.bind(this);
    },
    remove: function () {
        this.removeKeyEventListeners();
        this.removeVisibilityEventListeners();
        this.el.removeEventListener("moba-move", this.handleClick);
    },

    play: function () {
        this.attachKeyEventListeners();
        this.el.addEventListener("moba-move", this.handleClick);
    },

    pause: function () {
        this.keys = {};
        this.removeKeyEventListeners();
        this.el.removeEventListener("moba-move", this.handleClick);
    },

    attachVisibilityEventListeners: function () {
        window.oncontextmenu = this.onContextMenu;
        window.addEventListener('blur', this.onBlur);
        window.addEventListener('focus', this.onFocus);
        document.addEventListener('visibilitychange', this.onVisibilityChange);
    },

    removeVisibilityEventListeners: function () {
        window.removeEventListener('blur', this.onBlur);
        window.removeEventListener('focus', this.onFocus);
        document.removeEventListener('visibilitychange', this.onVisibilityChange);
    },

    attachKeyEventListeners: function () {
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
    },

    removeKeyEventListeners: function () {
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
    },

    onContextMenu: function () {
        var keys = Object.keys(this.keys);
        for (var i = 0; i < keys.length; i++) {
            delete this.keys[keys[i]];
        }
    },

    onBlur: function () {
        this.pause();
    },

    onFocus: function () {
        this.play();
    },

    onVisibilityChange: function () {
        if (document.hidden) {
            this.onBlur();
        } else {
            this.onFocus();
        }
    },

    onKeyDown: function (event) {
        var el = this.el;

        var code;
        if (!shouldCaptureKeyEvent(event)) { return; }
        code = event.code || KEYCODE_TO_CODE[event.keyCode];

        if (code === "KeyE") {
            const forwardAttackFire = document.querySelector("#forward-attack-fire");
            forwardAttackFire.click();
        }
        if (code === "KeyQ") {
            const areaAttackFire = document.querySelector("#area-attack-fire");
            areaAttackFire.click();
        }

        if (KEYS.indexOf(code) !== -1) { this.keys[code] = true; }
    },

    onKeyUp: function (event) {
        var code;
        if (!shouldCaptureKeyEvent(event)) { return; }
        code = event.code || KEYCODE_TO_CODE[event.keyCode]
        delete this.keys[code];
    },

    handleClick: function (e) {
        const destination1 = new THREE.Vector3().copy(e.detail);

        // set moba target
        const scene = this.el.sceneEl;
        const wizards = (NpcGroupDictionary.instance.data.get(scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "")?.wizards ?? []);
        const wizard = wizards[0];
        wizard?.querySelector("[update-wizard-position-entity]").setAttribute("update-wizard-position-entity", {
            destination: destination1,
        });

        // navigate to moba target
        wizard?.setAttribute("globe-nav-agent", `active: true; destination: ${destination1.x} ${destination1.y} ${destination1.z}; speed: 2;`);

        // set camera to start behind wizard facing moba target
        for (const wizardOther of wizards.slice(1)) {
            const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3).add(new THREE.Vector3().random().multiplyScalar(2).subScalar(1)), destination1.clone().negate());
            const m = findParentScene(this.el)?.systems['globe-nav'].getNavMesh();
            if (!m) {
                return;
            }
            const intersections = raycaster.intersectObject(m);
            if (intersections[0]) {
                const destination2 = intersections[0].point.clone();
                wizardOther?.setAttribute("globe-nav-agent", `active: true; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
            }
        }
    },
});
