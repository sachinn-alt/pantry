<div align="center">

# Pantry

### Smart Kitchen Inventory, Expiry Alerts & Multi-Cuisine Meal Matcher

**A full-stack MERN application built to eliminate food waste, surface recipes from what you already own, suggest spice/herb substitutions, and generate budget-tracked grocery buy lists.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-183321?style=for-the-badge&logo=githubpages&logoColor=white)](https://sachinn-alt.github.io/pantry/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_ODM-2E6F40?style=for-the-badge&logo=mongodb&logoColor=white)](#application-architecture)
[![Express.js](https://img.shields.io/badge/Express.js-REST_API_%2B_Zod-183321?style=for-the-badge&logo=express&logoColor=white)](#api-reference-summary)
[![React 18](https://img.shields.io/badge/React_18-Vite-3B6E8C?style=for-the-badge&logo=react&logoColor=white)](#technologies-used)
[![Vitest](https://img.shields.io/badge/Tests-16_Passing-A23E18?style=for-the-badge&logo=vitest&logoColor=white)](#running-the-application--tests)

[Features](#features--functionality) • [Workflow Diagrams](#interactive-workflow-diagrams) • [Screenshots](#screenshots--demonstration) • [Architecture](#application-architecture) • [Setup & Tests](#setup--installation) • [Code0 AI Notes](#ai-development-experience-code0-vs-code-extension)

</div>

---

## Problem Statement

Most households lose track of fresh produce, herbs, and meats sitting in the Fridge, Freezer, or Pantry until they expire—while still guessing what meals can be cooked with stocked ingredients or over-buying items already on hand.

**Pantry** solves this end-to-end:
- **Tracks stock & UTC expiry boundaries** across storage zones (`Fridge`, `Freezer`, `Pantry`, `Counter`), classifying items as **Expired**, **Expiring Soon (≤ 3 days)**, **Fresh**, and **Low Stock**.
- **Matches multi-cuisine dishes** (`10` cuisines) against non-expired pantry stock, boosts recipes that rescue expiring-soon ingredients, and suggests **in-stock culinary substitutes** for missing herbs, spices, or proteins.
- **Scales servings & deducts converted units** (`g ↔ kg`, `ml ↔ L / cup / tbsp / tsp`) directly in MongoDB when cooking, auto-flagging low-stock items onto the **Buy-List & Cost Generator**.

---

## Interactive Workflow Diagrams

> Rendered natively on GitHub with interactive pan/zoom support.

### 1. Zero-Waste Kitchen & Restock Loop

```mermaid
flowchart TD
    Stock["Pantry Inventory in MongoDB (Fridge / Freezer / Pantry / Counter)"] --> Fresh["Compute UTC Calendar-Day Freshness (Expired / Expiring <= 3d / Fresh / Out)"]
    Fresh --> Match["Score Multi-Cuisine Recipes (Ignore Expired + Boost Expiring Soon)"]
    Match -->|Missing Spice or Herb| Sub["Suggest In-Stock Substitute (Swap w/ Dried Oregano, Garam Masala, etc.)"]
    Match -->|100% Ready or Partial| Scale["Scale Recipe Servings (1-20) & Convert Units (g<->kg, ml<->tsp/tbsp/cup)"]
    Scale -->|Cook & Deduct Stock| Deduct["Deduct Usable FIFO Stock + Increment timesCooked"]
    Deduct --> Check{"nextQty <= minQuantity?"}
    Check -->|Yes| AutoList["Flag onShoppingList = true in MongoDB"]
    Check -->|No| Stay["Remain Stocked"]
    Match -->|Add Missing| AutoList
    AutoList --> Planner["Buy-List & Cost Estimator (Budget Cap + Category Spend)"]
    Planner -->|Mark Bought or Bulk Restock| Bulk["POST /api/items/restock-bulk (MongoDB bulkWrite)"]
    Bulk --> Stock
```

### 2. Full-Stack MERN Request & Validation Pipeline

```mermaid
flowchart LR
    UI["React 18 SPA + Editorial CSS (Grid / Table / Dark Mode / Demo Fallback)"] -->|"/api/* JSON or Form Image"| Router["Express Router (/health, /images, /items, /recipes)"]
    Router --> Timer["requestTiming Middleware (X-Response-Time header)"]
    Timer --> Zod["Zod Validation Middleware (ObjectId, Query, Body)"]
    Zod -->|Valid| Ctrl["Controllers (asyncHandler)"]
    Zod -->|Invalid| Err["errorHandler (400 VALIDATION_ERROR JSON Envelope)"]
    Ctrl --> Svc["Domain Services (itemService, recipeService, imageService, pantryHelpers)"]
    Svc --> DB[("MongoDB via Mongoose (PantryItem, Recipe, ImageAsset)")]
    Svc -->|"404 / AppError"| Err
    DB -->|"$facet Analytics & Binary Images"| UI
```

---

## Screenshots & Demonstration

### Inventory & Multi-Cuisine Meal Matcher

<table>
  <tr>
    <td width="47%" valign="top">
      <strong>Inventory Dashboard (Grid & Table Views)</strong><br />
      <em>Urgency-sorted ingredients with MongoDB-stored studio photos, UTC expiry badges, storage filter pills, and inline stock steppers.</em><br /><br />
      <img src="docs/screenshots/inventory-preview.jpg" alt="Pantry Inventory Dashboard Crop" />
    </td>
    <td width="53%" valign="top">
      <strong>Cook Now — Global Cuisine Meal Matcher</strong><br />
      <em>10 cuisine filters, live servings scaler, stocked vs. expiring vs. missing ingredient chips, culinary swaps, and one-click Cook & Deduct.</em><br /><br />
      <img src="docs/screenshots/cook-now-preview.jpg" alt="Cook Now Multi-Cuisine Meal Matcher Crop" />
    </td>
  </tr>
</table>

<details>
<summary>View full-scroll captures of Inventory (29 items) & Cook Now (9 multi-cuisine dishes)</summary>

| Full Inventory Feed | Full Cook Now Feed |
| --- | --- |
| <img src="docs/screenshots/inventory.jpg" alt="Full Inventory Grid" width="320" /> | <img src="docs/screenshots/cook-now.jpg" alt="Full Cook Now Recipes" width="340" /> |

</details>

---

### Buy-List & Estimated Cost Generator

<p align="center">
  <img src="docs/screenshots/shopping-list.png" alt="Smart Shopping Planner and Grocery Buy List" width="880" />
</p>

- Auto-fills from low/expired stock (`low_and_expired`) or missing cuisine ingredients (`cuisine`), supports multi-currency (`₹`, `$`, `€`, `£`), live **Budget Cap** tracking, category spend pills, and **Restock All** via MongoDB `bulkWrite`.

---

### MongoDB Image Upload Modal & Dark Mode

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>2-Column Item / Recipe Photo Modal</strong><br />
      <em>Uploads PNG/JPG/WebP assets (max 2 MB) directly into MongoDB's binary <code>ImageAsset</code> collection or falls back to bundled studio WebP imagery.</em><br /><br />
      <img src="docs/screenshots/modal.jpg" alt="Add Pantry Item Modal" />
    </td>
    <td width="50%" valign="top">
      <strong>Persistent Dark Mode</strong><br />
      <em>Warm charcoal surfaces (<code>#121412</code> / <code>#1A1C1A</code>) with sage-pine accents persisted via <code>localStorage</code>.</em><br /><br />
      <img src="docs/screenshots/dark-mode.png" alt="Pantry Dark Mode View" />
    </td>
  </tr>
</table>

---

## Features & Functionality

- **Kitchen Summary & MongoDB `$facet` Analytics**: Live `CountUp` metrics for Items in Stock, Expiring Soon (≤ 3d), Expired Items, and Shopping List items + estimated total, stacked Storage Distribution bar (`Fridge`, `Freezer`, `Pantry`, `Counter`), Most Cooked Dishes, and `X-Response-Time` latency badge.
- **Editorial Culinary UI & Theme Persistence**: Built with `Cormorant Garamond`, `Lato`, and `Red Hat Mono`, persistent Dark/Light toggle, Grid vs. Compact Table view switcher, and subtle React Bits micro-animations (`SpotlightCard`, `CountUp`, `BlurText`, `AnimatedContent`).
- **MongoDB Binary Media Storage (`ImageAsset`)**: 13 bundled WebP studio assets plus custom photo upload endpoints (`POST /api/images`, `GET /api/images/:id`) with `Cache-Control` headers.
- **Meats, Seafood, Spices, Herbs & Smart Matching**:
  - Dedicated categories (`Meat & Poultry`, `Seafood`, `Spices & Masalas`, `Fresh & Dried Herbs`, `Produce`, `Dairy & Eggs`, `Grains & Pasta`, `Oils & Sauces`, `Plant Protein`, `Beverages`, `Snacks`, `Other`).
  - Plurals (`Bay Leaves → bay leaf`, `Green Chilies → green chili`) and prep modifiers (`Ground Cumin ↔ Cumin Seeds`, `Fresh Basil ↔ Dried Basil`, `Boneless Chicken Thighs ↔ Chicken Thighs`) match automatically while preserving distinct forms like `garlic` vs `garlic powder`.
  - Suggests **in-stock culinary substitutes** (`Swap w/ ...`) when an herb, spice, protein, or dairy staple is missing.
- **Full CRUD & Cross-Unit Cooking**: Create, edit (`PATCH /api/recipes/:id`), delete, scale servings (`1–20`), deduct stock FIFO with `g ↔ kg` & `ml ↔ tsp/tbsp/cup` unit conversion, and generate/restock shopping lists atomically via `bulkWrite`.

---

## Technologies Used

| Layer | Stack & Libraries |
| --- | --- |
| **Database** | MongoDB, Mongoose ODM (`PantryItem`, `Recipe`, `ImageAsset` binary Buffers, pre-validate normalization hooks, indexes, `$facet`, `bulkWrite`) |
| **Backend** | Node.js, Express.js, Zod request validation, Helmet, CORS, Morgan, custom `requestTiming` & centralized `errorHandler` |
| **Frontend** | React 18, Vite 6, Lucide Icons, modular CSS tokens, React Bits components (`SpotlightCard`, `CountUp`, `BlurText`, `AnimatedContent`), GitHub Pages `localStorage` demo fallback |
| **Testing** | Vitest, Supertest (live MongoDB integration tests), React Testing Library + `jsdom` |

---

## Application Architecture

<details open>
<summary><strong>Repository Structure</strong> (click to collapse)</summary>

```text
pantry/
├── package.json                       # Root workspace scripts (dev, seed, test, build)
├── .github/workflows/deploy-pages.yml # Automated client tests + GitHub Pages deploy
├── docs/screenshots/                  # README screenshots & cropped hero previews
├── client/                            # React 18 + Vite frontend
│   ├── index.html                     # Google Fonts (Cormorant Garamond, Lato, Red Hat Mono)
│   ├── vite.config.js                 # /api proxy (:5000) & Vitest jsdom setup
│   ├── public/images/                 # 13 bundled studio WebP assets for static demo mode
│   └── src/
│       ├── api/                       # http.js fetch client + demoStore.js / demoSeed.js
│       ├── components/                # SummaryBar, AnalyticsPanel, ItemFilters, PantryList, MealMatcher, ShoppingListView, Modals, ImageUploadField & reactbits/
│       ├── constants/                 # Categories, 10 cuisines, storage locations, units
│       ├── styles/app.css             # Warm light/dark design tokens & responsive layout
│       ├── tests/                     # App.test.jsx, demoStore.test.js, reactbits.test.jsx
│       ├── utils/formatters.js        # Freshness badges, image payload & API error helpers
│       └── App.jsx                    # Shared state & parallel refreshAll() orchestrator
└── server/                            # Node.js + Express + Mongoose API
    ├── .env.example
    ├── tests/api.test.js              # Supertest + MongoDB integration suite (7 tests)
    └── src/
        ├── config/                    # Env loader & MongoDB connection lifecycle
        ├── controllers/               # health, image, item, recipe HTTP handlers
        ├── middleware/                # validate.js (Zod), requestTiming.js & errorHandler.js
        ├── models/                    # PantryItem, Recipe & ImageAsset schemas
        ├── routes/                    # Express routers (/api/health, /api/images, /items, /recipes)
        ├── seed/                      # seedData.js, seedImages.js & WebP studio assets
        ├── services/                  # Business logic, FIFO deductions, $facet & image storage
        ├── utils/                     # AppError, asyncHandler, normalization & substitutions
        ├── validators/                # Strict Zod schemas & regex escaping
        ├── app.js                     # Express factory
        └── server.js                  # Entry point & graceful shutdown
```

</details>

---

## Setup & Installation

### Prerequisites
- **Node.js** `v18+` (verified on `v22.20.0`) and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection URI

### 1. Install All Workspace Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/pantry
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/pantry_test
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Seed Sample Multi-Cuisine Kitchen Data
Loads **30** pantry items, **9** multi-cuisine recipes, and **13** bundled WebP assets into MongoDB:
```bash
npm run seed
```
*(Run `node server/src/seed/seedData.js --reset` to wipe and re-seed fresh relative expiry dates.)*

---

## Running the Application & Tests

### Start Full Stack (API + React Dev Server)
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/api/health`

### Run Automated Tests (`16 / 16` Passing)
```bash
npm test
```
- `npm run test:server` — Runs `server/tests/api.test.js` (**7 tests** via Supertest against `pantry_test` MongoDB): ingredient normalization, Zod validation, `$facet` analytics, unit-converted recipe deduction, `PATCH /api/recipes/:id`, substitution lookup, `bulkWrite` restock, and `/api/images` binary persistence.
- `npm run test:client` — Runs Vitest + React Testing Library (**9 tests** across `App.test.jsx`, `demoStore.test.js`, `reactbits.test.jsx`): Grid/Table switching, Dark/Light toggle, Add Item validation, serving scaling, shopping cost calculations, culinary swap pills, and recipe editing.

### Production Build & Live GitHub Pages Demo
```bash
npm run build
```
Deployed automatically on push to `main` via `.github/workflows/deploy-pages.yml`:
- **Live Demo (`VITE_DEMO_MODE=true`)**: https://sachinn-alt.github.io/pantry/ *(browser `localStorage` demo; run `npm run dev` locally for Express + MongoDB persistence)*

---

## API Reference Summary

<details>
<summary><strong>17 REST Endpoints</strong> across Health, Binary Images, Pantry Items, and Multi-Cuisine Recipes</summary>

| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Express uptime, `X-Response-Time`, and MongoDB connection state |
| `POST /api/images` | Upload and store PNG/JPG/WebP binary Buffer in MongoDB (`ImageAsset`) |
| `GET /api/images/:id` | Stream stored image binary directly from MongoDB with cache headers |
| `GET /api/items` | Filter items (`q`, `category`, `storage`, `freshness`, `shoppingOnly`) + summary KPIs |
| `GET /api/items/analytics` | Storage/category breakdown via MongoDB `$facet` + top cooked dishes |
| `POST /api/items/generate-shopping-list` | Auto-generate buy list from low/expired stock or missing cuisine ingredients |
| `POST /api/items/restock-bulk` | Atomically restock multiple shopping items via MongoDB `bulkWrite` |
| `POST /api/items` | Create a new pantry or shopping-list item |
| `GET /api/items/:id` | Retrieve a single pantry item |
| `PATCH /api/items/:id` | Update quantity, expiry date, shopping flag, cost fields, or item details |
| `DELETE /api/items/:id` | Delete a pantry item |
| `GET /api/recipes` | Score recipes (`q`, `cuisine`, `readyOnly`) with match %, swaps & expiring priority |
| `POST /api/recipes` | Create a custom multi-cuisine recipe |
| `PATCH /api/recipes/:id` | Update a recipe's title, cuisine, servings, ingredients, steps, or image |
| `POST /api/recipes/:id/cook` | Scale ingredients (`{ servings }`), deduct FIFO converted units & trigger restocks |
| `POST /api/recipes/:id/shop-missing` | Queue missing/expired recipe ingredients onto the shopping list |
| `DELETE /api/recipes/:id` | Delete a recipe |

</details>

---

## Known Limitations

1. **Single-Household Workspace**: Intentionally omits user authentication/accounts for fast single-kitchen setup; adding JWT auth would enable shared household pantries.
2. **Same-Dimension Unit Conversions**: `cookRecipe` converts compatible mass (`g`/`kg`) and volume (`ml`/`L`/`cup`/`tbsp`/`tsp`) dimensions accurately and safely skips incompatible pairs (e.g., `pcs` vs `g`) without corrupting quantities.
3. **Manual / Quick-Add Entry**: Relies on structured forms and photo uploads rather than barcode or receipt OCR scanning.
4. **Per-Request Recipe Scoring**: Loads pantry items and recipes in-memory per request—very fast for household-scale collections rather than multi-tenant databases.

---

## AI Development Experience (Code0 VS Code Extension)

During development in VS Code, I used **Code0 (`frigga.code0`)** across four engineering review, debugging, and verification activities:

### 1. Ingredient Normalization, UTC Freshness & Substitution Review
- **Code0 Task**: Opened `server/src/utils/pantryHelpers.js` in VS Code and asked Code0 to trace `normalizeIngredientName`, `computeFreshnessStatus`, and `findSubstituteForIngredient`, including edge cases for plural spices/herbs, UTC date boundaries, and substitution keys.
- **What I Independently Verified**: Reviewed Code0's trace of `SINGULAR_EXCEPTIONS` (`rice`, `peas`, `garlic`, `masala`) and irregular plural rules (`leaves` → `leaf`, `chilies`/`chillies` → `chili`, `seeds` → `seed`), confirmed `toUtcDayEpoch()` normalizes expiry comparisons cleanly when `expiryDate` uses ISO strings, and cross-checked Code0's note on date-only strings (`new Date("2025-01-15")` parses as UTC midnight in ES/JS, while explicit `Z` offsets prevent locale parsing ambiguity) as well as `!ingredientsMatch(norm, item.normalizedName)` blocking self-substitution.
- **Final Outcome**: Confirmed spice/herb plural matching and self-substitution guards work as designed, and verified all integration assertions in `server/tests/api.test.js` pass.

### 2. Meal Matching, Unit Conversion & Restock Triggers
- **Code0 Task**: Used Code0 on `server/src/services/recipeService.js` to trace `convertToTargetUnit`, `cookRecipe`, FIFO expiry ordering (`getUsablePantryItems`), `onShoppingList` restock triggers, and `addMissingIngredientsToShoppingList`.
- **What I Independently Verified**: Cross-checked Code0's walkthrough against the actual conversion maps in `recipeService.js` (`MASS_IN_GRAMS` and `VOLUME_IN_ML`, e.g., `tsp: 5`, `tbsp: 15`, `cup: 240`) and `computeFreshnessStatus` (`quantity <= 0` flags `isLowStock: true`), and verified via `server/tests/api.test.js` that cooking 4 scaled servings deducts `0.5 kg` from `1 kg` chicken (triggering `onShoppingList = true` at `nextQty <= minQuantity`) and `3 tsp` (`1 tbsp`) from `3 tbsp` garam masala while incrementing `timesCooked`.
- **Final Outcome**: Confirmed cross-unit cooking deductions, restock thresholds (`<= minQuantity`), and missing-ingredient additions persist cleanly in MongoDB without floating-point or unit-mismatch corruption.

### 3. API Validation & Error Envelope Verification
- **Code0 Task**: Inspected `server/src/middleware/validate.js`, `server/src/validators/itemValidator.js`, `server/src/validators/common.js`, and `server/src/middleware/errorHandler.js` with Code0 to trace invalid MongoDB ObjectIds, negative quantities, and malformed JSON handling across routes and Mongoose schemas.
- **What I Independently Verified**: Confirmed Zod `idParamsSchema` (`24`-char hex regex) rejects invalid `:id` params at route middleware before database queries run, while `min(0)` / `gt(0)` + Mongoose schema bounds act as defense-in-depth; verified in `server/tests/api.test.js` that negative quantity (`-5`), invalid ID (`"invalid-id"`), malformed JSON (`"{oops"`), unknown routes, and missing ObjectIds consistently return `{ success: false, error: { code, message, details? } }` (`400 VALIDATION_ERROR`, `400 INVALID_JSON`, `404 ROUTE_NOT_FOUND`, `404 ITEM_NOT_FOUND`).
- **Final Outcome**: Validated a consistent multi-layer validation and error-formatting pipeline that never leaks stack traces to API responses.

### 4. React State Sync & Automated Test Coverage Review
- **Code0 Task**: Opened `client/src/App.jsx` and `client/src/tests/App.test.jsx` in VS Code with Code0 to trace how `refreshAll()` keeps Inventory, Cook Now, Shopping List counts, and Storage Analytics synchronized across mutations, and to audit React Testing Library coverage.
- **What I Independently Verified**: Cross-checked Code0's walkthrough of `Promise.all([loadItems, loadRecipes, loadAnalytics])` across all 11 state handlers (`handleSaveItem`, `handleAdjustQuantity`, `handleCookRecipe`, `handleRestockItem`, `handleBulkRestock`, `handleSaveRecipe`, etc.) and confirmed `App.test.jsx` runs **4** integration specs (Add Item client-side validation + API submission, Analytics/Dark Mode/Grid-Table switching, scaled serving deduction + Buy-List cost calculation, and Culinary Swaps + Recipe Edit — alongside **5** additional client specs in `demoStore.test.js` and `reactbits.test.jsx`).
- **Final Outcome**: Executed `npm test` and verified all **7** server tests and **9** client tests pass alongside a clean `npm run build` production bundle.
