'use client';

import ServerData from "./_serverData";
import dynamic from "next/dynamic";

const DynamicComponentWithNoSSR = dynamic(
    () => import('../../appPages/GameModel'),
    { ssr: true, loading: () => <ServerData/> }
)

export default function Page() {
    return (
        <DynamicComponentWithNoSSR>
            <ServerData/>
        </DynamicComponentWithNoSSR>
    );
};
