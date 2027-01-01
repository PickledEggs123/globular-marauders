import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import * as THREE from '../public/three.core.js';

const components = {};
const frame = {THREE, AFRAME: {
    registerComponent(name, definition) { components[name] = definition; },
    registerSystem() {}
}};
for (const script of ['instanced-mesh.min.js', 'planet-generator/terrain.js']) {
    runInNewContext(readFileSync(new URL(`../public/${script}`, import.meta.url), 'utf8'), frame);
}

function grassBatch(updateMode = 'manual') {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.y = 50;
    const sceneEl = {object3D: scene, camera};
    const tile = Object.assign(new EventTarget(), {sceneEl, object3D: new THREE.Group()});
    const parent = new THREE.Group();
    parent.position.y = 50;
    scene.add(parent, tile.object3D, camera);

    // The plugin creates a sibling InstancedMesh for each part of a GLTF model.
    let model = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const secondBlade = blade.clone();
    secondBlade.position.x = 2;
    model.add(blade, secondBlade);
    const copy = Object.assign(new EventTarget(), {
        sceneEl, object3D: new THREE.Group(), components: {},
        getObject3D: () => model,
        setObject3D(name, mesh) { model = mesh; mesh.el = this; },
        emit() {}, querySelectorAll() { return []; }
    });
    parent.add(copy.object3D);
    scene.updateMatrixWorld();
    const batch = Object.assign(Object.create(components['instanced-mesh']), {
        el: copy, data: {capacity: 4, positioning: 'world', updateMode, layers: ''}
    });
    copy.components['instanced-mesh'] = batch;
    batch.init();
    batch.update();

    const bounds = Object.assign(Object.create(components['compute-spherical-bounding-box']), {
        el: tile, data: {instancedCopy: copy}
    });
    bounds.init();
    function renderFrame() {
        batch.tick();
        bounds.tick();
        scene.updateMatrixWorld();
        scene.onBeforeRender(); // The plugin writes the instance matrices here, not in tick.
        return new THREE.Frustum().setFromProjectionMatrix(
            new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        );
    }
    function addMember(x, y, z) {
        const member = {object3D: new THREE.Object3D()};
        member.object3D.position.set(x, y, z);
        tile.object3D.add(member.object3D);
        batch.memberAdded({detail: {member}});
        return member;
    }
    return {batch, camera, renderFrame, addMember};
}

test('all grass parts use their instance positions for level and upward frustum checks', () => {
    const {batch, camera, renderFrame, addMember} = grassBatch();
    addMember(0, 52, -10);
    for (const pitch of [0, Math.PI / 12, -Math.PI / 2]) {
        camera.rotation.x = pitch;
        const frustum = renderFrame();
        for (const [part, mesh] of batch.instancedMeshes.entries()) {
            assert.equal(mesh.visible, true, 'culling must not change scene visibility');
            assert.equal(mesh.frustumCulled, true);
            assert.equal(frustum.intersectsObject(mesh), pitch !== -Math.PI / 2);
            assert.ok(mesh.boundingSphere.containsPoint(new THREE.Vector3(part * 2, 2, -10)));
        }
    }
});

test('grass bounds follow member additions, changes at the same count, and removals', () => {
    const {batch, renderFrame, addMember} = grassBatch();
    const mesh = batch.instancedMeshes[0];
    const member = addMember(0, 50, 10);
    assert.equal(renderFrame().intersectsObject(mesh), false);

    const other = addMember(0, 50, -10);
    assert.equal(renderFrame().intersectsObject(mesh), true);
    batch.memberRemoved({detail: {member: other}});
    assert.equal(renderFrame().intersectsObject(mesh), false);

    member.object3D.position.z = -10;
    batch.memberModified({detail: {member}});
    assert.equal(renderFrame().intersectsObject(mesh), true);
    batch.memberRemoved({detail: {member}});
    renderFrame().intersectsObject(mesh);
    assert.ok(mesh.boundingSphere.isEmpty());
});

test('auto-updated instances can move into view without a membership event', () => {
    const {batch, renderFrame, addMember} = grassBatch('auto');
    const mesh = batch.instancedMeshes[0];
    const member = addMember(0, 50, 10);
    assert.equal(renderFrame().intersectsObject(mesh), false);
    member.object3D.position.z = -10;
    assert.equal(renderFrame().intersectsObject(mesh), true);
});