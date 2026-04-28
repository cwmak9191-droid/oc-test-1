'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface Episode {
  id: number;
  title: string;
  topic: string;
  script_content: string | null;
  visual_descriptions: string | null;
  audio_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  status: string;
}

export default function EpisodePage() {
  const { user, isLoaded } = useUser();
  const params = useParams();
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState('');

  const seriesId = params.seriesId as string;
  const episodeId = params.episodeId as string;

  useEffect(() => {
    if (seriesId) {
      fetch(`/api/generate?seriesId=${seriesId}`)
        .then(res => res.json())
        .then(data => {
          const ep = data.episodes?.find((e: Episode) => e.id === parseInt(episodeId));
          setEpisode(ep || null);
        })
        .catch(console.error);
    }
  }, [seriesId, episodeId]);

  const handleRender = async () => {
    if (!episode) return;

    setIsRendering(true);
    setError('');

    try {
      const response = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          episodeId: episode.id,
          seriesId: parseInt(seriesId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to render');
      }

      setEpisode(prev => prev ? { ...prev, video_url: data.videoUrl, status: 'ready' } : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsRendering(false);
    }
  };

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

  if (!episode) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Episode not found</div>
      </div>
    );
  }

  let script = null;
  let visuals: string[] = [];
  try {
    if (episode.script_content) {
      script = JSON.parse(episode.script_content);
    }
    if (episode.visual_descriptions) {
      visuals = JSON.parse(episode.visual_descriptions);
    }
  } catch {}

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="text-sm text-gray-600 hover:text-black">← Back</Link>
              <h1 className="text-2xl font-serif font-bold">{episode.title}</h1>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${episode.status === 'ready' ? 'bg-green-100 text-green-800' : episode.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
              {episode.status}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-6">
          <div className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Script</h2>
            {script ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Hook</h3>
                  <p className="mt-1">{script.hook}</p>
                </div>
                {script.sections?.map((s: { title: string; content: string }, i: number) => (
                  <div key={i}>
                    <h3 className="text-sm font-medium text-gray-500">{s.title}</h3>
                    <p className="mt-1">{s.content}</p>
                  </div>
                ))}
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Conclusion</h3>
                  <p className="mt-1">{script.conclusion}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500">No script generated yet</p>
            )}
          </div>

          <div className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Visual Descriptions</h2>
            <div className="flex flex-wrap gap-2">
              {visuals.length > 0 ? (
                visuals.map((v, i) => (
                  <span key={i} className="rounded-full bg-gray-100 px-3 py-1 text-sm">{v}</span>
                ))
              ) : (
                <p className="text-gray-500">No visual descriptions yet</p>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Render Video</h2>
            
            {episode.video_url ? (
              <div className="aspect-video w-full bg-gray-100">
                <video src={episode.video_url} controls className="h-full w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-gray-500">No video rendered yet</p>
                {error && <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">{error}</div>}
                <button
                  onClick={handleRender}
                  disabled={isRendering}
                  className="w-full rounded-lg bg-black py-3 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                >
                  {isRendering ? 'Rendering...' : 'Render Video'}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}