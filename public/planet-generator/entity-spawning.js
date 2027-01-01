function addTemplateData(templateId, charModelId, memberMesh, terrainTile = null) {

    const str = characterModels.get(charModelId).split("|")[0];

    const rootGoldCoin = document.createElement("a-entity");
    if (charModelId === "SHIP" || charModelId === "PIRATE_SHIP") {
        const dataEl = document.createElement("a-entity");
        dataEl.setAttribute("class", "data");
        dataEl.setAttribute("scale", "0.001 0.001 0.001");
        dataEl.setAttribute("rotation", "0 -90 0");
        getBuildingLodHash(str, 100, "auto"); // ship and pirate ship
        dataEl.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; memberMesh: ${memberMesh};`);
        dataEl.setAttribute("shadow", "");
        rootGoldCoin.setAttribute("networked-ship-health", "");
        rootGoldCoin.setAttribute("cannonball-collider", "");
        rootGoldCoin.appendChild(dataEl);
    } else if (charModelId === "WIZARD_TOWER" || charModelId === "WALL" || charModelId === "BLACKSMITH" || charModelId === "APOTHECARY" || charModelId === "LUMBERJACK_SHED") {
        const dataEl = document.createElement("a-entity");
        dataEl.setAttribute("class", "data");
        dataEl.setAttribute("scale", "1 1 1");
        dataEl.setAttribute("rotation", "-90 0 0");
        getBuildingLodHash(str, 1000, "auto"); // player buildings
        dataEl.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; memberMesh: ${memberMesh};`);
        dataEl.setAttribute("shadow", "");
        rootGoldCoin.appendChild(dataEl);
        if (charModelId !== "PORT") {
            rootGoldCoin.setAttribute("block-nav-mesh", {
                enabled: false,
                destroyed: false,
            });
        }
        rootGoldCoin.setAttribute("npc-faction", "other-players");
        rootGoldCoin.setAttribute("npc-finder", "active: false;"); // building
        rootGoldCoin.setAttribute("networked-building-health", "");
    } else if (charModelId === "HOUSE" || charModelId === "TEMPLE" || charModelId === "PORT" || charModelId.startsWith("TEEPEE")) {
        const dataEl = document.createElement("a-entity");
        dataEl.setAttribute("class", "data");
        dataEl.setAttribute("scale", "1 1 1");
        dataEl.setAttribute("rotation", "-90 0 0");
        getBuildingLodHash(str, 512, "auto", terrainTile?.id ?? ""); // world trees
        dataEl.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; memberMesh: ${memberMesh};`);
        if (terrainTile) {
            dataEl.setAttribute("globe-networked-instanced-mesh-member", {
                tile: terrainTile.components['terrain-tile'].data.position,
            });
        }
        dataEl.setAttribute("shadow", "");
        rootGoldCoin.appendChild(dataEl);
        if (charModelId !== "PORT") {
            rootGoldCoin.setAttribute("block-nav-mesh", {
                enabled: false,
                destroyed: false,
            });
        }
        rootGoldCoin.setAttribute("npc-faction", "other-players");
        rootGoldCoin.setAttribute("npc-finder", "active: false;"); // building
        rootGoldCoin.setAttribute("networked-building-health", "");
    }  else if (charModelId === "TREE") {
        const dataEl = document.createElement("a-entity");
        dataEl.setAttribute("class", "data");
        dataEl.setAttribute("scale", "1 1 1");
        dataEl.setAttribute("rotation", "-90 0 0");
        getBuildingLodHash(str, 128, "auto", terrainTile?.id ?? ""); // world trees
        dataEl.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; memberMesh: ${memberMesh};`);
        if (terrainTile) {
            dataEl.setAttribute("globe-networked-instanced-mesh-member", {
                tile: terrainTile.components['terrain-tile'].data.position,
            });
        }
        rootGoldCoin.appendChild(dataEl);
        rootGoldCoin.setAttribute("npc-faction", "nature");
        rootGoldCoin.setAttribute("npc-finder", "active: false;"); // tree
        rootGoldCoin.setAttribute("networked-building-health", "");
    } else {
        getBuildingLodHash(str, 2000, "auto"); // unknown
        rootGoldCoin.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 2000; memberMesh: ${memberMesh};`);
        rootGoldCoin.setAttribute("shadow", "");
    }

    if (charModelId === "FIREBALL") {
        rootGoldCoin.setAttribute("scale", "0.05 0.05 0.05");
    }

    if (charModelId === "SHIP") {
        rootGoldCoin.setAttribute("npc-faction", "other-players");
        rootGoldCoin.setAttribute("npc-finder", "active: false;"); // ship
    }

    if (charModelId === "PIRATE_SHIP") {
        rootGoldCoin.setAttribute("npc-faction", "pirate");
        rootGoldCoin.setAttribute("npc-finder", "active: false;"); // pirate ship
    }

    if (charModelId === "PERSON") {
        rootGoldCoin.setAttribute("npc-faction", "native");
        rootGoldCoin.setAttribute("npc-finder", "active: false;"); // native
        rootGoldCoin.setAttribute("networked-health", "");
        rootGoldCoin.setAttribute("networked-globe-nav-agent", `active: false; speed: 1;`);
        rootGoldCoin.setAttribute("position", "");
        rootGoldCoin.setAttribute("rotation", "");
    }

    if (charModelId === "WARRIOR" || charModelId === "WIZARD") {
        rootGoldCoin.setAttribute("npc-faction", "other-players");
        rootGoldCoin.setAttribute("npc-finder", "active: false;"); // attack units
        rootGoldCoin.setAttribute("networked-health", "");
    }

    if (charModelId === "LUMBERJACK") {
        rootGoldCoin.setAttribute("npc-faction", "other-players");
        rootGoldCoin.setAttribute("npc-finder", "active: false; lumberjack: true;"); // lumberjack
        rootGoldCoin.setAttribute("networked-health", "");
    }

    return rootGoldCoin;
}

function addTemplateAsset(templateId, charModeId, memberMesh, shouldUseTerrainTile = false) {
    const scene = document.querySelector("a-scene");

    const items = [];
    if (shouldUseTerrainTile) {
        const rawTerrainTiles = Array.from(scene.systems['terrain-tile'].getTerrainTiles().keys());
        const terrainTiles = rawTerrainTiles.filter(x => x.components.hasOwnProperty("go-on-land") && !!x.components['terrain-tile'].data.position);
        items.push(...terrainTiles.map(terrainTile => [
            addTemplateData(templateId, charModeId, memberMesh, terrainTile),
            templateId.replace("-template", `-${terrainTile.id}-template`)
        ]));
        items.push([
            addTemplateData(templateId, charModeId, memberMesh),
            templateId,
        ]);
        return items;
    }

    // run once
    items.push([
        addTemplateData(templateId, charModeId, memberMesh),
        templateId,
    ]);

    return items;
}

function addTemplate(templateId, charModelId, memberMesh, shouldUseeTerrainTiles = false) {
    const scene = document.querySelector("a-scene");

    const items = addTemplateAsset(templateId, charModelId, memberMesh, shouldUseeTerrainTiles);

    const a = (() => {
        const assets = document.querySelector("a-assets");
        if (assets) {
            return assets;
        } else {
            const a1 = document.createElement("a-assets");
            scene.appendChild(a1);
            return a1;
        }
    })();

    for (const [rootGoldCoin, templateId] of items) {
        const t = (() => {
            const template = a.querySelector(`#${templateId}`);
            if (template) {
                return null;
            } else {
                const t1 = document.createElement("template");
                t1.setAttribute("id", templateId);
                return [t1];
            }
        })();

        const componentRequiresUpdate = () => {
            let prev = null;

            return curr => {
                if (prev === null) {
                    prev = curr;
                    return true;
                } else if (JSON.stringify(prev) !== JSON.stringify(curr)) {
                    prev = curr;
                    return true;
                }

                return false;
            };
        };

        if (t) {
            t[0].content.appendChild(rootGoldCoin);
            a.appendChild(t[0]);

            if (charModelId === "SHIP" || charModelId === "PIRATE_SHIP") {
                if (!NAF.schemas.hasTemplate(`#${templateId}`)) {
                    NAF.schemas.add({
                        template: `#${templateId}`,
                        components: [
                            {
                                component: 'position',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.001)
                            },
                            {
                                component: 'rotation',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.5)
                            },
                            {
                                selector: '.data',
                                component: 'scale',
                            },
                            {
                                selector: '.data',
                                component: 'rotation',
                            },
                            {
                                selector: '.data',
                                component: 'globe-networked-instanced-mesh-member',
                                requiresNetworkUpdate: componentRequiresUpdate,
                            },
                        ]
                    });
                }
            } else if (charModelId === "WIZARD_TOWER" || charModelId === "WALL" || charModelId === "BLACKSMITH" || charModelId === "APOTHECARY" || charModelId === "LUMBERJACK_SHED") {
                if (!NAF.schemas.hasTemplate(`#${templateId}`)) {
                    NAF.schemas.add({
                        template: `#${templateId}`,
                        components: [
                            {
                                component: 'position',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.001)
                            },
                            {
                                component: 'rotation',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.5)
                            },
                            {
                                component: 'block-nav-mesh',
                            },
                            {
                                selector: '.data',
                                component: 'scale',
                            },
                            {
                                selector: '.data',
                                component: 'rotation',
                            },
                            {
                                selector: '.data',
                                component: 'globe-networked-instanced-mesh-member',
                                requiresNetworkUpdate: componentRequiresUpdate,
                            },
                        ]
                    });
                }
            } else if (charModelId === "HOUSE" || charModelId === "TEMPLE" || charModelId === "PORT" || charModelId.startsWith("TEEPEE")) {
                if (!NAF.schemas.hasTemplate(`#${templateId}`)) {
                    NAF.schemas.add({
                        template: `#${templateId}`,
                        components: [
                            {
                                component: 'position',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.001)
                            },
                            {
                                component: 'rotation',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.5)
                            },
                            {
                                component: 'block-nav-mesh',
                            },
                            {
                                selector: '.data',
                                component: 'scale',
                            },
                            {
                                selector: '.data',
                                component: 'rotation',
                            },
                            {
                                selector: '.data',
                                component: 'globe-networked-instanced-mesh-member',
                                requiresNetworkUpdate: componentRequiresUpdate,
                            },
                        ]
                    });
                }
            } else if (charModelId === "TREE") {
                if (!NAF.schemas.hasTemplate(`#${templateId}`)) {
                    NAF.schemas.add({
                        template: `#${templateId}`,
                        components: [
                            {
                                component: 'position',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.001)
                            },
                            {
                                component: 'rotation',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.5)
                            },
                            {
                                selector: '.data',
                                component: 'scale',
                            },
                            {
                                selector: '.data',
                                component: 'rotation',
                            },
                            {
                                selector: '.data',
                                component: 'globe-networked-instanced-mesh-member',
                                requiresNetworkUpdate: componentRequiresUpdate,
                            },
                        ]
                    });
                }
            } else if (charModelId === "PERSON") {
                if (!NAF.schemas.hasTemplate(`#${templateId}`)) {
                    NAF.schemas.add({
                        template: `#${templateId}`,
                        components: [
                            {
                                component: 'networked-globe-nav-agent',
                            },
                            {
                                component: 'globe-networked-instanced-mesh-member',
                                requiresNetworkUpdate: componentRequiresUpdate,
                            },
                        ]
                    });
                }
            } else {
                if (!NAF.schemas.hasTemplate(`#${templateId}`)) {
                    NAF.schemas.add({
                        template: `#${templateId}`,
                        components: [
                            {
                                component: 'position',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.001)
                            },
                            {
                                component: 'rotation',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.5)
                            },
                            {
                                component: 'scale',
                                requiresNetworkUpdate: NAF.utils.vectorRequiresUpdate(0.001)
                            },
                            {
                                component: 'globe-networked-instanced-mesh-member',
                                requiresNetworkUpdate: componentRequiresUpdate,
                            },
                        ]
                    });
                }
            }
        }
    }
}

