'use client';

import React, {useEffect, useState} from 'react';
import '../App.scss';
import {WebsiteDrawer2} from "../Drawer";
import {Paper, Button, Card, CardContent, CardHeader, Container, Grid, Typography} from "@mui/material";
import {DelaunayGraph, VoronoiGraph} from "@pickledeggs123/globular-marauders-game/lib/src/Graph";
import Quaternion from "quaternion";
import FadeIntoView from "./_components/FadeIntoViewWrapper";
import {createStyles, makeStyles} from "@mui/styles";

interface IThetaTableData {
    thetaNorth: number;
    deltaNorth: number;
    southPoleDistance: number;
    thetaSouth: number;
    deltaSouth: number;
    rotationOffset: number;
    rotationDelta: number;
}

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

export const GameModel = ({children}: {children: React.ReactNode}) => {
    const [thetaTable, setThetaTable] = useState<IThetaTableData[]>([]);
    const classes = useStyles();

    const numPoints = 40;

    const drawGraph = () => {
        const getPoints = () => {
            const pointsNorth: Array<{x: number, y: number}> = [];
            const pointsSouth: Array<{x: number, y: number}> = [];

            let position = new Quaternion(0, Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
            position = position.normalize();
            const randomAngle = Math.random() * Math.PI * 2;
            const positionVelocity = Quaternion.fromBetweenVectors([0, 0, 1], [Math.cos(randomAngle), Math.sin(randomAngle), 0]).pow(1 / (numPoints / 4));
            for (let step = 0; step < numPoints; step++) {
                const point = position.rotateVector([0, 0, 1]);
                const polarCoordinateNorth = {
                    angle: Math.atan2(point[1], point[0]),
                    radius: Math.acos(point[2])
                };
                const polarCoordinateSouth = {
                    radius: Math.PI - Math.acos(point[2])
                }
                const coordinateNorth = {
                    x: Math.cos(polarCoordinateNorth.angle) * polarCoordinateNorth.radius / Math.PI,
                    y: Math.sin(polarCoordinateNorth.angle) * polarCoordinateNorth.radius / Math.PI
                };
                const coordinateSouth = {
                    x: Math.cos(polarCoordinateNorth.angle) * polarCoordinateSouth.radius / Math.PI,
                    y: Math.sin(polarCoordinateNorth.angle) * polarCoordinateSouth.radius / Math.PI
                }
                pointsNorth.push(coordinateNorth);
                pointsSouth.push(coordinateSouth);

                position = position.mul(positionVelocity);
            }

            return {
                pointsNorth,
                pointsSouth
            };
        };

        const points = getPoints();

        const drawCanvas = (id: string, points: Array<{x: number, y: number}>) => {
            // @ts-ignore
            if (global.use_ssr) {
                return;
            }
            const canvas = document.getElementById(id)! as HTMLCanvasElement;
            const ctx = canvas.getContext('2d')!;
            const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const setWhitePixel = (x: number, y: number) => {
                image.data[(x + y * image.width) * 4] = 255;
                image.data[(x + y * image.width) * 4 + 1] = 255;
                image.data[(x + y * image.width) * 4 + 2] = 255;
                image.data[(x + y * image.width) * 4 + 3] = 255;
            };

            // draw base graph
            for (let x = 0; x < image.width; x++) {
                for (let y = 0; y < image.height; y++) {
                    const coordinate = {
                        x: (x / image.width * 2) - 1,
                        y: -((y / image.height * 2) - 1)
                    };
                    const distance = Math.sqrt(coordinate.x ** 2 + coordinate.y ** 2);
                    const polarCoordinate = {
                        angle: Math.atan2(coordinate.y, coordinate.x),
                        radius: distance * Math.PI
                    };
                    if (distance < 1) {
                        if (Math.abs(polarCoordinate.radius - Math.PI / 2) < 0.01) {
                            // equator
                            setWhitePixel(x, y);
                        } else if (Math.abs(polarCoordinate.radius) < 0.01) {
                            // North Pole
                            setWhitePixel(x, y);
                        } else {
                            // special color gradient
                            const p = Quaternion.fromAxisAngle([0, 0, 1], polarCoordinate.angle).mul(Quaternion.fromAxisAngle([0, 1, 0], polarCoordinate.radius));
                            const q = Quaternion.fromBetweenVectors([0, 0, 1], [0, 1, 0]).pow(1 / 3);
                            const point = DelaunayGraph.subtract(p.mul(q).rotateVector([0, 0, 1]), p.rotateVector([0, 0, 1]));
                            image.data[(x + y * image.width) * 4] = ((point[0] + 1) / 2) * 255;
                            image.data[(x + y * image.width) * 4 + 1] = ((point[1] + 1) / 2) * 255;
                            image.data[(x + y * image.width) * 4 + 2] = ((point[2] + 1) / 2) * 255;
                            image.data[(x + y * image.width) * 4 + 3] = 255;
                        }
                    }
                }
            }

            // draw data
            for (let c = 0; c < points.length - 4; c++) {
                const coordinate = points[c];

                const x = Math.floor(canvas.width * ((coordinate.x + 1) / 2));
                const y = Math.floor(canvas.height * ((coordinate.y + 1) / 2));

                setWhitePixel(x, y);
                if (coordinate === points[0]) {
                    for (let i = -1; i <= 1 && (x + i) >= 0 && (x + i) < canvas.width; i++) {
                        for (let j = -1; j <= 1 && (y + j) >= 0 && (y + j) < canvas.height; j++) {
                            setWhitePixel(x + i, y + j);
                        }
                    }
                }
            }
            ctx.putImageData(image, 0, 0, 0, 0, image.width, image.height);
        };
        drawCanvas("canvasNorth", points.pointsNorth);
        drawCanvas("canvasSouth", points.pointsSouth);

        // compute theta table
        const getThetaTable = (data: {pointsNorth: Array<{x: number, y: number}>, pointsSouth: Array<{x: number, y: number}>}) => {
            const r2d = (x: number) => x / Math.PI * 180;
            const d2r = (x: number) => x / 180 * Math.PI;
            const dataValues: IThetaTableData[] = [];
            for (let i = 0; i < data.pointsNorth.length; i++) {
                const aN = data.pointsNorth[i];
                const bN = data.pointsNorth[(i + 1) % data.pointsNorth.length];
                const aS = data.pointsSouth[i];
                const bS = data.pointsSouth[(i + 1) % data.pointsSouth.length];
                const thetaN = Math.atan2(bN.y - aN.y, bN.x - aN.x);
                const thetaS = VoronoiGraph.angularDistance([1, 0, 0], Quaternion.fromAxisAngle([0, 0, 1], Math.atan2(bS.y - aS.y, bS.x - aS.x)).rotateVector([1, 0, 0]), 1);
                const thetaNorth = r2d(thetaN);
                const thetaSouth = r2d(thetaS);
                const rotationOffset = r2d(Math.atan2(aN.y, aN.x));
                dataValues.push({
                    thetaNorth,
                    deltaNorth: 0,
                    thetaSouth,
                    deltaSouth: 0,
                    southPoleDistance: 0,
                    rotationOffset,
                    rotationDelta: 0
                });
            }
            for (let i = 0; i < data.pointsSouth.length; i++) {
                const a = data.pointsSouth[i];
                const t = dataValues[i];
                t.southPoleDistance = Math.sqrt(a.x ** 2 + a.y ** 2);
            }
            const getValue = (k: keyof IThetaTableData, a: IThetaTableData, b: IThetaTableData) => {
                return r2d(VoronoiGraph.angularDistance(Quaternion.fromAxisAngle([0, 0, 1], d2r(b[k])).rotateVector([1, 0, 0]), Quaternion.fromAxisAngle([0, 0, 1], d2r(a[k])).rotateVector([1, 0, 0]), 1)) *
                    Math.sign(DelaunayGraph.crossProduct(Quaternion.fromAxisAngle([0, 0, 1], d2r(a[k])).rotateVector([1, 0, 0]), Quaternion.fromAxisAngle([0, 0, 1], d2r(b[k])).rotateVector([1, 0, 0]))[2]);
            };
            for (let i = 0; i < dataValues.length; i++) {
                const a = dataValues[i];
                const b = dataValues[(i + 1) % dataValues.length];
                a.deltaNorth = getValue("thetaNorth", a, b);
                a.deltaSouth = getValue("thetaSouth", a, b);
                a.rotationDelta = getValue("rotationOffset", a, b);
            }
            return dataValues;
        };
        const thetaValues = getThetaTable(points);
        setThetaTable(thetaValues);
    };
    useEffect(() => {
        // @ts-ignore
        if (global.use_ssr) {
            return;
        }
        drawGraph();
    }, []);

    return (
        <Paper className={classes.rootPage}>
            <WebsiteDrawer2 rightSide={null} content={
                <Container>
                    <Typography variant="h3">
                        The Math of the Game
                    </Typography>
                    <Grid container spacing={2}>
                        <Grid item xs={12}>
                            <Card>
                                <CardHeader title="Straight Lines Along a Sphere" subheader="Flatten a pizza pie onto a beach ball"></CardHeader>
                                <CardContent>
                                    <Grid container spacing={2}>
                                        <Grid item xs={12} md={6}>
                                            <FadeIntoView>
                                                <Card>
                                                    <CardHeader title="North Polar Chart">
                                                    </CardHeader>
                                                    <CardContent>
                                                        <canvas id="canvasNorth" width={256} height={256}></canvas>
                                                        <br/>
                                                        <Typography variant="caption">Big dot is the start of the path.</Typography>
                                                    </CardContent>
                                                </Card>
                                            </FadeIntoView>
                                        </Grid>
                                        <Grid item xs={12} md={6}>
                                            <FadeIntoView>
                                                <Card>
                                                    <CardHeader title="South Polar Chart">
                                                    </CardHeader>
                                                    <CardContent>
                                                        <canvas id="canvasSouth" width={256} height={256}></canvas>
                                                        <br/>
                                                        <Typography variant="caption">Big dot is the start of the path.</Typography>
                                                    </CardContent>
                                                </Card>
                                            </FadeIntoView>
                                        </Grid>
                                        <Grid item xs={12} md={6} style={{maxHeight: 500, overflowY: "scroll"}}>
                                            <FadeIntoView>
                                                <Card>
                                                    <CardHeader title="Theta Correction Chart">
                                                    </CardHeader>
                                                    <CardContent>
                                                        <table>
                                                            <thead>
                                                                <tr>
                                                                    <th>Step</th>
                                                                    <th>South Pole</th>
                                                                    <th>Theta v1</th>
                                                                    <th>TD v1</th>
                                                                    <th>RO</th>
                                                                    <th>RD</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {
                                                                    thetaTable.map(({thetaNorth, deltaNorth, southPoleDistance, rotationOffset, rotationDelta}, i) => (
                                                                        <tr key={i} style={{fontWeight: southPoleDistance < 0.2 ? "bold" : southPoleDistance > 0.5 ? "100" : "500"}}>
                                                                            <td>{i}</td>
                                                                            <td>{southPoleDistance.toFixed(3)}</td>
                                                                            <td>{thetaNorth.toFixed(3)}</td>
                                                                            <td style={{color: Math.abs(deltaNorth) > 360 / (numPoints / 2) ? "red" : undefined}}>{deltaNorth.toFixed(3)}</td>
                                                                            <td>{rotationOffset.toFixed(3)}</td>
                                                                            <td style={{color: Math.abs(rotationDelta) > 360 / (numPoints / 2) ? "red" : undefined}}>{rotationDelta.toFixed(3)}</td>
                                                                        </tr>
                                                                    ))
                                                                }
                                                            </tbody>
                                                        </table>
                                                        <Typography variant="caption">Bold is near the south pole which is problematic. Red is problematic data which causes positive or negative rotation. Depending on the clockwise or counter-clockwise movement around the pole, you drift left (clockwise) or right (counter-clockwise).</Typography>
                                                    </CardContent>
                                                </Card>
                                            </FadeIntoView>
                                        </Grid>
                                    </Grid>
                                    <Button variant="contained" onClick={() => {
                                        drawGraph();
                                    }}>Refresh</Button>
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

export default GameModel;
