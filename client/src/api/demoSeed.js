function daysFromNowIso(offsetDays) {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString();
}

const CATEGORY_FILES = {
  meat: 'cat-meat.webp',
  seafood: 'cat-seafood.webp',
  spices: 'cat-spices.webp',
  herbs: 'cat-herbs.webp',
  produce: 'cat-produce.webp',
  dairy: 'cat-dairy.webp',
  grains: 'cat-grains.webp',
  condiments: 'cat-condiments.webp',
  protein: 'cat-meat.webp',
  beverages: 'cat-dairy.webp',
  snacks: 'cat-grains.webp',
  other: 'cat-condiments.webp',
};

const CUISINE_FILES = {
  Indian: 'cuisine-indian.webp',
  Italian: 'cuisine-italian.webp',
  Mexican: 'cuisine-mexican.webp',
  'East Asian': 'cuisine-asian.webp',
  Thai: 'cuisine-asian.webp',
  Mediterranean: 'cuisine-mediterranean.webp',
  'Middle Eastern': 'cuisine-mediterranean.webp',
  French: 'cuisine-italian.webp',
  American: 'cuisine-mexican.webp',
  Fusion: 'cuisine-asian.webp',
};

export function resolveDemoCategoryImage(category) {
  const base = import.meta.env.BASE_URL || '/';
  const file = CATEGORY_FILES[category] || 'cat-produce.webp';
  return `${base}images/${file}`;
}

export function resolveDemoCuisineImage(cuisine) {
  const base = import.meta.env.BASE_URL || '/';
  const file = CUISINE_FILES[cuisine] || 'cuisine-indian.webp';
  return `${base}images/${file}`;
}

