import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // allow any host header (sandbox gateway forwards with a different Host)
  allowedDevOrigins: ["*"],
};

export default nextConfig;
