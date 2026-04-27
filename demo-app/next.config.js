/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    FGA_STORE_ID: process.env.FGA_STORE_ID,
    FGA_API_URL: process.env.FGA_API_URL || 'https://api.us1.fga.dev',
    FGA_CLIENT_ID: process.env.FGA_CLIENT_ID,
    FGA_CLIENT_SECRET: process.env.FGA_CLIENT_SECRET,
  },
}

module.exports = nextConfig
