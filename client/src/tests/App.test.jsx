import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.jsx';
import { api } from '../api/http.js';

const MOCK_ITEMS = [
  {
    _id: 'item1',
    name: 'Chicken Thighs',
    category: 'meat',
    storage: 'fridge',
    quantity: 500,
    unit: 'g',
    minQuantity: 200,
    plannedBuyQty: 500,
    estimatedUnitPrice: 0.45,
    freshness: 'expiring_soon',
    daysRemaining: 1,
    isLowStock: false,
    onShoppingList: false,
    imageUrl: '/images/cat-meat.webp',
    notes: 'Boneless skinless',
  },
  {
    _id: 'item2',
    name: 'Coconut Milk',
    category: 'condiments',
    storage: 'pantry',
    quantity: 0,
    unit: 'ml',
    minQuantity: 200,
    plannedBuyQty: 400,
    estimatedUnitPrice: 0.35,
    freshness: 'out',
    daysRemaining: null,
    isLowStock: true,
    onShoppingList: true,
    imageUrl: '/images/cat-condiments.webp',
    notes: 'Needed for Thai curry',
  },
];

const MOCK_RECIPES = [
  {
    _id: 'rec1',
    title: 'Thai Basil Chicken Curry',
    cuisine: 'Thai',
    prepMinutes: 25,
    servings: 2,
    timesCooked: 0,
    imageUrl: '/images/cuisine-asian.webp',
    matchPercent: 50,
    canCookNow: false,
    matchedIngredients: [
      {
        name: 'Chicken Thighs',
        quantity: 350,
        unit: 'g',
        pantryFreshness: 'expiring_soon',
        daysRemaining: 1,
      },
    ],
    missingIngredients: [
      {
        name: 'Coconut Milk',
        quantity: 250,
        unit: 'ml',
        substitute: {
          pantryItemId: 'sub1',
          pantryItemName: 'Greek Yogurt',
          quantity: 2,
          unit: 'cup',
        },
      },
    ],
    expiringSoonMatches: [
      {
        name: 'Chicken Thighs',
        quantity: 350,
        unit: 'g',
        pantryFreshness: 'expiring_soon',
        daysRemaining: 1,
      },
    ],
    instructions: ['Sear chicken', 'Simmer with coconut milk and fresh basil'],
  },
];