function addGoldCoin(startEl) {
    const scene = document.querySelector("a-scene");

    const rootGoldCoin = document.createElement("a-entity");
    const id = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
    rootGoldCoin.setAttribute("id", id);
    rootGoldCoin.setAttribute("class", "gold-coin");
    const pos = startEl.object3D.getWorldPosition(new THREE.Vector3());
    pos.add(pos.clone().normalize());
    rootGoldCoin.setAttribute("position", `${pos.x} ${pos.y} ${pos.z}`);
    rootGoldCoin.setAttribute("rotation", "0 0 0");
    rootGoldCoin.setAttribute("ammo-body", "mass: 10; gravity: 0 0 0; emitCollisionEvents: true;");
    rootGoldCoin.setAttribute("ammo-shape", "type: sphere; sphereRadius: 0.5; fit: manual;");
    rootGoldCoin.setAttribute("globe-gravity", "");
    rootGoldCoin.setAttribute("collision-filter", "group: gold-coin; ");
    rootGoldCoin.setAttribute("gold-coin-movement", "");
    rootGoldCoin.setAttribute("shadow", "");

    if (characterModels.has("GOLD_COIN")) {
        const str = characterModels.get("GOLD_COIN");

        // add graphics
        getBuildingLodHash(str, 1000, "auto"); // gold coin
        rootGoldCoin.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true`);
        rootGoldCoin.setAttribute("networked", "template: #gold-coin-template; attachTemplateToLocal: false;");

        scene.components['coin-purse'].addGoldCoins(1);
    } else {
        const modelGold = document.createElement("a-sphere");
        modelGold.setAttribute("scale", "0.1 0.1 0.1");
        modelGold.setAttribute("position", "0 0 0");

        rootGoldCoin.appendChild(modelGold);
    }

    scene.appendChild(rootGoldCoin);

    return id;
}

function addProjectile(startEl, destinationEl, charModelId) {
    const scene = document.querySelector("a-scene");

    const rootProjectile = document.createElement("a-entity");
    const id = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
    rootProjectile.setAttribute("id", id);
    rootProjectile.setAttribute("class", "projectile");
    rootProjectile.setAttribute("projectile-flight", `target: #${destinationEl.id}`);
    const pos = startEl.object3D.position.clone().add(startEl.object3D.position.clone().normalize());
    rootProjectile.setAttribute("position", `${pos.x} ${pos.y} ${pos.z}`);
    rootProjectile.setAttribute("rotation", "0 0 0");
    rootProjectile.setAttribute("shadow", "");
    if (charModelId === "FIREBALL") {
        rootProjectile.setAttribute("scale", "0.05 0.05 0.05");
    }

    if (characterModels.has(charModelId)) {
        const str = characterModels.get(charModelId).split("|")[0];

        // add graphics
        getBuildingLodHash(str, 1000, "auto"); // add projectile
        rootProjectile.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true`);
        rootProjectile.setAttribute("networked", "template: #arrow-template; attachTemplateToLocal: false;");
    } else {
        const modelArrow = document.createElement("a-sphere");
        modelArrow.setAttribute("scale", "0.1 0.1 0.1");
        modelArrow.setAttribute("position", "0 0 0");

        rootProjectile.appendChild(modelArrow);
    }

    scene.appendChild(rootProjectile);

    return id;
}

function findParentAttribute(el, attribute) {
    if (!el) {
        return "";
    }
    if (el.components[attribute]) {
        return el.components[attribute];
    }
    return findParentAttribute(el.parentElement, attribute);
}

function findParentScene(el) {
    if (!el) {
        return null;
    }
    if (el.sceneEl) {
        return el.sceneEl;
    }
    return findParentAttribute(el.parentElement);
}

function addCannonBall(pos, velocity, el, damage) {
    const scene = document.querySelector("a-scene");

    const rootProjectile = document.createElement("a-entity");
    const id = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
    rootProjectile.setAttribute("id", id);
    rootProjectile.setAttribute("class", "cannonball");
    rootProjectile.setAttribute("position", `${pos.x} ${pos.y} ${pos.z}`);
    rootProjectile.setAttribute("rotation", "0 0 0");
    rootProjectile.setAttribute("shadow", "");
    rootProjectile.setAttribute("ammo-body", "mass: 5; gravity: 0 0 0; emitCollisionEvents: true;");
    rootProjectile.setAttribute("ammo-shape", "type: sphere; sphereRadius: 0.1; fit: manual;");
    rootProjectile.setAttribute("globe-gravity", "");
    rootProjectile.setAttribute("collision-filter", "group: cannonball; collidesWith: ship");
    rootProjectile.setAttribute("initial-velocity", `${velocity.x} ${velocity.y} ${velocity.z}`);
    rootProjectile.setAttribute("cannonball-collider-ground", "");
    rootProjectile.setAttribute("cannonball-collider-water", "");
    rootProjectile.setAttribute("cannonball-hit-ready", `damage: ${damage}`);
    rootProjectile.setAttribute("npc-faction", findParentAttribute(el, "npc-faction").data);
    rootProjectile.setAttribute("despawn", "");

    if (characterModels.has("CANNONBALL")) {
        const str = characterModels.get("CANNONBALL");

        // add graphics
        getBuildingLodHash(str, 1000, "auto"); // add ship projectile
        rootProjectile.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true`);
        rootProjectile.setAttribute("networked", "template: #cannonball-template; attachTemplateToLocal: false;");
    } else {
        const modelArrow = document.createElement("a-sphere");
        modelArrow.setAttribute("scale", "0.1 0.1 0.1");
        modelArrow.setAttribute("position", "0 0 0");

        rootProjectile.appendChild(modelArrow);
    }

    addCannonballFire(el);

    scene.appendChild(rootProjectile);

    return id;
}

