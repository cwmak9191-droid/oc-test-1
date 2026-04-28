import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { generateScript, generateVisualDescriptions } from '@/lib/ai/chains/script-generation';
import { createSeries, createEpisode, updateEpisodeScript, updateEpisodeStatus, getSeriesByUser, getEpisodesBySeries } from '@/lib/db/series';

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const seriesId = searchParams.get('seriesId');

  try {
    if (seriesId) {
      const episodes = await getEpisodesBySeries(parseInt(seriesId));
      return NextResponse.json({ episodes });
    }
    const series = await getSeriesByUser(userId);
    return NextResponse.json({ series });
  } catch (error) {
    console.error('Error fetching data:', error);
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { topic, style, duration, seriesId, seriesTitle } = body;

  if (!topic) {
    return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
  }

  try {
    let targetSeriesId = seriesId;

    if (!targetSeriesId && seriesTitle) {
      const series = await createSeries(userId, seriesTitle);
      targetSeriesId = series.id;
    }

    if (!targetSeriesId) {
      return NextResponse.json({ error: 'Series ID or Series Title is required' }, { status: 400 });
    }

    const episodes = await getEpisodesBySeries(targetSeriesId);
    const episodeNumber = episodes.length + 1;

    const episode = await createEpisode(targetSeriesId, episodeNumber, `Episode ${episodeNumber}`, topic, `AI generated episode about ${topic}`);

    try {
      const script = await generateScript(topic, style || 'educational', duration || 300);
      const visuals = await generateVisualDescriptions(JSON.stringify(script));

      await updateEpisodeScript(episode.id, targetSeriesId, JSON.stringify(script), JSON.stringify(visuals));

      return NextResponse.json({
        success: true,
        episode: { ...episode, script, visuals },
      });
    } catch (aiError) {
      await updateEpisodeStatus(episode.id, targetSeriesId, 'failed', aiError instanceof Error ? aiError.message : 'AI generation failed');
      throw aiError;
    }
  } catch (error) {
    console.error('AI generation error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: 'Failed to generate content', details: errorMessage }, { status: 500 });
  }
}