AFRAME.registerComponent("orthographic-camera", {
    schema: {},
    init: function () {
        this.camera = new THREE.OrthographicCamera(10, -10, -10, 10, 0.1, 100);
        this.el.sceneEl.object3D.add(this.camera);
    },
    remove: function () {
        this.el.sceneEl.object3D.remove(this.camera);
        this.camera = null;
    },
    tick: function (t, dt) {
        const camera = this.camera;
        const sceneEl = this.el.sceneEl;
        const sceneCamera = sceneEl.camera;
        camera.position.copy(this.el.object3D.getWorldPosition(new THREE.Vector3()).normalize().multiplyScalar(150));
        camera.up = new THREE.Vector3(0, 0, -1).applyQuaternion(sceneCamera.getWorldQuaternion(new THREE.Quaternion()));
        camera.lookAt(0, 0, 0);
    },
    getCamera: function () {
        return this.camera;
    },
});

AFRAME.registerComponent("orthographic-camera-building", {
    schema: {},
    init: function () {
        this.camera = new THREE.OrthographicCamera(8, -8, -8, 8, 0.1, 100);
        this.el.sceneEl.object3D.add(this.camera);
    },
    remove: function () {
        this.el.sceneEl.object3D.remove(this.camera);
        this.camera = null;
    },
    tick: function (t, dt) {
        const camera = this.camera;
        const sceneEl = this.el.sceneEl;
        const sceneCamera = sceneEl.camera;
        camera.position.copy(this.el.object3D.getWorldPosition(new THREE.Vector3()).normalize().multiplyScalar(150));
        camera.up = new THREE.Vector3(0, 0, -1).applyQuaternion(sceneCamera.getWorldQuaternion(new THREE.Quaternion()));
        camera.lookAt(0, 0, 0);
    },
    getCamera: function () {
        return this.camera;
    },
});