function addWalkingNpc(buildingId, buildingEl, destinationEl, startTime) {
    const scene = document.querySelector("a-scene");

    const rootNpc = document.createElement("a-entity");
    const id = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
    rootNpc.setAttribute("id", id);
    rootNpc.setAttribute("class", "walking-npc");

    const nodesDestinationEl = Array.from(destinationEl.querySelectorAll(".building-hit-node"));
    const nodesBuildingEl = Array.from(buildingEl.querySelectorAll(".building-hit-node"));
    if (!nodesDestinationEl[0] || !nodesBuildingEl[0]) {
        return;
    }

    const pos = nodesBuildingEl[0].object3D.position.clone();

    // find the closest destination
    const [bestNode] = nodesDestinationEl.reduce((acc, x) => {
        const [, distance] = acc;
        const newDistance = x.object3D.position.distanceTo(pos);
        if (newDistance < distance) {
            return [x, newDistance];
        } else {
            return acc;
        }
    }, [null, Number.POSITIVE_INFINITY]);
    if (!bestNode) {
        return;
    }
    const destination2 = bestNode.object3D.position.clone();
    rootNpc.setAttribute("position", `${pos.x} ${pos.y} ${pos.z}`);
    rootNpc.setAttribute("rotation", "0 0 0");
    rootNpc.setAttribute("npc-agent", `building: #${buildingId}`);
    rootNpc.setAttribute("npc-faction", "native");
    rootNpc.setAttribute("npc-finder", "active: false;"); // native
    rootNpc.setAttribute("health", "");
    rootNpc.setAttribute("spawn-gold", "");
    rootNpc.setAttribute("networked-globe-nav-agent", {active: false});
    rootNpc.setAttribute("shadow", "");

    rootNpc.setAttribute("networked-globe-nav-agent", {
        active: true,
        start: pos,
        startTime: startTime + 2000,
        destination: destination2,
        speed: 1,
    });

    if (characterModels.has("PERSON")) {
        const str = characterModels.get("PERSON");

        // add graphics
        getBuildingLodHash(str, 1000, "auto"); // add npc villagers
        rootNpc.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true`);
        rootNpc.setAttribute("networked", "template: #person-template; attachTemplateToLocal: false;");
    } else {
        const modelNpc = document.createElement("a-sphere");
        modelNpc.setAttribute("scale", "0.1 0.1 0.1");
        modelNpc.setAttribute("position", "0 0 0");

        rootNpc.appendChild(modelNpc);
    }

    scene.appendChild(rootNpc);

    return id;
}

function updateWalkingNpc(npcId, destinationEl, startTime) {
    const rootNpc = document.querySelector(`#${npcId}`);
    const nodesDestinationEl = Array.from(destinationEl.querySelectorAll(".building-hit-node"));
    if (!nodesDestinationEl[0] || !rootNpc) {
        return;
    }

    let start = new THREE.Vector3().copy(rootNpc.components['networked-globe-nav-agent'].data.destination);

    // find the closest destination
    const [bestNode] = nodesDestinationEl.reduce((acc, x) => {
        const [, distance] = acc;
        const newDistance = x.object3D.position.distanceTo(start);
        if (newDistance < distance) {
            return [x, newDistance];
        } else {
            return acc;
        }
    }, [null, Number.POSITIVE_INFINITY]);
    if (!bestNode) {
        return;
    }
    const destination2 = bestNode.object3D.position.clone();
    rootNpc.setAttribute("networked-globe-nav-agent", {active: false});

    if (start.length() <= 0) {
        start.copy(destination2);
        rootNpc.object3D.position.copy(start.clone());
    }

    rootNpc.setAttribute("networked-globe-nav-agent", {
        active: true,
        start,
        startTime: startTime + 2000,
        destination: destination2,
        speed: 1,
    });
}

function addPirateShipSpawnPoint(data) {
    const scene = document.querySelector("a-scene");
    const terrain = scene.querySelector("#terrain");

    const {
        point
    } = JSON.parse(data);

    const entity = document.createElement("a-entity");
    entity.setAttribute("class", "pirate-ship-spawn");
    entity.setAttribute("building-id", "");
    entity.setAttribute("terrain-tile", {
        position: `${point[0]} ${point[1]} ${point[2]}`,
        type: 'port',
    });
    entity.setAttribute("position", `${point[0]} ${point[1]} ${point[2]}`);
    entity.setAttribute("pirate-port", "");
    terrain.appendChild(entity);
}

function addPirateShip(buildingId, buildingEl, destinationEl) {
    const scene = document.querySelector("a-scene");

    const str = characterModels.get("PIRATE_SHIP");

    const rootShip = document.createElement("a-entity");
    const id = "id" + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36);
    rootShip.setAttribute("id", id);
    rootShip.setAttribute("class", "pirate-ship");
    const destination2 = destinationEl.components['position'].data;
    const pos = buildingEl.components['position'].data;

    rootShip.setAttribute("ammo-body", "mass: 10; gravity: 0 0 0; emitCollisionEvents: true;");
    rootShip.setAttribute("ammo-shape", "type: sphere; sphereRadius: 1; fit: manual;");
    rootShip.setAttribute("collision-filter", "group: ship; collidesWith: cannonball, terrain");
    rootShip.setAttribute("globe-gravity", "ship: true; activeObject: true;");
    rootShip.setAttribute("ship-health", "");
    rootShip.setAttribute("ship-death", "");
    rootShip.setAttribute("cannonball-damage", "damage: 50;");
    rootShip.setAttribute("fire-cannons", "");
    rootShip.setAttribute("firing-cannons", "");
    rootShip.setAttribute("globe-ship-controls", "enabled: true; npc: true;");
    rootShip.setAttribute("globe-ocean-nav-agent", `active: false;`);
    rootShip.setAttribute("npc-agent", `building: #${buildingId}`);
    rootShip.setAttribute("shadow", "");
    rootShip.setAttribute("cannonball-collider", "");
    rootShip.setAttribute("position", `${pos.x} ${pos.y} ${pos.z}`);
    rootShip.setAttribute("rotation", "0 0 0");
    rootShip.setAttribute("npc-faction", "pirate");
    rootShip.setAttribute("pirate-finder", "active: true;");
    rootShip.setAttribute("pirate-attack", "range: 10");
    rootShip.setAttribute("pirate-aim", "");

    const rootModel = document.createElement("a-entity");
    rootModel.setAttribute("class", "data");
    getBuildingLodHash(str, 100, "auto"); // add pirate ship
    rootModel.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 100; memberMesh: true`);
    rootModel.setAttribute("scale", "0.001 0.001 0.001");
    rootModel.setAttribute("rotation", "0 -90 0");
    rootModel.setAttribute("setup-cannons", `url: ${str};`);
    rootShip.appendChild(rootModel);
    rootShip.setAttribute("networked", "template: #pirate-ship-template; attachTemplateToLocal: false;");

    scene.appendChild(rootShip);

    setTimeout(() => {
        rootShip.setAttribute("globe-ocean-nav-agent", `active: true; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 1;`);
    }, 2000);

    return id;
}

function updatePirateShip(npcId, destinationEl) {
    const rootNpc = document.querySelector(`#${npcId}`);
    const destination2 = destinationEl.components['position'].data;
    rootNpc.setAttribute("globe-ocean-nav-agent", `active: false;`);
    setTimeout(() => {
        rootNpc.setAttribute("globe-ocean-nav-agent", `active: true; destination: ${destination2.x} ${destination2.y} ${destination2.z}; speed: 2;`);
    }, 2000);
}

