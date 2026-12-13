import type { Metadata } from "next";
import connectDB from "@/lib/db";
import Blog from "@/models/Blog";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  getSiteUrl,
} from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getSiteUrl();

  try {
    await connectDB();
    const post = await Blog.findOne({ slug, status: "published" })
      .select("title excerpt metaTitle metaDescription featuredImage canonicalUrl")
      .lean();

    if (!post) {
      return {
        title: "Article Not Found",
        robots: { index: false, follow: false },
      };
    }

    const title = post.metaTitle || post.title;
    const description = post.metaDescription || post.excerpt?.slice(0, 160) || "";
    const canonical = post.canonicalUrl || `${siteUrl}/blog/${slug}`;

    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        type: "article",
        title,
        description,
        url: canonical,
        images: post.featuredImage
          ? [{ url: post.featuredImage, alt: post.title }]
          : [],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: post.featuredImage ? [post.featuredImage] : [],
      },
    };
  } catch {
    return { title: "Blog Article" };
  }
}

export default async function BlogDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let articleLd: Record<string, unknown> | null = null;
  let breadcrumbLd: Record<string, unknown> | null = null;

  try {
    await connectDB();
    const post = await Blog.findOne({ slug, status: "published" })
      .populate("author", "name")
      .select("title slug excerpt featuredImage author createdAt updatedAt")
      .lean();

    if (post) {
      articleLd = buildArticleJsonLd({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        featuredImage: post.featuredImage,
        authorName: (post.author as { name?: string })?.name,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
      });
      breadcrumbLd = buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
        { name: post.title, path: `/blog/${post.slug}` },
      ]);
    }
  } catch {
    // Render children even if DB is unavailable
  }

  return (
    <>
      {articleLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
        />
      )}
      {breadcrumbLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
      )}
      {children}
    </>
  );
}
