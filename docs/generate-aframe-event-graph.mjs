import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import ts from 'typescript';

// Rows: [senders, event names, listeners, dispatch target, optional channel style].
// Equal event names on unrelated entities do not form a bus.
const landAgents = 'globe-nav-agent, networked-globe-nav-agent';
const terrainActions = 'go-on-land, go-to-sea';
const attacks = 'projectile-flight, obb-attack-forward-wave, obb-attack-center-wave';
const noListener = 'No game listener';
const sections = [
    ['Controls and picking', [
        ['globe-keyboard-controls, globe-nipple-controls, globe-gamepad-controls', 'MOVE, ROTATE', 'globe-movement-controls, globe-ship-controls', 'Rig entity; movement listens on the scene, ship controls on window (bubbling)'],
        ['globe-gamepad-controls', 'gamepadbuttondown, gamepadbuttonup', 'dpad-gamepad, align-with-gamepad', 'Rig entity → window; button state changes'],
        ['globe-gamepad-controls', 'gamepadbuttondown:<index>, gamepadbuttonup:<index>', noListener, 'Rig entity; button-specific variants'],
        ['align-with-gamepad', 'npc-trigger, npc-switch', 'cursor, cursor-updater', 'Camera entity or a HUD child; cursor.downEvents maps these to a press'],
        ['cursor', 'click, mousedown', 'cursor-updater', 'Cursor entity; patched twoWayEmit includes intersectedEl in the detail'],
        ['cursor', 'click, mousedown', terrainActions, 'Also emitted on the intersected land or sea entity, if present'],
        ['cursor-updater', 'click, mousedown, npc-trigger, npc-switch', terrainActions, 'Intersected land or sea entity; forwards the input type or remaps the button'],
        [terrainActions, 'click, npc-trigger, npc-switch', 'draw-npc-indicator', 'Closest matching marker: data child → marker listener; forwards e.type'],
        [terrainActions, 'mousedown', noListener, 'Same marker relay; its listener accepts click, npc-trigger and npc-switch only'],
        ['ui-clicked, cursor', 'click', 'select-cannon-side, draw-npc-indicator', 'Hit HUD control or marker; ui-clicked queues the hit, not a click on the cursor'],
        ['cursor', 'mouseup, mouseenter, mouseleave, fusing', noListener, 'Other twoWayEmit types on cursor / hit entity; no game handler for these types'],
        ['align-with-projection, align-with-gamepad, dpad-gamepad, globe-ship-controls, globe-moba-controls', 'click', 'select-cannon-side', 'Programmatic click on the selected HUD control (cannon, spell or menu)'],
        ['align-with-keyboard', 'click', 'Host click listeners', 'Fallback only. The configured camera switch instead calls onMouseClick directly.'],
    ]],
    ['Unit selection and navigation', [
        ['go-on-land, globe-ship-controls', 'clear-ship-indicator', 'draw-ship-indicator', 'Scene; landing or manual ship input'],
        ['go-to-sea', 'set-ship-indicator', 'draw-ship-indicator', 'Scene; selected destination and immediate flag'],
        ['go-on-land', 'set-npc-indicator', 'draw-npc-indicator', 'Scene; only the matching groupId handles the order'],
        ['go-to-sea', 'clear-npc-indicator', 'draw-npc-indicator', 'Scene; only the active indicator clears'],
        ['draw-npc-indicator, go-on-land, go-to-sea, switch-to-land-camera', 'click', 'handleCheckbox', 'DOM radio #unit-selection-<unit>; inline onclick'],
        ['globe-nav-agent', 'moba-move', 'globe-moba-controls', 'Wizard entity; raycast destination when wizardWalk is set'],
        [`${landAgents}, globe-ocean-nav-agent`, 'navigation-start', noListener, 'Agent entity; starting a path'],
        ['networked-globe-nav-agent, globe-ocean-nav-agent', 'navigation-end', 'npc-agent', 'Walking NPC or pirate ship; path complete or unavailable'],
        ['globe-nav-agent', 'navigation-end', 'npc-melee-state', 'Land fighter; path complete or unavailable'],
        [landAgents, 'navigation-group-change, navigation-group-changed', 'npc-finder', 'Land agent entity; before and after changing navigation group'],
        [landAgents, 'raze', 'spawn-gold', 'Configured razeTarget, not the moving agent; requires a target with the listener'],
        ['building', 'found-nearest-building', 'npc-spawner', 'Building entity; its npc-spawner instances'],
        ['pirate-port', 'found-nearest-building', 'pirate-spawner', 'Port entity; its pirate-spawner instance'],
        ['npc-agent', 'transition', 'npc-spawner, pirate-spawner', 'Home building / port selected by the agent'],
    ]],
    ['Combat, damage and death', [
        ['npc-finder', 'npc-attack', 'npc-attack', 'Attacking NPC; list of nearby targets'],
        ['npc-attack', 'npc-begin-attack', 'npc-attack, npc-melee-state', 'Attacking NPC; includes its own listener'],
        ['npc-melee', 'npc-begin-melee', 'npc-attack', 'Attacking NPC; target in melee range'],
        ['pirate-finder', 'pirate-attack', 'pirate-attack', 'Pirate ship; list of nearby targets'],
        ['pirate-attack', 'pirate-begin-attack, pirate-end-attack', 'pirate-attack', 'Same pirate ship and component'],
        ['select-cannon-side, globe-ship-controls', 'fire-cannons', 'fire-cannons', 'Selected ships (HUD) or own ship (synthetic key); detail selects the cannon side'],
        ['fire-cannons', 'firing-cannons', 'firing-cannons', 'Same ship, after the cooldown check'],
        ['ammo-body', 'collidestart', 'cannonball-collider-ground', 'Physics event on the cannonball; ship damage is detected separately'],
        [attacks, 'hit', 'health, networked-health, building-npc-node, networked-building-health, networked-ship-health', 'Projectile target or foe inside the spell volume; receiver depends on the target'],
        ['cannonball-collider', 'hit', 'ship-health, networked-ship-health', 'Ship detecting the cannonball; local health or remote proxy'],
        ['building-npc-node', 'hit', 'building-health', 'Parent building or tree; explicit relay in addition to normal event bubbling'],
        ['projectile-flight', 'miss', noListener, 'Projectile entity, before removal if its target is missing'],
        ['health', 'dead', 'npc-agent, spawn-gold', 'Defeated NPC; listeners present on spawned villagers'],
        ['ship-health', 'dead', 'ship-death, npc-agent', 'Defeated ship; pirate ships also carry npc-agent'],
        ['building-health', 'dead', 'building-death, npc-spawner, pirate-spawner', 'Destroyed building / tree; co-located spawners also listen, filtering by NPC id'],
        ['npc-agent', 'dead', 'npc-spawner, pirate-spawner, building-death', 'Relay to home building / port with NPC id. A co-located building-death also listens.'],
        ['building-death, block-nav-mesh', 'sink', 'rise-out-of-ground', 'Building entity; true on death, false on failed placement'],
    ]],
    ['Multiplayer boundary', [
        ['networked-health', 'networkedHealth', 'onConnect', 'NAF channel → NPC owner; networkId and hit amount', 'channel'],
        ['networked-building-health', 'networkedBuildingHealth', 'onConnect', 'NAF channel → building owner; networkId and hit amount', 'channel'],
        ['networked-ship-health', 'networkedShipHealth', 'onConnect', 'NAF channel → ship owner; networkId and hit amount', 'channel'],
        ['onConnect', 'hit', 'health, building-health, ship-health', 'Back to an entity event: look up networkId on the owner and emit on that entity'],
        ['Room server', 'isHost', 'onConnect', 'NAF channel → elected host; allows spawning', 'channel'],
        ['NAF connection', 'clientConnected, clientDisconnected', 'onConnect', 'DOM events on document.body; the game logs the client id'],
    ]],
    ['Terrain, models and scene lifecycle', [
        ['terrain-tile', 'add-grass, remove-grass', 'grass-particles', 'Same tile; clickable region entered or left'],
        ['terrain-tile', 'add-physics, remove-physics', 'has-terrain-tile-physics', 'Same tile; enable or remove its physics body'],
        ['terrain-tile', 'add-tree', 'tree-particles', 'Same tile, while tree spawning is enabled'],
        ['No active game emitter', 'remove-tree', 'tree-particles', 'Tile listener exists; the terrain-tile emit is commented out'],
        ['hide-from-camera, select-cannon-side', 'object3DUpdated', 'instanced-mesh-member', 'Visibility changed on this entity; plug-in receives it if a member is attached'],
        ['A-Frame entity', 'object3dset', 'globe-nav-mesh, globe-nav-projected-mesh, globe-ocean-nav-mesh', 'Nav mesh entity; a Three.js object was attached'],
        ['gltf-model', 'model-loaded', 'model-loaded-bvh, ui-clicked, has-terrain-tile-physics', 'Own model entity; load mesh bounds or pending physics'],
        ['gltf-model', 'model-loaded', 'grass-particles, tree-particles', 'Terrain tile or shared grass / tree mesh'],
        ['gltf-model', 'model-loaded', 'draw-ship-indicator, draw-npc-indicator, setup-cannons', 'Marker model child or shared ship mesh'],
        ['gltf-model', 'model-loaded', 'obb-attack-forward-wave, obb-attack-center-wave', 'Spawned fireball model child'],
        ['gltf-model', 'model-loaded', 'buildBoundsTree', 'Shared mesh or root terrain; registered by getBuildingLodHash and addTerrain'],
        ['A-Frame scene', 'loaded', 'globe-movement-controls', 'Scene; inject controls if startup was deferred'],
        ['A-Frame entity', 'loaded', 'look-at', 'Target entity, if it has not finished loading'],
        ['A-Frame scene', 'rendererresize', 'ui-clicked', 'Scene; refresh canvas bounds'],
    ]],
    ['Browser and device inputs', [
        ['Browser window', 'keydown, keyup', 'globe-keyboard-controls, globe-ship-controls, globe-moba-controls, align-with-projection, align-with-keyboard', 'Window; keyboard subscriptions while controls are active'],
        ['Browser window', 'blur, focus, contextmenu', 'globe-ship-controls, globe-moba-controls', 'Window; oncontextmenu is a shared property, not two simultaneous listeners'],
        ['Browser document', 'visibilitychange', 'globe-ship-controls, globe-moba-controls', 'Document; pause or resume controls'],
        ['DOM click path', 'click', 'globe-keyboard-controls, switch-to-land-camera, scene onclick', 'Document (pointer lock), window (guarded camera switch), scene (music if enabled)'],
        ['Browser document', 'mousemove', 'globe-keyboard-controls', 'Document; pointer-lock rotation'],
        ['Browser window', 'mousewheel', 'look-at-box', 'Window; handler checks that the target is the canvas'],
        ['Browser window', 'resize, scroll', 'ui-clicked', 'Window; refresh canvas bounds'],
        ['Scene canvas', 'touchstart, touchmove, mousemove, click', 'ui-clicked', 'Canvas; track intersections and queue a UI click'],
        ['nipplejs joysticks', 'move, end', 'globe-nipple-controls', 'Move / look joystick instances; device callbacks, not entity events'],
    ]],
];

