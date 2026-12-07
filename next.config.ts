import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    agentUpgrade: false,
  },
  allowedDevOrigins: [
    "level-moneywise-unexpired.ngrok-free.dev",
  ],
};

export default nextConfig;
