import type { NextConfig } from "next";

const allowedOrigins = ["localhost:3000"];
if (process.env.VERCEL_URL) {
  allowedOrigins.push(process.env.VERCEL_URL);
}
if (process.env.NEXT_PUBLIC_SITE_URL) {
  try {
    allowedOrigins.push(new URL(process.env.NEXT_PUBLIC_SITE_URL).host);
  } catch {
    // Ignore malformed NEXT_PUBLIC_SITE_URL
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "m.media-amazon.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "placehold.co" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  experimental: {
    serverActions: { allowedOrigins },
  },
};

export default nextConfig;