export function buildDemoSeedState() {
  const rawItems = [
    { _id: 'demo-i1', name: 'Chicken Thighs', category: 'meat', storage: 'fridge', quantity: 650, unit: 'g', minQuantity: 250, plannedBuyQty: 500, estimatedUnitPrice: 0.45, expiryDate: daysFromNowIso(2), onShoppingList: false, notes: 'Boneless skinless — use soon' },
    { _id: 'demo-i2', name: 'Minced Lamb', category: 'meat', storage: 'freezer', quantity: 500, unit: 'g', minQuantity: 200, plannedBuyQty: 500, estimatedUnitPrice: 0.85, expiryDate: daysFromNowIso(30), onShoppingList: false, notes: 'Great for kebabs or keema' },
    { _id: 'demo-i3', name: 'Shrimp', category: 'seafood', storage: 'freezer', quantity: 400, unit: 'g', minQuantity: 150, plannedBuyQty: 400, estimatedUnitPrice: 0.75, expiryDate: daysFromNowIso(25), onShoppingList: false, notes: 'Peeled & deveined' },
    { _id: 'demo-i4', name: 'Eggs', category: 'dairy', storage: 'fridge', quantity: 6, unit: 'pcs', minQuantity: 2, plannedBuyQty: 12, estimatedUnitPrice: 8, expiryDate: daysFromNowIso(3), onShoppingList: false, notes: '' },
    { _id: 'demo-i5', name: 'Turmeric Powder', category: 'spices', storage: 'pantry', quantity: 18, unit: 'tsp', minQuantity: 4, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i6', name: 'Cumin Seeds', category: 'spices', storage: 'pantry', quantity: 14, unit: 'tsp', minQuantity: 3, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i7', name: 'Garam Masala', category: 'spices', storage: 'pantry', quantity: 12, unit: 'tsp', minQuantity: 3, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i8', name: 'Smoked Paprika', category: 'spices', storage: 'pantry', quantity: 10, unit: 'tsp', minQuantity: 2, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i9', name: 'Red Chili Flakes', category: 'spices', storage: 'pantry', quantity: 8, unit: 'tsp', minQuantity: 2, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i10', name: 'Black Peppercorns', category: 'spices', storage: 'pantry', quantity: 15, unit: 'tsp', minQuantity: 3, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i11', name: 'Cinnamon Sticks', category: 'spices', storage: 'pantry', quantity: 6, unit: 'pcs', minQuantity: 2, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i12', name: 'Cardamom Pods', category: 'spices', storage: 'pantry', quantity: 12, unit: 'pcs', minQuantity: 4, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i13', name: 'Fresh Cilantro', category: 'herbs', storage: 'fridge', quantity: 60, unit: 'g', minQuantity: 20, expiryDate: daysFromNowIso(1), onShoppingList: false, notes: 'Wash and chop stems too' },
    { _id: 'demo-i14', name: 'Fresh Basil', category: 'herbs', storage: 'fridge', quantity: 45, unit: 'g', minQuantity: 15, expiryDate: daysFromNowIso(2), onShoppingList: false, notes: 'Thai or sweet Italian basil' },
    { _id: 'demo-i15', name: 'Curry Leaves', category: 'herbs', storage: 'fridge', quantity: 25, unit: 'pcs', minQuantity: 8, expiryDate: daysFromNowIso(3), onShoppingList: false, notes: '' },
    { _id: 'demo-i16', name: 'Dried Oregano', category: 'herbs', storage: 'pantry', quantity: 10, unit: 'tsp', minQuantity: 2, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i17', name: 'Dried Thyme', category: 'herbs', storage: 'pantry', quantity: 8, unit: 'tsp', minQuantity: 2, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i18', name: 'Bay Leaves', category: 'herbs', storage: 'pantry', quantity: 12, unit: 'pcs', minQuantity: 3, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i19', name: 'Tomatoes', category: 'produce', storage: 'fridge', quantity: 5, unit: 'pcs', minQuantity: 2, expiryDate: daysFromNowIso(2), onShoppingList: false, notes: '' },
    { _id: 'demo-i20', name: 'Onions', category: 'produce', storage: 'pantry', quantity: 6, unit: 'pcs', minQuantity: 2, expiryDate: daysFromNowIso(14), onShoppingList: false, notes: '' },
    { _id: 'demo-i21', name: 'Garlic', category: 'produce', storage: 'pantry', quantity: 10, unit: 'cloves', minQuantity: 3, expiryDate: daysFromNowIso(18), onShoppingList: false, notes: '' },
    { _id: 'demo-i22', name: 'Ginger', category: 'produce', storage: 'fridge', quantity: 80, unit: 'g', minQuantity: 25, expiryDate: daysFromNowIso(10), onShoppingList: false, notes: '' },
    { _id: 'demo-i23', name: 'Bell Peppers', category: 'produce', storage: 'fridge', quantity: 2, unit: 'pcs', minQuantity: 1, expiryDate: daysFromNowIso(4), onShoppingList: false, notes: '' },
    { _id: 'demo-i24', name: 'Lemon', category: 'produce', storage: 'fridge', quantity: 3, unit: 'pcs', minQuantity: 1, expiryDate: daysFromNowIso(7), onShoppingList: false, notes: '' },
    { _id: 'demo-i25', name: 'Basmati Rice', category: 'grains', storage: 'pantry', quantity: 1.5, unit: 'kg', minQuantity: 0.4, plannedBuyQty: 1, estimatedUnitPrice: 140, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i26', name: 'Pasta', category: 'grains', storage: 'pantry', quantity: 500, unit: 'g', minQuantity: 150, plannedBuyQty: 500, estimatedUnitPrice: 0.35, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i27', name: 'Olive Oil', category: 'condiments', storage: 'pantry', quantity: 250, unit: 'ml', minQuantity: 80, plannedBuyQty: 250, estimatedUnitPrice: 1.2, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i28', name: 'Soy Sauce', category: 'condiments', storage: 'pantry', quantity: 180, unit: 'ml', minQuantity: 50, plannedBuyQty: 200, estimatedUnitPrice: 0.45, expiryDate: null, onShoppingList: false, notes: '' },
    { _id: 'demo-i29', name: 'Coconut Milk', category: 'condiments', storage: 'pantry', quantity: 0, unit: 'ml', minQuantity: 200, plannedBuyQty: 400, estimatedUnitPrice: 0.35, expiryDate: null, onShoppingList: true, notes: 'Needed for Thai curry' },
    { _id: 'demo-i30', name: 'Yogurt', category: 'dairy', storage: 'fridge', quantity: 1, unit: 'cup', minQuantity: 1, plannedBuyQty: 2, estimatedUnitPrice: 35, expiryDate: daysFromNowIso(-1), onShoppingList: false, notes: 'Expired — discard before cooking' },
  ];

  const items = rawItems.map((item) => ({
    ...item,
    imageUrl: resolveDemoCategoryImage(item.category),
  }));

  const rawRecipes = [
    {
      _id: 'demo-r1',
      title: 'Spiced Chicken Curry with Curry Leaves',
      cuisine: 'Indian',
      prepMinutes: 30,
      servings: 3,
      timesCooked: 0,
      ingredients: [
        { name: 'Chicken Thighs', quantity: 400, unit: 'g' },
        { name: 'Tomatoes', quantity: 2, unit: 'pcs' },
        { name: 'Onions', quantity: 2, unit: 'pcs' },
        { name: 'Garlic', quantity: 4, unit: 'cloves' },
        { name: 'Ginger', quantity: 20, unit: 'g' },
        { name: 'Turmeric Powder', quantity: 1, unit: 'tsp' },
        { name: 'Garam Masala', quantity: 1.5, unit: 'tsp' },
        { name: 'Cumin Seeds', quantity: 1, unit: 'tsp' },
        { name: 'Curry Leaves', quantity: 6, unit: 'pcs' },
        { name: 'Fresh Cilantro', quantity: 15, unit: 'g' },
      ],
      instructions: [
        'Temper cumin seeds and curry leaves in warm oil for 30 seconds.',
        'Saute onions, ginger, and garlic until golden; add tomatoes and turmeric.',
        'Add chicken thighs, cover and simmer 18 minutes, then finish with garam masala and cilantro.',
      ],
    },
    {
      _id: 'demo-r2',
      title: 'Garlic Herb Basil Chicken Pasta',
      cuisine: 'Italian',
      prepMinutes: 25,
      servings: 2,
      timesCooked: 0,
      ingredients: [
        { name: 'Pasta', quantity: 220, unit: 'g' },
        { name: 'Chicken Thighs', quantity: 250, unit: 'g' },
        { name: 'Tomatoes', quantity: 2, unit: 'pcs' },
        { name: 'Garlic', quantity: 3, unit: 'cloves' },
        { name: 'Fresh Basil', quantity: 15, unit: 'g' },
        { name: 'Dried Oregano', quantity: 1, unit: 'tsp' },
        { name: 'Red Chili Flakes', quantity: 0.5, unit: 'tsp' },
        { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      ],
      instructions: [
        'Boil pasta until al dente while searing diced chicken seasoned with oregano.',
        'Saute sliced garlic, chili flakes, and tomatoes in olive oil.',
        'Toss pasta and chicken together and fold in torn fresh basil leaves.',
      ],
    },
    {
      _id: 'demo-r3',
      title: 'Smoky Cumin & Paprika Chicken Fajitas',
      cuisine: 'Mexican',
      prepMinutes: 22,
      servings: 2,
      timesCooked: 0,
      ingredients: [
        { name: 'Chicken Thighs', quantity: 300, unit: 'g' },
        { name: 'Bell Peppers', quantity: 2, unit: 'pcs' },
        { name: 'Onions', quantity: 1, unit: 'pcs' },
        { name: 'Cumin Seeds', quantity: 1, unit: 'tsp' },
        { name: 'Smoked Paprika', quantity: 1.5, unit: 'tsp' },
        { name: 'Dried Oregano', quantity: 0.5, unit: 'tsp' },
        { name: 'Lemon', quantity: 1, unit: 'pcs' },
        { name: 'Fresh Cilantro', quantity: 15, unit: 'g' },
      ],
      instructions: [
        'Toss sliced chicken with smoked paprika, cumin, oregano, and olive oil.',
        'Sear chicken and bell pepper strips over high heat until charred on edges.',
        'Finish with fresh lemon juice and chopped cilantro.',
      ],
    },
    {
      _id: 'demo-r4',
      title: 'Ginger Soy Garlic Shrimp Stir-Fry',
      cuisine: 'East Asian',
      prepMinutes: 15,
      servings: 2,
      timesCooked: 0,
      ingredients: [
        { name: 'Shrimp', quantity: 300, unit: 'g' },
        { name: 'Basmati Rice', quantity: 250, unit: 'g' },
        { name: 'Garlic', quantity: 3, unit: 'cloves' },
        { name: 'Ginger', quantity: 20, unit: 'g' },
        { name: 'Bell Peppers', quantity: 1, unit: 'pcs' },
        { name: 'Soy Sauce', quantity: 2, unit: 'tbsp' },
        { name: 'Red Chili Flakes', quantity: 0.5, unit: 'tsp' },
      ],
      instructions: [
        'Stir-fry minced garlic, ginger, and chili flakes in a hot wok for 30 seconds.',
        'Add shrimp and sliced bell peppers, sear 3 minutes until shrimp turns pink.',
        'Splash soy sauce, toss to glaze, and serve over steamed rice.',
      ],
    },
    {
      _id: 'demo-r5',
      title: 'Lemon Oregano Lamb & Herb Rice',
      cuisine: 'Mediterranean',
      prepMinutes: 28,
      servings: 3,
      timesCooked: 0,
      ingredients: [
        { name: 'Minced Lamb', quantity: 350, unit: 'g' },
        { name: 'Basmati Rice', quantity: 300, unit: 'g' },
        { name: 'Onions', quantity: 1, unit: 'pcs' },
        { name: 'Garlic', quantity: 3, unit: 'cloves' },
        { name: 'Dried Oregano', quantity: 1.5, unit: 'tsp' },
        { name: 'Dried Thyme', quantity: 1, unit: 'tsp' },
        { name: 'Bay Leaves', quantity: 2, unit: 'pcs' },
        { name: 'Lemon', quantity: 1, unit: 'pcs' },
        { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      ],
      instructions: [
        'Brown minced lamb with onions, garlic, oregano, thyme, and black pepper.',
        'Simmer basmati rice with bay leaves and olive oil until fluffy.',
        'Serve lamb over herb rice with fresh lemon zest and juice.',
      ],
    },
    {
      _id: 'demo-r6',
      title: 'Fragrant Lamb & Cinnamon Pilaf',
      cuisine: 'Middle Eastern',
      prepMinutes: 35,
      servings: 3,
      timesCooked: 0,
      ingredients: [
        { name: 'Minced Lamb', quantity: 300, unit: 'g' },
        { name: 'Basmati Rice', quantity: 300, unit: 'g' },
        { name: 'Onions', quantity: 1, unit: 'pcs' },
        { name: 'Cinnamon Sticks', quantity: 1, unit: 'pcs' },
        { name: 'Cardamom Pods', quantity: 3, unit: 'pcs' },
        { name: 'Cumin Seeds', quantity: 1, unit: 'tsp' },
        { name: 'Fresh Cilantro', quantity: 15, unit: 'g' },
      ],
      instructions: [
        'Bloom cinnamon stick, cardamom pods, and cumin seeds in warm oil.',
        'Cook onions and minced lamb until browned and aromatic.',
        'Fold in rinsed basmati rice and simmer covered; top with fresh cilantro.',
      ],
    },
    {
      _id: 'demo-r7',
      title: 'Thai Basil Chicken & Coconut Curry',
      cuisine: 'Thai',
      prepMinutes: 25,
      servings: 2,
      timesCooked: 0,
      ingredients: [
        { name: 'Chicken Thighs', quantity: 350, unit: 'g' },
        { name: 'Coconut Milk', quantity: 250, unit: 'ml' },
        { name: 'Fresh Basil', quantity: 20, unit: 'g' },
        { name: 'Garlic', quantity: 3, unit: 'cloves' },
        { name: 'Ginger', quantity: 15, unit: 'g' },
        { name: 'Red Chili Flakes', quantity: 1, unit: 'tsp' },
        { name: 'Soy Sauce', quantity: 1, unit: 'tbsp' },
      ],
      instructions: [
        'Saute garlic, ginger, and chili flakes, then sear diced chicken.',
        'Pour coconut milk and soy sauce and simmer until chicken is tender.',
        'Stir in fresh basil leaves right before serving.',
      ],
    },
    {
      _id: 'demo-r8',
      title: 'Pan-Seared Thyme & Garlic Skillet Chicken',
      cuisine: 'French',
      prepMinutes: 24,
      servings: 2,
      timesCooked: 0,
      ingredients: [
        { name: 'Chicken Thighs', quantity: 400, unit: 'g' },
        { name: 'Garlic', quantity: 4, unit: 'cloves' },
        { name: 'Dried Thyme', quantity: 1.5, unit: 'tsp' },
        { name: 'Bay Leaves', quantity: 1, unit: 'pcs' },
        { name: 'Black Peppercorns', quantity: 1, unit: 'tsp' },
        { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
        { name: 'Lemon', quantity: 1, unit: 'pcs' },
      ],
      instructions: [
        'Season chicken thighs with thyme, crushed black pepper, and salt.',
        'Pan-sear in olive oil with smashed garlic cloves and bay leaf.',
        'Deglaze pan with lemon juice and spoon pan juices over chicken.',
      ],
    },
    {
      _id: 'demo-r9',
      title: 'Smoked Paprika Shrimp & Egg Skillet',
      cuisine: 'American',
      prepMinutes: 16,
      servings: 2,
      timesCooked: 0,
      ingredients: [
        { name: 'Shrimp', quantity: 250, unit: 'g' },
        { name: 'Eggs', quantity: 2, unit: 'pcs' },
        { name: 'Smoked Paprika', quantity: 1, unit: 'tsp' },
        { name: 'Garlic', quantity: 2, unit: 'cloves' },
        { name: 'Tomatoes', quantity: 2, unit: 'pcs' },
        { name: 'Fresh Cilantro', quantity: 10, unit: 'g' },
      ],
      instructions: [
        'Saute diced tomatoes, garlic, and smoked paprika until thickened.',
        'Nestle shrimp into the skillet and crack eggs on top.',
        'Cover 4 minutes until eggs set and garnish with cilantro.',
      ],
    },
  ];

  const recipes = rawRecipes.map((recipe) => ({
    ...recipe,
    imageUrl: resolveDemoCuisineImage(recipe.cuisine),
  }));

  return { items, recipes, images: {} };
}
