export function parsePaginationParams(
  searchParams: URLSearchParams,
  defaultLimit = 12,
  maxLimit = 50
): { page: number; limit: number; skip: number } {
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const rawLimit = Number.parseInt(
    searchParams.get("limit") || String(defaultLimit),
    10
  );

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export const MOVIE_SORT_ALLOWLIST: Record<string, string> = {
  "-createdAt": "-createdAt",
  createdAt: "createdAt",
  "-views": "-views",
  "-rating": "-rating",
  "-imdbRating": "-imdbRating",
  "-releaseYear": "-releaseYear",
  releaseYear: "releaseYear",
  title: "title",
  "-title": "-title",
};

export function resolveMovieSort(rawSort: string | null): string {
  if (!rawSort) return "-createdAt";
  return MOVIE_SORT_ALLOWLIST[rawSort] || "-createdAt";
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
