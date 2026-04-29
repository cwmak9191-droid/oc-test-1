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
  topic: string | null;
  script_content: string | null;
  visual_descriptions: string | null;
  video_url: string | null;
  audio_url: string | null;
  status: string;
  generation_error: string | null;
  created_at: string;
}

export default function EpisodePage({ params }: { params: Promise<{ seriesId: string; episodeId: string }> }) {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ids, setIds] = useState<{ seriesId: number; episodeId: number } | null>(null);

  // 解析 params（Next.js 15+ client component）
  useEffect(() => {
    if (params) {
      params.then((p) => {
        setIds({
          seriesId: parseInt(p.seriesId),
          episodeId: parseInt(p.episodeId)
        });
      }).catch(() => {
        setError('Failed to parse parameters');
        setLoading(false);
      });
    }
  }, [params]);

  useEffect(() => {
    if (isLoaded && user && ids) {
      setLoading(true);
      fetch(`/api/generate?seriesId=${ids.seriesId}`)
        .then(res => res.json())
        .then(data => {
          const ep = data.episodes?.find((e: Episode) => e.id === ids.episodeId);
          if (ep) {
            setEpisode(ep);
          } else {
            setError('Episode not found');
          }
          setLoading(false);
        })
        .catch(err => {
          setError('Failed to load episode');
          setLoading(false);
        });
    }
  }, [isLoaded, user, ids]);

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

    if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-lg text-gray-600">Loading episode...</div>
        </div>
      </div>
    );
  }

  if (error || !episode) {
    return (
      <div className="min-h-screen bg-gray-100">
        <header className="bg-white shadow-sm">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
              ← Back to Dashboard
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-lg bg-red-50 p-6 text-center border border-red-200">
            <p className="text-red-700">{error || 'Episode not found'}</p>
          </div>
        </main>
      </div>
    );
  }

  const script = episode.script_content ? JSON.parse(episode.script_content) : null;
  const visuals = episode.visual_descriptions ? JSON.parse(episode.visual_descriptions) : [];

    return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href={`/dashboard/series/${ids?.seriesId}`} className="text-sm text-gray-600 hover:text-gray-900">
                ← Back to Series
              </Link>
              <h1 className="text-2xl font-serif font-bold text-gray-900">Episode {episode.episode_number}</h1>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${
              episode.status === 'ready' ? 'bg-green-100 text-green-700' : 
              episode.status === 'generating' ? 'bg-yellow-100 text-yellow-700' : 
              episode.status === 'failed' ? 'bg-red-100 text-red-700' :
              'bg-gray-100 text-gray-700'
            }`}>
              {episode.status}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-6">
          <div className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Episode Info</h2>
            <div className="space-y-2 text-gray-900">
              <p><span className="font-medium text-gray-700">Title:</span> {episode.title}</p>
              {episode.topic && (
                <p><span className="font-medium text-gray-700">Topic:</span> {episode.topic}</p>
              )}
              {episode.description && (
                <p><span className="font-medium text-gray-700">Description:</span> {episode.description}</p>
              )}
            </div>
          </div>

          {script && (
            <div className="rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">Generated Script</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-700">Hook</h3>
                  <p className="mt-1 text-gray-900">{script.hook}</p>
                </div>

                {script.sections?.map((section: any, i: number) => (
                  <div key={i}>
                    <h3 className="text-sm font-medium text-gray-700">{section.title}</h3>
                    <p className="mt-1 text-gray-900">{section.content}</p>
                  </div>
                ))}

                <div>
                  <h3 className="text-sm font-medium text-gray-700">Conclusion</h3>
                  <p className="mt-1 text-gray-900">{script.conclusion}</p>
                </div>
              </div>
            </div>
          )}

          {visuals.length > 0 && (
            <div className="rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">Visual Descriptions</h2>
              <div className="flex flex-wrap gap-2">
                {visuals.map((v: string, i: number) => (
                  <span
                    key={i}
                    className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700"
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
          )}

          {episode.status === 'failed' && episode.generation_error && (
            <div className="rounded-lg bg-red-50 p-6 border border-red-200">
              <h3 className="font-semibold text-red-700">Generation Error</h3>
              <p className="mt-2 text-sm text-red-600">{episode.generation_error}</p>
            </div>
          )}

          <div className="flex gap-4">
            <button
              onClick={() => router.push(`/dashboard`)}
              className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
            >
              Back to Dashboard
            </button>
            {episode.status === 'ready' && episode.video_url && (
              <a
                href={episode.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-lg bg-black py-3 text-center text-sm font-medium text-white shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 transition-colors"
              >
                Watch Video
              </a>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
