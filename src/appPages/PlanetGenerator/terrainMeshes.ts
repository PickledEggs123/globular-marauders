import type {IGameMesh} from "@pickledeggs123/globular-marauders-game/lib/src/Interface";

export interface TerrainMesh extends IGameMesh {
    vertex?: [number, number, number];
    projected?: boolean;
    physics?: boolean;
}

function toBase64Url(bytes: Uint8Array): string {
    if ("toBase64" in bytes && typeof bytes.toBase64 === "function") {
        return bytes.toBase64({alphabet: "base64url", omitPadding: true});
    }

    // Keep argument lists small and encode whole triplets so only the last chunk can have padding.
    const chunkSize = 3 * 8192;
    let encoded = "";
    for (let i = 0; i < bytes.length; i += chunkSize) {
        const chunk = bytes.subarray(i, i + chunkSize);
        encoded += btoa(String.fromCharCode(...chunk)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    return encoded;
}

export function addTerrainMeshes(
    frame: Pick<IFrameWindow, "addTerrain">,
    tiles: {mesh: TerrainMesh, glb: Uint8Array}[]
) {
    for (const {mesh, glb} of tiles) {
        frame.addTerrain(JSON.stringify([
            toBase64Url(glb), mesh.collidable, mesh.navmesh, mesh.ocean, mesh.oceanNavmesh,
            mesh.vertex, mesh.projected, mesh.physics
        ]));
    }
}