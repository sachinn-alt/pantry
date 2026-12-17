import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.jsx';
import { api } from '../api/http.js';

const MOCK_ITEMS = [
  {
    _id: 'item1',
    name: 'Spinach',
    category: 'produce',
    storage: 'fridge',
    quantity: 150,
    unit: 'g',
    minQuantity: 50,
    freshness: 'expiring_soon',
    daysRemaining: 1,
    isLowStock: false,
    onShoppingList: false,
    notes: 'Use soon',
  },
  {
    _id: 'item2',
    name: 'Olive Oil',
    category: 'other',
    storage: 'pantry',
    quantity: 0,
    unit: 'ml',
    minQuantity: 100,
    freshness: 'out',
    daysRemaining: null,
    isLowStock: true,
    onShoppingList: true,
    notes: 'Needed for pasta',
  },
];

const MOCK_RECIPES = [
  {
    _id: 'rec1',
    title: 'Spinach Garlic Stir-Fry',
    cuisine: 'Home Style',
    prepMinutes: 10,
    servings: 2,
    timesCooked: 0,
    matchPercent: 50,
    canCookNow: false,
    matchedIngredients: [
      {
        name: 'Spinach',
        quantity: 100,
        unit: 'g',
        pantryFreshness: 'expiring_soon',
        daysRemaining: 1,
      },
    ],
    missingIngredients: [{ name: 'Olive Oil', quantity: 2, unit: 'tbsp' }],
    expiringSoonMatches: [
      {
        name: 'Spinach',
        quantity: 100,
        unit: 'g',
        pantryFreshness: 'expiring_soon',
        daysRemaining: 1,
      },
    ],
    instructions: ['Heat oil in pan', 'Wilt spinach quickly'],
  },
];

describe('Pantry React UI Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(api, 'getHealth').mockResolvedValue({
      service: 'pantry-api',
      database: { status: 'connected', readyState: 1 },
    });
    vi.spyOn(api, 'listItems').mockResolvedValue({
      items: MOCK_ITEMS,
      summary: {
        totalInStock: 1,
        expiringSoonCount: 1,
        expiredCount: 0,
        lowStockCount: 1,
        shoppingListCount: 1,
      },
    });
    vi.spyOn(api, 'listRecipes').mockResolvedValue(MOCK_RECIPES);
  });

  it('renders pantry summary, expiry badges, and stock items', async () => {
    render(<App />);

    expect(await screen.findByText('MongoDB: connected')).toBeInTheDocument();
    expect(await screen.findByText('Spinach')).toBeInTheDocument();
    expect(screen.getByText('Expires in 1d')).toBeInTheDocument();
    expect(screen.getByText('150 g')).toBeInTheDocument();
  });

  it('validates add item modal client-side and submits valid payload', async () => {
    const user = userEvent.setup();
    const createSpy = vi.spyOn(api, 'createItem').mockResolvedValue({
      _id: 'item3',
      name: 'Eggs',
      category: 'protein',
      storage: 'fridge',
      quantity: 6,
      unit: 'pcs',
      minQuantity: 2,
      freshness: 'fresh',
      daysRemaining: 5,
      isLowStock: false,
      onShoppingList: false,
    });

    render(<App />);
    await screen.findByText('Spinach');

    await user.click(screen.getByRole('button', { name: /Add Item/i }));
    const dialog = screen.getByRole('dialog');
    const modal = within(dialog);

    await user.click(modal.getByRole('button', { name: /Add to Pantry/i }));
    expect(await modal.findByRole('alert')).toHaveTextContent(
      'Item name must be at least 2 characters.'
    );
    expect(createSpy).not.toHaveBeenCalled();

    await user.type(modal.getByLabelText('Item Name'), 'Eggs');
    await user.clear(modal.getByLabelText('Quantity'));
    await user.type(modal.getByLabelText('Quantity'), '6');
    await user.click(modal.getByRole('button', { name: /Add to Pantry/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Eggs',
          quantity: 6,
        })
      );
    });
  });

  it('supports meal matching actions and restocking from the shopping list', async () => {
    const user = userEvent.setup();
    const shopSpy = vi.spyOn(api, 'shopMissingIngredients').mockResolvedValue({
      recipeTitle: 'Spinach Garlic Stir-Fry',
      addedCount: 1,
      items: ['Olive Oil'],
    });
    const updateSpy = vi.spyOn(api, 'updateItem').mockResolvedValue({
      ...MOCK_ITEMS[1],
      quantity: 500,
      onShoppingList: false,
    });

    render(<App />);
    await screen.findByText('Spinach');

    await user.click(screen.getByRole('button', { name: /Cook Now/i }));
    expect(await screen.findByText('Spinach Garlic Stir-Fry')).toBeInTheDocument();
    expect(screen.getByText('Uses 1 expiring soon')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add Missing \(1\)/i }));
    await waitFor(() => {
      expect(shopSpy).toHaveBeenCalledWith('rec1');
    });

    await user.click(screen.getByRole('button', { name: /Shopping List \(1\)/i }));
    expect(await screen.findByText('Restock Shopping List (1)')).toBeInTheDocument();

    const qtyInput = screen.getByLabelText('Bought qty:');
    await user.clear(qtyInput);
    await user.type(qtyInput, '500');
    await user.click(screen.getByRole('button', { name: /Mark Bought/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('item2', {
        quantity: 500,
        onShoppingList: false,
      });
    });
  });
});
