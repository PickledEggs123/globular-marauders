'use client';

import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import '../App.scss';
import {WebsiteDrawer2} from "../Drawer";
import PlanetControls from "./PlanetGenerator/PlanetControls";
import {addTerrainMeshes, type TerrainMesh} from "./PlanetGenerator/terrainMeshes";
import {
    Button,
    Card,
    CardContent,
    CardHeader, Checkbox,
    Container,
    Grid,
    Paper,
    Tooltip,
    Typography
} from "@mui/material";
// @ts-ignore
import {generatePlanetGltf} from "@pickledeggs123/globular-marauders-generator/dist/helpers";
import {IGameMesh} from "@pickledeggs123/globular-marauders-game/lib/src/Interface";
import {createStyles, makeStyles} from "@mui/styles";
import {MusicNote, MusicOff} from "@mui/icons-material";

interface IGameSpawnPoint {
    point: [number, number, number];
}

interface IGameBuilding {
    type: "PORT" | "HOUSE" | "TEMPLE";
    point: [number, number, number];
    lookAt: [number, number, number];
}

const PLANET_SIZE = 100;

const buildingLods = (url: string) => `${url}|${url}|${url}`;
const STATIC_MODELS: [type: string, url: string, networked: boolean][] = [
    ["GRASS", "/meshes/EpicStore/grass/SM_Grass_Clump.glb", false],
    ["LUMBERJACK_SHED", buildingLods("/meshes/LumberjackShed.glb"), true],
    ["LUMBERJACK", "/meshes/Model_Redo/Warrior/Lumberjack.glb", true],
    ["TEEPEE0", buildingLods("/meshes/9pack_files/files/reed_hut_01_export/export/mesh/hut.glb"), true],
    ["TEEPEE1", buildingLods("/meshes/9pack_files/files/reed_hut_02_export/export/mesh/hut.glb"), true],
    ["TEEPEE2", buildingLods("/meshes/9pack_files/files/reed_hut_03_export/export/mesh/hut.glb"), true],
    ["TEEPEE3", buildingLods("/meshes/9pack_files/files/reed_hut_04_export/export/mesh/hut.glb"), true],
    ["TEEPEE4", buildingLods("/meshes/9pack_files/files/reed_hut_05_export/export/mesh/hut.glb"), true],
    ["TEEPEE5", buildingLods("/meshes/9pack_files/files/reed_hut_06_export/export/mesh/hut.glb"), true],
    ["TEEPEE6", buildingLods("/meshes/9pack_files/files/reed_hut_07_export/export/mesh/hut.glb"), true],
    ["TEEPEE7", buildingLods("/meshes/9pack_files/files/platform_export/export/mesh/platform.glb"), true],
    ["TEEPEE8", buildingLods("/meshes/9pack_files/files/shelter_export/export/mesh/shelter.glb"), true],
    ["TREE", "/meshes/EpicStore/tree/tree.glb", true],
    ["PORT", buildingLods("/meshes/Model_Redo/Port/Port.glb"), true],
    ["HOUSE", buildingLods("/meshes/Model_Redo/House/House.glb"), true],
    ["TEMPLE", buildingLods("/meshes/Model_Redo/Temple/Temple.glb"), true],
    ["APOTHECARY", buildingLods("/meshes/Apothecary.glb"), true],
    ["BLACKSMITH", buildingLods("/meshes/Blacksmith.glb"), true],
    ["WALL", buildingLods("/meshes/Wall.glb"), true],
    ["WIZARD_TOWER", buildingLods("/meshes/WizardTower.glb"), true],
    ["HEALTHBAR", "/meshes/ui/healthbar/HealthBar.glb", false],
    ["MANABAR", "/meshes/ui/healthbar/ManaBar.glb", false],
    ["FIREBALL", "/meshes/EpicStore/Fireball/source/Fireball.glb", true],
    ["WIZARD", "/meshes/Model_Redo/Wizard/Wizard.glb", true],
    ["NPC_DESTINATION", "/meshes/Model_Redo/indicators/npc indicator/NpcDestination.glb", false],
    ["SHIP_DESTINATION", "/meshes/Model_Redo/indicators/ship indicator/ShipDestination.glb", false],
    ["WARRIOR", "/meshes/Model_Redo/Warrior/Warrior.glb", true],
    ["PIRATE_SHIP", "/meshes/Model_Redo/piratesloop/sloop.glb", true],
    ["PERSON", "/meshes/Model_Redo/Villagers/Villager.glb", true],
    ["ARROW", "/meshes/Model_Redo/Arrow/Arrow.glb", true],
    ["GOLD_COIN", "/meshes/Model_Redo/Gold Coin/GoldCoin.glb", true],
    ["CANNONBALL", "/meshes/Model_Redo/Cannon_Ball/CannonBall.glb", true],
    ["HELM", "/meshes/Model_Redo/Ship Wheel/ShipWheel.glb", false],
];

