import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { PantryItem } from '../src/models/PantryItem.js';
import { Recipe } from '../src/models/Recipe.js';
import { normalizeIngredientName } from '../src/utils/pantryHelpers.js';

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
    await Promise.all([PantryItem.deleteMany({}), Recipe.deleteMany({})]);
  });

  afterAll(async () => {
    await Promise.all([PantryItem.deleteMany({}), Recipe.deleteMany({})]);
    await disconnectDatabase();
  });

  it('normalizes ingredient plurals and checks /api/health', async () => {
    expect(normalizeIngredientName('Fresh Tomatoes')).toBe('fresh tomato');
    expect(normalizeIngredientName('Tomatoes')).toBe('tomato');
    expect(normalizeIngredientName('Eggs')).toBe('egg');
    expect(normalizeIngredientName('Basmati Rice')).toBe('basmati rice');

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database.status).toBe('connected');
    expect(res.body.data.database.dbName).toBe('pantry_test');
  });

  it('validates item payloads and ObjectIds while classifying freshness accurately', async () => {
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
      name: 'Spinach',
      category: 'produce',
      storage: 'fridge',
      quantity: 200,
      unit: 'g',
      minQuantity: 50,
      expiryDate: daysFromNow(1),
    });

    await request(app).post('/api/items').send({
      name: 'Yogurt',
      category: 'dairy',
      storage: 'fridge',
      quantity: 1,
      unit: 'cup',
      minQuantity: 1,
      expiryDate: daysFromNow(-2),
    });

    const listRes = await request(app).get('/api/items');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.summary.totalInStock).toBe(2);
    expect(listRes.body.data.summary.expiringSoonCount).toBe(1);
    expect(listRes.body.data.summary.expiredCount).toBe(1);
    // Expired items sort ahead of expiring-soon items so users see waste risks immediately
    expect(listRes.body.data.items[0].name).toBe('Yogurt');
    expect(listRes.body.data.items[0].freshness).toBe('expired');
    expect(listRes.body.data.items[1].freshness).toBe('expiring_soon');
  });

  it('scores recipes excluding expired items and deducts converted units on cook', async () => {
    await PantryItem.create([
      {
        name: 'Basmati Rice',
        category: 'grains',
        storage: 'pantry',
        quantity: 1,
        unit: 'kg',
        minQuantity: 0.8,
      },
      {
        name: 'Tomatoes',
        category: 'produce',
        storage: 'fridge',
        quantity: 2,
        unit: 'pcs',
        minQuantity: 1,
        expiryDate: daysFromNow(2),
      },
      {
        name: 'Yogurt',
        category: 'dairy',
        storage: 'fridge',
        quantity: 2,
        unit: 'cup',
        expiryDate: daysFromNow(-1),
      },
    ]);

    const readyRecipe = await request(app).post('/api/recipes').send({
      title: 'Quick Tomato Rice',
      cuisine: 'Indian',
      prepMinutes: 20,
      servings: 2,
      ingredients: [
        { name: 'Basmati Rice', quantity: 250, unit: 'g' },
        { name: 'Tomato', quantity: 1, unit: 'pcs' },
      ],
      instructions: ['Saute chopped tomato', 'Simmer with rice until tender'],
    });

    const expiredRecipe = await request(app).post('/api/recipes').send({
      title: 'Yogurt Rice Bowl',
      cuisine: 'Home Style',
      prepMinutes: 10,
      servings: 1,
      ingredients: [
        { name: 'Basmati Rice', quantity: 200, unit: 'g' },
        { name: 'Yogurt', quantity: 1, unit: 'cup' },
      ],
      instructions: ['Mix cooked rice and yogurt'],
    });

    expect(readyRecipe.status).toBe(201);
    expect(expiredRecipe.status).toBe(201);

    const listRecipes = await request(app).get('/api/recipes');
    expect(listRecipes.status).toBe(200);
    expect(listRecipes.body.data[0].title).toBe('Quick Tomato Rice');
    expect(listRecipes.body.data[0].canCookNow).toBe(true);
    expect(listRecipes.body.data[0].expiringSoonMatches).toHaveLength(1);
    expect(listRecipes.body.data[1].title).toBe('Yogurt Rice Bowl');
    expect(listRecipes.body.data[1].canCookNow).toBe(false);

    const cookRes = await request(app).post(`/api/recipes/${readyRecipe.body.data._id}/cook`);
    expect(cookRes.status).toBe(200);
    expect(cookRes.body.data.recipe.timesCooked).toBe(1);
    // 250g deducted from 1kg => 0.75kg, which crosses minQuantity 0.8kg and auto-flags shopping list
    expect(cookRes.body.data.restockTriggered).toContain('Basmati Rice');

    const itemsAfter = await request(app).get('/api/items');
    const rice = itemsAfter.body.data.items.find((i) => i.name === 'Basmati Rice');
    const tomatoes = itemsAfter.body.data.items.find((i) => i.name === 'Tomatoes');
    expect(rice.quantity).toBe(0.75);
    expect(rice.onShoppingList).toBe(true);
    expect(tomatoes.quantity).toBe(1);
  });

  it('adds missing recipe ingredients directly onto the shopping list', async () => {
    const recipeRes = await request(app).post('/api/recipes').send({
      title: 'Garlic Pasta',
      cuisine: 'Italian',
      prepMinutes: 15,
      servings: 2,
      ingredients: [
        { name: 'Pasta', quantity: 200, unit: 'g' },
        { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      ],
      instructions: ['Boil pasta', 'Toss with olive oil'],
    });

    const shopRes = await request(app).post(
      `/api/recipes/${recipeRes.body.data._id}/shop-missing`
    );
    expect(shopRes.status).toBe(200);
    expect(shopRes.body.data.addedCount).toBe(2);

    const shoppingList = await request(app)
      .get('/api/items')
      .query({ shoppingOnly: 'true' });
    expect(shoppingList.status).toBe(200);
    expect(shoppingList.body.data.items).toHaveLength(2);
    expect(shoppingList.body.data.items.every((i) => i.onShoppingList)).toBe(true);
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
});
