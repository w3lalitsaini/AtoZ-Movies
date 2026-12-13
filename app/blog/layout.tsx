import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Movie Blog, Reviews & Industry News",
  description:
    "Read the latest movie reviews, top lists, OTT guides, and cinema analysis on AtoZ Movies.",
  alternates: {
    canonical: `${siteUrl}/blog`,
  },
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
