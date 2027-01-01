const PLANET_SIZE = 100;

// Add the extension functions
THREE.BufferGeometry.prototype.computeBoundsTree = MeshBVHLib.computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = MeshBVHLib.disposeBoundsTree;
THREE.Mesh.prototype.raycast = MeshBVHLib.acceleratedRaycast;

THREE.BatchedMesh.prototype.computeBoundsTree = MeshBVHLib.computeBatchedBoundsTree;
THREE.BatchedMesh.prototype.disposeBoundsTree = MeshBVHLib.disposeBatchedBoundsTree;
THREE.BatchedMesh.prototype.raycast = MeshBVHLib.acceleratedRaycast;

const buildBoundsTree = (e) => {
    const meshes = [];
    e.detail.model.traverse((x) => {
        if (x.isMesh) {
            meshes.push(x);
        }
    });
    meshes.forEach((m) => m.geometry.computeBoundsTree());
};

function debounce(function_, wait = 100, options = {}) {
    if (typeof function_ !== 'function') {
        throw new TypeError(`Expected the first parameter to be a function, got \`${typeof function_}\`.`);
    }

    if (wait < 0) {
        throw new RangeError('`wait` must not be negative.');
    }

    // TODO: Deprecate the boolean parameter at some point.
    const {immediate} = typeof options === 'boolean' ? {immediate: options} : options;

    let storedContext;
    let storedArguments;
    let timeoutId;
    let timestamp;
    let result;

    function run() {
        const callContext = storedContext;
        const callArguments = storedArguments;
        storedContext = undefined;
        storedArguments = undefined;
        result = function_.apply(callContext, callArguments);
        return result;
    }

    function later() {
        const last = Date.now() - timestamp;

        if (last < wait && last >= 0) {
            timeoutId = setTimeout(later, wait - last);
        } else {
            timeoutId = undefined;

            if (!immediate) {
                result = run();
            }
        }
    }

    const debounced = function (...arguments_) {
        // if (storedContext && this !== storedContext) {
        //     throw new Error('Debounced method called with different contexts.');
        // }

        storedContext = this; // eslint-disable-line unicorn/no-this-assignment
        storedArguments = arguments_;
        timestamp = Date.now();

        const callNow = immediate && !timeoutId;

        if (!timeoutId) {
            timeoutId = setTimeout(later, wait);
        }

        if (callNow) {
            result = run();
        }

        return result;
    };

    debounced.clear = () => {
        if (!timeoutId) {
            return;
        }

        clearTimeout(timeoutId);
        timeoutId = undefined;
    };

    debounced.flush = () => {
        if (!timeoutId) {
            return;
        }

        debounced.trigger();
    };

    debounced.trigger = () => {
        result = run();

        debounced.clear();
    };

    return debounced;
}

/**
 * Throttle execution of a function. Especially useful for rate limiting
 * execution of handlers on events like resize and scroll.
 *
 * @param {number} delay -                  A zero-or-greater delay in milliseconds. For event callbacks, values around 100 or 250 (or even higher)
 *                                            are most useful.
 * @param {Function} callback -               A function to be executed after delay milliseconds. The `this` context and all arguments are passed through,
 *                                            as-is, to `callback` when the throttled-function is executed.
 * @param {object} [options] -              An object to configure options.
 * @param {boolean} [options.noTrailing] -   Optional, defaults to false. If noTrailing is true, callback will only execute every `delay` milliseconds
 *                                            while the throttled-function is being called. If noTrailing is false or unspecified, callback will be executed
 *                                            one final time after the last throttled-function call. (After the throttled-function has not been called for
 *                                            `delay` milliseconds, the internal counter is reset).
 * @param {boolean} [options.noLeading] -   Optional, defaults to false. If noLeading is false, the first throttled-function call will execute callback
 *                                            immediately. If noLeading is true, the first the callback execution will be skipped. It should be noted that
 *                                            callback will never executed if both noLeading = true and noTrailing = true.
 * @param {boolean} [options.debounceMode] - If `debounceMode` is true (at begin), schedule `clear` to execute after `delay` ms. If `debounceMode` is
 *                                            false (at end), schedule `callback` to execute after `delay` ms.
 *
 * @returns {Function} A new, throttled, function.
 */
