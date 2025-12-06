import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  staticPageGenerationTimeout: 300, // 5 minutes timeout for crawler + LLM analysis
};

export default nextConfig;
