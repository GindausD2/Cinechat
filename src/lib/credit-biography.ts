/** Catalog facts only; does not invent personal background or external credits. */
export function creditBiography(name: string, credits: readonly { movieId: string; job: string }[], movies: readonly { id: string; title: string }[]) {
  const films = new Map<string, Set<string>>();
  for (const credit of credits) {
    const title = movies.find(movie => movie.id === credit.movieId)?.title;
    if (!title) continue;
    const jobs = films.get(title) || new Set<string>(); jobs.add(credit.job.toLowerCase()); films.set(title, jobs);
  }
  return `${name}’s verified CineChat credits include ${[...films].map(([title, jobs]) => `${title} (${[...jobs].join(", ")})`).join("; ")}. This summary covers the sourced catalog credits below, rather than a complete career biography.`;
}
