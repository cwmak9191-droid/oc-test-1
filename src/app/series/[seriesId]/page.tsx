import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSeriesByIdPublic, getPublishedEpisodesBySeries } from '@/lib/db/series';

interface PageProps {
  params: Promise<{ seriesId: string }>;
}

export default async function SeriesPage({ params }: PageProps) {
  const { seriesId } = await params;
  const id = parseInt(seriesId);
  
  if (isNaN(id)) {
    notFound();
  }

  let series = null;
  let episodes: { id: number; episode_number: number; title: string; description: string | null; thumbnail_url: string | null; status: string; published_at: Date | null }[] = [];

  try {
    series = await getSeriesByIdPublic(id);
    if (series) {
      episodes = await getPublishedEpisodesBySeries(id);
    }
  } catch {
    // Database not configured
  }

  if (!series) {
    notFound();
  }

  const publishedEpisodes = episodes.filter(e => e.status === 'published');

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <Link href="/" className="text-xl font-serif font-bold">← AI Video Channel</Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-serif font-bold">{series.title}</h1>
          <p className="mt-2 text-gray-400">{series.description || 'No description'}</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">{publishedEpisodes.length} Episodes</h2>
          
          {publishedEpisodes.length > 0 ? (
            <div className="space-y-2">
              {publishedEpisodes.map((episode) => (
                <Link
                  key={episode.id}
                  href={`/series/${seriesId}/episode/${episode.id}`}
                  className="flex items-center gap-4 rounded-lg bg-white/5 p-4 transition hover:bg-white/10"
                >
                  <span className="text-2xl font-bold text-gray-500">#{episode.episode_number}</span>
                  <div className="flex-1">
                    <h3 className="font-semibold">{episode.title}</h3>
                    <p className="text-sm text-gray-400">{episode.description || 'No description'}</p>
                  </div>
                  {episode.published_at && (
                    <span className="text-sm text-gray-500">
                      {new Date(episode.published_at).toLocaleDateString()}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-white/5 p-8 text-center">
              <p className="text-gray-400">No episodes published yet.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}