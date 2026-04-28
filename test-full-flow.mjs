import { neon } from '@neondatabase/serverless';

const BASE_URL = 'https://oc-test-1.vercel.app';
const API = `${BASE_URL}/api`;

// 模拟完整流程
async function simulateFullFlow() {
  console.log('=== 模拟完整用户流程 ===\n');
  
  // Step 1: 检查首页
  console.log('Step 1: 检查首页...');
  try {
    const res = await fetch(BASE_URL);
    const html = await res.text();
    const hasTitle = html.includes('AI Video Platform');
    const hasContent = html.includes('Latest Videos');
    console.log(`  ✅ 首页加载: ${hasTitle && hasContent ? '正常' : '异常'}`);
  } catch (err) {
    console.log(`  ❌ 首页失败: ${err.message}`);
  }
  
  // Step 2: 检查 API 认证保护
  console.log('\nStep 2: 检查认证保护...');
  try {
    const res = await fetch(`${API}/generate`, {
      method: 'POST',
      body: JSON.stringify({ topic: 'test', seriesTitle: 'Test Series' })
    });
    const data = await res.json();
    if (res.status === 401 && data.error === 'Unauthorized') {
      console.log('  ✅ API 认证保护正常 (返回 401)');
    } else {
      console.log(`  ⚠️  异常: ${res.status} ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.log(`  ❌ 失败: ${err.message}`);
  }
  
  // Step 3: 检查数据库状态
  console.log('\nStep 3: 检查数据库状态...');
  try {
    const res = await fetch(`${API}/debug`);
    const data = await res.json();
    console.log(`  数据库: ${data.database.connected ? '✅ 已连接' : '❌ 未连接'}`);
    console.log(`  表存在: ${data.database.tables ? '✅' : '❌'}`);
    console.log(`  AI 配置: ${data.ai?.configured ? `✅ ${data.ai.provider}` : '❌ 未配置'}`);
    
    if (data.errors?.length > 0) {
      console.log('  错误:', data.errors.join(', '));
    }
  } catch (err) {
    console.log(`  ❌ 失败: ${err.message}`);
  }
  
  // Step 4: 检查页面路由
  console.log('\nStep 4: 检查页面路由...');
  const routes = ['/dashboard', '/dashboard/new', '/sign-in', '/series/1'];
  for (const route of routes) {
    try {
      const res = await fetch(`${BASE_URL}${route}`);
      console.log(`  ${route}: HTTP ${res.status}`);
    } catch (err) {
      console.log(`  ${route}: ❌ ${err.message}`);
    }
  }
  
  // Step 5: 检查新创建的页面
  console.log('\nStep 5: 检查页面结构...');
  try {
    const res = await fetch(`${BASE_URL}/dashboard/new`);
    const html = await res.text();
    const hasTopic = html.includes('Topic');
    const hasSeriesTitle = html.includes('Series Title');
    const hasGenerateBtn = html.includes('Generate Video Script');
    console.log(`  Topic 字段: ${hasTopic ? '✅' : '❌'}`);
    console.log(`  Series Title 字段: ${hasSeriesTitle ? '✅' : '❌'}`);
    console.log(`  Generate 按钮: ${hasGenerateBtn ? '✅' : '❌'}`);
  } catch (err) {
    console.log(`  ❌ 失败: ${err.message}`);
  }
  
  console.log('\n=== 流程模拟完成 ===');
  console.log('⚠️  注意: 完整流程需要真实用户登录和有效的 AI API Key');
  console.log('请手动测试: https://oc-test-1.vercel.app/sign-in');
}

simulateFullFlow();