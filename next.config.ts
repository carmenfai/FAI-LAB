import type { NextConfig } from "next";
const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["three"],
  // Earlier addresses keep working.
  redirects: async () => [
    { source: "/archive", destination: "/experiments", permanent: true },
    { source: "/subject-file", destination: "/subject-files", permanent: true },
  ],
};
export default config;
