function addCannonballFire(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #cannonball-fire-template; attachTemplateToLocal: true;");
    entity.setAttribute("despawn", "1");
    scene.appendChild(entity);
}

function addCannonballHit(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #cannonball-hit-template; attachTemplateToLocal: true;");
    entity.setAttribute("despawn", "1");
    scene.appendChild(entity);
}

function addCannonballThump(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #cannonball-thump-template; attachTemplateToLocal: true;");
    entity.setAttribute("despawn", "1");
    scene.appendChild(entity);
}

function addCannonballSplash(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #cannonball-splash-template; attachTemplateToLocal: true;");
    entity.setAttribute("despawn", "1");
    scene.appendChild(entity);
}

function addWilhelmScream(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #wilhelm-scream-template; attachTemplateToLocal: true;");
    entity.setAttribute("despawn", "");
    scene.appendChild(entity);
}

function addPirateArr(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #arr-template; attachTemplateToLocal: true;");
    entity.setAttribute("despawn", "");
    scene.appendChild(entity);
}

function addRepairSound(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #repair-template; attachTemplateToLocal: true;");
    if (el.id) {
        entity.setAttribute("follow-entity", {
            target: `#${el.id}`,
            offset: new THREE.Vector3().set(0, 0, 0),
            speed: 1,
        });
    }
    entity.setAttribute("despawn", "");
    scene.appendChild(entity);
}

function addHealSound(el) {
    const position = el.object3D.getWorldPosition(new THREE.Vector3());
    const scene = document.querySelector("a-scene");

    const entity = document.createElement("a-entity");
    entity.setAttribute("position", position);
    entity.setAttribute("networked", "template: #heal-template; attachTemplateToLocal: true;");
    if (el.id) {
        entity.setAttribute("follow-entity", {
            target: el.id,
            offset: new THREE.Vector3().set(0, 0, 0),
            speed: 1,
        });
    }
    entity.setAttribute("despawn", "");
    scene.appendChild(entity);
}