const throttle = function (delay, callback, options) {
    const {
        noTrailing = false,
        noLeading = false,
        debounceMode = undefined
    } = options || {};
    /*
     * After wrapper has stopped being called, this timeout ensures that
     * `callback` is executed at the proper times in `throttle` and `end`
     * debounce modes.
     */
    let timeoutID;
    let cancelled = false;

    // Keep track of the last time `callback` was executed.
    let lastExec = 0;

    // Function to clear existing timeout
    function clearExistingTimeout() {
        if (timeoutID) {
            clearTimeout(timeoutID);
        }
    }

    // Function to cancel next exec
    function cancel(options) {
        const { upcomingOnly = false } = options || {};
        clearExistingTimeout();
        cancelled = !upcomingOnly;
    }

    /*
     * The `wrapper` function encapsulates all of the throttling / debouncing
     * functionality and when executed will limit the rate at which `callback`
     * is executed.
     */
    function wrapper(...arguments_) {
        let self = this;
        let elapsed = Date.now() - lastExec;

        if (cancelled) {
            return;
        }

        // Execute `callback` and update the `lastExec` timestamp.
        function exec() {
            lastExec = Date.now();
            callback.apply(self, arguments_);
        }

        /*
         * If `debounceMode` is true (at begin) this is used to clear the flag
         * to allow future `callback` executions.
         */
        function clear() {
            timeoutID = undefined;
        }

        if (!noLeading && debounceMode && !timeoutID) {
            /*
             * Since `wrapper` is being called for the first time and
             * `debounceMode` is true (at begin), execute `callback`
             * and noLeading != true.
             */
            exec();
        }

        clearExistingTimeout();

        if (debounceMode === undefined && elapsed > delay) {
            if (noLeading) {
                /*
                 * In throttle mode with noLeading, if `delay` time has
                 * been exceeded, update `lastExec` and schedule `callback`
                 * to execute after `delay` ms.
                 */
                lastExec = Date.now();
                if (!noTrailing) {
                    timeoutID = setTimeout(debounceMode ? clear : exec, delay);
                }
            } else {
                /*
                 * In throttle mode without noLeading, if `delay` time has been exceeded, execute
                 * `callback`.
                 */
                exec();
            }
        } else if (noTrailing !== true) {
            /*
             * In trailing throttle mode, since `delay` time has not been
             * exceeded, schedule `callback` to execute `delay` ms after most
             * recent execution.
             *
             * If `debounceMode` is true (at begin), schedule `clear` to execute
             * after `delay` ms.
             *
             * If `debounceMode` is false (at end), schedule `callback` to
             * execute after `delay` ms.
             */
            timeoutID = setTimeout(
                debounceMode ? clear : exec,
                debounceMode === undefined ? delay - elapsed : delay
            );
        }
    }

    wrapper.cancel = cancel;

    // Return the wrapper function.
    return wrapper;
}

const buildingLodHashmap = new Map();

/**
 * A function that takes GLB url and tileId to create a combined key.
 * @param url URL to GLB file containing 3d graphics.
 * @param tileId Spherical Terrain Chunk, tile id.
 * @returns {string} combined key.
 */
