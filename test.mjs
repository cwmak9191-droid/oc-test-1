import { neon } from '@neondatabase/serverless';

const BASE_URL = process.env.VERCEL_URL || 'https://oc-test-1.vercel.app';
const API_BASE = `${BASE_URL}/api`;
const DATABASE_URL = process.env.DATABASE_URL;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

async function runTests() {
  console.log('=== System Diagnostic ===\n');

  console.log('1. DATABASE_URL');
  if (!DATABASE_URL) {
    console.log('   ❌ NOT SET - 需要在 Vercel 配置 DATABASE_URL');
    console.log('   💡 提示: 创建 Neon 数据库后获取连接字符串\n');
    console.log('   🔗 https://neon.tech\n');
  } else {
    console.log('   ✅ SET\n');
  }

  console.log('2. OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    console.log('   ❌ NOT SET - 需要在 Vercel 配置 OPENAI_API_KEY');
    console.log('   💡 提示: 在 OpenAI 官网获取 API Key\n');
    console.log('   🔗 https://platform.openai.com/api-keys\n');
  } else {
    console.log('   ✅ SET\n');
  }

  console.log('3. Homepage');
  try {
    const html = await fetch(BASE_URL).then(r => r.text());
    console.log('   ✅ 正常工作\n');
  } catch (err) {
    console.log(`   ❌ ${err.message}\n`);
  }

  console.log('4. Database Tables');
  if (!DATABASE_URL) {
    console.log('   ⚠️  无法检查 - DATABASE_URL 未配置\n');
  } else {
    try {
      const sql = neon(DATABASE_URL);
      await sql`SELECT 1`;
      console.log('   ✅ 数据库连接成功');
      
      // Check if tables exist
      try {
        await sql`SELECT * FROM series LIMIT 1`;
        console.log('   ✅ series 表存在\n');
      } catch {
        console.log('   ⚠️  series 表不存在 - 正在创建...');
        try {
          await sql`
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
          `;
          console.log('   ✅ 数据库表创建成功\n');
        } catch (err) {
          console.log(`   ❌ 创建失败: ${err.message}\n`);
        }
      }
    } catch (err) {
      console.log(`   ❌ 数据库连接失败: ${err.message}\n`);
    }
  }

  console.log('5. API (无认证)');
  try {
    const res = await fetch(`${API_BASE}/generate`, { 
      method: 'POST', 
      body: JSON.stringify({ topic: 'test topic', seriesTitle: 'Test' }) 
    });
    const data = await res.json();
    console.log(`   状态: ${res.status}`);
    console.log(`   返回: ${data.error || data.message}\n`);
  } catch (err) {
    console.log(`   ❌ ${err.message}\n`);
  }

  console.log('=== 完整流程需要 ===');
  console.log('1. DATABASE_URL - Neon PostgreSQL 连接字符串');
  console.log('2. OPENAI_API_KEY - OpenAI API Key');
  console.log('3. 用户登录后测试完整流程\n');
}

runTests();