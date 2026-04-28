import { chromium } from 'playwright';

const BASE_URL = 'https://oc-test-1.vercel.app';

async function debugEpisodePage() {
  console.log('=== 调试 Episode 页面问题 ===\n');
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  try {
    // Step 1: 访问首页，检查登录状态
    console.log('1. 检查登录状态...');
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    
    const needsLogin = await page.locator('body').textContent().then(c => 
      c?.includes('Sign In') || c?.includes('sign in')
    );
    
    if (needsLogin) {
      console.log('   ⚠️  需要登录，无法继续自动测试');
      console.log('   请手动访问并登录后，直接访问类似这样的 URL:');
      console.log('   https://oc-test-1.vercel.app/dashboard/series/1/episode/1');
      return;
    }
    console.log('   ✅ 已登录');
    
    // Step 2: 进入 Dashboard
    console.log('\n2. 进入 Dashboard...');
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForTimeout(2000);
    
    // Step 3: 点击第一个 Series 或创建新的
    console.log('\n3. 检查 Series 列表...');
    const seriesLinks = await page.locator('a[href*="/dashboard/series/"]').count();
    console.log(`   找到 ${seriesLinks} 个 Series`);
    
    if (seriesLinks === 0) {
      console.log('   ⚠️  没有 Series，需要先创建一个');
      console.log('   请手动创建 Series 和 Episode');
      return;
    }
    
    // 点击第一个 Series
    await page.locator('a[href*="/dashboard/series/"]').first().click();
    await page.waitForLoadState('networkidle');
    console.log(`   ✅ 进入 Series 页面: ${page.url()}`);
    
    // Step 4: 查找 Episode 链接
    console.log('\n4. 查找 Episode 链接...');
    const episodeLinks = await page.locator('a[href*="/episode/"]').count();
    console.log(`   找到 ${episodeLinks} 个 Episode`);
    
    if (episodeLinks === 0) {
      console.log('   ⚠️  没有 Episode，需要创建一个');
      return;
    }
    
    // 点击第一个 Episode
    const episodeHref = await page.locator('a[href*="/episode/"]').first().getAttribute('href');
    console.log(`   点击 Episode: ${episodeHref}`);
    await page.locator('a[href*="/episode/"]').first().click();
    await page.waitForLoadState('networkidle');
    
    console.log(`\n5. 当前 URL: ${page.url()}`);
    
    // Step 6: 检查页面内容
    console.log('\n6. 检查页面内容...');
    const body = await page.locator('body').textContent();
    
    if (body?.includes('Episode not found')) {
      console.log('   ❌ 显示 "Episode not found"');
      
      // 提取 URL 参数
      const url = page.url();
      const match = url.match(/series\/(\d+)\/episode\/(\d+)/);
      if (match) {
        const seriesId = match[1];
        const episodeId = match[2];
        console.log(`   seriesId: ${seriesId}, episodeId: ${episodeId}`);
        
        // 尝试直接访问 API
        console.log('\n7. 检查 API 数据...');
        const apiRes = await page.evaluate(async (seriesId) => {
          const res = await fetch(`/api/generate?seriesId=${seriesId}`);
          return await res.json();
        }, seriesId);
        
        console.log(`   API 返回:`, JSON.stringify(apiRes, null, 2));
        
        if (apiRes.episodes) {
          const ep = apiRes.episodes.find(e => e.id === parseInt(episodeId));
          console.log(`   Episode ${episodeId} 是否存在:`, ep ? '✅ YES' : '❌ NO');
        }
      }
    } else if (body?.includes('Loading episode')) {
      console.log('   ⏳  页面显示 "Loading episode..."');
      console.log('   可能 episodeId 参数有问题');
    } else {
      console.log('   ✅ 页面正常加载');
      console.log(`   页面内容预览: ${body?.substring(0, 200)}...`);
    }
    
    // 截图
    await page.screenshot({ path: 'episode-debug.png' });
    console.log('\n📷  截图已保存: episode-debug.png');
    
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
    await page.screenshot({ path: 'episode-error.png' });
    console.log('📷  错误截图: episode-error.png');
  } finally {
    await browser.close();
  }
}

debugEpisodePage();