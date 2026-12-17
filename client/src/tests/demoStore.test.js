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

  it('supports editing recipes and discovering in-stock ingredient substitutes in demo store', async () => {
    const pasta = await demoApi.createRecipe({
      title: 'Saffron Lemon Pasta',
      cuisine: 'Italian',
      prepMinutes: 20,
      servings: 2,
      ingredients: [
        { name: 'Pasta', quantity: 200, unit: 'g' },
        { name: 'Yogurt', quantity: 1, unit: 'cup' }, // Expired in seed -> suggests Coconut Milk once stocked
      ],
      instructions: ['Boil pasta', 'Stir in sauce'],
    });
    expect(pasta.title).toBe('Saffron Lemon Pasta');

    await demoApi.bulkRestock([{ id: 'demo-i29', addQuantity: 400 }]); // Restock Coconut Milk
    const refreshed = await demoApi.listRecipes({ cuisine: 'Italian' });
    const scoredPasta = refreshed.find((r) => r._id === pasta._id);
    const missingYogurt = scoredPasta.missingIngredients.find((m) => m.name === 'Yogurt');
    expect(missingYogurt.substitute?.pantryItemName).toBe('Coconut Milk');

    const edited = await demoApi.updateRecipe(pasta._id, {
      title: 'Coconut Lemon Herb Pasta',
      servings: 4,
    });
    expect(edited.title).toBe('Coconut Lemon Herb Pasta');
    expect(edited.servings).toBe(4);
  });
});
