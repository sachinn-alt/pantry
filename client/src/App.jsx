import { useCallback, useEffect, useState } from 'react';
import { Leaf, Moon, Plus, RotateCcw, ShoppingCart, Sun, UtensilsCrossed } from 'lucide-react';
import { resetDemoState } from './api/demoStore.js';
import { IS_DEMO_MODE, api, getLastResponseTime } from './api/http.js';
import { AnalyticsPanel } from './components/AnalyticsPanel.jsx';
import { ItemFilters } from './components/ItemFilters.jsx';
import { ItemFormModal } from './components/ItemFormModal.jsx';
import { MealMatcher } from './components/MealMatcher.jsx';
import { PantryList } from './components/PantryList.jsx';
import { RecipeFormModal } from './components/RecipeFormModal.jsx';
import { ShoppingListView } from './components/ShoppingListView.jsx';
import { SummaryBar } from './components/SummaryBar.jsx';
import { BlurText } from './components/reactbits/BlurText.jsx';
import { formatApiError } from './utils/formatters.js';

const DEFAULT_FILTERS = {
  q: '',
  category: '',
  storage: '',
  freshness: '',
};

function readInitialTheme() {
  try {
    return localStorage.getItem('pantry-theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readInitialCurrency() {
  try {
    return localStorage.getItem('pantry-currency') || '₹';
  } catch {
    return '₹';
  }
}

export function App() {
  const [theme, setTheme] = useState(readInitialTheme);
  const [currency, setCurrency] = useState(readInitialCurrency);
  const [activeTab, setActiveTab] = useState('inventory');
  const [viewMode, setViewMode] = useState('grid');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [items, setItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loadingItems, setLoadingItems] = useState(true);

  const [recipes, setRecipes] = useState([]);
  const [loadingRecipes, setLoadingRecipes] = useState(true);
  const [readyOnly, setReadyOnly] = useState(false);
  const [selectedCuisine, setSelectedCuisine] = useState('');
  const [recipeQuery, setRecipeQuery] = useState('');
  const [lastCookReceipt, setLastCookReceipt] = useState(null);

  const [health, setHealth] = useState(null);
  const [apiLatency, setApiLatency] = useState(null);
  const [banner, setBanner] = useState(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('pantry-theme', theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  const loadHealth = useCallback(async () => {
    try {
      const data = await api.getHealth();
      setHealth(data);
      setApiLatency(getLastResponseTime());
    } catch {
      setHealth({ database: { status: 'disconnected' } });
    }
  }, []);

  const loadAnalytics = useCallback(async (signal) => {
    try {
      const data = await api.getAnalytics?.(signal);
      if (data) setAnalytics(data);
    } catch (error) {
      if (error?.name !== 'AbortError') {
        // Non-blocking analytics panel
      }
    }
  }, []);

  const loadItems = useCallback(async (activeFilters, signal) => {
    setLoadingItems(true);
    try {
      const hasFilter = Boolean(
        activeFilters.q ||
          activeFilters.category ||
          activeFilters.storage ||
          activeFilters.freshness
      );
      const [filteredData, unfilteredData] = await Promise.all([
        api.listItems(activeFilters, signal),
        hasFilter ? api.listItems({}, signal) : Promise.resolve(null),
      ]);
      setItems(filteredData.items);
      setSummary(filteredData.summary);
      setAllItems(unfilteredData ? unfilteredData.items : filteredData.items);
      setApiLatency(getLastResponseTime());
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setBanner({ type: 'error', text: formatApiError(error) });
      }
    } finally {
      setLoadingItems(false);
    }
  }, []);

  const loadRecipes = useCallback(async (q, cuisine, onlyReady, signal) => {
    setLoadingRecipes(true);
    try {
      const data = await api.listRecipes(
        {
          ...(q ? { q } : {}),
          ...(cuisine ? { cuisine } : {}),
          ...(onlyReady ? { readyOnly: 'true' } : {}),
        },
        signal
      );
      setRecipes(data);
      setApiLatency(getLastResponseTime());
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setBanner({ type: 'error', text: formatApiError(error) });
      }
    } finally {
      setLoadingRecipes(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadItems(filters, controller.signal);
      loadAnalytics(controller.signal);
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, loadItems, loadAnalytics]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadRecipes(recipeQuery, selectedCuisine, readyOnly, controller.signal);
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [recipeQuery, selectedCuisine, readyOnly, loadRecipes]);

  async function refreshAll() {
    await Promise.all([
      loadItems(filters),
      loadRecipes(recipeQuery, selectedCuisine, readyOnly),
      loadAnalytics(),
    ]);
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

  async function handleRestockItem(item, nextQuantity, boughtQty, unitPrice) {
    try {
      await api.updateItem(item._id, {
        quantity: nextQuantity,
        onShoppingList: false,
        ...(boughtQty !== undefined ? { plannedBuyQty: boughtQty } : {}),
        ...(unitPrice !== undefined ? { estimatedUnitPrice: unitPrice } : {}),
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

  async function handleUpdateCostFields(itemId, fields) {
    await api.updateItem(itemId, fields);
    await refreshAll();
  }

  async function handleGenerateShoppingList(payload) {
    const result = await api.generateShoppingList(payload);
    await refreshAll();
    return result;
  }

  function handleCurrencyChange(nextCurrency) {
    setCurrency(nextCurrency);
    try {
      localStorage.setItem('pantry-currency', nextCurrency);
    } catch {
      // Ignore storage errors
    }
  }

  async function handleBulkRestock(entries) {
    const result = await api.bulkRestock(entries);
    setBanner({
      type: 'success',
      text: `Restocked ${result.restockedCount} item(s) in MongoDB.`,
    });
    await refreshAll();
  }

  async function handleRemoveFromShoppingList(item) {
    try {
      await api.updateItem(item._id, { onShoppingList: false });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleCookRecipe(recipeId, targetServings) {
    try {
      const result = await api.cookRecipe(recipeId, targetServings);
      setLastCookReceipt(result);
      const restockNote =
        result.restockTriggered.length > 0
          ? ` Low-stock items flagged on Shopping List: ${result.restockTriggered.join(', ')}.`
          : '';
      setBanner({
        type: 'success',
        text: `Cooked "${result.recipe.title}" (${result.targetServings} servings) and deducted ${result.deducted.length} pantry item(s).${restockNote}`,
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

  async function handleSaveRecipe(payload, recipeId) {
    if (recipeId) {
      const updated = await api.updateRecipe(recipeId, payload);
      setBanner({ type: 'success', text: `Updated recipe "${updated.title}".` });
    } else {
      const created = await api.createRecipe(payload);
      setBanner({ type: 'success', text: `Saved recipe "${created.title}".` });
    }
    await refreshAll();
  }

  async function handleDeleteRecipe(id) {
    try {
      await api.deleteRecipe(id);
      setBanner({ type: 'success', text: 'Recipe deleted.' });
      await refreshAll();
    } catch (error) {
      setBanner({ type: 'error', text: formatApiError(error) });
    }
  }

  async function handleResetDemo() {
    resetDemoState();
    setLastCookReceipt(null);
    setBanner({ type: 'success', text: 'Demo kitchen data reset to fresh sample items.' });
    await refreshAll();
  }

  const dbConnected = health?.database?.status === 'connected' || IS_DEMO_MODE;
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
                <BlurText text="Pantry" as="h1" />
                <p>Kitchen Inventory, Expiry Alerts &amp; Multi-Cuisine Meal Matcher</p>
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

            <button
              type="button"
              className="theme-toggle btn-icon"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <span className={`health-pill ${dbConnected ? 'ok' : 'error'}`}>
              <span className="rb-pulse-dot" aria-hidden="true" />
              {IS_DEMO_MODE
                ? 'Demo Mode'
                : `MongoDB: ${health?.database?.status ?? 'checking...'}${apiLatency ? ` (${apiLatency})` : ''}`}
            </span>

            {IS_DEMO_MODE ? (
              <button
                type="button"
                className="theme-toggle"
                title="Reset sample kitchen data"
                aria-label="Reset demo data"
                onClick={handleResetDemo}
              >
                <RotateCcw size={14} />
              </button>
            ) : null}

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
        <SummaryBar summary={summary} currency={currency} />
        <AnalyticsPanel analytics={analytics} />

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
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
            />
            <PantryList
              items={items}
              loading={loadingItems}
              viewMode={viewMode}
              currency={currency}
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
            lastCookReceipt={lastCookReceipt}
            onClearReceipt={() => setLastCookReceipt(null)}
            onReadyOnlyChange={setReadyOnly}
            onCuisineChange={setSelectedCuisine}
            onSearchChange={setRecipeQuery}
            onOpenNewRecipe={() => {
              setEditingRecipe(null);
              setRecipeModalOpen(true);
            }}
            onEditRecipe={(recipe) => {
              setEditingRecipe(recipe);
              setRecipeModalOpen(true);
            }}
            onCookRecipe={handleCookRecipe}
            onShopMissing={handleShopMissing}
            onDeleteRecipe={handleDeleteRecipe}
          />
        ) : null}

        {activeTab === 'shopping' ? (
          <ShoppingListView
            items={allItems}
            currency={currency}
            onCurrencyChange={handleCurrencyChange}
            onRestockItem={handleRestockItem}
            onBulkRestock={handleBulkRestock}
            onUpdateCostFields={handleUpdateCostFields}
            onGenerateList={handleGenerateShoppingList}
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
        initialRecipe={editingRecipe}
        onClose={() => {
          setRecipeModalOpen(false);
          setEditingRecipe(null);
        }}
        onSave={handleSaveRecipe}
      />
    </div>
  );
}

export default App;
