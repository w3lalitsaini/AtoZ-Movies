"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import SectionHeader from "@/components/ui/SectionHeader";
import { FiCalendar, FiUser } from "react-icons/fi";

export interface BlogPostSummary {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  featuredImage?: string;
  category: string;
  author?: { name?: string };
  createdAt: string;
}

interface BlogSectionProps {
  initialPosts?: BlogPostSummary[];
}

export default function BlogSection({ initialPosts }: BlogSectionProps) {
  const hasInitial = Array.isArray(initialPosts);
  const [posts, setPosts] = useState<BlogPostSummary[]>(initialPosts ?? []);
  const [loading, setLoading] = useState(!hasInitial);

  useEffect(() => {
    if (hasInitial) return;
    fetch("/api/blog?limit=3")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.posts)) {
          setPosts(d.posts);
        } else {
          setPosts([]);
        }
      })
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [hasInitial]);

  if (loading || posts.length === 0) return null;

  return (
    <section className="py-10 border-t border-[#1a1a1a]">
      <SectionHeader
        title="Latest Blog Posts"
        subtitle="Reviews, news & top lists"
        viewAllHref="/blog"
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {posts.map((post, idx) => (
          <Link key={post._id} href={`/blog/${post.slug}`} className="group block">
            <div className="bg-[#111] border border-[#1a1a1a] hover:border-[#333] rounded-sm overflow-hidden transition-all hover:-translate-y-1">
              <div
                className={`relative overflow-hidden bg-[#1a1a1a] ${
                  idx === 0 ? "h-52" : "h-40"
                }`}
              >
                {post.featuredImage ? (
                  <Image
                    src={post.featuredImage}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover card-image"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-[#111] to-transparent" />
                <span className="absolute top-3 left-3 bg-[#e50914] text-white text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-sm">
                  {post.category}
                </span>
              </div>
              <div className="p-4">
                <h3 className="text-white font-semibold text-sm leading-tight mb-2 group-hover:text-[#e50914] transition-colors line-clamp-2">
                  {post.title}
                </h3>
                <p className="text-[#666] text-xs leading-relaxed mb-3 line-clamp-2">
                  {post.excerpt}
                </p>
                <div className="flex items-center gap-3 text-[#555] text-xs">
                  <span className="flex items-center gap-1">
                    <FiUser size={10} />
                    {post.author?.name || "AtoZ Editorial"}
                  </span>
                  <span className="flex items-center gap-1">
                    <FiCalendar size={10} />
                    {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
