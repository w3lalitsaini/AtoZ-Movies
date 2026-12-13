import Link from "next/link";
import Image from "next/image";
import SectionHeader from "@/components/ui/SectionHeader";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";

const CATEGORIES = [
  {
    key: "bollywood",
    label: "Bollywood",
    href: "/movies?category=bollywood",
    img: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&q=80",
    color: "#e50914",
  },
  {
    key: "hollywood",
    label: "Hollywood",
    href: "/movies?category=hollywood",
    img: "https://images.unsplash.com/photo-1518676590629-3dcbd9c5a5c9?w=400&q=80",
    color: "#1a6b3a",
  },
  {
    key: "south-hindi",
    label: "South Hindi",
    href: "/movies?category=south-hindi",
    img: "https://images.unsplash.com/photo-1574267432553-4b4628081c31?w=400&q=80",
    color: "#7b2d8b",
  },
  {
    key: "dual-audio",
    label: "Dual Audio",
    href: "/movies?category=dual-audio",
    img: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&q=80",
    color: "#1a4a8a",
  },
  {
    key: "web-series",
    label: "Web Series",
    href: "/movies?category=web-series",
    img: "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400&q=80",
    color: "#8a4a1a",
  },
];

async function getCategoryCounts(): Promise<Record<string, number>> {
  try {
    await connectDB();
    const rows = await Movie.aggregate<{ _id: string; count: number }>([
      { $match: { status: "active" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]);
    const counts: Record<string, number> = {};
    for (const row of rows) {
      if (row._id) counts[row._id] = row.count;
    }
    return counts;
  } catch {
    return {};
  }
}

export default async function MovieCategories() {
  const counts = await getCategoryCounts();

  return (
    <section className="py-10 border-t border-gray-200 dark:border-[#1a1a1a] bg-white dark:bg-transparent">
      <SectionHeader
        title="Browse Categories"
        subtitle="Explore curated collections"
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {CATEGORIES.map((cat) => {
          const count = counts[cat.key] ?? 0;
          return (
            <Link
              key={cat.href}
              href={cat.href}
              className="group relative h-36 rounded-sm overflow-hidden border border-gray-200 dark:border-[#1a1a1a] hover:border-gray-500 dark:hover:border-[#333]"
            >
              <Image
                src={cat.img}
                alt={cat.label}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                className="object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/60 group-hover:bg-black/40 transition-colors" />
              <div
                className="absolute bottom-0 left-0 right-0 h-1 opacity-80"
                style={{ backgroundColor: cat.color }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                <h3 className="font-display font-bold text-white text-lg uppercase tracking-widest group-hover:text-[#e50914] transition-colors drop-shadow-md">
                  {cat.label}
                </h3>
                <p className="text-gray-200 text-xs group-hover:text-white transition-colors drop-shadow-md">
                  {count > 0
                    ? `${count} ${cat.key === "web-series" ? "Series" : "Titles"}`
                    : "Explore"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
