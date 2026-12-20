import ParticleSystem, {
    BoxZone,
    Color,
    CrossZone,
    CustomRenderer,
    ease,
    Emitter,
    Life,
    Mass,
    RadialVelocity,
    Radius,
    Rate,
    Rotate,
    Scale,
    Span,
    Vector3D,
} from '../lib/three/nebula/index.js';

const createZone = (position) => {
    const zone = new BoxZone(position.x, position.y, position.z, 5, 5, 5);

    zone.friction = 0.95;
    zone.max = 7;

    return zone;
};

const createEmitter = (zone, position, particleType) => {
    const emitter = new Emitter();

    emitter
        .setRate(particleType === 'damage' ? new Rate(new Span(2, 4), new Span(0.5, 1)) : new Rate(new Span(1, 2), new Span(0.5, 1)))
        .addInitializers([
            new Mass(1),
            new Radius(0.1, 0.1, false),
            new Life(2, 4),
            new RadialVelocity(1, new Vector3D(0, 1, 0), 180),
        ])
        .addBehaviours([
            new Rotate('random', 'random'),
            new Scale(0.2, 0.05),

            new CrossZone(zone, 'bound'),
            new Color(0xff0000, 'random', Infinity, ease.easeOutQuart),
        ])
        .setPosition(position)
        .emit();

    return emitter;
};

AFRAME.registerSystem("damage-particles", {
    schema: {},
    init: function () {
        this.particleSystems = [];
    },
    addParticleSystem: function (particleSystem) {
        const time = +new Date();
        this.particleSystems.push({
            particleSystem,
            time,
        });
    },
    tick: function (t, dt) {
        for (const {particleSystem} of this.particleSystems) {
            particleSystem.update(dt / 1000);
        }
        const newTime = +new Date();
        this.particleSystems = this.particleSystems.filter(x => x.time + 60_000 > newTime);
    },
});

AFRAME.registerComponent("damage-particles", {
    schema: {
        particleType: {
            default: "damage",
            oneOf: ["damage", "smoke", "dirt", "water"],
        },
    },
    init: function () {
        const position = this.el.object3D.position.clone();
        this.zone = createZone(position);
        this.emitter = createEmitter(this.zone, position, this.data.particleType);

        this.particleSystem = new ParticleSystem();
        this.renderer = new CustomRenderer();

        switch (this.data.particleType) {
            case "damage": {
                this.mesh = new THREE.Mesh(
                    new THREE.BoxGeometry(1, 1, 1),
                    new THREE.MeshNormalMaterial()
                );
                break;
            }
            case "smoke": {
                const imageElement = document.querySelector("#fog"); // ok performance
                const textureLoader = new THREE.TextureLoader();
                const map = textureLoader.load(imageElement.src);
                this.mesh = new THREE.Mesh(
                    new THREE.BoxGeometry(1, 1, 1),
                    new THREE.MeshStandardMaterial({
                        map,
                        color: '#ffffff',
                        alphaTest: 0.01,
                        transparent: true,
                    })
                );
                break;
            }
            case "dirt": {
                const imageElement = document.querySelector("#blob"); // ok performance
                const textureLoader = new THREE.TextureLoader();
                const map = textureLoader.load(imageElement.src);
                this.mesh = new THREE.Mesh(
                    new THREE.BoxGeometry(1, 1, 1),
                    new THREE.MeshStandardMaterial({
                        map,
                        color: '#9B7653',
                        alphaTest: 0.01,
                        transparent: true,
                    })
                );
                break;
            }
            case "water": {
                const imageElement = document.querySelector("#fog"); // ok performance
                const textureLoader = new THREE.TextureLoader();
                const map = textureLoader.load(imageElement.src);
                this.mesh = new THREE.Mesh(
                    new THREE.BoxGeometry(1, 1, 1),
                    new THREE.MeshStandardMaterial({
                        map,
                        color: '#5555ff',
                        alphaTest: 0.01,
                        transparent: true,
                    })
                );
                break;
            }
        }
        const mesh = this.mesh;
        const scene = this.el.sceneEl.object3D;

        this.renderer.onParticleCreated = function (p) {
            p.target = this.targetPool.get(mesh);

            p.target.position.copy(p.position);
            scene.add(p.target);
        };

        this.renderer.onParticleUpdate = function (p) {
            const scale = p.scale;

            p.target.position.copy(p.position);
            p.target.rotation.set(p.rotation.x, p.rotation.y, p.rotation.z);
            p.target.scale.set(scale, scale, scale);
        };

        this.renderer.onParticleDead = function (p) {
            this.targetPool.expire(p.target);
            scene.remove(p.target);

            p.target = null;
        };

        this.particleSystem.addRenderer(this.renderer);
        this.particleSystem.addEmitter(this.emitter);
        this.system.addParticleSystem(this.particleSystem);
    },
    tick: function (t, dt) {
        const position = this.el.object3D.getWorldPosition(new THREE.Vector3());
        this.emitter.position.copy(position);
        this.zone.x = position.x;
        this.zone.y = position.y;
        this.zone.z = position.z;
    },
    remove: function () {
        this.emitter.destroy();
        this.emitter = null;
    },
});
