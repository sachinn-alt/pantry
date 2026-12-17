import { useCallback, useEffect, useState } from 'react';
import { Leaf, Plus, ShoppingCart, UtensilsCrossed } from 'lucide-react';
import { api } from './api/http.js';
import { ItemFilters } from './components/ItemFilters.jsx';
import { ItemFormModal } from './components/ItemFormModal.jsx';
import { MealMatcher } from './components/MealMatcher.jsx';
import { PantryList } from './components/PantryList.jsx';
import { RecipeFormModal } from './components/RecipeFormModal.jsx';
import { ShoppingListView } from './components/ShoppingListView.jsx';
import { SummaryBar } from './components/SummaryBar.jsx';
import { formatApiError } from './utils/formatters.js';

const DEFAULT_FILTERS = {
  q: '',
  category: '',
  storage: '',
  freshness: '',
};

export function App() {
  const [activeTab, setActiveTab] = useState('inventory');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [items, setItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadingItems, setLoadingItems] = useState(true);

  const [recipes, setRecipes] = useState([]);
  const [loadingRecipes, setLoadingRecipes] = useState(true);
  const [readyOnly, setReadyOnly] = useState(false);
  const [selectedCuisine, setSelectedCuisine] = useState('');
  const [recipeQuery, setRecipeQuery] = useState('');

  const [health, setHealth] = useState(null);
  const [banner, setBanner] = useState(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);

  const loadHealth = useCallback(async () => {
    try {
      const data = await api.getHealth();
      setHealth(data);
    } catch {
      setHealth({ database: { status: 'disconnected' } });
    }
  }, []);

  const loadItems = useCallback(async (activeFilters) => {
    setLoadingItems(true);
    try {
      const hasFilter = Boolean(
        activeFilters.q ||
          activeFilters.category ||
          activeFilters.storage ||
          activeFilters.freshness
      );
      const [filteredData, unfilteredData] = await Promise.all([
        api.listItems(activeFilters),
        hasFilter ? api.listItems({}) : Promise.resolve(null),
      ]);
      setItems(filteredData.items);
      setSummary(filteredData.summary);
      setAllItems(unfilteredData ? unfilteredData.items : filteredData.items);
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    } finally {
      setLoadingItems(false);
    }
  }, []);

  const loadRecipes = useCallback(async (q, cuisine, onlyReady) => {
    setLoadingRecipes(true);
    try {
      const data = await api.listRecipes({
        ...(q ? { q } : {}),
        ...(cuisine ? { cuisine } : {}),
        ...(onlyReady ? { readyOnly: 'true' } : {}),
      });
      setRecipes(data);
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    } finally {
      setLoadingRecipes(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadItems(filters);
    }, 150);
    return () => clearTimeout(timer);
  }, [filters, loadItems]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRecipes(recipeQuery, selectedCuisine, readyOnly);
    }, 150);
    return () => clearTimeout(timer);
  }, [recipeQuery, selectedCuisine, readyOnly, loadRecipes]);

  async function refreshAll() {
    await Promise.all([loadItems(filters), loadRecipes(recipeQuery, selectedCuisine, readyOnly)]);
  }

  async function handleSaveItem(payload, itemId) {
    if (itemId) {
      const updated = await api.updateItem(itemId, payload);
      setBanner({ type: 'success', text: `Updated "${updated.name}".` });
    } else {
      const created = await api.createItem(payload);
      setBanner({ type: 'success', text: `Added "${created.name}" to Pantry.` });
    }
    await refreshAll();
  }

  async function handleAdjustQuantity(item, nextQuantity) {
    try {
      await api.updateItem(item._id, {
        quantity: nextQuantity,
        ...(nextQuantity <= item.minQuantity ? { onShoppingList: true } : {}),
      });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleToggleShopping(item) {
    try {
      await api.updateItem(item._id, { onShoppingList: !item.onShoppingList });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleDeleteItem(id) {
    try {
      await api.deleteItem(id);
      setBanner({ type: 'success', text: 'Item removed from Pantry.' });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleRestockItem(item, nextQuantity) {
    try {
      await api.updateItem(item._id, {
        quantity: nextQuantity,
        onShoppingList: false,
      });
      setBanner({
        type: 'success',
        text: `Restocked "${item.name}" to ${nextQuantity} ${item.unit}.`,
      });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleRemoveFromShoppingList(item) {
    try {
      await api.updateItem(item._id, { onShoppingList: false });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleCookRecipe(recipeId) {
    try {
      const result = await api.cookRecipe(recipeId);
      const restockNote =
        result.restockTriggered.length > 0
          ? ` Added low-stock items to Shopping List: ${result.restockTriggered.join(', ')}.`
          : '';
      setBanner({
        type: 'success',
        text: `Cooked "${result.recipe.title}" and deducted ${result.deducted.length} pantry item(s).${restockNote}`,
      });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleShopMissing(recipeId) {
    try {
      const result = await api.shopMissingIngredients(recipeId);
      setBanner({
        type: 'success',
        text: `Added ${result.addedCount} missing ingredient(s) from "${result.recipeTitle}" to Shopping List.`,
      });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleCreateRecipe(payload) {
    const created = await api.createRecipe(payload);
    setBanner({ type: 'success', text: `Saved recipe "${created.title}".` });
    await loadRecipes(recipeQuery, selectedCuisine, readyOnly);
  }

  async function handleDeleteRecipe(id) {
    try {
      await api.deleteRecipe(id);
      setBanner({ type: 'success', text: 'Recipe deleted.' });
      await loadRecipes(recipeQuery, selectedCuisine, readyOnly);
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  const dbConnected = health?.database?.status === 'connected';
  const readyCount = recipes.filter((r) => r.canCookNow).length;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <Leaf size={20} />
            </div>
            <div>
              <h1>Pantry</h1>
              <p>Kitchen Inventory, Expiry Alerts &amp; Zero-Waste Meals</p>
            </div>
          </div>

          <div className="topbar-actions">
            <nav className="nav-tabs" aria-label="Main sections">
              <button
                type="button"
                className={`nav-tab ${activeTab === 'inventory' ? 'active' : ''}`}
                onClick={() => setActiveTab('inventory')}
              >
                Inventory
              </button>
              <button
                type="button"
                className={`nav-tab ${activeTab === 'meals' ? 'active' : ''}`}
                onClick={() => setActiveTab('meals')}
              >
                <UtensilsCrossed size={14} />
                Cook Now ({readyCount})
              </button>
              <button
                type="button"
                className={`nav-tab ${activeTab === 'shopping' ? 'active' : ''}`}
                onClick={() => setActiveTab('shopping')}
              >
                <ShoppingCart size={14} />
                Shopping List ({summary?.shoppingListCount ?? 0})
              </button>
            </nav>

            <span className={`health-pill ${dbConnected ? 'ok' : 'error'}`}>
              MongoDB: {health?.database?.status ?? 'checking...'}
            </span>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingItem(null);
                setItemModalOpen(true);
              }}
            >
              <Plus size={15} />
              Add Item
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <SummaryBar summary={summary} />

        {banner ? (
          <div
            className={`banner ${banner.type === 'error' ? 'banner-error' : 'banner-success'}`}
            role={banner.type === 'error' ? 'alert' : 'status'}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setBanner(null)}
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {activeTab === 'inventory' ? (
          <>
            <ItemFilters
              filters={filters}
              summary={summary}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
            />
            <PantryList
              items={items}
              loading={loadingItems}
              onAdjustQuantity={handleAdjustQuantity}
              onToggleShopping={handleToggleShopping}
              onEditItem={(item) => {
                setEditingItem(item);
                setItemModalOpen(true);
              }}
              onDeleteItem={handleDeleteItem}
            />
          </>
        ) : null}

        {activeTab === 'meals' ? (
          <MealMatcher
            recipes={recipes}
            loading={loadingRecipes}
            readyOnly={readyOnly}
            selectedCuisine={selectedCuisine}
            searchQuery={recipeQuery}
            onReadyOnlyChange={setReadyOnly}
            onCuisineChange={setSelectedCuisine}
            onSearchChange={setRecipeQuery}
            onOpenNewRecipe={() => setRecipeModalOpen(true)}
            onCookRecipe={handleCookRecipe}
            onShopMissing={handleShopMissing}
            onDeleteRecipe={handleDeleteRecipe}
          />
        ) : null}

        {activeTab === 'shopping' ? (
          <ShoppingListView
            items={allItems}
            onRestockItem={handleRestockItem}
            onAddQuickItem={(payload) => handleSaveItem(payload, null)}
            onRemoveFromList={handleRemoveFromShoppingList}
          />
        ) : null}
      </main>

      <ItemFormModal
        isOpen={itemModalOpen}
        initialItem={editingItem}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
      />

      <RecipeFormModal
        isOpen={recipeModalOpen}
        onClose={() => setRecipeModalOpen(false)}
        onCreate={handleCreateRecipe}
      />
    </div>
  );
}

export default App;
