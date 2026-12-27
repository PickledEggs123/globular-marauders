import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {Vector3} from 'three';
import {addTerrainMeshes} from '../src/appPages/PlanetGenerator/terrainMeshes.ts';

test('terrain sends unpadded Base64URL for each GLB view and preserves the iframe tuple', () => {
    const mesh = {collidable: false, navmesh: true, vertex: [1, 0, 0], projected: true};
    const bytes = Uint8Array.from({length: 200_003}, (_, i) => (250 + i) % 256);
    const glbs = [0, 1, 2, 3].map(length => bytes.subarray(1, 1 + length));
    const large = bytes.subarray(1);
    Object.defineProperty(large, 'toBase64', {value: undefined}); // Older browser fallback.
    glbs.push(large);
    const tiles = [];
    const frame = {addTerrain: item => tiles.push(JSON.parse(item))};
    addTerrainMeshes(frame, glbs.map(glb => ({mesh, glb})));

    assert.equal(tiles.length, glbs.length);
    for (const [i, glb] of glbs.entries()) {
        const [payload, ...metadata] = tiles[i];
        assert.equal(payload.length, Math.ceil(4 * glb.byteLength / 3));
        assert.equal(payload, Buffer.from(glb).toString('base64url'));
        assert.deepEqual(metadata, [false, true, null, null, [1, 0, 0], true, null]);
    }
});

test('the iframe gives gltf-model a fetchable, padded Base64 data URL', async () => {
    let modelUrl;
    const entity = {
        setAttribute(name, value) { if (name === 'gltf-model') modelUrl = value; },
        addEventListener() {}
    };
    const frame = {
        AFRAME: {registerComponent() {}}, THREE: {Vector3}, buildBoundsTree() {},
        document: {
            createElement: () => entity,
            querySelector: () => ({querySelector: () => ({appendChild() {}})})
        }
    };
    runInNewContext(readFileSync(new URL('../public/planet-generator/world-building.js', import.meta.url), 'utf8'), frame);

    const glb = Uint8Array.of(251, 255, 0, 255);
    addTerrainMeshes(frame, [{mesh: {}, glb}]);
    assert.equal(modelUrl, 'data:model/gltf-binary;base64,+/8A/w==');
    const response = await fetch(modelUrl);
    assert.equal(response.headers.get('content-type'), 'model/gltf-binary');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), glb);
});

test('a failed terrain handoff propagates the error and stops the batch', () => {
    const payloads = [];
    const frame = {addTerrain(item) {
        payloads.push(JSON.parse(item)[0]);
        if (payloads.length === 2) throw new Error('terrain unavailable');
    }};
    const tile = {mesh: {}, glb: Uint8Array.of(1)};

    assert.throws(() => addTerrainMeshes(frame, [tile, tile, tile]), /terrain unavailable/);
    assert.deepEqual(payloads, ['AQ', 'AQ']);
});