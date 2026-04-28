import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getEpisodeByIdPublic, getSeriesByIdPublic } from '@/lib/db/series';

interface PageProps {
  params: Promise<{ seriesId: string; episodeId: string }>;
}

export default async function EpisodePage({ params }: PageProps) {
  const { seriesId, episodeId } = await params;
  const seriesIdNum = parseInt(seriesId);
  const episodeIdNum = parseInt(episodeId);
  
  if (isNaN(seriesIdNum) || isNaN(episodeIdNum)) {
    notFound();
  }

  let episode = null;
  let series = null;

  try {
    episode = await getEpisodeByIdPublic(episodeIdNum, seriesIdNum);
    series = await getSeriesByIdPublic(seriesIdNum);
  } catch {
    // Database not configured
  }

  if (!episode || !series) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <Link href={`/series/${seriesId}`} className="text-xl font-serif font-bold">← {series.title}</Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-serif font-bold">{episode.title}</h1>
          <p className="mt-2 text-gray-400">{episode.description}</p>
        </div>

        <div className="mb-6 aspect-video w-full overflow-hidden rounded-lg bg-black">
          {episode.video_url ? (
            <video
              src={episode.video_url}
              poster={episode.thumbnail_url || undefined}
              controls
              className="h-full w-full"
            >
              <track kind="captions" />
            </video>
          ) : (
            <div className="flex h-full items-center justify-center text-gray-500">
              Video not available
            </div>
          )}
        </div>

        {episode.duration_seconds && (
          <div className="mb-6 text-sm text-gray-400">
            Duration: {Math.floor(episode.duration_seconds / 60)}:{String(episode.duration_seconds % 60).padStart(2, '0')}
          </div>
        )}

        {episode.script_content && (
          <div className="rounded-lg border border-white/10 bg-white/5 p-6">
            <h2 className="mb-4 text-lg font-semibold">Script</h2>
            <div className="prose prose-invert max-w-none">
              {(() => {
                try {
                  const script = JSON.parse(episode.script_content);
                  return (
                    <div className="space-y-4 text-gray-300">
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">Hook</h3>
                        <p>{script.hook}</p>
                      </div>
                      {script.sections?.map((s: { title: string; content: string }, i: number) => (
                        <div key={i}>
                          <h3 className="text-sm font-medium text-gray-500">{s.title}</h3>
                          <p>{s.content}</p>
                        </div>
                      ))}
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">Conclusion</h3>
                        <p>{script.conclusion}</p>
                      </div>
                    </div>
                  );
                } catch {
                  return <pre className="whitespace-pre-wrap text-gray-300">{episode.script_content}</pre>;
                }
              })()}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}