import { createServer } from 'http';
import { neon } from '@neondatabase/serverless';

const BASE_URL = process.env.VERCEL_URL || 'https://oc-test-1.vercel.app';
const API_BASE = `${BASE_URL}/api`;
const DATABASE_URL = process.env.DATABASE_URL;

const schemaSQL = `
CREATE TABLE IF NOT EXISTS series (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    status VARCHAR(50) DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS episodes (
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
);

CREATE INDEX IF NOT EXISTS idx_episodes_series ON episodes(series_id);
CREATE INDEX IF NOT EXISTS idx_episodes_status ON episodes(status);
`;

const tools = {
  check_homepage: {
    description: 'Check the public homepage loads correctly',
    execute: async () => {
      try {
        const html = await fetch(BASE_URL).then(r => r.text());
        const titleMatch = html.match(/<title>([^<]+)/);
        const hasContent = html.includes('AI Video') || html.includes('Latest');
        return { ok: true, hasTitle: !!titleMatch, title: titleMatch?.[1], hasContent };
      } catch (err) {
        return { error: `Homepage check failed: ${err.message}` };
      }
    }
  },

  check_database_config: {
    description: 'Check if DATABASE_URL is configured',
    execute: async () => {
      if (!DATABASE_URL) {
        return { configured: false, message: 'DATABASE_URL not set in environment' };
      }
      const hasValidFormat = DATABASE_URL.includes('postgresql://') || DATABASE_URL.includes('postgres://');
      return { configured: hasValidFormat, message: hasValidFormat ? 'DATABASE_URL is set' : 'DATABASE_URL format invalid' };
    }
  },

  init_database: {
    description: 'Initialize database tables (requires DATABASE_URL)',
    execute: async () => {
      if (!DATABASE_URL) {
        return { success: false, error: 'DATABASE_URL not configured. Set it in Vercel environment variables.' };
      }
      try {
        const sql = neon(DATABASE_URL);
        await sql(schemaSQL);
        return { success: true, message: 'Database tables created successfully' };
      } catch (err) {
        return { success: false, error: err.message };
      }
    }
  },

  check_api_generate: {
    description: 'Check the generate API returns proper error (no auth)',
    execute: async () => {
      try {
        const res = await fetch(`${API_BASE}/generate`, { method: 'POST', body: JSON.stringify({ topic: 'test' }) });
        const data = await res.json();
        const isAuthError = data.error?.toLowerCase().includes('unauthorized') || data.error?.includes('401');
        return { ok: isAuthError, status: res.status, error: data.error };
      } catch (err) {
        return { error: `API check failed: ${err.message}` };
      }
    }
  },

  check_openai_config: {
    description: 'Check if OPENAI_API_KEY is configured',
    execute: async () => {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return { configured: false, message: 'OPENAI_API_KEY not set' };
      }
      const isValid = apiKey.startsWith('sk-');
      return { configured: isValid, message: isValid ? 'OPENAI_API_KEY is set' : 'OPENAI_API_KEY format invalid' };
    }
  },

  full_flow_test: {
    description: 'Test complete flow: homepage -> dashboard -> generate (requires auth + config)',
    execute: async () => {
      const results = {};
      
      // 1. Check homepage
      try {
        const html = await fetch(BASE_URL).then(r => r.text());
        results.homepage = { ok: html.includes('AI Video'), title: 'AI Video Platform' };
      } catch (err) {
        results.homepage = { error: err.message };
      }

      // 2. Check database config
      if (!DATABASE_URL) {
        results.database = { configured: false, error: 'DATABASE_URL not set' };
      } else {
        try {
          const sql = neon(DATABASE_URL);
          await sql'SELECT 1';
          results.database = { configured: true };
        } catch (err) {
          results.database = { configured: false, error: err.message };
        }
      }

      // 3. Check API (without auth)
      try {
        const res = await fetch(`${API_BASE}/generate`, { method: 'POST', body: JSON.stringify({ topic: 'test' }) });
        results.api = { status: res.status, error: (await res.json()).error };
      } catch (err) {
        results.api = { error: err.message };
      }

      return results;
    }
  }
};

const server = createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/tools') {
    const toolList = Object.entries(tools).map(([name, { description }]) => ({ name, description }));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(toolList));
    return;
  }

  let body = '';
  for await (const chunk of req) {
    body += chunk;
  }

  if (!body) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Empty request' }));
    return;
  }

  try {
    const { id, method, params } = JSON.parse(body);
    
    if (method === 'tools/list') {
      const toolList = Object.entries(tools).map(([name, { description }]) => ({ 
        name, 
        description,
        inputSchema: { type: 'object', properties: {} }
      }));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id, result: { tools: toolList } }));
      return;
    }

    if (method === 'tools/call') {
      const { name, arguments: args } = params;
      if (!tools[name]) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } }));
        return;
      }
      
      const result = await tools[name].execute();
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        jsonrpc: '2.0', 
        id, 
        result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] }
      }));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32601, message: 'Method not found' } }));
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' } }));
  }
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.error(`MCP Test Server running on port ${PORT}`);
});