import { neon } from '@neondatabase/serverless';

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

export async function getDb() {
  if (!sql) {
    throw new Error('DATABASE_URL not configured');
  }
  return sql;
}

export interface Series {
  id: number;
  user_id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  status: 'draft' | 'published' | 'archived';
  created_at: Date;
  updated_at: Date;
}

export interface Episode {
  id: number;
  series_id: number;
  episode_number: number;
  title: string;
  description: string | null;
  topic: string | null;
  script_content: string | null;
  visual_descriptions: string | null;
  audio_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  status: 'draft' | 'generating' | 'processing' | 'ready' | 'published' | 'failed';
  generation_error: string | null;
  duration_seconds: number | null;
  created_at: Date;
  updated_at: Date;
  published_at: Date | null;
}

export async function createSeries(userId: string, title: string, description?: string) {
  const db = await getDb();
  const [series] = await db`
    INSERT INTO series (user_id, title, description)
    VALUES (${userId}, ${title}, ${description || null})
    RETURNING *
  `;
  return series as Series;
}

export async function getSeriesByUser(userId: string) {
  const db = await getDb();
  const series = await db`
    SELECT * FROM series WHERE user_id = ${userId} ORDER BY created_at DESC
  `;
  return series as Series[];
}

export async function getSeriesById(id: number, userId: string) {
  const db = await getDb();
  const [series] = await db`
    SELECT * FROM series WHERE id = ${id} AND user_id = ${userId}
  `;
  return series as Series | null;
}

export async function getSeriesByIdPublic(id: number) {
  const db = await getDb();
  const [series] = await db`
    SELECT * FROM series WHERE id = ${id} AND status = 'published'
  `;
  return series as Series | null;
}

export async function createEpisode(seriesId: number, episodeNumber: number, title: string, topic: string, description?: string) {
  const db = await getDb();
  const [episode] = await db`
    INSERT INTO episodes (series_id, episode_number, title, topic, description, status)
    VALUES (${seriesId}, ${episodeNumber}, ${title}, ${topic}, ${description || null}, 'generating')
    RETURNING *
  `;
  return episode as Episode;
}

export async function getEpisodesBySeries(seriesId: number) {
  const db = await getDb();
  const episodes = await db`
    SELECT * FROM episodes WHERE series_id = ${seriesId} ORDER BY episode_number
  `;
  return episodes as Episode[];
}

export async function getEpisodeById(id: number, seriesId: number) {
  const db = await getDb();
  const [episode] = await db`
    SELECT * FROM episodes WHERE id = ${id} AND series_id = ${seriesId}
  `;
  return episode as Episode | null;
}

export async function getEpisodeByIdPublic(id: number, seriesId: number) {
  const db = await getDb();
  const [episode] = await db`
    SELECT * FROM episodes WHERE id = ${id} AND series_id = ${seriesId} AND status = 'published'
  `;
  return episode as Episode | null;
}

export async function getPublishedEpisodesBySeries(seriesId: number) {
  const db = await getDb();
  const episodes = await db`
    SELECT * FROM episodes WHERE series_id = ${seriesId} AND status = 'published' ORDER BY episode_number
  `;
  return episodes as Episode[];
}

export async function updateEpisodeScript(id: number, seriesId: number, scriptContent: string, visualDescriptions: string) {
  const db = await getDb();
  const [episode] = await db`
    UPDATE episodes 
    SET script_content = ${scriptContent}, visual_descriptions = ${visualDescriptions}, status = 'ready', updated_at = NOW()
    WHERE id = ${id} AND series_id = ${seriesId}
    RETURNING *
  `;
  return episode as Episode;
}

export async function updateEpisodeStatus(id: number, seriesId: number, status: string, error?: string) {
  const db = await getDb();
  const [episode] = await db`
    UPDATE episodes 
    SET status = ${status}, generation_error = ${error || null}, updated_at = NOW()
    WHERE id = ${id} AND series_id = ${seriesId}
    RETURNING *
  `;
  return episode as Episode;
}

export async function publishEpisode(id: number, seriesId: number, videoUrl: string, thumbnailUrl?: string, duration?: number) {
  const db = await getDb();
  const [episode] = await db`
    UPDATE episodes 
    SET video_url = ${videoUrl}, thumbnail_url = ${thumbnailUrl || null}, duration_seconds = ${duration || null}, status = 'published', published_at = NOW(), updated_at = NOW()
    WHERE id = ${id} AND series_id = ${seriesId}
    RETURNING *
  `;
  return episode as Episode;
}