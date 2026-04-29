import Link from 'next/link';
import { getSeriesByUser } from '@/lib/db/series';
import { auth } from '@clerk/nextjs/server';
import { UserButton } from '@clerk/nextjs';

export default async function HomePage() {
  let series: { id: number; title: string; description: string | null; cover_image_url: string | null; status: string }[] = [];
  
  try {
    series = await getSeriesByUser('public');
  } catch {
    // Database not configured, show demo
  }

  const { userId } = await auth();
  const publishedSeries = series.filter(s => s.status === 'published');

    return (
      <div className="min-h-screen bg-black text-white">
        <header className="border-b border-gray-800">
          <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
            <Link href="/" className="text-xl font-serif font-bold">AI Video Channel</Link>
            <div className="flex items-center gap-4">
              {userId ? (
                <>
                  <Link href="/dashboard" className="text-sm text-gray-200 hover:text-white">Dashboard</Link>
                  <UserButton />
                </>
              ) : (
                <Link href="/sign-in" className="text-sm text-gray-200 hover:text-white">Sign In</Link>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-12">
          <div className="mb-8">
            <h1 className="text-3xl font-serif font-bold">Latest Videos</h1>
            <p className="mt-2 text-gray-200">AI-powered video content</p>
          </div>

          {publishedSeries.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {publishedSeries.map((s) => (
                <Link
                  key={s.id}
                  href={`/series/${s.id}`}
                  className="group block overflow-hidden rounded-lg bg-gray-900 transition hover:bg-gray-800"
                >
                  <div className="aspect-video bg-gray-800">
                    {s.cover_image_url ? (
                      <img src={s.cover_image_url} alt={s.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl">🎬</div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold group-hover:text-white">{s.title}</h3>
                    <p className="mt-1 text-sm text-gray-300">{s.description || 'No description'}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-gray-800 bg-gray-900 p-12 text-center">
              <p className="text-2xl">🎬</p>
              <p className="mt-4 text-gray-300">No videos yet. Check back soon!</p>
              {userId && (
                <Link href="/dashboard/new" className="mt-4 inline-block text-sm text-blue-400 hover:text-blue-300">
                  → Create your first video
                </Link>
              )}
            </div>
          )}
        </main>
      </div>
    );
}