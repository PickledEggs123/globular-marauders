AFRAME.registerComponent('align-with-projection', {
    schema: {
        portShow: {
            type: "boolean",
            default: false,
        },
        wizardShow: {
            type: "boolean",
            default: false,
        },
        menuShow: {
            type: "boolean",
            default: false,
        },
        hammerShow: {
            type: "boolean",
            default: false,
        },
        buildShow: {
            type: "boolean",
            default: false,
        },
        key: {
            type: "string",
            default: "",
        },
    },
    init: function () {
        this.buildMenuStateEl = this.el.sceneEl.querySelector("#build-menu-state"); // ok performance
        this.onKeyDown = bind(this.onKeyDown, this);
        this.onKeyUp = bind(this.onKeyUp, this);
        this.offset = this.el.object3D.position.clone();
        this.rotation = this.el.object3D.quaternion.clone();
        this.scale = this.el.object3D.scale.clone();
    },

    onKeyDown: function (event) {
        var el = this.el;

        if (!shouldCaptureKeyEvent(event)) { return; }

        if (!this.data.key) { return; }

        if (this.data.key === event.key && this.el.object3D.visible) {
            el.click();
        }
    },

    onKeyUp: function (event) {
    },

    update(oldData) {
        if (this.data.enabled === true && oldData.enabled === false) {
            this.play();
        }
        if (this.data.enabled === false && oldData.enabled === true) {
            this.pause();
        }
    },

    play: function () {
        this.attachKeyEventListeners();
    },

    pause: function () {
        this.removeKeyEventListeners();
    },

    attachKeyEventListeners: function () {
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
    },

    removeKeyEventListeners: function () {
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
    },

    tick: function () {
        if (!this.globeMovementControls) {
            this.globeMovementControls = document.querySelector("[globe-movement-controls]");
        }

        const scene = this.el.sceneEl;
        if (!this.data.portShow) {
            const wizards = (NpcGroupDictionary.instance.data.get(scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "")?.wizards ?? []);
            const wizard = wizards[0];

            const buildMenuState = this.buildMenuStateEl;
            const hasNpcMode = !!scene.systems['draw-npc-indicator'].activeNpcIndicator?.currentIndicator;
            if (hasNpcMode && this.data.wizardShow) {
                if (this.data.menuShow) {
                    this.el.object3D.visible = !buildMenuState.hasAttribute("show-build") && !buildMenuState.hasAttribute("show-hammer");
                }
                if (this.data.buildShow) {
                    this.el.object3D.visible = buildMenuState.hasAttribute("show-build");
                }
                if (this.data.hammerShow) {
                    this.el.object3D.visible = buildMenuState.hasAttribute("show-hammer");
                }
                if (!this.data.menuShow && !this.data.buildShow && !this.data.hammerShow) {
                    this.el.object3D.visible = this.data.wizardShow;
                }
            } else {
                if (this.data.wizardShow) {
                    this.el.object3D.visible = !!wizard;
                } else {
                    this.el.object3D.visible = !wizard;
                }
            }
        }

        if (!this.globeMovementControls.components['globe-movement-controls'].data.enabled) {
            const camera = scene.camera;
            camera.parent.parent.rotation.setFromQuaternion(new THREE.Quaternion(0, 0, 0, 1));


            // align with camera in desktop
            const position = new THREE.Vector3(0, 0, 0);
            const rotation = new THREE.Quaternion(0, 0, 0, 1);
            const scale = new THREE.Vector3(1, 1, 1);
            if (!this.el.sceneEl?.renderer?.xr?.isPresenting) {
                camera.projectionMatrix.decompose(position, rotation, scale);
            }
            const aspect = scene.canvas.width / scene.canvas.height;
            const offset = new THREE.Vector3(aspect, 1, 1).multiply(this.offset);
            position.add(offset).multiply(scale);
            if (!this.el.sceneEl?.renderer?.xr?.isPresenting) {
                camera.getWorldQuaternion(rotation);
            }
            position.applyQuaternion(rotation);
            this.el.object3D.position.copy(position.clone());
            this.el.object3D.quaternion.copy(rotation.clone().multiply(this.rotation.clone()));
            this.el.object3D.scale.copy(this.scale.clone());
        } else {
            this.el.object3D.position.copy(this.offset.clone());
            this.el.object3D.quaternion.copy(this.rotation.clone());
            this.el.object3D.scale.copy(this.scale.clone());
        }
    }
});

