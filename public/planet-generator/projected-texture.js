import ProjectedMaterial from '../ProjectedMaterial.module.js';

AFRAME.registerComponent("projected-texture", {
    schema: {
        enabled: {
            type: "boolean",
            default: false,
        },
        image: {
            type: "string",
            default: "",
        },
    },
    multiple: true,
    init: function () {
        this.m = null;
        this.cameraEl = null;
        this.texture = null;
        this.material = null;
    },
    remove: function () {
        if (this.m) {
            this.el.sceneEl.object3D.remove(this.m);
        }
        this.m = null;
        this.cameraEl = null;
        this.texture = null;
        this.material = null;
    },
    tick: function () {
        if (!this.data.enabled) {
            if (this.m) {
                this.remove();
            }
            return;
        }
        const mesh = this.el.sceneEl.systems['globe-nav-projected'].getNavMesh();
        if (!mesh) {
            return;
        }
        const geometry = mesh.geometry;
        let texture;
        if (this.texture) {
            texture = this.texture;
        } else {
            texture = new THREE.TextureLoader().load(this.data.image);
            this.texture = texture;
        }
        if (!this.cameraEl) {
            this.cameraEl = this.el;
        }
        if (!this.cameraEl) {
            return;
        }
        if (!texture.image) {
            return;
        }
        const camera = (this.cameraEl.components['orthographic-camera'] ?? this.cameraEl.components['orthographic-camera-building']).getCamera();
        if (!camera) {
            return;
        }
        let material;
        if (this.material) {
            material = this.material;
        } else {
            material = new ProjectedMaterial({
                camera,
                texture,
                textureScale: 1,
                textureOffset: new THREE.Vector2(0, 0),
                transparent: true,
                backgroundOpacity: 0.0,
            });
            this.material = material;
        }
        if (!this.m) {
            const m = new THREE.Mesh(geometry, material);
            this.el.sceneEl.object3D.add(m);
            this.m = m;
        }
        material.project(this.m);
    },
});