function getBuildingKey (url, tileId) {
    return `${url}${tileId ? ";" : ""}${tileId}`;
}
function getBuildingLodHash(url, capacity, updateMode, tileId = "") {
    const s = getBuildingKey(url, tileId);
    if (buildingLodHashmap.has(s)) {0
        return buildingLodHashmap.get(s);
    } else {
        const randomString = 'a' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        buildingLodHashmap.set(s, randomString);

        const scene = document.querySelector("a-scene"); // ok performance
        const entity = document.createElement("a-entity");
        entity.setAttribute("id", randomString);
        entity.setAttribute("gltf-model", url);
        entity.setAttribute("instanced-mesh", `capacity: ${capacity}; positioning: world; updateMode: ${updateMode};`);
        entity.addEventListener("model-loaded", buildBoundsTree);
        scene.appendChild(entity);

        return randomString;
    }
}
AFRAME.registerComponent('globe-networked-instanced-mesh-member', {
    schema: {
        meshUrl: {type: 'string', default: ""},
        capacity: {type: 'number', default: 100},
        updateMode: {type: 'string', default: "auto"},
        memberMesh: {type: 'boolean', default: false},
        ghostBuilding: {type: 'boolean', default: false},
        tile: {type: 'string', default: ""},
    },
    init: function () {
        this.done = false;
    },
    tick: function () {
        if (this.done) {
            return;
        }

        const data = this.data;

        let tile = "";
        if (data.tile) {
            tile = findClosestTerrainTile(data.tile);
        }

        const id = getBuildingLodHash(data.meshUrl, data.capacity, data.updateMode, tile?.id ?? "");
        let mesh;
        try {
            const scene = this.el.sceneEl;
            mesh = scene.querySelector(`#${id}`); // ok performance
        } catch {}
        if (!mesh) {
            return;
        }
        const gltf = mesh.getObject3D("mesh");
        if (!gltf) {
            return;
        }
        this.el.setAttribute("instanced-mesh-member", `mesh: #${id}; memberMesh: ${data.memberMesh};`);

        if (data.ghostBuilding) {
        }

        this.done = true;
    }
});

function convertCannonToAmmo(v) {
    if (v instanceof CANNON.Vec3) {
        return new Ammo.btVector3(v.x, v.y, v.z);
    }
    if (v instanceof CANNON.Quaternion) {
        return new Ammo.btQuaternion(v.x, v.y, v.z, v.w);
    }
}
CANNON.Vec3.prototype.toAmmo = function () {
    return convertCannonToAmmo(this);
};

function convertThreeToAmmo(v) {
    return new Ammo.btVector3(v.x, v.y, v.z);
}
THREE.Vector3.prototype.toAmmo = function () {
    return convertThreeToAmmo(this);
};
function convertAmmoToCannon(v) {
    if (v instanceof Ammo.btVector3) {
        return new CANNON.Vec3(v.x(), v.y(), v.z());
    }
    if (v instanceof Ammo.btQuaternion) {
        return new CANNON.Quaternion(v.x(), v.y(), v.z(), v.w());
    }
}
function convertAmmoToThree(v) {
    if (v instanceof Ammo.btVector3) {
        return new THREE.Vector3(v.x(), v.y(), v.z());
    }
    if (v instanceof Ammo.btQuaternion) {
        return new THREE.Quaternion(v.x(), v.y(), v.z(), v.w());
    }
}

