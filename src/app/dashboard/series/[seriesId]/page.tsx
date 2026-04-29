'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Episode {
  id: number;
  series_id: number;
  episode_number: number;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
}

interface Series {
  id: number;
  title: string;
  description: string | null;
  status: string;
}

export default function SeriesPage({ params }: { params: Promise<{ seriesId: string }> }) {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [series, setSeries] = useState<Series | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [seriesId, setSeriesId] = useState<number | null>(null);

  useEffect(() => {
    if (params) {
      params.then((p) => {
        setSeriesId(parseInt(p.seriesId));
      }).catch(() => {
        console.error('Failed to parse seriesId');
        setLoading(false);
      });
    }
  }, [params]);

  useEffect(() => {
    if (isLoaded && user && seriesId) {
      setLoading(true);
      fetch(`/api/generate?seriesId=${seriesId}`)
        .then(res => res.json())
        .then(data => {
          setEpisodes(data.episodes || []);
          setLoading(false);
        })
        .catch(err => {
          console.error('Failed to fetch episodes:', err);
          setLoading(false);
        });
    } else if (isLoaded && !seriesId) {
      setLoading(false);
    }
  }, [isLoaded, user, seriesId]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Please sign in to continue</div>
      </div>
    );
  }

    return (
      <div className="min-h-screen bg-gray-100">
        <header className="bg-white shadow-sm">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
                ← Back to Dashboard
              </Link>
              <h1 className="text-2xl font-serif font-bold text-gray-900">Series Details</h1>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900">Episodes</h2>
            <p className="mt-2 text-sm text-gray-600">Manage episodes in this series</p>
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-600">Loading episodes...</div>
          ) : episodes.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-gray-300 bg-white p-12 text-center">
              <p className="text-gray-600">No episodes yet. Generate your first video!</p>
              <Link
                href="/dashboard/new"
                className="mt-4 inline-block rounded-lg bg-black px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
              >
                + Create New Episode
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {episodes.map((ep) => (
                <Link
                  key={ep.id}
                  href={`/dashboard/series/${seriesId}/episode/${ep.id}`}
                  className="block rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md hover:border-gray-300"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">Episode {ep.episode_number}: {ep.title}</h3>
                      <p className="mt-1 text-sm text-gray-600">{ep.description || 'No description'}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                      ep.status === 'ready' ? 'bg-green-100 text-green-700' : 
                      ep.status === 'generating' ? 'bg-yellow-100 text-yellow-700' : 
                      ep.status === 'failed' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {ep.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
      </div>
    );
}
