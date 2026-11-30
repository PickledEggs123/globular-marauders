import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    output: 'standalone',
    distDir: 'build',
    async rewrites() {
        return { beforeFiles: [
            {
                source: '/socket/:path*',
                destination: 'http://localhost:8080/socket/:path*',
            },
            {
                source: '/api/:path*',
                destination: 'http://localhost:8080/api/:path*',
            },
            {
                source: '/three/:path*',
                destination: 'http://localhost:8080/three/:path*',
            },
        ], afterFiles: [
            {
                source: "/__/auth/handler",
                destination: "/__/auth/handler/index.html",
            },
            {
                source: "/__/auth/iframe",
                destination: "/__/auth/iframe/index.html",
            },
            {
                source: "/__/auth/links",
                destination: "/__/auth/links/index.html",
            },
        ] };
    },
    allowedDevOrigins: ['172.20.10.2'],
}

export default nextConfig;
