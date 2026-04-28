import { chromium } from 'playwright';

const BASE_URL = 'https://oc-test-1.vercel.app';

async function loginAndSaveState() {
  console.log('=== 打开浏览器，请手动登录 ===\n');
  console.log('1. 浏览器会打开，请访问登录页并完成登录');
  console.log('2. 登录成功后，回到这个终端按 Enter 键');
  console.log('3. 我会保存你的登录态到 storageState.json\n');

  const browser = await chromium.launch({ headless: false, slowMo: 50 });
  const context = await browser.newContext();
  const page = await context.newPage();

  // 访问登录页
  console.log('→ 正在打开登录页...');
  await page.goto(`${BASE_URL}/sign-in`);
  
  console.log(`✅ 浏览器已打开: ${page.url()}`);
  console.log('⚠️  请完成 Clerk 登录（邮箱/密码或社交登录）');
  console.log('⚠️  登录成功后，回到这里按 Enter 键继续...\n');

  // 等待用户登录（检测 URL 变化）
  await new Promise((resolve) => {
    const checkLoggedIn = setInterval(() => {
      if (page.url().includes('/dashboard')) {
        clearInterval(checkLoggedIn);
        console.log('\n✅ 检测到已跳转到 Dashboard，登录成功！');
        resolve();
      }
    }, 1000);
  });

  // 等待一下确保完全加载
  await page.waitForTimeout(2000);

  // 保存 storage state（cookies + localStorage）
  console.log('\n→ 正在保存登录态...');
  await context.storageState({ path: 'playwright/.auth/user.json' });
  
  console.log('✅ 登录态已保存到: playwright/.auth/user.json');
  console.log('✅ 后续测试将自动复用这个登录态\n');

  await browser.close();
  console.log('=== 完成 ===');
}

loginAndSaveState().catch(console.error);
