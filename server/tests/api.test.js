import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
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
    await Promise.all([PantryItem.deleteMany({}), Recipe.deleteMany({})]);
  });

  afterAll(async () => {
    await Promise.all([PantryItem.deleteMany({}), Recipe.deleteMany({})]);
    await disconnectDatabase();
  });

  it('normalizes meats, spices, and herb names accurately and checks /api/health', async () => {
    expect(normalizeIngredientName('Bay Leaves')).toBe('bay leaf');
    expect(normalizeIngredientName('Curry Leaves')).toBe('curry leaf');
    expect(normalizeIngredientName('Green Chilies')).toBe('green chili');
    expect(ingredientsMatch(normalizeIngredientName('Ground Cumin'), normalizeIngredientName('Cumin Seeds'))).toBe(true);
    expect(ingredientsMatch(normalizeIngredientName('Fresh Basil'), normalizeIngredientName('Dried Basil'))).toBe(true);
    expect(ingredientsMatch(normalizeIngredientName('Boneless Chicken Thighs'), normalizeIngredientName('Chicken Thighs'))).toBe(true);

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database.status).toBe('connected');
    expect(res.body.data.database.dbName).toBe('pantry_test');
  });

  it('validates item payloads, supports meat/spices/herbs categories, and tracks breakdown', async () => {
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

    const listRes = await request(app).get('/api/items');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.summary.totalInStock).toBe(3);
    expect(listRes.body.data.summary.expiringSoonCount).toBe(1);
    expect(listRes.body.data.summary.expiredCount).toBe(1);
    expect(listRes.body.data.summary.categoryBreakdown).toEqual({
      meat: 1,
      spices: 1,
      herbs: 1,
    });
    expect(listRes.body.data.items[0].name).toBe('Fresh Cilantro');
    expect(listRes.body.data.items[0].freshness).toBe('expired');
    expect(listRes.body.data.items[1].freshness).toBe('expiring_soon');
  });

  it('filters multi-cuisine recipes and deducts converted meat and spice quantities on cook', async () => {
    await PantryItem.create([
      {
        name: 'Chicken Thighs',
        category: 'meat',
        storage: 'fridge',
        quantity: 1,
        unit: 'kg',
        minQuantity: 0.8,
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
      {
        name: 'Yogurt',
        category: 'dairy',
        storage: 'fridge',
        quantity: 2,
        unit: 'cup',
        expiryDate: daysFromNow(-1),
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

    const italianRecipe = await request(app).post('/api/recipes').send({
      title: 'Creamy Yogurt Herb Chicken',
      cuisine: 'Italian',
      prepMinutes: 20,
      servings: 2,
      ingredients: [
        { name: 'Chicken Thighs', quantity: 250, unit: 'g' },
        { name: 'Yogurt', quantity: 1, unit: 'cup' },
      ],
      instructions: ['Marinate chicken in expired yogurt'],
    });

    expect(indianRecipe.status).toBe(201);
    expect(italianRecipe.status).toBe(201);

    const indianFiltered = await request(app).get('/api/recipes').query({ cuisine: 'Indian' });
    expect(indianFiltered.status).toBe(200);
    expect(indianFiltered.body.data).toHaveLength(1);
    expect(indianFiltered.body.data[0].canCookNow).toBe(true);
    expect(indianFiltered.body.data[0].expiringSoonMatches).toHaveLength(1);

    const cookRes = await request(app).post(`/api/recipes/${indianRecipe.body.data._id}/cook`);
    expect(cookRes.status).toBe(200);
    expect(cookRes.body.data.recipe.timesCooked).toBe(1);
    // 250g deducted from 1kg => 0.75kg (<= 0.8kg triggers restock flag); 1.5tsp = 0.5tbsp => 2.5tbsp left
    expect(cookRes.body.data.restockTriggered).toContain('Chicken Thighs');

    const itemsAfter = await request(app).get('/api/items');
    const chicken = itemsAfter.body.data.items.find((i) => i.name === 'Chicken Thighs');
    const masala = itemsAfter.body.data.items.find((i) => i.name === 'Garam Masala');
    expect(chicken.quantity).toBe(0.75);
    expect(chicken.onShoppingList).toBe(true);
    expect(masala.quantity).toBe(2.5);
  });

  it('adds missing recipe ingredients directly onto the shopping list', async () => {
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