const publicDir = new URL('../public/', import.meta.url);
const files = readdirSync(new URL('planet-generator/', publicDir)).filter(f => f.endsWith('.js')).sort()
    .map(f => `planet-generator/${f}`).concat('spherical-look-controls.js', 'aframe-look-at-billboard-component.js');
const registrations = new Map();
const sites = [];
for (const file of files) {
    const source = ts.createSourceFile(file, readFileSync(new URL(file, publicDir), 'utf8'), ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    function visit(node, owner) {
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
            const method = node.expression.name.text;
            const arg = node.arguments[0];
            const literal = arg && ts.isStringLiteralLike(arg) ? arg.text : undefined;
            const ref = `public/${file}:${1 + source.getLineAndCharacterOfPosition(node.getStart(source)).line}`;
            if (node.expression.expression.getText(source) === 'AFRAME' && ['registerComponent', 'registerSystem'].includes(method)) {
                owner = method === 'registerSystem' ? `${literal} (system)` : literal;
                registrations.set(owner, ref);
            } else if (owner) {
                if (method === 'click') sites.push([owner, 'send', 'click', ref]);
                if (literal && method === 'emit') sites.push([owner, 'send', literal, ref]);
                if (literal && ['on', 'addEventListener'].includes(method)) sites.push([owner, 'receive', literal, ref]);
                if (method === 'sendDataGuaranteed' && ts.isStringLiteralLike(node.arguments[1])) {
                    sites.push([owner, 'send', node.arguments[1].text, ref]);
                }
            }
        }
        ts.forEachChild(node, child => visit(child, owner));
    }
    visit(source);
}

