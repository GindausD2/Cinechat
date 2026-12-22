import "dotenv/config";
import { db } from "../src/lib/db";
import { sourceAllowed, subtitleTracksFor } from "../src/lib/media";
const region = process.env.REGION_DEFAULT || "US";
if (!/^[A-Z]{2}$/.test(region)) throw new Error("REGION_DEFAULT must be an uppercase country code.");
try {
  const [movies, people, portraits] = await Promise.all([
    db.movie.findMany({ include: { sources: { include: { subtitles: true } }, _count: { select: { credits: true } } }, orderBy: { title: "asc" } }),
    db.person.count(), db.person.count({ where: { portraitUrl: { not: null } } })
  ]);
  console.log(JSON.stringify({ region, notice: "Read-only metadata and configured-rights audit. No stream connectivity or distribution permission is inferred; no sources are enabled.", people, approvedPortraits: portraits, movies: movies.map(movie => {
    const sources = movie.sources.filter(source => sourceAllowed(source, region));
    return { id: movie.id, title: movie.title, verifiedCredits: movie._count.credits, audioLanguages: movie.audioLanguages, authorizedSourcesInConfiguredRegion: sources.length, subtitleLanguages: [...new Set(sources.flatMap(source => subtitleTracksFor(source).map(track => track.language)))], needsPlaybackSource: !sources.length, needsAudioMetadata: !movie.audioLanguages.length };
  }) }, null, 2));
} finally { await db.$disconnect(); }
