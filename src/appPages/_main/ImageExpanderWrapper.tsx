'use client';

import React from "react";
import dynamic from "next/dynamic";

const DynamicComponentWithNoSSR = dynamic(
    () => import('./ImageExpanderClient'),
    { ssr: true, loading: () => <div>Loading Image...</div> },
)

export default function Page({src, alt}: {src: string, alt: string}) {
    return (
        <DynamicComponentWithNoSSR src={src} alt={alt}>
        </DynamicComponentWithNoSSR>
    );
};