'use client';

import React from "react";
import dynamic from "next/dynamic";
import ServerData from "./CarouselWrapperServer";

const DynamicComponentWithNoSSR = dynamic(
    () => import('./CarouselWrapperClient'),
    { ssr: false }
)

export default DynamicComponentWithNoSSR;