AFRAME.registerComponent('globe-gravity', {
    schema: {
        ship: {type: 'boolean', default: false},
        buoyancy: {type: 'boolean', default: true},
        activeObject: {type: 'boolean', default: false},
    },
    init: function () {
    },
    tick: function (t, dt) {
        if (!this.el?.body) {
            return;
        }

        const object3D = this.el.object3D;
        const trueUpDistance = object3D.getWorldPosition(new THREE.Vector3());
        const trueUp = trueUpDistance.clone().normalize();
        const worldQuaternion = this.el.object3D.getWorldQuaternion(new THREE.Quaternion());
        const currentUp = new THREE.Vector3(0, 1, 0).applyQuaternion(worldQuaternion);
        const currentForward = new THREE.Vector3(0, 0, -1).applyQuaternion(worldQuaternion);
        const currentRight = new THREE.Vector3(1, 0, 0).applyQuaternion(worldQuaternion);
        const diffUp = trueUp.clone().sub(currentUp.clone());

        // apply gravity force
        if (this.data.activeObject && this.el.body.isActive() === false) {
            this.el.body.activate();
        }
        const gravityForce = 30;
        const gf = new CANNON.Vec3(-trueUp.x, -trueUp.y, -trueUp.z).scale(gravityForce * 60 * dt / 1000).toAmmo();
        this.el.body.applyCentralForce(gf);
        Ammo.destroy(gf);

        // apply drag
        const df = convertAmmoToCannon(this.el.body.getLinearVelocity()).clone().scale(-25).toAmmo();
        this.el.body.applyCentralForce(df);
        Ammo.destroy(df);

        if (this.data.ship) {
            if (this.data.buoyancy) {
                // apply sideways tilt force
                const sidewaysTilt = convertAmmoToCannon(this.el.body.getLinearVelocity()).clone().scale(1).dot(currentRight.clone());
                const tiltForce = new CANNON.Vec3(currentRight.x, currentRight.y, currentRight.z).scale(sidewaysTilt);
                const tiltPoint = new CANNON.Vec3(currentUp.x, currentUp.y, currentUp.z);
                const a = [
                    tiltForce.clone().scale(60 * dt / 1000).toAmmo(), tiltPoint.clone().toAmmo(),
                    tiltForce.clone().scale(-60 * dt / 1000).toAmmo(), tiltPoint.clone().scale(-1).toAmmo(),
                ];
                this.el.body.applyForce(a[0], a[1]);
                this.el.body.applyForce(a[2], a[3]);
                a.forEach(x => Ammo.destroy(x));

                // apply up right force
                const springForce = 3;
                const rotateForce = new CANNON.Vec3(diffUp.x, diffUp.y, diffUp.z).scale(springForce);
                const rotatePoint = new CANNON.Vec3(currentUp.x, currentUp.y, currentUp.z);
                const dragForce = convertAmmoToCannon(this.el.body.getAngularVelocity()).clone().cross(rotatePoint.clone()).scale(1);
                const b = [
                    rotateForce.clone().vsub(dragForce).scale(60 * dt / 1000).toAmmo(), rotatePoint.clone().toAmmo(),
                    rotateForce.clone().vsub(dragForce).scale(-60 * dt / 1000).toAmmo(), rotatePoint.clone().scale(-1).toAmmo(),
                ];
                this.el.body.applyForce(b[0], b[1]);
                this.el.body.applyForce(b[2], b[3]);
                b.forEach(x => Ammo.destroy(x));

                // apply horizontal drag
                const horizontalRotatePoint = new CANNON.Vec3(currentForward.x, currentForward.y, currentForward.z);
                const horizontalDragForce = convertAmmoToCannon(this.el.body.getAngularVelocity()).clone().cross(horizontalRotatePoint.clone()).scale(1);
                const c = [
                    horizontalDragForce.clone().scale(-1).toAmmo(), horizontalRotatePoint.clone().toAmmo(),
                    horizontalDragForce.clone().toAmmo(), horizontalRotatePoint.clone().scale(-1).toAmmo(),
                ];
                this.el.body.applyForce(c[0], c[1]);
                this.el.body.applyForce(c[2], c[3]);
                c.forEach(x => Ammo.destroy(x));
            }

            if (trueUpDistance.length() < PLANET_SIZE + 1) {
                const trueUpMagnitude = -(trueUpDistance.length() - PLANET_SIZE - 1);
                const trueUpForce = new CANNON.Vec3(trueUp.x, trueUp.y, trueUp.z).scale(trueUpMagnitude * (this.data.buoyancy ? 30 : 10));
                const bf = trueUpForce.scale(60 * dt / 1000).toAmmo();
                this.el.body.applyCentralForce(bf);
                Ammo.destroy(bf);
            }
        }
    }
});

