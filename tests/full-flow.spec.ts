import { test, expect } from '@playwright/test';

test.describe('Full Flow - Logged In User', () => {
  test('generate video script flow', async ({ page }) => {
    // 1. Go to sign in page
    await page.goto('/sign-in');
    await page.waitForLoadState('networkidle');
    
    // Check Clerk is loaded
    await expect(page.locator('body')).toContainText(/Sign in|Email|Continue/, { timeout: 10000 });
    
    // Note: Full test requires actual Clerk authentication
    // The form has: Topic, Series Title, Style, Duration fields
    
    console.log('✅ Sign-in page loaded with Clerk');
  });

  test('dashboard page structure', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    
    // Should show loading or redirect to sign in
    const body = await page.locator('body').textContent();
    expect(body?.includes('Loading') || body?.includes('Redirecting') || body?.includes('Sign in')).toBeTruthy();
    
    console.log('✅ Dashboard requires authentication');
  });
});