/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    // Sécurité : désactive l'endpoint /_next/image (RCE non authentifiée dans Next 14 :
    // GHSA-2xp9-vwfh-vxw4, GHSA-2464-fhr4-w9xw). Seul le logo utilise next/image.
    // À retirer après la migration vers Next 16.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
