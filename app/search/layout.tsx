import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Search Movies & Series",
  description:
    "Search AtoZ Movies by title, genre, language, release year, and rating.",
  alternates: {
    canonical: `${siteUrl}/search`,
  },
};

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