const useStyles = makeStyles((theme) =>
    createStyles({
        responsiveIframe: {
            width: "100%",
            aspectRatio: "1 / 1",
            border: "none",
            margin: 0,
            padding: 0,
        },
        rootPage: {
            width: "100%",
            minHeight: "100vh",
            height: "fit-content",
            display: "flex",
            flexDirection: "column"
        },
    })
);

export const PlanetGenerator = ({children}: {children: React.ReactNode}) => {
    const [context] = useState<{ preview: IGameMesh | null, gameData: IGameMesh[], loading: boolean } | null>({ preview: null, gameData: [], loading: true });
    const [playMusic, setPlayMusic] = useState<boolean>(true);
    const [clientSecret] = useState(Math.random().toString(36).substring(2, 9));
    const [loadMessage, setLoadMessage] = useState<string>("No data loaded...");
    const classes = useStyles();
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const [controlsRoot, setControlsRoot] = useState<HTMLElement | null>(null);

    useEffect(() => {
        const iframe = iframeRef.current;
        if (!iframe) return;

        const findControlsRoot = () => setControlsRoot(iframe.contentDocument?.getElementById("planet-controls") ?? null);
        findControlsRoot();
        iframe.addEventListener("load", findControlsRoot);
        return () => iframe.removeEventListener("load", findControlsRoot);
    }, []);

    const addCharacterModel = (iframe: HTMLIFrameElement, type: string, data: string, networked: boolean) => {
        // @ts-ignore
        iframe.contentWindow?.addCharacterModel(JSON.stringify({ type, data, networked }));
    };

    const addBuildings = (iframe: HTMLIFrameElement, buildings: IGameBuilding[]) => {
        let teepeeCount = 0;
        const teepeeMax = 9;
        const houseArray = buildings.map(building => {
            const { point, lookAt, type } = building;

            let t = type;
            if (t === "HOUSE") {
                // @ts-ignore
                t = `TEEPEE${teepeeCount % teepeeMax}`;
                teepeeCount += 1;
            }
            return JSON.stringify({
                type: t.toUpperCase(),
                point: point.map(x => x * PLANET_SIZE),
                lookAt: lookAt.map(x => x * PLANET_SIZE)
            });
        });

        houseArray.forEach(house => {
            // @ts-ignore
            iframe.contentWindow?.addHouse(house);
        });
    };

    const handleData = async (
        inputData: { meshes: IGameMesh[], spawnPoints: IGameSpawnPoint[], buildings: IGameBuilding[] },
        { roomId }: { roomId: string }
    ) => {
        const { meshes, spawnPoints, buildings } = inputData;
        let data: TerrainMesh[] = meshes.map(mesh => ({
            ...mesh,
            attributes: mesh.attributes.map(attr =>
                attr.id === "aPosition"
                    ? { ...attr, buffer: attr.buffer.map(x => x * PLANET_SIZE) }
                    : attr
            )
        }));
        data = data.map((x): TerrainMesh[] => {
            if (x.navmesh) {
                return [{
                    ...x,
                    attributes: [...x.attributes.filter(x => x.id !== "aNormal")],
                    navmesh: true,
                }, {
                    ...x,
                    projected: true,
                    navmesh: false,
                }];
            } else if (x.oceanNavmesh) {
                return [{
                    ...x,
                    attributes: [...x.attributes.filter(x => x.id !== "aNormal")],
                    oceanNavmesh: true,
                }];
            } else if (x.collidable) {
                return [{
                    ...x,
                    attributes: [...x.attributes.filter(x => x.id === "aPosition")],
                    physics: true,
                    collidable: false,
                }, x];
            } else if (Object.values(x).filter(x => typeof(x) === "boolean").every(x => !x)) {
                return [{
                    ...x,
                    attributes: [...x.attributes.filter(x => x.id === "aPosition")],
                    physics: true,
                    collidable: false,
                }, x];
            } else {
                return [x];
            }
        }).flat();
        setLoadMessage("Data Loaded");

        // @ts-ignore
        context.gameData = data;

        const tiles = await Promise.all(data.map(async mesh => ({
            mesh,
            glb: await generatePlanetGltf(mesh, mesh.ocean, mesh.navmesh || mesh.oceanNavmesh)
        })));

        const iframe = iframeRef.current;
        if (iframe?.contentWindow) {
            const contentWindow = iframe.contentWindow as IFrameWindow;
            contentWindow.clearTerrain();
            addTerrainMeshes(contentWindow, tiles);

            if (spawnPoints[0]) {
                const spawnPoint = spawnPoints[0];
                const shipUrl = "/meshes/ships/sloop.glb";
                addCharacterModel(iframe, "SHIP", shipUrl, true);
                await contentWindow.addShip(JSON.stringify({
                    data: shipUrl,
                    point: spawnPoint.point.map(x => x * PLANET_SIZE)
                }));
                if (iframeRef.current !== iframe) return;
            }

            for (const [type, url, networked] of STATIC_MODELS) {
                addCharacterModel(iframe, type, url, networked);
            }

            if (buildings.length) {
                addBuildings(iframe, buildings);
            }

            if (spawnPoints.length) {
                for (const spawnPoint of spawnPoints.slice(1).reduce((acc, x, i) => (i % 4 === 0) ? [...acc, x] : acc, [] as IGameSpawnPoint[])) {
                    contentWindow?.addPirateShipSpawnPoint(JSON.stringify({
                        point: spawnPoint.point.map(x => x * PLANET_SIZE)
                    }));
                }
            }

            contentWindow?.addClientSecret(JSON.stringify({ roomId, clientSecret }));
        }
    };
    useEffect(() => {
        if (context?.loading && !context?.gameData.length) {
            context.loading = false;
            (async () => {
                // get room which contains map
                const roomResponse = await fetch(`/api/room/${clientSecret}`);
                const roomJson = await roomResponse.json();
                let roomId = null;
                if (roomJson) {
                    const {
                        id
                    } = roomJson;
                    roomId = id;
                }

                // get map
                let planetJson;
                if (roomId) {
                    const planetResponse = await fetch(`/api/planet/${roomId}`);
                    planetJson = await planetResponse.json();
                } else {
                    const planetResponse = await fetch("/api/planet");
                    planetJson = await planetResponse.json();
                }

                // parse map data
                if (planetJson) {
                    const {
                        previewUrl,
                        gameUrl,
                    } = planetJson;
                    const [previewResponse, gameResponse] = await Promise.all([fetch(previewUrl), fetch(gameUrl)]);
                    const previewJson = await previewResponse.json();
                    const gameJson = await gameResponse.json();

                    // @ts-ignore
                    context.preview = previewJson as IGameMesh;
                    await handleData(gameJson as {meshes: IGameMesh[], spawnPoints: IGameSpawnPoint[], buildings: IGameBuilding[]}, {roomId});
                }
            })();
        }
    }, []);
    const download = async () => {
        const data: IGameMesh = context!.preview!;
        const buffer = await generatePlanetGltf(data);

        const downloadURL = function(data: any, fileName: string) {
            // @ts-ignore
            if (global.use_ssr) {
                return;
            }
            let a;
            a = document.createElement('a') as unknown as HTMLAnchorElement;
            a.href = data;
            a.download = fileName;
            document.body.appendChild(a);
            a.style.display = 'none';
            a.click();
            a.remove();
        };
        const downloadBlob = function(data: any, fileName: string, mimeType: string) {
            let blob, url: string;
            blob = new Blob([data], {
                type: mimeType
            });
            url = window.URL.createObjectURL(blob);
            downloadURL(url, fileName);
            setTimeout(function() {
                return window.URL.revokeObjectURL(url);
            }, 1000);
        };
        downloadBlob(new Blob([buffer]), "planet.glb", "application/octet-stream");
    };

    return (
        <Paper className={classes.rootPage}>
            <WebsiteDrawer2 rightSide={
                <React.Fragment>
                    <Tooltip title="Audio">
                        <Checkbox tabIndex={-1}
                                  checked={playMusic}
                                  onChange={() => {
                                      setPlayMusic(!playMusic);
                                      if (iframeRef.current) {
                                          // @ts-ignore
                                          iframeRef.current.contentWindow.setPlayMusic(!setPlayMusic);
                                      }
                                  }}
                                  icon={<MusicOff/>}
                                  checkedIcon={<MusicNote/>}
                                  color="default" />
                    </Tooltip>
                </React.Fragment>
            } content={
                <Container>
                    <Typography variant="h3">
                        Procedural Planet Generator
                    </Typography>
                    <Grid container spacing={2}>
                        <Grid item xs={12}>
                            <Card>
                                <CardHeader title="Planet Generator" subheader="Create unique random planets"></CardHeader>
                                <CardContent>
                                    <Typography>Load Status: {loadMessage}</Typography>
                                    <Grid container gap={2}>
                                        <Grid item xs={6}>
                                            <Button variant="contained" fullWidth onClick={download}>Download</Button>
                                        </Grid>
                                    </Grid>
                                    <br/>
                                    {/* @ts-ignore */}
                                    <iframe title="3d game" className={classes.responsiveIframe} ref={iframeRef} allowFullScreen="yes"
                                            allowvr="yes"
                                            src="/iframe-planet-generator.html"/>
                                    {controlsRoot && createPortal(<PlanetControls/>, controlsRoot)}
                                    {children}
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>
                </Container>
            }/>
        </Paper>
    );
}

export default PlanetGenerator;