AFRAME.registerComponent('cursor-updater', {
    dependencies: ['cursor', 'raycaster'],
    schema: {},
    init: function () {
        this.fn = e => {
            const goOnland = !!e?.detail?.intersectedEl?.components['go-on-land'];
            const goToSea = !!e?.detail?.intersectedEl?.components['go-to-sea'];
            if (goOnland) {
                const arr = [
                    document.querySelector("#left-cannon-fire"),
                    document.querySelector("#right-cannon-fire"),
                    document.querySelector("#none-cannon-fire"),
                    document.querySelector("#switch-unit-marker"),
                ].filter(x => !!x);
                arr.forEach(x => {
                    x.setAttribute("align-with-gamepad", {enabled: false});
                });

                document.querySelector("[camera]").setAttribute("align-with-gamepad", {enabled: true});
                document.querySelector("[camera]").setAttribute("align-with-gamepad__switch", {enabled: true});

                const isGamepadLeft = (e?.detail?.detail?.gamepadEvent ?? e?.detail?.gamepadEvent)?.index === GamepadButton.L_SHOULDER_1;
                const isMouseLeft = (e?.detail?.detail?.mouseEvent ?? e?.detail?.mouseEvent)?.button === 2;
                const isGamepadRight = (e?.detail?.detail?.gamepadEvent ?? e?.detail?.gamepadEvent)?.index === GamepadButton.R_SHOULDER_1;
                let eType = e.type;
                if (isGamepadLeft || isMouseLeft) {
                    eType = "npc-switch";
                }
                if (isGamepadRight) {
                    eType = "npc-trigger";
                }
                e.detail.intersectedEl.emit(eType, e);

            } else if (goToSea) {
                document.querySelector("[camera]").setAttribute("align-with-gamepad", {enabled: false});
                document.querySelector("[camera]").setAttribute("align-with-gamepad__switch", {enabled: false});

                const arr = [
                    document.querySelector("#left-cannon-fire"),
                    document.querySelector("#right-cannon-fire"),
                    document.querySelector("#none-cannon-fire"),
                    document.querySelector("#switch-unit-marker"),
                ].filter(x => !!x);
                arr.forEach(x => {
                    x.setAttribute("align-with-gamepad", {enabled: true});
                });

                const isGamepadLeft = (e?.detail?.detail?.gamepadEvent ?? e?.detail?.gamepadEvent)?.index === GamepadButton.L_SHOULDER_1;
                const isMouseLeft = (e?.detail?.detail?.mouseEvent ?? e?.detail?.mouseEvent)?.button === 2;
                const isGamepadRight = (e?.detail?.detail?.gamepadEvent ?? e?.detail?.gamepadEvent)?.index === GamepadButton.R_SHOULDER_1;
                let eType = e.type;
                if (isGamepadLeft || isMouseLeft) {
                    eType = "npc-switch";
                }
                if (isGamepadRight) {
                    eType = "npc-trigger";
                }
                e.detail.intersectedEl.emit(eType, e);
            }
        };
        this.fn = debounce(this.fn, 100, true);
        this.el.addEventListener('click', this.fn);
        this.el.addEventListener('mousedown', this.fn);
        this.el.addEventListener('npc-trigger', this.fn);
        this.el.addEventListener('npc-switch', this.fn);
    },
    remove: function () {
    },
});