function addNpc() {
    const scene = document.querySelector("a-scene");

    const rootNpc = document.createElement("a-entity");
    rootNpc.setAttribute("class", `${scene.components['coin-purse'].activeUnit} knight`);
    rootNpc.setAttribute("globe-nav-agent", "");
    rootNpc.setAttribute("position", "0 0 0");
    rootNpc.setAttribute("rotation", "0 0 0");
    rootNpc.setAttribute("npc-faction", "player");
    rootNpc.setAttribute("npc-finder", "active: true;"); // attack npc
    rootNpc.setAttribute("npc-attack", `range: 5; melee: true; charModelId: ARROW`);
    rootNpc.setAttribute("npc-melee-state", "");
    rootNpc.setAttribute("health", "");
    rootNpc.setAttribute("shadow", "");
    rootNpc.setAttribute("hide-trees-from-camera", "");
    rootNpc.setAttribute("active-unit-marker", "");
    rootNpc.setAttribute("globe-nav-agent", "active: false");

    if (characterModels.has("WARRIOR")) {
        const str = characterModels.get("WARRIOR");
        getBuildingLodHash(str, 1000, "auto"); // add knight
        rootNpc.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true`);
        rootNpc.setAttribute("networked", "template: #warrior-template; attachTemplateToLocal: false;");
    } else {
        const modelNpc = document.createElement("a-sphere");
        modelNpc.setAttribute("scale", "0.1 0.1 0.1");
        modelNpc.setAttribute("position", "0 0 0");
        rootNpc.appendChild(modelNpc);
    }

    const positionCenterNpc = document.createElement("a-entity");
    positionCenterNpc.setAttribute("position", "0 0 -5");
    rootNpc.appendChild(positionCenterNpc);

    const positionNpc = document.createElement("a-entity");
    positionNpc.setAttribute("class", `${scene.components['coin-purse'].activeUnit}-position`);
    positionNpc.setAttribute("update-npc-position-entity", "");
    positionCenterNpc.appendChild(positionNpc);

    scene.appendChild(rootNpc);

    return rootNpc;
}

function addLumberjackNpc() {
    const scene = document.querySelector("a-scene");

    const rootNpc = document.createElement("a-entity");
    rootNpc.setAttribute("class", `${scene.components['coin-purse'].activeUnit} lumberjack`);
    rootNpc.setAttribute("globe-nav-agent", "");
    rootNpc.setAttribute("position", "0 0 0");
    rootNpc.setAttribute("rotation", "0 0 0");
    rootNpc.setAttribute("npc-faction", "player");
    rootNpc.setAttribute("npc-finder", "active: true; lumberjack: true;"); // lumberjack
    rootNpc.setAttribute("npc-attack", `range: 20; melee: true; charModelId: ARROW`);
    rootNpc.setAttribute("npc-melee-state", "");
    rootNpc.setAttribute("health", "");
    rootNpc.setAttribute("shadow", "");
    rootNpc.setAttribute("hide-trees-from-camera", "");
    rootNpc.setAttribute("active-unit-marker", "");
    rootNpc.setAttribute("globe-nav-agent", "active: false");

    if (characterModels.has("LUMBERJACK")) {
        const str = characterModels.get("LUMBERJACK");
        getBuildingLodHash(str, 1000, "auto"); // add lumberjack
        rootNpc.setAttribute("globe-networked-instanced-mesh-member", `meshUrl: ${str}; capacity: 1000; memberMesh: true`);
        rootNpc.setAttribute("networked", "template: #lumberjack-template; attachTemplateToLocal: false;");
    } else {
        const modelNpc = document.createElement("a-sphere");
        modelNpc.setAttribute("scale", "0.1 0.1 0.1");
        modelNpc.setAttribute("position", "0 0 0");
        rootNpc.appendChild(modelNpc);
    }

    const positionCenterNpc = document.createElement("a-entity");
    positionCenterNpc.setAttribute("position", "0 0 -5");
    rootNpc.appendChild(positionCenterNpc);

    const positionNpc = document.createElement("a-entity");
    positionNpc.setAttribute("class", `${scene.components['coin-purse'].activeUnit}-position`);
    positionNpc.setAttribute("update-npc-position-entity", "");
    positionCenterNpc.appendChild(positionNpc);

    scene.appendChild(rootNpc);

    return rootNpc;
}

function removeNpcs() {
    const scene = document.querySelector("a-scene");

    const arr = (NpcGroupDictionary.instance.data.get(scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "")?.knights ?? []);
    const arr2 = (NpcGroupDictionary.instance.data.get(scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "")?.wizards ?? []);
    const arr3 = (NpcGroupDictionary.instance.data.get(scene.systems['draw-npc-indicator'].activeNpcIndicator?.groupId ?? "")?.lumberjacks ?? []);
    arr.forEach(a => a.attachedToParent && scene.removeChild(a));
    arr2.forEach(a => a.attachedToParent && scene.removeChild(a));
    arr3.forEach(a => a.attachedToParent && scene.removeChild(a));
}
