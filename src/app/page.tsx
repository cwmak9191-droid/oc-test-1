import Link from 'next/link';
import { getSeriesByUser } from '@/lib/db/series';

export default async function HomePage() {
  let series: { id: number; title: string; description: string | null; cover_image_url: string | null; status: string }[] = [];
  
  try {
    series = await getSeriesByUser('public');
  } catch {
    // Database not configured, show demo
  }

  const publishedSeries = series.filter(s => s.status === 'published');

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <Link href="/" className="text-xl font-serif font-bold">AI Video Channel</Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-serif font-bold">Latest Videos</h1>
          <p className="mt-2 text-gray-400">AI-powered video content</p>
        </div>

        {publishedSeries.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {publishedSeries.map((s) => (
              <Link
                key={s.id}
                href={`/series/${s.id}`}
                className="group block overflow-hidden rounded-lg bg-white/5 transition hover:bg-white/10"
              >
                <div className="aspect-video bg-white/10">
                  {s.cover_image_url ? (
                    <img src={s.cover_image_url} alt={s.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl">🎬</div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold group-hover:text-gray-300">{s.title}</h3>
                  <p className="mt-1 text-sm text-gray-400">{s.description || 'No description'}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-white/10 bg-white/5 p-12 text-center">
            <p className="text-2xl">🎬</p>
            <p className="mt-4 text-gray-400">No videos yet. Check back soon!</p>
          </div>
        )}
      </main>
    </div>
  );
}