AFRAME.registerComponent('look-at-box', {
    schema: {
        enabled: { default: true },
        mainSelector: { type: "string", default: "" },
    },
    init: function () {
        this.dtSumTickSize = 1000;
        this.dtSum = this.dtSumTickSize + 1;
        this.heightFactor = 5;
        this.heightDiff = 5;
        this.heightDiffLerp = 5;
        this.box = [];
        this.boxPos = [];

        this.mousewheelEventHandler = event => {
            if (!event.target.tagName.toLowerCase().includes('canvas')) {
                return;
            }
            event.preventDefault();
            const delta = Math.sign(event.wheelDelta);
            this.heightFactor = THREE.MathUtils.clamp(this.heightFactor + delta * 0.5, 0.5, 25);
        };
        window.addEventListener("mousewheel", this.mousewheelEventHandler, {passive: false});
    },
    remove: function () {
        window.removeEventListener('mousewheel', this.mousewheelEventHandler, {passive: false});
    },
    update(oldData) {
        this.dtSum = this.dtSumTickSize + 1;
    },
    getElements: function () {
        // get elements
        let [dataItem, dataPostfix] = this.data.mainSelector.split(":");
        if (dataItem) {
            dataItem = `.${dataItem}`;
        }
        let otherClassName = "";
        if (dataPostfix) {
            [dataPostfix, otherClassName] = dataPostfix.split(" ", 2);
            dataPostfix = `:${dataPostfix}`;
            if (otherClassName) {
                otherClassName = ` ${otherClassName}`;
            } else {
                otherClassName = "";
            }
        }
        const boxSelector = `${dataItem}${otherClassName}`;
        const boxPosSelector = `${dataItem}${otherClassName}-position`;
        const bs2 = boxSelector.replace("..", ".");
        const bps2 = boxPosSelector.replace("..", ".");
        const dp = dataPostfix.split("..", ".");
        this.box = Array.from(document.querySelectorAll(bs2)).map(el => el.object3D);
        this.boxPos = Array.from(document.querySelectorAll(bps2)).map(el => el.object3D);
        this.dataPostfix = dp;
    },
    tick: function (t, dt) {
        if (!this.data.enabled) {
            const camera = this.el.sceneEl.camera;
            camera.setRotationFromQuaternion(new THREE.Quaternion());
            return;
        }
        this.getElements();
        const box = [...this.box];
        const boxPos = [...this.boxPos];
        if (!box.length || !boxPos.length) {
            const scene = this.el.sceneEl;
            this.el.setAttribute("look-at-box", {enabled: !!scene.components['coin-purse'].getUnit().includes("ship"), mainSelector: scene.components['coin-purse'].getUnit()});
            const globeMovementControls = document.querySelector("[globe-movement-controls]");
            if (globeMovementControls) {
                globeMovementControls.setAttribute("globe-movement-controls", {enabled: !scene.components['coin-purse'].getUnit().includes("ship")});
            }
            return;
        }

        if (this.dataPostfix) {
            box.splice(1, box.length - 1);
            boxPos.splice(1, boxPos.length - 1);
        }

        // get position
        const boxWorldPos = new THREE.Vector3();
        box.forEach(b => boxWorldPos.add(b.getWorldPosition(new THREE.Vector3())));
        boxWorldPos.divideScalar(box.length);
        const boxPosWorldPos = new THREE.Vector3();
        boxPos.forEach(b => boxPosWorldPos.add(b.getWorldPosition(new THREE.Vector3())));
        boxPosWorldPos.divideScalar(boxPos.length);
        if (!boxPos.length) {
            return;
        }

        // get info
        const upVector = boxPosWorldPos.clone().sub(new THREE.Vector3(0, 0, 0)).normalize();
        const object3D = this.el.object3D;
        const objectWorldPos = object3D.getWorldPosition(new THREE.Vector3());
        const height = THREE.MathUtils.clamp(boxPosWorldPos.clone().sub(new THREE.Vector3(0, 0, 0)).length(), 100, 150);

        // update info
        const quaternion = new THREE.Quaternion().setFromUnitVectors(objectWorldPos.clone().normalize(), boxPosWorldPos.clone().normalize());
        const slerp = new THREE.Quaternion().slerp(quaternion, 0.03 * 60 * dt / 1000);
        let destination1 = objectWorldPos.clone().normalize().multiplyScalar(height + this.heightFactor).applyQuaternion(slerp);

        // compute raycast towards ground
        let finalPosition;
        if (this.dtSum + dt > this.dtSumTickSize) {
            const raycaster = new THREE.Raycaster(destination1.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), destination1.clone().negate());
            const intersections = raycaster.intersectObjects(Array.from(document.querySelectorAll(".clickable")).map(el => el.object3D));
            if (intersections[0]) {
                destination1 = intersections[0].point.clone();
            }
            finalPosition = destination1.clone().add(destination1.clone().normalize().multiplyScalar(5 + this.heightFactor));
            this.heightDiff = THREE.MathUtils.clamp(new THREE.Vector3().distanceTo(finalPosition) - (height + this.heightFactor), -5, 50);
            this.heightDiffLerp = 0.1 * this.heightDiff + 0.9 * this.heightDiffLerp;
            this.dtSum = 0;
        } else {
            if (this.heightDiff > this.heightDiffLerp) {
                this.heightDiffLerp = 0.03 * this.heightDiff + 0.97 * this.heightDiffLerp;
            } else {
                this.heightDiffLerp = 0.01 * this.heightDiff + 0.99 * this.heightDiffLerp;
            }
            finalPosition = objectWorldPos.clone().normalize().multiplyScalar(this.heightDiffLerp + height + this.heightFactor).applyQuaternion(slerp);
            this.dtSum += dt;
        }

        // update camera
        object3D.position.set(finalPosition.x, finalPosition.y, finalPosition.z);
        const camera = this.el.sceneEl.camera;
        camera.up = upVector;
        camera.lookAt(boxWorldPos);
    }
});
