import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { PantryItem } from '../models/PantryItem.js';
import { Recipe } from '../models/Recipe.js';

function daysFromNow(offsetDays) {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date;
}

async function runSeed() {
  const shouldReset = process.argv.includes('--reset');

  await connectDatabase(env.mongodbUri);

  try {
    if (shouldReset) {
      await Promise.all([PantryItem.deleteMany({}), Recipe.deleteMany({})]);
      console.log('Cleared existing pantry items and recipes.');
    } else {
      const [itemCount, recipeCount] = await Promise.all([
        PantryItem.countDocuments(),
        Recipe.countDocuments(),
      ]);
      if (itemCount > 0 || recipeCount > 0) {
        console.log(
          `Database already contains ${itemCount} item(s) and ${recipeCount} recipe(s). Pass --reset to re-seed.`
        );
        return;
      }
    }

    const items = [
      {
        name: 'Eggs',
        category: 'protein',
        storage: 'fridge',
        quantity: 6,
        unit: 'pcs',
        minQuantity: 2,
        expiryDate: daysFromNow(2),
        notes: 'Free-range carton',
      },
      {
        name: 'Spinach',
        category: 'produce',
        storage: 'fridge',
        quantity: 150,
        unit: 'g',
        minQuantity: 50,
        expiryDate: daysFromNow(1),
        notes: 'Use soon for omelette or fried rice',
      },
      {
        name: 'Tomatoes',
        category: 'produce',
        storage: 'fridge',
        quantity: 4,
        unit: 'pcs',
        minQuantity: 2,
        expiryDate: daysFromNow(3),
      },
      {
        name: 'Onions',
        category: 'produce',
        storage: 'pantry',
        quantity: 5,
        unit: 'pcs',
        minQuantity: 2,
        expiryDate: daysFromNow(14),
      },
      {
        name: 'Garlic',
        category: 'spices',
        storage: 'pantry',
        quantity: 6,
        unit: 'cloves',
        minQuantity: 2,
        expiryDate: daysFromNow(20),
      },
      {
        name: 'Basmati Rice',
        category: 'grains',
        storage: 'pantry',
        quantity: 1.5,
        unit: 'kg',
        minQuantity: 0.5,
        expiryDate: null,
      },
      {
        name: 'Pasta',
        category: 'grains',
        storage: 'pantry',
        quantity: 400,
        unit: 'g',
        minQuantity: 150,
        expiryDate: null,
      },
      {
        name: 'Milk',
        category: 'dairy',
        storage: 'fridge',
        quantity: 250,
        unit: 'ml',
        minQuantity: 300,
        expiryDate: daysFromNow(1),
        onShoppingList: true,
        notes: 'Running low for morning coffee',
      },
      {
        name: 'Yogurt',
        category: 'dairy',
        storage: 'fridge',
        quantity: 1,
        unit: 'cup',
        minQuantity: 1,
        expiryDate: daysFromNow(-1),
        notes: 'Check before using — past best-by date',
      },
      {
        name: 'Olive Oil',
        category: 'other',
        storage: 'pantry',
        quantity: 0,
        unit: 'ml',
        minQuantity: 100,
        expiryDate: null,
        onShoppingList: true,
        notes: 'Finished bottle last night',
      },
    ];

    const recipes = [
      {
        title: 'Spinach & Tomato Omelette',
        cuisine: 'Breakfast',
        prepMinutes: 12,
        servings: 1,
        ingredients: [
          { name: 'Eggs', quantity: 2, unit: 'pcs' },
          { name: 'Spinach', quantity: 80, unit: 'g' },
          { name: 'Tomato', quantity: 1, unit: 'pcs' },
          { name: 'Onion', quantity: 1, unit: 'pcs' },
        ],
        instructions: [
          'Finely chop onion, tomato, and fresh spinach leaves.',
          'Whisk eggs with a pinch of salt and pepper.',
          'Saute onion and spinach for 2 minutes, add tomato, then pour eggs and cook until set.',
        ],
      },
      {
        title: 'Quick Spinach Fried Rice',
        cuisine: 'Asian',
        prepMinutes: 18,
        servings: 2,
        ingredients: [
          { name: 'Basmati Rice', quantity: 250, unit: 'g' },
          { name: 'Eggs', quantity: 2, unit: 'pcs' },
          { name: 'Spinach', quantity: 60, unit: 'g' },
          { name: 'Garlic', quantity: 2, unit: 'cloves' },
          { name: 'Onion', quantity: 1, unit: 'pcs' },
        ],
        instructions: [
          'Saute minced garlic and chopped onion in a hot pan.',
          'Scramble eggs briefly, then toss in spinach until wilted.',
          'Fold in cooked rice and stir-fry on high heat for 3 minutes.',
        ],
      },
      {
        title: 'Garlic Tomato Pasta',
        cuisine: 'Italian',
        prepMinutes: 20,
        servings: 2,
        ingredients: [
          { name: 'Pasta', quantity: 200, unit: 'g' },
          { name: 'Tomatoes', quantity: 2, unit: 'pcs' },
          { name: 'Garlic', quantity: 2, unit: 'cloves' },
          { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
        ],
        instructions: [
          'Boil pasta in salted water until al dente.',
          'Warm olive oil with sliced garlic and diced tomatoes to make a quick sauce.',
          'Toss pasta in the sauce and serve warm.',
        ],
      },
      {
        title: 'Masala Tomato Rice',
        cuisine: 'Indian',
        prepMinutes: 25,
        servings: 2,
        ingredients: [
          { name: 'Basmati Rice', quantity: 300, unit: 'g' },
          { name: 'Tomatoes', quantity: 2, unit: 'pcs' },
          { name: 'Onions', quantity: 1, unit: 'pcs' },
          { name: 'Garlic', quantity: 2, unit: 'cloves' },
        ],
        instructions: [
          'Rinse rice and soak for 10 minutes.',
          'Saute onions, garlic, and chopped tomatoes until soft and aromatic.',
          'Add rice with 2x water, cover, and simmer until fluffy.',
        ],
      },
      {
        title: 'Banana Oat Smoothie',
        cuisine: 'Quick Drink',
        prepMinutes: 5,
        servings: 1,
        ingredients: [
          { name: 'Milk', quantity: 200, unit: 'ml' },
          { name: 'Bananas', quantity: 2, unit: 'pcs' },
          { name: 'Oats', quantity: 50, unit: 'g' },
        ],
        instructions: [
          'Add milk, sliced bananas, and oats to a blender.',
          'Blend on high for 45 seconds until smooth and creamy.',
        ],
      },
    ];

    await PantryItem.create(items);
    await Recipe.create(recipes);

    console.log(`Seeded ${items.length} pantry items and ${recipes.length} recipes into MongoDB.`);
  } finally {
    await disconnectDatabase();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