const runtime = new Set(['cursor', 'ammo-body', 'instanced-mesh-member', 'A-Frame entity', 'A-Frame scene', 'gltf-model', 'Browser window', 'Browser document', 'DOM click path', 'Scene canvas', 'nipplejs joysticks', 'Room server', 'NAF connection']);
const hooks = new Map([
    ['onConnect', 'public/planet-generator/multiplayer.js'], ['handleCheckbox', 'public/planet-generator/hud.js'],
    ['buildBoundsTree', 'public/planet-generator/scene-utilities.js'], ['scene onclick', 'public/iframe-planet-generator.html'],
]);
const openEnds = new Set([noListener, 'No active game emitter', 'Host click listeners']);
const mapped = new Set();
const endpoints = new Set();
const names = value => value.split(', ');
for (const [, routes] of sections) {
    for (const [from, events, to] of routes) {
        for (const [actors, side] of [[from, 'send'], [to, 'receive']]) {
            for (const actor of names(actors)) {
                if (!registrations.has(actor) && !runtime.has(actor) && !hooks.has(actor) && !openEnds.has(actor)) {
                    throw new Error(`Unknown endpoint: ${actor}`);
                }
                mapped.add(actor);
                for (const event of names(events)) endpoints.add(`${actor}:${side}:${event}`);
            }
        }
    }
}
// Literal sites catch omissions; target selection, bubbling, helpers and dynamic
// event names above are traced by hand rather than joined by name alone.
for (const [owner, side, event, ref] of sites) {
    if (!endpoints.has(`${owner}:${side}:${event}`)) throw new Error(`Missing ${side} route: ${owner} / ${event} (${ref})`);
}

