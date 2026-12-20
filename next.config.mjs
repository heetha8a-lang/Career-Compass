/** @type {import('next').NextConfig} */
const allowedDevOrigins = ['localhost', '127.0.0.1', '**.run.app'];

if (process.env.APP_URL) {
  try {
    const appHost = new URL(process.env.APP_URL).hostname;
    if (appHost && !allowedDevOrigins.includes(appHost)) {
      allowedDevOrigins.push(appHost);
    }
  } catch {
    // Ignore invalid APP_URL values
  }
}

const nextConfig = {
  poweredByHeader: false,
  agentRules: false,
  allowedDevOrigins,
  experimental: {
    agentUpgrade: false,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