AFRAME.registerSystem('dpad-gamepad', {
    init: function () {
        this.key = '1';
        this.keys = [];
        this.activated = false;
        this.gamepadControlsEl = null;
        this.gamepadControls = null;
        this.isConnected = false;
    },
    registerMe: function (c) {
        this.keys.push(c);
    },
    unregisterMe: function (c) {
        const idx = this.keys.findIndex(e => e === c);
        this.keys.splice(idx, 1);
    },
    tick: function () {
        this.activated = false;

        if (!this.gamepadControlsEl) {
            this.gamepadControlsEl = document.querySelector("[globe-gamepad-controls]");
        }
        if (!this.gamepadControls && this.gamepadControlsEl) {
            this.gamepadControls = this.gamepadControlsEl.components['globe-gamepad-controls'];
        }
        if (this.gamepadControls) {
            this.isConnected = this.gamepadControls.isConnected();
        }
    },
    resetMenu: function () {
        this.key = 1;
        this.activated = true;
    },
    goLeft: function () {
        if (this.activated) {
            return;
        }
        const i = parseInt(this.key);
        if (i > 1) {
            this.key = Number(i - 1);
            this.activated = true;
        }
    },
    goRight: function () {
        if (this.activated) {
            return;
        }
        const i = parseInt(this.key);
        const max = this.keys.filter((x) => {
            const c = x.el.components['align-with-projection'];
            return c && c.el.object3D.visible;
        }).map((x) => {
            const c = x.el.components['align-with-projection'];
            return parseInt(c.data.key);
        }).reduce((acc, x) => {
            return x > acc ? x : acc;
        });
        if (max && i < max) {
            this.key = Number(i + 1);
            this.activated = true;
        }
    },
});

AFRAME.registerComponent('dpad-gamepad', {
    dependencies: ['align-with-projection', 'select-cannon-side'],
    schema: {
    },
    init: function () {
        this.system = this.el.sceneEl.systems['dpad-gamepad'];
        this.ui = this.el.components['align-with-projection'];
        this.onKeyDown = bind(this.onKeyDown, this);
        this.onKeyUp = bind(this.onKeyUp, this);
        this.system.registerMe(this);
        this.circleEl = document.createElement("a-circle");
        this.el.appendChild(this.circleEl);
        const r = this.circleEl.object3D.parent.getWorldQuaternion(new THREE.Quaternion());
        const r2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(
            THREE.MathUtils.degToRad(0),
            THREE.MathUtils.degToRad(0),
            THREE.MathUtils.degToRad(0)
        ));
        this.circleEl.object3D.quaternion.copy(r.invert().multiply(r2));
        const s = this.circleEl.object3D.parent.getWorldScale(new THREE.Vector3());
        this.circleEl.object3D.scale.copy(new THREE.Vector3(0.05, 0.05, 0.05).divide(s));
    },

    remove: function () {
        this.system.unregisterMe(this);
    },

    tick: function () {
        if (!this.ui.data.key) { return; }

        if (!this.el.object3D.visible) {
            return;
        }

        this.circleEl.object3D.visible = this.system.isConnected && String(this.system.key) === String(this.ui.data.key);
    },

    onKeyDown: function (event) {
        var el = this.el;

        if (!shouldCaptureKeyEvent(event)) { return; }

        if (!this.ui.data.key) { return; }

        if (!this.el.object3D.visible) {
            return;
        }

        // select option
        if (event.detail.index === GamepadButton.DPAD_UP && String(this.system.key) === String(this.ui.data.key)) {
            const selectCannonSide = el.components['select-cannon-side'];
            if (selectCannonSide) {
                this.system.resetMenu();
                el.click();
            }
        }

        if (event.detail.index === GamepadButton.DPAD_LEFT && String(this.system.key) === String(this.ui.data.key)) {
            this.system.goLeft();
        }

        if (event.detail.index === GamepadButton.DPAD_RIGHT && String(this.system.key) === String(this.ui.data.key)) {
            this.system.goRight();
        }
    },

    onKeyUp: function (event) {
    },

    play: function () {
        this.attachKeyEventListeners();
    },

    pause: function () {
        this.removeKeyEventListeners();
    },

    attachKeyEventListeners: function () {
        window.addEventListener(`gamepadbuttondown`, this.onKeyDown);
        window.addEventListener(`gamepadbuttonup`, this.onKeyUp);
    },

    removeKeyEventListeners: function () {
        window.removeEventListener(`gamepadbuttondown`, this.onKeyDown);
        window.removeEventListener(`gamepadbuttonup`, this.onKeyUp);
    },
});

