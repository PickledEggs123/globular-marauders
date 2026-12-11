'use client';

import React from "react";
import dynamic from "next/dynamic";

const DynamicComponentWithNoSSR = dynamic(
    () => import('./FadeIntoViewClient'),
    { ssr: true, loading: () => <div>Loading Card...</div> },
)

export default function Page({children}: {children: React.ReactElement}) {
    return (
        <DynamicComponentWithNoSSR>
            {children}
        </DynamicComponentWithNoSSR>
    );
};