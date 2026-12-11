"use client";

import React from "react";
import {Typography} from "@mui/material";

export default () => {
    return (
        <>
            <Typography variant="body1">
                This page allows you to generate a random planet, using the generator package. This
                is a
                package written by me which computes spherical voronoi tesselation. Voronoi
                tesselation
                is the drawing of polygons around a bunch of random points so that the area of each
                polygon
                is closest to that point. It's essentially a map with perfect borders. I color each
                tile
                blue or green randomly to create mini planets.
            </Typography>
            <br/>
            <Typography variant="body1">
                Do not forget to download your custom planet so you can view it in full 3d with the
                Windows 10 3D Viewer app.
                Go to the Windows Store and download 3D Viewer so you can view the file from all
                angles.
            </Typography>
            <br/>
            <Typography variant="body1">
                Included on this page is a video game in the second window. Please use arrow keys or WASD
                to move the ship. You can also click on the water to far away from the ship to move the ship.
                Click on the cannons to fire cannon balls or use QE keys to aim and fire cannon balls.
                Click on land to send a landing party of pirates/knights that will attack villagers for coins.
                Coins can be used to purchase additional ships.
            </Typography>
        </>
    );
};