AFRAME.registerComponent('align-with-gamepad', {
    schema: {
        enabled: {
            type: "boolean",
            default: true,
        },
        key: {
            type: "string",
            default: "",
        },
    },
    multiple: true,
    init: function () {
        this.onKeyDown = bind(this.onKeyDown, this);
        this.onKeyUp = bind(this.onKeyUp, this);
    },

    onKeyDown: function (event) {
        var el = this.el;

        if (!shouldCaptureKeyEvent(event)) { return; }

        if (!this.data.key) { return; }

        if (event.detail.index === GamepadButton[this.data.key] && this.el.object3D.visible) {
            const c = el.components['switch-to-land-camera'];
            const selectCannonSide = el.components['select-cannon-side'];
            if (c && c.onMouseClick) {
                c.onMouseClick(event);
            } else {
                const isShip = scene.components['coin-purse'].getUnit().includes("ship");
                if (!isShip && event.detail instanceof GamepadButtonEvent && event.detail.index === GamepadButton.R_SHOULDER_1) {
                    el.emit("npc-trigger", event);
                } else if (
                    !isShip &&
                    (
                        event.detail instanceof GamepadButtonEvent && event.detail.index === GamepadButton.L_SHOULDER_1 ||
                        event.detail instanceof MouseEvent && event.detail.button === 2
                    )
                ) {
                    el.emit("npc-switch", event);
                } else if (selectCannonSide) {
                    el.click();
                } else {
                    el.emit("npc-trigger", event);
                }
            }
        }
    },

    onKeyUp: function (event) {
    },

    update(oldData) {
        if (this.data.enabled === true && oldData.enabled === false) {
            this.play();
        }
        if (this.data.enabled === false && oldData.enabled === true) {
            this.pause();
        }
    },

    play: function () {
        this.attachKeyEventListeners();
    },

    pause: function () {
        this.removeKeyEventListeners();
    },

    attachKeyEventListeners: function () {
        window.addEventListener(`gamepadbuttondown`, this.onKeyDown);
        window.addEventListener(`gamepadbuttonup`, this.onKeyUp);
    },

    removeKeyEventListeners: function () {
        window.removeEventListener(`gamepadbuttondown`, this.onKeyDown);
        window.removeEventListener(`gamepadbuttonup`, this.onKeyUp);
    },
});

AFRAME.registerComponent('align-with-keyboard', {
    schema: {
        enabled: {
            type: "boolean",
            default: true,
        },
        key: {
            type: "string",
            default: "",
        },
    },
    init: function () {
        this.onKeyDown = bind(this.onKeyDown, this);
        this.onKeyUp = bind(this.onKeyUp, this);
    },

    onKeyDown: function (event) {
        var el = this.el;

        if (!shouldCaptureKeyEvent(event)) { return; }

        if (!this.data.key) { return; }

        if (event?.key === this.data.key) {
            const c = el.components['switch-to-land-camera'];
            if (c && c.onMouseClick) {
                c.onMouseClick(event);
            } else {
                el.click();
            }
        }
    },

    onKeyUp: function (event) {
    },

    update(oldData) {
        if (this.data.enabled === true && oldData.enabled === false) {
            this.play();
        }
        if (this.data.enabled === false && oldData.enabled === true) {
            this.pause();
        }
    },

    play: function () {
        this.attachKeyEventListeners();
    },

    pause: function () {
        this.removeKeyEventListeners();
    },

    attachKeyEventListeners: function () {
        window.addEventListener(`keydown`, this.onKeyDown);
        window.addEventListener(`keyup`, this.onKeyUp);
    },

    removeKeyEventListeners: function () {
        window.removeEventListener(`keydown`, this.onKeyDown);
        window.removeEventListener(`keyup`, this.onKeyUp);
    },
});
