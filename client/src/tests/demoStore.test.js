import { beforeEach, describe, expect, it } from 'vitest';
import { demoApi, resetDemoState } from '../api/demoStore.js';

describe('Static Demo Store (GitHub Pages Mode)', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemoState();
  });

  it('seeds multi-cuisine items/recipes and scales deductions on cook', async () => {
    const initial = await demoApi.listItems();
    expect(initial.items).toHaveLength(30);
    expect(initial.items.every((item) => Boolean(item.imageUrl))).toBe(true);
    expect(initial.summary.categoryBreakdown.spices).toBe(8);

    const uploaded = await demoApi.uploadImage({
      filename: 'herb.png',
      contentType: 'image/png',
      dataBase64: 'data:image/png;base64,AAAA',
    });
    expect(uploaded.imageUrl).toBe('data:image/png;base64,AAAA');

    const indian = await demoApi.listRecipes({ cuisine: 'Indian' });
    expect(indian).toHaveLength(1);
    expect(indian[0].canCookNow).toBe(true);

    // Default servings is 3; cook for 6 servings (2x)
    const receipt = await demoApi.cookRecipe(indian[0]._id, 6);
    expect(receipt.scaleFactor).toBe(2);
    expect(receipt.deducted.length).toBeGreaterThan(0);

    const after = await demoApi.listItems();
    const chicken = after.items.find((i) => i.name === 'Chicken Thighs');
    // Started at 650g, deducted 800g -> clamped at 0g and added to shopping list
    expect(chicken.quantity).toBe(0);
    expect(chicken.onShoppingList).toBe(true);
  });

  it('supports bulk restock and analytics computation in browser storage', async () => {
    const list = await demoApi.listItems();
    const coconut = list.items.find((i) => i.name === 'Coconut Milk');
    const restock = await demoApi.bulkRestock([{ id: coconut._id, addQuantity: 400 }]);
    expect(restock.restockedCount).toBe(1);
    expect(restock.items[0].quantity).toBe(400);

    const analytics = await demoApi.getAnalytics();
    expect(analytics.totals.inStockCount).toBeGreaterThan(0);
    expect(analytics.storageBreakdown.length).toBeGreaterThan(0);

    const generated = await demoApi.generateShoppingList({ mode: 'low_and_expired' });
    expect(generated.generatedCount).toBeGreaterThan(0);
    expect(generated.estimatedTotal).toBeGreaterThan(0);
  });
});
