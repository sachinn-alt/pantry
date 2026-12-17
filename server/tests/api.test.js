import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { ImageAsset } from '../src/models/ImageAsset.js';
import { PantryItem } from '../src/models/PantryItem.js';
import { Recipe } from '../src/models/Recipe.js';
import { ingredientsMatch, normalizeIngredientName } from '../src/utils/pantryHelpers.js';

const app = createApp();

function daysFromNow(offsetDays) {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString();
}

describe('Pantry API & MongoDB Integration', () => {
  beforeAll(async () => {
    await connectDatabase(env.mongodbTestUri);
  });

  beforeEach(async () => {
    await Promise.all([PantryItem.deleteMany({}), Recipe.deleteMany({}), ImageAsset.deleteMany({})]);
  });

  afterAll(async () => {
    await Promise.all([PantryItem.deleteMany({}), Recipe.deleteMany({}), ImageAsset.deleteMany({})]);
    await disconnectDatabase();
  });

  it('normalizes meats, spices, and herb names accurately and exposes X-Response-Time on /api/health', async () => {
    expect(normalizeIngredientName('Bay Leaves')).toBe('bay leaf');
    expect(normalizeIngredientName('Curry Leaves')).toBe('curry leaf');
    expect(normalizeIngredientName('Green Chilies')).toBe('green chili');
    expect(
      ingredientsMatch(normalizeIngredientName('Ground Cumin'), normalizeIngredientName('Cumin Seeds'))
    ).toBe(true);
    expect(
      ingredientsMatch(normalizeIngredientName('Fresh Basil'), normalizeIngredientName('Dried Basil'))
    ).toBe(true);
    expect(
      ingredientsMatch(
        normalizeIngredientName('Boneless Chicken Thighs'),
        normalizeIngredientName('Chicken Thighs')
      )
    ).toBe(true);

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-response-time']).toMatch(/^\d+\.\d+ms$/);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database.status).toBe('connected');
    expect(res.body.data.database.dbName).toBe('pantry_test');
  });

  it('validates item payloads and computes $facet storage & category analytics', async () => {
    const badItem = await request(app).post('/api/items').send({
      name: 'X',
      quantity: -5,
    });
    expect(badItem.status).toBe(400);
    expect(badItem.body.error.code).toBe('VALIDATION_ERROR');

    const badId = await request(app).get('/api/items/invalid-id');
    expect(badId.status).toBe(400);
    expect(badId.body.error.code).toBe('VALIDATION_ERROR');

    await request(app).post('/api/items').send({
      name: 'Chicken Thighs',
      category: 'meat',
      storage: 'fridge',
      quantity: 500,
      unit: 'g',
      minQuantity: 200,
      expiryDate: daysFromNow(1),
    });

    await request(app).post('/api/items').send({
      name: 'Garam Masala',
      category: 'spices',
      storage: 'pantry',
      quantity: 12,
      unit: 'tsp',
      minQuantity: 3,
    });

    await request(app).post('/api/items').send({
      name: 'Fresh Cilantro',
      category: 'herbs',
      storage: 'fridge',
      quantity: 40,
      unit: 'g',
      minQuantity: 15,
      expiryDate: daysFromNow(-2),
    });

    const analyticsRes = await request(app).get('/api/items/analytics');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.totals.inStockCount).toBe(3);
    expect(analyticsRes.body.data.storageBreakdown).toEqual([
      { storage: 'fridge', count: 2 },
      { storage: 'pantry', count: 1 },
    ]);
  });

  it('scales recipe servings on cook, deducts converted units, and updates top-cooked analytics', async () => {
    await PantryItem.create([
      {
        name: 'Chicken Thighs',
        category: 'meat',
        storage: 'fridge',
        quantity: 1,
        unit: 'kg',
        minQuantity: 0.6,
        expiryDate: daysFromNow(2),
      },
      {
        name: 'Garam Masala',
        category: 'spices',
        storage: 'pantry',
        quantity: 3,
        unit: 'tbsp',
        minQuantity: 1,
      },
    ]);

    const indianRecipe = await request(app).post('/api/recipes').send({
      title: 'Spiced Masala Chicken',
      cuisine: 'Indian',
      prepMinutes: 25,
      servings: 2,
      ingredients: [
        { name: 'Boneless Chicken Thighs', quantity: 250, unit: 'g' },
        { name: 'Garam Masala', quantity: 1.5, unit: 'tsp' },
      ],
      instructions: ['Rub chicken with garam masala', 'Sear until cooked through'],
    });

    // Cook for 4 servings (2x scale factor => 500g chicken = 0.5kg left; 3tsp masala = 1tbsp => 2tbsp left)
    const cookRes = await request(app)
      .post(`/api/recipes/${indianRecipe.body.data._id}/cook`)
      .send({ servings: 4 });

    expect(cookRes.status).toBe(200);
    expect(cookRes.body.data.targetServings).toBe(4);
    expect(cookRes.body.data.scaleFactor).toBe(2);
    expect(cookRes.body.data.restockTriggered).toContain('Chicken Thighs');

    const itemsAfter = await request(app).get('/api/items');
    const chicken = itemsAfter.body.data.items.find((i) => i.name === 'Chicken Thighs');
    const masala = itemsAfter.body.data.items.find((i) => i.name === 'Garam Masala');
    expect(chicken.quantity).toBe(0.5);
    expect(chicken.onShoppingList).toBe(true);
    expect(masala.quantity).toBe(2);

    const analyticsRes = await request(app).get('/api/items/analytics');
    expect(analyticsRes.body.data.topCookedRecipes[0].title).toBe('Spiced Masala Chicken');
    expect(analyticsRes.body.data.topCookedRecipes[0].timesCooked).toBe(1);
  });

  it('supports adding missing recipe ingredients and MongoDB bulkWrite restock', async () => {
    const recipeRes = await request(app).post('/api/recipes').send({
      title: 'Thai Basil Shrimp Curry',
      cuisine: 'Thai',
      prepMinutes: 20,
      servings: 2,
      ingredients: [
        { name: 'Shrimp', quantity: 300, unit: 'g' },
        { name: 'Coconut Milk', quantity: 250, unit: 'ml' },
      ],
      instructions: ['Simmer shrimp in coconut milk'],
    });

    const shopRes = await request(app).post(
      `/api/recipes/${recipeRes.body.data._id}/shop-missing`
    );
    expect(shopRes.status).toBe(200);
    expect(shopRes.body.data.addedCount).toBe(2);

    const shoppingList = await request(app)
      .get('/api/items')
      .query({ shoppingOnly: 'true' });
    expect(shoppingList.body.data.items).toHaveLength(2);

    const bulkRes = await request(app)
      .post('/api/items/restock-bulk')
      .send({
        items: shoppingList.body.data.items.map((item) => ({
          id: item._id,
          addQuantity: 400,
        })),
      });

    expect(bulkRes.status).toBe(200);
    expect(bulkRes.body.data.restockedCount).toBe(2);
    expect(bulkRes.body.data.items.every((i) => i.quantity === 400 && !i.onShoppingList)).toBe(true);

    // Generate shopping list from low stock / expired stock and verify estimated total calculation
    await request(app).post('/api/items').send({
      name: 'Basmati Rice',
      category: 'grains',
      storage: 'pantry',
      quantity: 0.2,
      unit: 'kg',
      minQuantity: 0.5,
      plannedBuyQty: 2,
      estimatedUnitPrice: 140,
    });

    const genRes = await request(app)
      .post('/api/items/generate-shopping-list')
      .send({ mode: 'low_and_expired' });
    expect(genRes.status).toBe(200);
    expect(genRes.body.data.generatedNames).toContain('Basmati Rice');
    expect(genRes.body.data.estimatedTotal).toBe(280);

    const listWithTotal = await request(app).get('/api/items');
    expect(listWithTotal.body.data.summary.estimatedShoppingTotal).toBe(280);

    const missingIdBulk = await request(app)
      .post('/api/items/restock-bulk')
      .send({
        items: [{ id: '65f1a2b3c4d5e6f7a8b9c0d1', addQuantity: 100 }],
      });
    expect(missingIdBulk.status).toBe(404);
    expect(missingIdBulk.body.error.code).toBe('ITEM_NOT_FOUND');
  });

  it('normalizes malformed JSON and unknown routes cleanly', async () => {
    const badJson = await request(app)
      .post('/api/items')
      .set('Content-Type', 'application/json')
      .send('{oops');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error.code).toBe('INVALID_JSON');

    const notFound = await request(app).get('/api/unknown');
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('stores uploaded binary images in MongoDB and serves them via /api/images/:id', async () => {
    // Minimal 1x1 transparent PNG bytes
    const pngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    const badMime = await request(app).post('/api/images').send({
      filename: 'test.gif',
      contentType: 'image/gif',
      dataBase64: pngBase64,
    });
    expect(badMime.status).toBe(400);

    const uploadRes = await request(app)
      .post('/api/images')
      .send({
        filename: 'saffron.png',
        contentType: 'image/png',
        dataBase64: `data:image/png;base64,${pngBase64}`,
      });
    expect(uploadRes.status).toBe(201);
    const imageId = uploadRes.body.data._id;
    expect(uploadRes.body.data.imageUrl).toBe(`/api/images/${imageId}`);

    const itemRes = await request(app).post('/api/items').send({
      name: 'Kashmiri Saffron',
      category: 'spices',
      storage: 'pantry',
      quantity: 5,
      unit: 'g',
      imageId,
    });
    expect(itemRes.status).toBe(201);
    expect(itemRes.body.data.imageUrl).toBe(`/api/images/${imageId}`);

    const binaryRes = await request(app).get(`/api/images/${imageId}`);
    expect(binaryRes.status).toBe(200);
    expect(binaryRes.headers['content-type']).toMatch(/image\/png/);
    expect(binaryRes.headers['cache-control']).toContain('max-age=86400');
    expect(Buffer.isBuffer(binaryRes.body)).toBe(true);
    expect(binaryRes.body.length).toBeGreaterThan(20);
  });

  it('supports editing recipes via PATCH /api/recipes/:id and suggests pantry substitutions for missing ingredients', async () => {
    await PantryItem.create([
      {
        name: 'Dried Oregano',
        category: 'herbs',
        storage: 'pantry',
        quantity: 10,
        unit: 'tsp',
        minQuantity: 2,
      },
    ]);

    const created = await request(app).post('/api/recipes').send({
      title: 'Quick Basil Herb Pasta',
      cuisine: 'Italian',
      prepMinutes: 18,
      servings: 2,
      ingredients: [
        { name: 'Pasta', quantity: 200, unit: 'g' },
        { name: 'Fresh Basil', quantity: 15, unit: 'g' },
      ],
      instructions: ['Boil pasta and toss with basil'],
    });
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    // Fresh Basil is missing, but Dried Oregano is stocked -> culinary swap surfaced
    const listBefore = await request(app).get('/api/recipes');
    const scored = listBefore.body.data.find((r) => r._id === id);
    expect(scored.substitutableCount).toBe(1);
    const missingBasil = scored.missingIngredients.find((m) => m.name === 'Fresh Basil');
    expect(missingBasil.substitute?.pantryItemName).toBe('Dried Oregano');

    const updated = await request(app)
      .patch(`/api/recipes/${id}`)
      .send({
        title: 'Roasted Oregano Pasta',
        servings: 4,
        prepMinutes: 22,
        ingredients: [
          { name: 'Pasta', quantity: 400, unit: 'g' },
          { name: 'Dried Oregano', quantity: 2, unit: 'tsp' },
        ],
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe('Roasted Oregano Pasta');
    expect(updated.body.data.servings).toBe(4);
    expect(updated.body.data.matchedIngredients[0].name).toBe('Dried Oregano');

    const badPatch = await request(app).patch(`/api/recipes/${id}`).send({});
    expect(badPatch.status).toBe(400);
    expect(badPatch.body.error.code).toBe('VALIDATION_ERROR');
  });
});
