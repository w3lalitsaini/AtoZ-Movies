import { MetadataRoute } from "next";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import Blog from "@/models/Blog";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/movies`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/blog`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/search`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/privacy`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/dmca`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
  ];

  try {
    await connectDB();
    const [movies, posts] = await Promise.all([
      Movie.find({ status: "active" })
        .select("slug updatedAt")
        .sort({ updatedAt: -1 })
        .limit(5000)
        .lean(),
      Blog.find({ status: "published" })
        .select("slug updatedAt")
        .sort({ updatedAt: -1 })
        .limit(2000)
        .lean(),
    ]);

    const movieEntries: MetadataRoute.Sitemap = movies.map((m) => ({
      url: `${baseUrl}/movies/${m.slug}`,
      lastModified: m.updatedAt ? new Date(m.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    }));

    const blogEntries: MetadataRoute.Sitemap = posts.map((p) => ({
      url: `${baseUrl}/blog/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.75,
    }));

    return [...staticPages, ...movieEntries, ...blogEntries];
  } catch {
    return staticPages;
  }
}
