const apiServerUrl = (process.env.API_SERVER_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [{
      source: '/api/v1/:path*',
      destination: `${apiServerUrl}/:path*`,
    }];
  },
};

module.exports = nextConfig;
