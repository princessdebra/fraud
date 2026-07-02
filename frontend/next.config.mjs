/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // /api/* is proxied to FastAPI by app/api/[...path]/route.ts (streaming, long
  // timeout, cookie-preserving) rather than a fixed-timeout rewrite.
};
export default nextConfig;
