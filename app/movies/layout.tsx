import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Browse Movies & Web Series",
  description:
    "Explore Bollywood, Hollywood, South Hindi, Dual Audio movies and web series with advanced filters.",
  alternates: {
    canonical: `${siteUrl}/movies`,
  },
};

export default function MoviesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
