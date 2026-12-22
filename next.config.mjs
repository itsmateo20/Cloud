// next.config.mjs

const configuredBasePath = process.env.NEXT_PUBLIC_BASE_PATH || process.env.BASE_PATH || "";
const basePath = !configuredBasePath || configuredBasePath === "/"
    ? ""
    : `/${configuredBasePath.replace(/^\/+|\/+$/g, "")}`;
const additionalDevOrigins = (process.env.NEXT_ALLOWED_DEV_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const nextConfig = {
    basePath: basePath === "/" ? "" : basePath.replace(/\/+$/, ""),
    htmlLimitedBots: /.*/,

    outputFileTracingExcludes: {
        '/*': ['./next.config.mjs'],
    },

    async redirects() {
        return [
            {
                source: '/register',
                destination: '/signup',
                permanent: true,
            },
        ]
    },
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    { key: 'X-Content-Type-Options', value: 'nosniff', },
                    { key: 'X-Frame-Options', value: 'DENY', },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin', },
                ],
            },
            {
                source: '/sw.js',
                headers: [
                    { key: 'Content-Type', value: 'application/javascript; charset=utf-8', },
                    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate', },
                    { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'", },
                ],
            },
        ]
    },

    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'www.gravatar.com',
                pathname: '/avatar/**',
            },
        ],
        qualities: [5, 15, 25, 35, 50, 75, 100],
    },

    allowedDevOrigins: ['localhost', ...additionalDevOrigins],

    logging: {
        browserToTerminal: true,
    },
};

export default nextConfig;
