'use client';

import { useState } from 'react';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface ScriptData {
  hook: string;
  sections: { title: string; content: string; duration: number }[];
  conclusion: string;
}

export default function NewSeriesPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [topic, setTopic] = useState('');
  const [seriesTitle, setSeriesTitle] = useState('');
  const [style, setStyle] = useState('educational');
  const [duration, setDuration] = useState(300);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<{ script: ScriptData; visuals: string[]; episode?: any; seriesId?: number } | null>(null);
  const [error, setError] = useState('');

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

    const handleGenerate = async () => {
      if (!topic.trim()) {
        setError('Please enter a topic');
        return;
      }
      if (!seriesTitle.trim()) {
        setError('Please enter a series title');
        return;
      }

      setIsGenerating(true);
      setError('');

      try {
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, seriesTitle, style, duration }),
        });

        const data = await response.json();

        if (!response.ok) {
          const errorMsg = data.details ? `${data.error}: ${data.details}` : data.error;
          throw new Error(errorMsg);
        }

        // 修复：检查返回结构
        console.log('API response:', data); // 调试用
        const episodeData = data.episode || data;
        setResult({ 
          script: episodeData.script || episodeData.script_content, 
          visuals: episodeData.visuals || episodeData.visual_descriptions,
          episode: episodeData,
          seriesId: data.episode?.series_id || data.series_id
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setIsGenerating(false);
      }
    };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="text-sm text-gray-600 hover:text-black">
                ← Back
              </Link>
              <h1 className="text-2xl font-serif font-bold">New Video</h1>
            </div>
          </div>
        </div>
      </header>

        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          {!result ? (
            <div className="rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">Enter your video topic</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Topic</label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., The history of artificial intelligence"
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Series Title</label>
                  <input
                    type="text"
                    value={seriesTitle}
                    onChange={(e) => setSeriesTitle(e.target.value)}
                    placeholder="e.g., AI Explained"
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Style</label>
                    <select
                      value={style}
                      onChange={(e) => setStyle(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      <option value="educational">Educational</option>
                      <option value="entertaining">Entertaining</option>
                      <option value="technical">Technical</option>
                      <option value="casual">Casual</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Duration (seconds)</label>
                    <input
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value) || 300)}
                      min={60}
                      max={1800}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">{error}</div>
                )}

                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="w-full rounded-lg bg-black py-3 text-sm font-medium text-white shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                >
                  {isGenerating ? 'Generating...' : 'Generate Video Script'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-lg bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-gray-900">Generated Script</h2>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Hook</h3>
                    <p className="mt-1 text-gray-900">{result.script.hook}</p>
                  </div>

                  {result.script.sections.map((section, i) => (
                    <div key={i}>
                      <h3 className="text-sm font-semibold text-gray-700">{section.title}</h3>
                      <p className="mt-1 text-gray-900">{section.content}</p>
                    </div>
                  ))}

                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Conclusion</h3>
                    <p className="mt-1 text-gray-900">{result.script.conclusion}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-gray-900">Visual Descriptions</h2>
                <div className="flex flex-wrap gap-2">
                  {result.visuals.map((v, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setResult(null)}
                  className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
                >
                  Generate Another
                </button>
                {result?.episode?.id && (
                  <button
                    onClick={() => {
                      if (result?.seriesId) {
                        router.push(`/dashboard/series/${result.seriesId}/episode/${result.episode.id}`);
                      }
                    }}
                    className="flex-1 rounded-lg bg-black py-3 text-sm font-medium text-white shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 transition-colors"
                  >
                    Save & Continue
                  </button>
                )}
              </div>
            </div>
          )}
        </main>
    </div>
  );
}