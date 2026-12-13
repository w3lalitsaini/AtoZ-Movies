import Link from "next/link";
import SectionHeader from "@/components/ui/SectionHeader";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";

const GENRES = [
  { name: "Action", emoji: "💥", color: "from-red-900/60 to-red-950/80" },
  { name: "Drama", emoji: "🎭", color: "from-blue-900/60 to-blue-950/80" },
  { name: "Thriller", emoji: "🔪", color: "from-gray-800/60 to-gray-900/80" },
  { name: "Sci-Fi", emoji: "🚀", color: "from-purple-900/60 to-purple-950/80" },
  { name: "Romance", emoji: "💕", color: "from-pink-900/60 to-pink-950/80" },
  { name: "Comedy", emoji: "😂", color: "from-yellow-900/60 to-yellow-950/80" },
  { name: "Horror", emoji: "👻", color: "from-zinc-800/60 to-black/80" },
  { name: "Adventure", emoji: "🌍", color: "from-green-900/60 to-green-950/80" },
];

async function getGenreCounts(): Promise<Record<string, number>> {
  try {
    await connectDB();
    const rows = await Movie.aggregate<{ _id: string; count: number }>([
      { $match: { status: "active" } },
      { $unwind: "$genres" },
      { $group: { _id: "$genres", count: { $sum: 1 } } },
    ]);
    const counts: Record<string, number> = {};
    for (const row of rows) {
      if (row._id) counts[row._id.toLowerCase()] = row.count;
    }
    return counts;
  } catch {
    return {};
  }
}

export default async function PopularGenres() {
  const counts = await getGenreCounts();

  return (
    <section className="py-10 border-t border-gray-200 dark:border-[#1a1a1a] bg-white dark:bg-transparent">
      <SectionHeader
        title="Popular Genres"
        subtitle="Browse by genre"
        viewAllHref="/search"
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {GENRES.map((genre) => {
          const count = counts[genre.name.toLowerCase()] ?? 0;
          return (
            <Link
              key={genre.name}
              href={`/movies?genre=${encodeURIComponent(genre.name)}`}
              className={`group bg-linear-to-br ${genre.color} border border-gray-200 dark:border-[#222] hover:border-gray-500 dark:hover:border-[#444] rounded-sm p-4 flex flex-col items-center gap-2 transition-all hover:-translate-y-1`}
            >
              <span className="text-2xl">{genre.emoji}</span>
              <span className="font-display font-bold text-sm text-[#111] dark:text-white uppercase tracking-wider group-hover:text-[#e50914] transition-colors drop-shadow-md">
                {genre.name}
              </span>
              <span className="text-gray-600 dark:text-[#888] text-xs drop-shadow-md">
                {count > 0 ? `${count} Titles` : "Browse"}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