const xml = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const text = (x, y, cls, s) => `<text x="${x}" y="${y}" class="${cls}">${xml(s)}</text>`;
function wrap(words, length) {
    const lines = [''];
    for (const word of words.split(' ')) {
        if (lines.at(-1).length + word.length + 1 > length) lines.push('');
        lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word;
    }
    return lines;
}

const svg = [];
let y = 218;
function heading(title, n) {
    svg.push(`<g><rect x="20" y="${y}" width="1120" height="42" rx="5" fill="#18374c"/>`,
        text(36, y + 27, 'number', String(n).padStart(2, '0')), text(82, y + 28, 'section', title), '</g>');
    y += 58;
}
function actors(list, left, cy) {
    const x = left ? 32 : 834;
    const bus = left ? 355 : 805;
    const top = cy - (list.length - 1) * 16;
    svg.push(`<path class="wire" d="M${bus} ${top}v${(list.length - 1) * 32}"/>`);
    list.forEach((actor, i) => {
        const mid = top + i * 32;
        const kind = runtime.has(actor) ? 'runtime' : hooks.has(actor) ? 'hook' : openEnds.has(actor) ? 'open' : 'component';
        svg.push(`<path class="wire" d="M${left ? 326 : bus} ${mid}H${left ? bus : x - 2}"${left ? '' : ' marker-end="url(#arrow)"'}/>`,
            `<g class="${kind}"><title>${xml(registrations.get(actor) ?? hooks.get(actor) ?? actor)}</title>`,
            `<rect x="${x}" y="${mid - 13}" width="294" height="26" rx="5"/>`, text(x + 12, mid + 5, 'actor', actor), '</g>');
    });
}

for (const [i, [title, routes]] of sections.entries()) {
    heading(title, i + 1);
    for (const [from, events, to, target, kind = 'event'] of routes) {
        const sources = names(from), labels = names(events), listeners = names(to);
        const notes = wrap(target, 55);
        const labelHeight = labels.length * 19 + notes.length * 16 + 12;
        const height = Math.max(labelHeight, sources.length * 32, listeners.length * 32) + 14;
        const cy = y + height / 2;
        const first = cy - labelHeight / 2;
        svg.push(`<g class="route"><title>${xml(`${from} → ${events} → ${to}. ${target}`)}</title>`);
        actors(sources, true, cy);
        actors(listeners, false, cy);
        svg.push(`<path class="wire" d="M355 ${cy}H381" marker-end="url(#arrow)"/><path class="wire" d="M777 ${cy}H805"/>`,
            `<rect class="${kind}" x="383" y="${first}" width="394" height="${labelHeight}" rx="8"/>`);
        labels.forEach((event, j) => svg.push(text(580, first + 20 + 19 * j, 'label', event)));
        notes.forEach((note, j) => svg.push(text(580, first + 18 + 19 * labels.length + 16 * j, 'target', note)));
        svg.push('</g>');
        y += height;
    }
    y += 14;
}

