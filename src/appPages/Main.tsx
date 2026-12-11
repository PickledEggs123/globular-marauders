'use client';

import React from 'react';
import '../App.scss';
import {WebsiteDrawer2} from "../Drawer";
import {createStyles, makeStyles} from "@mui/styles";
import {Paper} from "@mui/material";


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

export const Main = ({children}: {children: React.ReactNode}) => {
    const classes = useStyles();
    return (
        <Paper className={classes.rootPage}>
            <WebsiteDrawer2 rightSide={null} content={children}/>
        </Paper>
    );
}

export default Main;
