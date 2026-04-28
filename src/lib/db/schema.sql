-- Database Schema for AI Video Production Platform

-- Series: A collection of videos on a specific topic
CREATE TABLE IF NOT EXISTS series (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL, -- Clerk user ID
    title VARCHAR(255) NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    status VARCHAR(50) DEFAULT 'draft', -- draft, published, archived
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Episodes: Individual video episodes in a series
CREATE TABLE IF NOT EXISTS episodes (
    id SERIAL PRIMARY KEY,
    series_id INTEGER REFERENCES series(id) ON DELETE CASCADE,
    episode_number INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    topic VARCHAR(500), -- User input topic for AI generation
    
    -- Script & Content
    script_content TEXT,
    visual_descriptions TEXT, -- JSON array of visual descriptions
    
    -- Media URLs
    audio_url TEXT,
    video_url TEXT,
    thumbnail_url TEXT,
    
    -- Status
    status VARCHAR(50) DEFAULT 'draft', -- generating, processing, ready, published, failed
    generation_error TEXT,
    
    -- Metadata
    duration_seconds INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP
);

-- Scripts: For version tracking and history (optional, for future use)
CREATE TABLE IF NOT EXISTS scripts (
    id SERIAL PRIMARY KEY,
    episode_id INTEGER REFERENCES episodes(id) ON DELETE CASCADE,
    version INTEGER DEFAULT 1,
    content TEXT NOT NULL,
    visual_descriptions TEXT,
    prompt_used TEXT, -- The prompt template used
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_episodes_series ON episodes(series_id);
CREATE INDEX IF NOT EXISTS idx_episodes_status ON episodes(status);
CREATE INDEX IF NOT EXISTS idx_scripts_episode ON scripts(episode_id);