heading('Other registrations · no direct named event endpoint', sections.length + 1);
const unused = [...registrations.keys()].filter(actor => !mapped.has(actor)).sort();
unused.forEach((actor, i) => svg.push(`<g><title>${xml(registrations.get(actor))}</title>`,
    text(36 + (i % 3) * 374, y + 12 + Math.floor(i / 3) * 23, 'actor', actor), '</g>'));
y += Math.ceil(unused.length / 3) * 23 + 24;

const image = `<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="${y}" viewBox="0 0 1160 ${y}" role="img" aria-labelledby="title description">
<title id="title">Play Planet — A-Frame component events</title>
<desc id="description">Directed event routes for the planet-generator scene and shared spherical controls. Each row connects emitters on the left to listeners on the right through a named event and its target. Library internals and direct method calls are not event routes.</desc>
<defs><marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#536c7b"/></marker></defs>
<style>
text { font-family:system-ui,sans-serif;fill:#18374c } .actor,.label,.number { font-family:Consolas,monospace;font-size:15px }
.label,.target { text-anchor:middle } .label { font-weight:bold } .target { font-size:13px;fill:#425767 }
.section { fill:white;font-size:21px;font-weight:600 } .number { fill:#a5e5da } .wire { fill:none;stroke:#536c7b;stroke-width:1.5 }
.component rect { fill:#e6f2fd;stroke:#6696ba } .runtime rect { fill:#f0f1f5;stroke:#8894a4 } .hook rect { fill:#e6f5ef;stroke:#6c9f8c }
.open rect { fill:#fff6dd;stroke:#a37a22;stroke-dasharray:4 3 } .event { fill:#fcfdfd;stroke:#aabfc8 } .channel { fill:#f5efff;stroke:#9275a7;stroke-dasharray:5 3 }
</style>
<rect width="1160" height="${y}" fill="white"/>
<text x="32" y="29" font-size="13" letter-spacing="2" font-weight="bold">PLAY PLANET  /  SCENE REFERENCE</text>
<text x="32" y="72" font-size="36" font-weight="bold">A-Frame component events</text>
<text x="32" y="101" font-size="16">Follow a row left to right. Branches show possible recipients on the stated target, not delivery to every instance.</text>
<text x="32" y="124" font-size="14">Game scripts, shared controls and their runtime boundaries. Direct calls, attribute updates and library-internal traffic are excluded.</text>
<g class="component"><rect x="32" y="142" width="132" height="25" rx="4"/>${text(43, 160, 'key', 'Component')}</g>
<g class="runtime"><rect x="176" y="142" width="178" height="25" rx="4"/>${text(187, 160, 'key', 'Runtime / device')}</g>
<g class="hook"><rect x="366" y="142" width="142" height="25" rx="4"/>${text(377, 160, 'key', 'Game callback')}</g>
<g class="open"><rect x="520" y="142" width="172" height="25" rx="4"/>${text(531, 160, 'key', 'Unpaired endpoint')}</g>
<rect class="channel" x="704" y="142" width="194" height="25" rx="4"/>${text(715, 160, 'key', 'Network data channel')}
<g font-size="13" font-weight="bold" letter-spacing="1.5">${text(32, 202, '', 'EMITTER')}${text(493, 202, '', 'EVENT  /  TARGET')}${text(834, 202, '', 'LISTENER')}</g>
${svg.join('\n')}
</svg>
`;

const output = new URL('aframe-component-events.svg', import.meta.url);
if (process.argv.includes('--check')) {
    if (readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== image) throw new Error('Regenerate aframe-component-events.svg');
} else {
    writeFileSync(output, image);
}
console.log(`${sections.reduce((n, [, routes]) => n + routes.length, 0)} routes; ${registrations.size} registrations; ${sites.length} literal event sites checked.`);