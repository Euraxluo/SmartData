import { test, expect } from '@playwright/test';

test.describe('Mobile Responsiveness & Embeddable Widgets', () => {

  test('Data Catalog Mobile View', async ({ page }) => {
    // Mock Backend API for Tables
    await page.route('**/api/datasources/tables', async route => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
                { name: 'SHIPMENTS', row_count: 100, column_count: 5, has_metadata: true },
                { name: 'ORDERS', row_count: 50, column_count: 4, has_metadata: false }
            ])
        });
    });

    // Mock Backend API for Metadata (when table is clicked)
    await page.route('**/api/datasources/metadata/SHIPMENTS', async route => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ content: '# Metadata for SHIPMENTS' })
        });
    });

    // Emulate iPhone 12 Pro
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('http://localhost:3000');

    // Navigate to Data Catalog
    const menuButton = page.locator('button:has-text("Menu")').first().or(page.locator('button svg.lucide-menu').locator('..'));
    // Wait for menu button to be visible to ensure hydration
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    // Wait for sidebar animation
    await expect(page.locator('text=数据资产')).toBeVisible();
    await page.click('text=数据资产');

    // Check if the sidebar table list is visible
    const tableList = page.locator('text=数据表资产');
    await expect(tableList).toBeVisible();

    // Verify detail view is NOT visible by checking for the Back button
    const backBtn = page.locator('button svg.lucide-chevron-left').locator('..');
    await expect(backBtn).not.toBeVisible();

    // Click a table (Wait for it to appear)
    const tableBtn = page.locator('button:has-text("SHIPMENTS")');
    await expect(tableBtn).toBeVisible();
    await tableBtn.click();

    // Now details should be visible
    // We check for the table title "SHIPMENTS" which should be in the header now
    const headerTitle = page.locator('h2', { hasText: 'SHIPMENTS' });
    await expect(headerTitle).toBeVisible();

    // Check for "Back" button visibility
    await expect(backBtn).toBeVisible();

    // Click back
    await backBtn.click();

    // Back button should disappear (meaning we returned to list)
    await expect(backBtn).not.toBeVisible();
  });

  test('Embedded Widgets Demo Page', async ({ page }) => {
    await page.goto('http://localhost:3000/widget_demo.html');

    // 1. Check Insight Card
    // Filter by text likely to be in the simulated insight (e.g. "Delay" or "Demo")
    const insightCard = page.locator('.logistics-ai-widget').filter({ hasText: '[Demo]' });
    await expect(insightCard).toBeVisible();
    await expect(insightCard).toContainText('Demo');

    // 2. Check Subscription List
    const subList = page.locator('.logistics-ai-widget').filter({ hasText: 'Daily Operational Report' });
    await expect(subList).toBeVisible();
    await expect(subList).toContainText('Daily');

    // 3. Check Chat Widget
    const chatBtn = page.locator('button[style*="bottom: 24px"]');
    await expect(chatBtn).toBeVisible();

    // Open Chat
    await chatBtn.click();

    // Check if Chat Window opens
    const chatWindow = page.locator('text=智能分析助手');
    await expect(chatWindow).toBeVisible();

    // Check start message
    await expect(page.locator('text=Hello from the embedded widget!')).toBeVisible();
  });
});
