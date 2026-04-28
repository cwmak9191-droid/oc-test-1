import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

const CREATE_SERIES = `CREATE TABLE IF NOT EXISTS series (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    status VARCHAR(50) DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`;

const CREATE_EPISODES = `CREATE TABLE IF NOT EXISTS episodes (
    id SERIAL PRIMARY KEY,
    series_id INTEGER REFERENCES series(id) ON DELETE CASCADE,
    episode_number INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    topic VARCHAR(500),
    script_content TEXT,
    visual_descriptions TEXT,
    audio_url TEXT,
    video_url TEXT,
    thumbnail_url TEXT,
    status VARCHAR(50) DEFAULT 'draft',
    generation_error TEXT,
    duration_seconds INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP
)`;

const CREATE_INDEXES = `CREATE INDEX IF NOT EXISTS idx_episodes_series ON episodes(series_id);
CREATE INDEX IF NOT EXISTS idx_episodes_status ON episodes(status)`;

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL;
  const openaiKey = process.env.OPENAI_API_KEY;

  const result = {
    database: { configured: false, connected: false, tables: false },
    ai: { configured: false, provider: '' as string | null },
    errors: [] as string[]
  };

  // Check DATABASE_URL
  if (!databaseUrl) {
    result.errors.push('DATABASE_URL is not set');
  } else {
    result.database.configured = true;
    try {
      const sql = neon(databaseUrl);
      await sql`SELECT 1`;
      result.database.connected = true;
      
      // Check tables
      try {
        await sql`SELECT * FROM series LIMIT 1`;
        result.database.tables = true;
      } catch {
        result.errors.push('Tables do not exist - run initialization');
      }
    } catch (err) {
      result.errors.push(`Database connection failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  // Check AI Keys
  const geminiKey = process.env.GEMINI_API_KEY;
  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  
  if (deepseekKey) {
    result.ai = { configured: true, provider: 'DeepSeek (deepseek-chat)' };
  } else if (geminiKey) {
    result.ai = { configured: true, provider: 'Google Gemini (gemini-1.5-flash)' };
  } else if (!openaiKey) {
    result.errors.push('OPENAI_API_KEY is not set');
  } else if (!openaiKey.startsWith('sk-')) {
    result.errors.push('OPENAI_API_KEY format invalid');
  } else {
    result.ai = { configured: true, provider: 'OpenAI (gpt-4o-mini)' };
  }

  const status = result.database.connected && result.database.tables && result.ai.configured ? 200 : 500;
  return NextResponse.json(result, { status });
}

export async function POST(request: NextRequest) {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    return NextResponse.json({ error: 'DATABASE_URL not configured' }, { status: 500 });
  }

  try {
    const sql = neon(databaseUrl);
    // Use raw template literals
    await sql`CREATE TABLE IF NOT EXISTS series (
      id SERIAL PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      cover_image_url TEXT,
      status VARCHAR(50) DEFAULT 'draft',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`;
    await sql`CREATE TABLE IF NOT EXISTS episodes (
      id SERIAL PRIMARY KEY,
      series_id INTEGER REFERENCES series(id) ON DELETE CASCADE,
      episode_number INTEGER NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      topic VARCHAR(500),
      script_content TEXT,
      visual_descriptions TEXT,
      audio_url TEXT,
      video_url TEXT,
      thumbnail_url TEXT,
      status VARCHAR(50) DEFAULT 'draft',
      generation_error TEXT,
      duration_seconds INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      published_at TIMESTAMP
    )`;
    await sql`CREATE INDEX IF NOT EXISTS idx_episodes_series ON episodes(series_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_episodes_status ON episodes(status)`;
    return NextResponse.json({ success: true, message: 'Database tables created successfully' });
  } catch (err) {
    return NextResponse.json({ 
      error: `Failed to create tables: ${err instanceof Error ? err.message : 'Unknown error'}` 
    }, { status: 500 });
  }
}