'use client';

import { useUser } from '@clerk/nextjs';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface SeriesData {
  id: number;
  title: string;
  description: string | null;
  status: string;
}

export default function DashboardPage() {
  const { user, isLoaded } = useUser();
  const [series, setSeries] = useState<SeriesData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoaded && user) {
      setLoading(true);
      fetch('/api/generate')
        .then(res => res.json())
        .then(data => {
          setSeries(data.series || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isLoaded, user]);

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
        <div className="text-lg">Redirecting to sign in...</div>
      </div>
    );
  }

    return (
      <div className="min-h-screen bg-gray-100">
        <header className="bg-white shadow-sm">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-serif font-bold text-gray-900">AI Video Dashboard</h1>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-700">{user.fullName || user.emailAddresses[0]?.emailAddress}</span>
                {user.imageUrl && (
                  <img
                    src={user.imageUrl}
                    alt={user.fullName || 'User'}
                    className="h-8 w-8 rounded-full border-2 border-gray-200"
                  />
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Your Video Series</h2>
            <Link
              href="/dashboard/new"
              className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
            >
              + New Series
            </Link>
          </div>

          {loading ? (
            <div className="flex min-h-[200px] items-center justify-center">
              <div className="text-lg text-gray-600">Loading series...</div>
            </div>
          ) : series.length === 0 ? (
            <div className="flex min-h-[200px] items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white">
              <p className="text-gray-600">No series yet. Create your first one!</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {series.map((s) => (
                <Link
                  key={s.id}
                  href={`/dashboard/series/${s.id}`}
                  className="block rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md hover:border-gray-300"
                >
                  <h3 className="font-semibold text-gray-900">{s.title}</h3>
                  <p className="mt-2 text-sm text-gray-600">{s.description || 'No description'}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                      s.status === 'published' ? 'bg-green-100 text-green-700' : 
                      s.status === 'generating' ? 'bg-yellow-100 text-yellow-700' : 
                      'bg-gray-100 text-gray-700'
                    }`}>{s.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
      </div>
    );
}