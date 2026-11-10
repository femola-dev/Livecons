/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Lets a second dev server run from the same folder without sharing (and clobbering) .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
