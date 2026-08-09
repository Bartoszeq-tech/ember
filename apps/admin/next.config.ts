import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@anymatch/api", "@anymatch/db"],
  serverExternalPackages: ["mongodb", "better-auth", "@better-auth/mongo-adapter"],
};

export default nextConfig;
