"use client";

import React from "react";
import {Carousel} from "nuka-carousel";

export default ({children}: {children: React.ReactNode}) => {
    return (
        <Carousel autoplay showDots wrapMode="wrap">
            {children}
        </Carousel>
    );
}