import {OBB} from '../lib/three/addons/math/OBB.js';

class NavMeshTriangles {
    static GROUP_SIZE = 50;

    constructor(geometry, sceneEl) {
        this.sceneEl = sceneEl;

        // setup vertices
        this.vertices = [];
        for (let i = 0; i < geometry.attributes.position.array.length; i += 3) {
            const vertex = new THREE.Vector3(
                geometry.attributes.position.array[i],
                geometry.attributes.position.array[i + 1],
                geometry.attributes.position.array[i + 2]
            );
            this.vertices.push(vertex);
        }
        this.nextIndex = Math.round(this.vertices.length);

        // setup indices
        this.indices = [...geometry.index.array];

        // init setup groups
        const groupEls = document.querySelectorAll("[grass-particles]"); // ok performance
        const groups = [...groupEls].map(x => ({
            vertex: new THREE.Vector3().copy(x.components["grass-particles"].data.origin),
            faces: [],
        }));

        // init setup faces and groups
        this.faces = [];
        this.groups = groups.map(x => ({
            vertex: x.vertex,
            faces: this.faces.filter(y => y.centroid.distanceTo(x.vertex) < NavMeshTriangles.GROUP_SIZE),
            obbs: [],
        }));

        // create faces
        for (let i = 0; i < this.indices.length; i += 3) {
            this.faces.push(this.makeFaceObject(i));
        }

        // create groups final
        this.groups.forEach(x => {
            x.faces = this.faces.filter(y => y.centroid.distanceTo(x.vertex) < NavMeshTriangles.GROUP_SIZE);
        });

        // create faces final
        this.faces.forEach(face => {
            face.groups = this.groups.filter(y => y.vertex.distanceTo(face.centroid) < NavMeshTriangles.GROUP_SIZE);
        });

        // create obbs
        this.obbs = [];

        this.innerUpdateNavMesh = debounce(this.updateNavMesh.bind(this), 500);
        this.innerUpdateEntireNavMesh = debounce(this.updateEntireNavMesh.bind(this), 500);
    }
    makeFaceObject(i, newFace = false) {
        const a = this.indices[i];
        const b = this.indices[i + 1];
        const c = this.indices[i + 2];
        const centroid = new THREE.Vector3().add(this.vertices[a]).add(this.vertices[b]).add(this.vertices[c]).multiplyScalar(1/3);

        const f = {
            a, b, c,
            centroid,
            faceIndex: Math.round(i / 3),
            center: centroid,
            radius: 1,
            newFace,
        };

        // compute size of hole in graph for bowyer-watson algorithm
        const {
            center,
            radius,
        } = this.computeCircumcircle(f);

        console.assert("radius is not negative", f.radius > 0);
        console.assert("face index point to index array correctly a", f.a === this.indices[i]);
        console.assert("face index point to index array correctly b", f.b === this.indices[i + 1]);
        console.assert("face index point to index array correctly c", f.c === this.indices[i + 2]);

        f.center = center;
        f.radius = radius;
        f.groups = this.groups.filter(x => f.centroid.distanceTo(x.vertex) < NavMeshTriangles.GROUP_SIZE);
        return f;
    }
    computeCircumcircle(face) {
        const a = this.vertices[face.a].clone();
        const b = this.vertices[face.b].clone();
        const c = this.vertices[face.c].clone();

        /**
         * Imagine a triangle on the surface of a sphere. Create a vector for one side of the triangle. Create
         * another vector for the other side of the triangle. Then compute the cross product. That cross product
         * is the normalized and the result is the circumcenter of the circumcircle of the spherical triangle.
         *
         * Proof:
         *
         * 1. Making one side of the triangle longer will change the cross product.
         * 2. Move the triangle into the center of the sphere.
         * 3. The normal of the triangle/cross product of the triangle becomes the transition axis.
         * 4. The normal is perpendicular or exact same angle from all 3 vertices of the triangle.
         * 5. Slide the triangle across the normal until it touches the surface of the unit circle.
         * 6. The triangle now touches the surface of the sphere but the angle between each vertex and the normal
         *    Remains the same, similar angular radius.
         * 7. It concludes that the normal of the triangle or cross product of the triangle is the same distance
         *    away from the vertices and represents the circumcenter of the circumcircle of the spherical triangle.
         *
         * EDQ
         * @type {((function(): {v: *})|(function(): {v: *})|(function(): {v: *})|(function(): {v: *})|(function(): {v: *}))[]}
         */

        const computeCenterMaths = [
        () => {
            const v1 = a.clone().normalize().sub(b.clone().normalize());
            const v2 = a.clone().normalize().sub(c.clone().normalize());
            const v = new THREE.Vector3().crossVectors(
                v1,
                v2
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = b.clone().normalize().sub(c.clone().normalize());
            const v2 = b.clone().normalize().sub(a.clone().normalize());
            const v = new THREE.Vector3().crossVectors(
                v1,
                v2
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = c.clone().normalize().sub(a.clone().normalize());
            const v2 = c.clone().normalize().sub(b.clone().normalize());
            const v = new THREE.Vector3().crossVectors(
                v1,
                v2
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = a.clone().normalize().sub(b.clone().normalize());
            const v2 = a.clone().normalize().sub(c.clone().normalize());
            const v = new THREE.Vector3().crossVectors(
                v2,
                v1
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = b.clone().normalize().sub(c.clone().normalize());
            const v2 = b.clone().normalize().sub(a.clone().normalize());
            const v = new THREE.Vector3().crossVectors(
                v2,
                v1
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = c.clone().normalize().sub(a.clone().normalize());
            const v2 = c.clone().normalize().sub(b.clone().normalize());
            const v = new THREE.Vector3().crossVectors(
                v2,
                v1
            ).normalize();
            return {
                v,
            };
        },
        () => {
            const v1 = a.clone().sub(b.clone());
            const v2 = a.clone().sub(c.clone());
            const v = new THREE.Vector3().crossVectors(
                v1,
                v2
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = b.clone().sub(c.clone());
            const v2 = b.clone().sub(a.clone());
            const v = new THREE.Vector3().crossVectors(
                v1,
                v2
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = c.clone().sub(a.clone());
            const v2 = c.clone().sub(b.clone());
            const v = new THREE.Vector3().crossVectors(
                v1,
                v2
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = a.clone().sub(b.clone());
            const v2 = a.clone().sub(c.clone());
            const v = new THREE.Vector3().crossVectors(
                v2,
                v1
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = b.clone().sub(c.clone());
            const v2 = b.clone().sub(a.clone());
            const v = new THREE.Vector3().crossVectors(
                v2,
                v1
            ).normalize();
            return {
                v,
            };
        }, () => {
            const v1 = c.clone().sub(a.clone());
            const v2 = c.clone().sub(b.clone());
            const v = new THREE.Vector3().crossVectors(
                v2,
                v1
            ).normalize();
            return {
                v,
            };
        }];

        const mathDump = [];

        for (const math of computeCenterMaths) {
            const {
                v: center,
            } = math();
            if (isNaN(center.x) || isNaN(center.y) || isNaN(center.z) || (center.length() === 0)) {
                // skip insertion if normal is NaN.
                mathDump.push(`center contains NaN ${center.toString()}`);
                continue;
            }
            const centerFaceDot = center.clone().dot(face.centroid.clone().normalize())
            if (centerFaceDot < 0) {
                mathDump.push(`center and centroid not aligned ${centerFaceDot}`);
                continue;
            }

            const radius = center.clone().dot(a.clone().normalize());
            const rb = center.clone().dot(b.clone().normalize());
            const rc = center.clone().dot(c.clone().normalize());
            if (Math.abs(rb - radius) < 0.0000001 && Math.abs(rc - radius) < 0.0000001 && radius > 0) {
                console.assert("vertex a unchanged", this.vertices[face.a].length() >= 2);
                console.assert("vertex b unchanged", this.vertices[face.b].length() >= 2);
                console.assert("vertex c unchanged", this.vertices[face.c].length() >= 2);
                return {
                    center,
                    radius,
                };
            } else {
                mathDump.push(`center and radius not aligned ${center.x},${center.y},${center.z} ${radius} ${rb} ${rc}`);
            }
        }

        for (const data of mathDump) {
            console.error(data);
        }
        throw new Error("Failed to compute circumcircle");
    }
    deletePoint(point, closestGroup) {
        // find point to delete
        const vertexIdxData = this.vertices.map((x, i) => [i, x.clone().normalize().dot(point.clone().normalize())]).filter(([,p]) => p >= 0.999);
        const vertexIdx = vertexIdxData.reduce((acc, [i,p]) => p > acc[1] ? [i,p] : acc, [-1,-1])[0];
        if (vertexIdx < 0) {
            throw new Error("Could not find vertex to delete");
        }
        const badFaces = closestGroup.faces.map((x) => [x, x.faceIndex]).filter(([x]) => x.a === vertexIdx || x.b === vertexIdx || x.c === vertexIdx);
        // if (badFaces.length > 300) {
        //     throw new Error("Too many bad faces to remove one point");
        // }
        // if (badFaces.length === 0) {
        //     throw new Error("Failed to find deleting faces, there should always be at least 1");
        // }
        if (badFaces.length === 0) {
            return;
        }
        const edges = badFaces.reduce((acc, [x, i]) => [...acc, [x.a, x.b, x, i], [x.b, x.c, x, i], [x.c, x.a, x, i]], []);
        const badEdges = [...edges.filter(([a,b],_,arr) => arr.some(([c,d]) => a === d && b === c))].reverse();
        const goodEdges = [...edges.filter(([a,b],_,arr) => !arr.some(([c,d]) => a === d && b === c))].reverse();

        console.assert("edges split correctly into good and bad", edges.length === (goodEdges.length + badEdges.length));

        // create new indices
        const uniqueFacesToCull = new Set();
        const badFaces2 = [];
        for (const [,,badFace,faceIndex] of badEdges) {
            if (uniqueFacesToCull.has(faceIndex)) {
                continue;
            }
            uniqueFacesToCull.add(faceIndex);
            badFaces2.push(badFace);

            this.faces.splice(faceIndex, 1);
            this.indices.splice(faceIndex * 3, 3);
        }
        // remove old face from each matching group
        for (const group of this.groups) {
            for (const badFace of badFaces2) {
                const idx = group.faces.indexOf(badFace);
                if (idx >= 0) {
                    group.faces.splice(idx, 1);
                }
            }
        }
        // fix data after procedure
        for (let i = 0; i < this.faces.length; i++) {
            this.faces[i].faceIndex = i;
        }
        const currentIndexBeforeDeletion = this.indices.length;

        // begin deletion by making triangle fan
        const [fanRoot] = goodEdges[0];
        const delaunaySet = [];
        for (const [a,b] of goodEdges) {
            if (a === fanRoot || b === fanRoot) {
                continue;
            }
            const currentIndex = this.indices.length;
            this.indices.push(fanRoot, a, b);
            const f = this.makeFaceObject(currentIndex, true);
            delaunaySet.push(f);
        }
        // fix data after procedure
        for (let i = 0; i < delaunaySet.length; i++) {
            delaunaySet[i].faceIndex = i + currentIndexBeforeDeletion / 3;
        }
        let updatedData = true;
        let updateCount = 0;
        while (updatedData) {
            updatedData = false;

            // for each triangle
            for (let i = 0; i < delaunaySet.length; i++) {
                delaunaySet[i].faceIndex = i + currentIndexBeforeDeletion / 3;
            }
            for (let idxA = 0; idxA < delaunaySet.length; idxA += 1) {
                for (let idxB = 0; idxB < delaunaySet.length; idxB += 1) {
                    const a = delaunaySet[idxA];
                    const b = delaunaySet[idxB];
                    if (a === b) {
                        continue;
                    }

                    // common edge
                    const edges = [a, b].reduce((acc, x) => [...acc, [x.a, x.b], [x.b, x.c], [x.c, x.a]], []);
                    const commonEdge = edges.filter(([a,b],_,arr) => arr.some(([c,d]) => a === d && b === c));
                    if (commonEdge.length > 0) {

                        // check for local delaunay principle
                        const oppA = [a.a, a.b, a.c].filter(x => x !== commonEdge[0][0] && x !== commonEdge[0][1])[0];
                        const oppB = [b.a, b.b, b.c].filter(x => x !== commonEdge[0][0] && x !== commonEdge[0][1])[0];
                        if (oppA === oppB) {
                            continue;
                        }
                        const oppVertexA = this.vertices[oppA];
                        const oppVertexB = this.vertices[oppB];
                        const insideB = oppVertexA.clone().normalize().dot(b.center) > b.radius;
                        const insideA = oppVertexB.clone().normalize().dot(a.center) > a.radius;
                        const notLocallyDelaunay = insideA || insideB;

                        // perform flip
                        if (notLocallyDelaunay) {
                            const lawsonFlipOrder = [];
                            {
                                const currentIndex = currentIndexBeforeDeletion + idxA * 3;
                                const func = () => {
                                    this.indices.splice(currentIndex, 3, oppA, commonEdge[0][0], oppB);
                                    const f = this.makeFaceObject(currentIndex, true);
                                    delaunaySet.splice(idxA, 1, f);
                                };
                                lawsonFlipOrder.push([currentIndex, func]);
                            }
                            {
                                const currentIndex = currentIndexBeforeDeletion + idxB * 3;
                                const func = () => {
                                    this.indices.splice(currentIndex, 3, oppB, commonEdge[0][1], oppA);
                                    const f = this.makeFaceObject(currentIndex, true);
                                    delaunaySet.splice(idxB, 1, f);
                                };
                                lawsonFlipOrder.push([currentIndex, func]);
                            }
                            if (lawsonFlipOrder[0][0] > lawsonFlipOrder[1][0]) {
                                lawsonFlipOrder[0][1]();
                                lawsonFlipOrder[1][1]();
                            } else {
                                lawsonFlipOrder[1][1]();
                                lawsonFlipOrder[0][1]();
                            }

                            // iterate again
                            updatedData = true;
                        }
                    }
                }
            }

            updateCount += 1;
            if (updateCount === 299) {
                debugger;
            }
            if (updateCount >= 300) {
                throw new Error("too many iterations in lawson flip algorithm");
            }
        }

        // add to faces array
        for (const delaunayFace of delaunaySet) {
            this.faces.push(delaunayFace);
        }

        // add new face to each matching group
        for (const group of this.groups) {
            for (const delaunayFace of delaunaySet) {
                const shouldInsert = delaunayFace.centroid.distanceTo(group.vertex) < NavMeshTriangles.GROUP_SIZE;
                if (shouldInsert) {
                    group.faces.push(delaunayFace);
                }
            }
        }

        // fix data after procedure
        this.vertices.splice(vertexIdx, 1);
        for (let i = 0; i < this.indices.length; i++) {
            if (this.indices[i] >= vertexIdx) {
                this.indices[i] -= 1;
            }
        }
        for (let i = 0; i < this.faces.length; i++) {
            const f = this.faces[i];
            f.faceIndex = i;
            if (f.a >= vertexIdx) f.a -= 1;
            if (f.b >= vertexIdx) f.b -= 1;
            if (f.c >= vertexIdx) f.c -= 1;
        }

        console.assert("faces have correct curcumcircle", this.faces.every(f => Math.abs(this.vertices[f.a].dot(f.center) - this.vertices[f.b].dot(f.center)) < 0.001 &&  Math.abs(this.vertices[f.b].dot(f.center) - this.vertices[f.c].dot(f.center))));
    }
    insertPoint(point, closestGroup) {
        this.nextIndex = this.vertices.length;
        this.vertices.push(point.clone());

        // create hole in graph
        const intersectingFaces = closestGroup.faces.map((x) => [x, x.faceIndex]).filter(([x]) => x.center.clone().normalize().dot(point.clone().normalize()) >= x.radius);
        if (intersectingFaces.length > 300) {
            throw new Error("Too Many Intersecting Faces in Delaunay Triangulation Insertion");
        }
        // if (intersectingFaces.length === 0) {
        //     throw new Error("Failed to find intersecting faces, there should always be at least 1");
        // }
        const edges = intersectingFaces.reduce((acc, [x, i]) => [...acc, [x.a, x.b, x, i], [x.b, x.c, x, i], [x.c, x.a, x, i]], []);
        const badEdges = [...edges.filter(([a,b],_,arr) => arr.some(([c,d]) => a === d && b === c))].reverse();
        const goodEdges = [...edges.filter(([a,b],_,arr) => !arr.some(([c,d]) => a === d && b === c))].reverse();

        console.assert("edges split correctly into good and bad", edges.length === (goodEdges.length + badEdges.length));

        // create new indices
        const uniqueFacesToCull = new Set();
        const badFaces = [];
        for (const [,,badFace,faceIndex] of badEdges) {
            if (uniqueFacesToCull.has(faceIndex)) {
                continue;
            }
            uniqueFacesToCull.add(faceIndex);
            badFaces.push(badFace);

            this.faces.splice(faceIndex, 1);
            this.indices.splice(faceIndex * 3, 3);
        }

        // remove old face from each matching group
        for (const group of this.groups) {
            for (const badFace of badFaces) {
                const idx = group.faces.indexOf(badFace);
                if (idx >= 0) {
                    group.faces.splice(idx, 1);
                }
            }
        }

        const goodFaces = [];
        for (const [a,b] of goodEdges) {
            const currentIndex = this.indices.length;
            this.indices.push(this.nextIndex, a, b);
            const f = this.makeFaceObject(currentIndex, true);
            this.faces.push(f);
            goodFaces.push(f);
        }

        // add new face to each matching group
        for (const group of this.groups) {
            for (const goodFace of goodFaces) {
                const shouldInsert = goodFace.centroid.distanceTo(group.vertex) < NavMeshTriangles.GROUP_SIZE;
                if (shouldInsert) {
                    group.faces.push(goodFace);
                }
            }
        }

        // fix data after procedure
        for (let i = 0; i < this.faces.length; i++) {
            this.faces[i].faceIndex = i;
        }
        this.nextIndex = this.vertices.length;
    }

    // Function to get OBB corner points
    getOBBPoints(obb) {
        const points = [];
        const dirs = [];
        for (let x = -1; x <= 1.0001; x += 1) {
            for (let y = -1; y <= 1.0001; y += 1) {
                const vv = new THREE.Vector3().set(x, y, 1);
                dirs.push(vv);
            }
        }

        for (let dir of dirs) {
            const corner = new THREE.Vector3().copy(obb.center);
            const basisX = new THREE.Vector3();
            const basisY = new THREE.Vector3();
            const basisZ = new THREE.Vector3();
            obb.rotation.extractBasis(basisX, basisY, basisZ);
            corner.addScaledVector(basisX, dir.x * obb.halfSize.x);
            corner.addScaledVector(basisY, dir.y * obb.halfSize.y);
            corner.addScaledVector(basisZ, dir.z * obb.halfSize.z);
            points.push(corner);
        }
        return points;
    }
    removeMesh(el) {
        const scene = this.sceneEl;
        if (!scene) {
            return;
        }
        let m = scene.systems['globe-nav'].getNavMesh();
        if (!m) {
            return;
        }

        const meshes = [];
        el.object3D.traverse(n => {
            if (n.isMesh) {
                meshes.push(n);
            }
        });

        for (const mesh of meshes) {
            const geometry = mesh.geometry;
            geometry.computeBoundingBox();
        }

        const obbs = [meshes.map(mesh => {
            const matrixWorld = new THREE.Matrix4().copy(mesh.matrixWorld);
            const geometry = mesh.geometry;
            const obb = new OBB();

            obb.center.copy(geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(matrixWorld));
            obb.halfSize.copy(geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5));
            obb.rotation.copy(new THREE.Matrix3().setFromMatrix4(matrixWorld));

            return obb;
        }).reduce((acc, x) => {
            const a = acc.halfSize.x * acc.halfSize.y * acc.halfSize.z;
            const b = x.halfSize.x * acc.halfSize.y * acc.halfSize.z;
            return b > a ? x : acc;
        })];
        for (const obb of obbs) {
            const idx = this.obbs.findIndex(x => x.center.clone().normalize().dot(obb.center.clone().normalize()) > 0.99999);
            if (idx >= 0) {
                const oldObb = this.obbs[idx];
                this.obbs.splice(idx, 1);

                for (const group of this.groups) {
                    const idx2 = group.obbs.indexOf(oldObb);
                    if (idx2 >= 0) {
                        group.obbs.splice(idx2, 1);
                    }
                }
            }
        }

        // Get and log OBB points
        const obbPoints = obbs.reduce((acc, obb) => [...acc, ...this.getOBBPoints(obb)], []).reverse();
        const pp = obbPoints[0];
        if (!pp) {
            return;
        }

        // get the closest group
        const [,closestGroup] = this.groups.reduce((acc, x) => {
            const d = x.vertex.distanceTo(pp);
            if (acc[0] > d) {
                return [d, x];
            } else {
                return acc;
            }
        }, [Infinity, null]);
        if (!closestGroup) {
            return;
        }

        try {
            for (const p of obbPoints) {
                const raycaster = new THREE.Raycaster(p.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), p.clone().negate());
                const intersections = raycaster.intersectObjects([
                    scene.systems['globe-nav'].getNavMesh(),
                ]);
                if (intersections[0]) {
                    const ip = intersections[0].point.clone();
                    this.deletePoint(ip, closestGroup);
                } else {
                    this.deletePoint(p.clone(), closestGroup);
                }
            }
        } catch (err) {
            const arr = Array.from(document.querySelectorAll(".house"));
            console.error(err.message, "house index", arr.indexOf(el));
        }

        const nodes = Array.from(el.querySelectorAll(".building-hit-node"));
        nodes.forEach((node) => {
            node.parentNode.removeChild(node);
        });
        for (let i = 0; i < this.faces.length; i++) {
            this.faces[i].newFace = false;
        }

        this.innerUpdateNavMesh();
    }
    updateNavMesh() {
        const scene = this.sceneEl;
        if (!scene) {
            return;
        }
        scene.systems['globe-nav'].setNavMeshGeometry(this.getGeometry(true));
    }
    updateEntireNavMesh() {
        const scene = this.sceneEl;
        if (!scene) {
            return;
        }
        scene.systems['globe-nav'].setNavMeshGeometry(null);
    }
    insertMesh(el) {
        const scene = this.sceneEl;
        if (!scene) {
            return;
        }
        let m = scene.systems['globe-nav'].getNavMesh();
        if (!m) {
            return;
        }

        const meshes = [];
        el.object3D.traverse(n => {
            if (n.isMesh) {
                meshes.push(n);
            }
        });

        for (const mesh of meshes) {
            const geometry = mesh.geometry;
            geometry.computeBoundingBox();
        }

        const obbs = [meshes.map(mesh => {
            const matrixWorld = new THREE.Matrix4().copy(mesh.matrixWorld);
            const geometry = mesh.geometry;
            const obb = new OBB();

            obb.center.copy(geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(matrixWorld));
            obb.halfSize.copy(geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5));
            obb.rotation.copy(new THREE.Matrix3().setFromMatrix4(matrixWorld));

            return obb;
        }).reduce((acc, x) => {
            const a = acc.halfSize.x * acc.halfSize.y * acc.halfSize.z;
            const b = x.halfSize.x * x.halfSize.y * x.halfSize.z;
            return b > a ? x : acc;
        })];

        // Get and log OBB points
        const obbPoints = obbs.reduce((acc, obb) => [...acc, ...this.getOBBPoints(obb)], []);
        const pp = obbPoints[0];
        if (!pp) {
            return;
        }

        // get the closest group
        const [,closestGroup] = this.groups.reduce((acc, x) => {
            const d = x.vertex.distanceTo(pp);
            if (acc[0] > d) {
                return [d, x];
            } else {
                return acc;
            }
        }, [Infinity, null]);
        if (!closestGroup) {
            return;
        }

        let spawnPoint = new THREE.Vector3(0, 0, 0);

        // get mesh intersections
        const ips = [];
        for (const p of obbPoints) {
            const raycaster = new THREE.Raycaster(p.clone().normalize().multiplyScalar(PLANET_SIZE * 1.3), p.clone().negate());
            const intersections = raycaster.intersectObjects([
                scene.systems['globe-nav'].getNavMesh(),
                scene.systems['globe-nav'].getBuildingNavMesh(),
            ]);
            if (intersections[0]) {
                const ip = intersections[0].point.clone();
                ips.push(ip);
            } else {
                return;
            }
        }
        this.obbs.push(...obbs);
        for (const obb of obbs) {
            let numObbGroupInserts = 0;
            for (const group of this.groups) {
                const shouldInsert = obb.center.distanceTo(group.vertex) < NavMeshTriangles.GROUP_SIZE;
                if (shouldInsert) {
                    numObbGroupInserts++;
                    group.obbs.push(obb);
                }
            }
            console.assert("inserted obb into at least 1 group", numObbGroupInserts > 0);
            console.assert("inserted obb into less than 6 groups", numObbGroupInserts <= 5);
        }
        // insert points into nav mesh
        let alreadyInsertedIps = [];
        try {
            for (const ip of ips) {
                this.insertPoint(ip, closestGroup);
                alreadyInsertedIps.push(ip);
            }
        } catch (err) {
            const arr = Array.from(document.querySelectorAll(".house"));
            console.error(err.message, "house index", arr.indexOf(el));
        }

        // update spawn point
        // create hole in graph
        const intersectingFaces = closestGroup.faces.map((x) => [x, x.faceIndex]).filter(([x]) => x.newFace);
        const edges = intersectingFaces.reduce((acc, [x, i]) => [...acc, [x.a, x.b, x, i], [x.b, x.c, x, i], [x.c, x.a, x, i]], []);
        const goodEdges = [...edges.filter(([a,b],_,arr) => !arr.some(([c,d]) => a === d && b === c))].reverse();
        const buildingNodes = goodEdges.map(([,,x]) => this.vertices[x.a].clone());
        const goodVertex = buildingNodes[0];
        if (goodVertex) {
            spawnPoint = goodVertex;
            for (const vertex of buildingNodes) {
                const entity = document.createElement("a-entity");
                entity.setAttribute("class", "building-hit-node");
                entity.setAttribute("npc-faction", el.components['npc-faction'].data);
                entity.setAttribute("npc-finder", "active: false;"); // building node
                entity.setAttribute("building-npc-node", "");
                entity.setAttribute("set-building-id", "");
                el.sceneEl.object3D.add(entity.object3D);
                entity.object3D.position.copy(vertex);
                el.sceneEl.object3D.remove(entity.object3D);
                el.appendChild(entity);
            }
        }
        for (let i = 0; i < this.faces.length; i++) {
            this.faces[i].newFace = false;
        }

        this.innerUpdateNavMesh();

        return {
            spawnPoint,
        };
    }
    isPointInObb(obb, point) {
        return obb.clone().containsPoint(point.clone());
    }
    getGeometry(includeObb = false) {
        const ix = [];
        for (let i = 0; i < this.indices.length; i += 3) {
            // check if face is in obb
            const ip = this.faces[i / 3].centroid.clone().multiplyScalar(1.001);
            let obbHit = false;
            if (includeObb) {
                if (this.faces[i / 3].groups.reduce((acc, g) => acc.concat(g.obbs), []).every(obb => !this.isPointInObb(obb, ip))) {
                    obbHit = true;
                }
            } else {
                if (this.faces[i / 3].groups.reduce((acc, g) => acc.concat(g.obbs), []).some(obb => this.isPointInObb(obb, ip))) {
                    obbHit = true;
                }
            }
            if (obbHit) {
                continue;
            }

            const a = this.indices[i];
            const b = this.indices[i + 1]
            const c = this.indices[i + 2];
            ix.push(a, b, c);
        }
        const vx = [];
        for (let i = 0; i < this.vertices.length; i++) {
            const x = this.vertices[i];
            vx.push(
                x.x, x.y, x.z
            );
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(vx), 3));
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1));
        g.computeBoundsTree();
        return g;
    }
    getLineSegmentGeometry(includeObb = false) {
        const ix = [];
        for (let i = 0; i < this.indices.length; i += 3) {
            // check if face is in obb
            const ip = this.faces[i / 3].centroid.clone().multiplyScalar(1.001);
            let obbHit = false;
            if (includeObb) {
                if (this.faces[i / 3].groups.reduce((acc, g) => acc.concat(g.obbs), []).every(obb => !this.isPointInObb(obb, ip))) {
                    obbHit = true;
                }
            } else {
                if (this.faces[i / 3].groups.reduce((acc, g) => acc.concat(g.obbs), []).some(obb => this.isPointInObb(obb, ip))) {
                    obbHit = true;
                }
            }
            if (obbHit) {
                continue;
            }

            // insert face
            const a = this.indices[i];
            const b = this.indices[i + 1]
            const c = this.indices[i + 2];
            ix.push(a, b, b, c, c, a);
        }
        const vx = [];
        for (let i = 0; i < ix.length; i++) {
            const x = this.vertices[ix[i]];
            vx.push(
                x.x, x.y, x.z
            );
        }
        const v = new THREE.BufferAttribute(new Float32Array(vx), 3);
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", v);
        return g;
    }
}
window.NavMeshTriangles = NavMeshTriangles;
