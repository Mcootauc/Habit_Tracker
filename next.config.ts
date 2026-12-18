import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root to this project (a stray lockfile in the home
  // directory otherwise makes Next infer the wrong root).
  turbopack: {
    root: __dirname,
  },
  // Dev only: let phones on the LAN / tailnet load dev JS. Without this, the
  // page renders from the server but never hydrates, so taps do nothing.
  allowedDevOrigins: ["192.168.86.64", "100.118.152.27"],
};

export default nextConfig;
