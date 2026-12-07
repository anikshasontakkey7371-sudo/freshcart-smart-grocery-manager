import { test, expect } from '@playwright/test';

test('main user journey: register -> household -> inventory -> grocery list -> consume -> restock suggestion', async ({
  page,
}) => {
  const unique = Date.now();
  const email = `e2e_${unique}@smartgrocery.app`;

  // 1. Register
  await page.goto('/register');
  await page.fill('input[placeholder="Aarav Sharma"]', 'E2E Tester');
  await page.fill('input[placeholder="you@example.com"]', email);
  await page.fill('input[placeholder="At least 6 characters"]', 'Password123!');
  await page.click('button[type="submit"]');

  // 2. Create Household
  await page.waitForURL('**/household');
  await page.fill('input[placeholder="e.g. Hostel Block B"]', `E2E Kitchen ${unique}`);
  await page.click('button:has-text("Create Household")');
  await expect(page.locator('text=Created household')).toBeVisible();

  // 3. Add Product & Inventory Lot
  await page.goto('/inventory');
  await page.fill('input[placeholder="Product name"]', 'Oat Milk');
  await page.click('button:has-text("Add Product")');
  await expect(page.locator('text=Oat Milk')).toBeVisible();

  await page.click('button:has-text("Add Lot")');
  await page.fill('input[placeholder="Quantity"]', '2');
  await page.click('button:has-text("Save Lot")');
  await expect(page.locator('text=Stock lot added')).toBeVisible();

  // 4. Create Grocery List, Add Item, Mark Purchased
  await page.goto('/grocery-list');
  await page.fill('input[placeholder="New list name..."]', 'E2E Weekly');
  await page.click('button:has-text("Create List")');
  await page.selectOption('select', { label: 'Oat Milk (PIECE)' });
  await page.click('button:has-text("Add")');
  await expect(page.locator('text=Oat Milk')).toBeVisible();
  await page.click('button[aria-label="Mark purchased"]');
  await expect(page.locator('text=Purchased (1)')).toBeVisible();

  // 5. Consume Inventory & Receive Restock Suggestion
  await page.goto('/inventory');
  await page.click('button:has-text("Consume 1")');
  await page.click('button:has-text("Consume 1")');
  await expect(page.locator('text=Low Stock')).toBeVisible();

  await page.goto('/dashboard');
  await expect(page.locator('text=Smart Restock Suggestions')).toBeVisible();
  await expect(page.locator('text=Oat Milk')).toBeVisible();
});