describe('Pantry React UI Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.dataset.theme = 'light';
    vi.spyOn(api, 'getHealth').mockResolvedValue({
      service: 'pantry-api',
      database: { status: 'connected', readyState: 1 },
    });
    vi.spyOn(api, 'getAnalytics').mockResolvedValue({
      storageBreakdown: [
        { storage: 'fridge', count: 1 },
        { storage: 'pantry', count: 1 },
      ],
      categoryBreakdown: [{ category: 'meat', count: 1 }],
      totals: { totalDocuments: 2, inStockCount: 1, outOfStockCount: 1, shoppingListCount: 1 },
      topCookedRecipes: [],
    });
    vi.spyOn(api, 'listItems').mockResolvedValue({
      items: MOCK_ITEMS,
      summary: {
        totalInStock: 1,
        expiringSoonCount: 1,
        expiredCount: 0,
        lowStockCount: 1,
        shoppingListCount: 1,
        estimatedShoppingTotal: 140,
        categoryBreakdown: { meat: 1 },
      },
    });
    vi.spyOn(api, 'listRecipes').mockResolvedValue(MOCK_RECIPES);
  });

  it('renders analytics, supports dark theme toggle, and switches Grid to Table view', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('MongoDB: connected')).toBeInTheDocument();
    expect(await screen.findByText(/Storage Distribution \(MongoDB \$facet\)/i)).toBeInTheDocument();
    expect(await screen.findByText('Chicken Thighs')).toBeInTheDocument();
    expect(screen.getByAltText('Chicken Thighs')).toHaveAttribute('src', '/images/cat-meat.webp');

    await user.click(screen.getByRole('button', { name: /Switch to dark theme/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Table' }));
    const table = await screen.findByRole('table');
    expect(within(table).getByText('Chicken Thighs')).toBeInTheDocument();
  });

  it('validates add item modal client-side and submits valid spice/meat item', async () => {
    const user = userEvent.setup();
    const createSpy = vi.spyOn(api, 'createItem').mockResolvedValue({
      _id: 'item3',
      name: 'Garam Masala',
      category: 'spices',
      storage: 'pantry',
      quantity: 12,
      unit: 'tsp',
      minQuantity: 3,
      plannedBuyQty: 1,
      estimatedUnitPrice: 0,
      freshness: 'no_expiry',
      daysRemaining: null,
      isLowStock: false,
      onShoppingList: false,
    });

    render(<App />);
    await screen.findByText('Chicken Thighs');

    await user.click(screen.getByRole('button', { name: /Add Item/i }));
    const dialog = screen.getByRole('dialog');
    const modal = within(dialog);

    await user.click(modal.getByRole('button', { name: /Add to Pantry/i }));
    expect(await modal.findByRole('alert')).toHaveTextContent(
      'Item name must be at least 2 characters.'
    );
    expect(createSpy).not.toHaveBeenCalled();

    await user.type(modal.getByLabelText('Item Name'), 'Garam Masala');
    await user.selectOptions(modal.getByLabelText('Category'), 'spices');
    await user.clear(modal.getByLabelText('Quantity'));
    await user.type(modal.getByLabelText('Quantity'), '12');
    await user.selectOptions(modal.getByLabelText('Unit'), 'tsp');
    await user.click(modal.getByRole('button', { name: /Add to Pantry/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Garam Masala',
          category: 'spices',
          quantity: 12,
          unit: 'tsp',
        })
      );
    });
  });

  it('scales recipe servings live and operates buy-list & estimated cost generator', async () => {
    const user = userEvent.setup();
    const cookSpy = vi.spyOn(api, 'cookRecipe').mockResolvedValue({
      recipe: { ...MOCK_RECIPES[0], timesCooked: 1 },
      targetServings: 3,
      scaleFactor: 1.5,
      deducted: [
        {
          itemId: 'item1',
          name: 'Chicken Thighs',
          deductedAmount: 525,
          remainingQuantity: 0,
          unit: 'g',
        },
      ],
      skipped: [],
      restockTriggered: ['Chicken Thighs'],
    });
    const genSpy = vi.spyOn(api, 'generateShoppingList').mockResolvedValue({
      mode: 'low_and_expired',
      generatedCount: 1,
      generatedNames: ['Coconut Milk'],
      estimatedTotal: 140,
      items: [MOCK_ITEMS[1]],
    });
    const updateSpy = vi.spyOn(api, 'updateItem').mockResolvedValue({
      ...MOCK_ITEMS[1],
      quantity: 400,
      onShoppingList: false,
    });

    render(<App />);
    await screen.findByText('Chicken Thighs');

    await user.click(screen.getByRole('button', { name: /Cook Now/i }));
    expect(await screen.findByText('Thai Basil Chicken Curry')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Increase servings for Thai Basil Chicken Curry/i })
    );
    expect(screen.getByText('3 serv')).toBeInTheDocument();
    expect(screen.getByText('Chicken Thighs (525 g)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Cook & Deduct Stock/i }));
    await waitFor(() => {
      expect(cookSpy).toHaveBeenCalledWith('rec1', 3);
    });

    await user.click(screen.getByRole('button', { name: /Shopping List \(1\)/i }));
    expect(
      await screen.findByText(/Buy-List & Estimated Cost Generator \(1\)/i)
    ).toBeInTheDocument();

    // 400 ml * 0.35 = 140.00
    expect(screen.getByLabelText('Line total for Coconut Milk')).toHaveTextContent('₹140.00');

    await user.click(screen.getByRole('button', { name: /Auto-Fill Low & Expired Stock/i }));
    await waitFor(() => {
      expect(genSpy).toHaveBeenCalledWith({ mode: 'low_and_expired' });
    });

    await user.click(screen.getByRole('button', { name: /Mark Bought/i }));
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'item2',
        expect.objectContaining({
          quantity: 400,
          onShoppingList: false,
          plannedBuyQty: 400,
          estimatedUnitPrice: 0.35,
        })
      );
    });
  });

  it('displays culinary swap suggestions and edits an existing recipe cleanly', async () => {
    const user = userEvent.setup();
    const editSpy = vi.spyOn(api, 'updateRecipe').mockResolvedValue({
      ...MOCK_RECIPES[0],
      title: 'Slow-Simmered Thai Basil Curry',
      servings: 4,
    });

    render(<App />);
    await screen.findByText('Chicken Thighs');

    await user.click(screen.getByRole('button', { name: /Cook Now/i }));
    expect(await screen.findByText(/Swap w\/ Greek Yogurt/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Edit recipe Thai Basil Chicken Curry/i }));
    const dialog = screen.getByRole('dialog');
    const modal = within(dialog);
    const titleInput = modal.getByLabelText('Recipe Title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Slow-Simmered Thai Basil Curry');
    await user.click(modal.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(editSpy).toHaveBeenCalledWith(
        'rec1',
        expect.objectContaining({
          title: 'Slow-Simmered Thai Basil Curry',
        })
      );
    });
  });
});
