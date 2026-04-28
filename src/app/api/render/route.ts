import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { renderEpisode } from '@/lib/ai/chains/video-render';
import { getEpisodeById, updateEpisodeStatus, publishEpisode } from '@/lib/db/series';

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { episodeId, seriesId } = body;

  if (!episodeId || !seriesId) {
    return NextResponse.json({ error: 'episodeId and seriesId are required' }, { status: 400 });
  }

  try {
    const episode = await getEpisodeById(episodeId, seriesId);
    if (!episode) {
      return NextResponse.json({ error: 'Episode not found' }, { status: 404 });
    }

    await updateEpisodeStatus(episodeId, seriesId, 'processing');

    const result = await renderEpisode(episodeId, seriesId);

    if (result.success) {
      await publishEpisode(episodeId, seriesId, result.videoUrl, result.thumbnailUrl);
    } else {
      await updateEpisodeStatus(episodeId, seriesId, 'failed', 'Render failed');
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Render error:', error);
    await updateEpisodeStatus(episodeId, seriesId, 'failed', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Failed to render video' }, { status: 500 });
  }
}