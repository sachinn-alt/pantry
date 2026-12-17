# Pantry — Smart Kitchen Inventory, Expiry Tracker & Zero-Waste Meal Matcher

**Pantry** is a practical, full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application built to solve an everyday household problem: groceries silently expiring in the fridge while you still wonder what to cook with what you already have.

---

## Problem Statement

Most people forget when fresh groceries expire and end up wasting food or over-buying ingredients they already own. **Pantry** keeps your Fridge, Freezer, and Pantry organized in one place:

- Tracks item quantities, storage locations, low-stock thresholds, and best-by expiry dates.
- Automatically flags **Expired**, **Expiring Soon (≤ 3 days)**, **Fresh**, and **Low Stock** items using UTC calendar-day boundaries.
- Scores meals against your usable (non-expired) stock and gives priority boosts to recipes that rescue ingredients expiring soonest.
- Deducts used ingredients (with metric/kitchen unit conversion like `g ↔ kg` and `ml ↔ L / cup / tbsp / tsp`) when you cook a meal and automatically adds low-stock or missing items to your **Shopping List**.

---

## Features & Functionality

- **Kitchen Summary & MongoDB `$facet` Analytics**: Live counts for Items in Stock, Expiring Soon (≤ 3 days), Expired Items, and Shopping List items, plus a storage distribution bar (`Fridge`, `Freezer`, `Pantry`, `Counter`), Most Cooked Dishes, and live API latency (`X-Response-Time`).
- **Dark / Light Theme & Grid / Table Views**: Persistent Light/Dark theme toggle (`localStorage`), warm editorial typography (`Cormorant Garamond`, `Lato`, `Red Hat Mono`), and Grid vs Compact Table layout switcher on the Inventory tab.
- **MongoDB Binary Food & Dish Images (`ImageAsset`)**: Bundled studio WebP photos per category and cuisine plus user-uploaded PNG/JPG/WebP assets (up to 2 MB) persisted as binary Buffers in MongoDB (`POST /api/images`, `GET /api/images/:id`).
- **Urgency-Sorted Inventory Across Meats, Seafood, Spices & Herbs**:
  - Dedicated categories for **Meat & Poultry**, **Seafood**, **Spices & Masalas**, **Fresh & Dried Herbs**, **Produce**, **Dairy & Eggs**, **Grains & Pasta**, and **Oils & Sauces**.
  - Quick category filter pills with live stock counts, `AbortController`-backed keyword search (`q`), storage filter, and freshness filter.
  - Quick `+` / `-` stock quantity adjustments, inline delete confirmation, edit modal, and one-click `Add to List`.
- **Global Cuisine Meal Matcher ("Cook Now")**:
  - Filter across **10 cuisine styles** (`Indian`, `Italian`, `Mexican`, `East Asian`, `Thai`, `Mediterranean`, `Middle Eastern`, `American`, `French`, `Fusion`) and search by dish, meat, herb, or spice.
  - Smart ingredient normalization handles plurals (`Bay Leaves` → `bay leaf`, `Green Chilies` → `green chili`) and prep modifiers (`Ground Cumin` ↔ `Cumin Seeds`, `Fresh Basil` ↔ `Dried Basil`, `Boneless Chicken Thighs` ↔ `Chicken Thighs`).
  - Excludes expired stock, ranks `100% Ready` dishes first, and gives priority boosts to recipes rescuing expiring-soon meats, herbs, or produce.
  - **Dynamic Servings Scaler & Cook Receipt**: Adjust target servings (`-` / `+`) to scale ingredient quantities live and deduct scaled stock in MongoDB (FIFO expiry priority + `tsp ↔ tbsp` / `g ↔ kg` unit conversion), returning a live Cook Receipt.
  - **Add Missing to Shopping List & Custom Recipes**: Queue missing ingredients onto the Shopping List, suggest stocked culinary substitutes (`Swap w/ ...`) for missing herbs/spices/proteins, or create and edit custom multi-cuisine recipes.
- **Buy-List & Estimated Cost Generator**:
  - Auto-generate a buy list from low-stock/expired items (`mode: "low_and_expired"`) or missing ingredients for a selected cuisine (`mode: "cuisine"`).
  - Track `plannedBuyQty`, `estimatedUnitPrice`, live line totals, category cost breakdowns, currency (`₹`, `$`, `€`, `£`), and target budget remaining/overage warnings.
  - Copy a formatted buy checklist with costs to clipboard, mark items bought, or click **Restock All** (`POST /api/items/restock-bulk` via MongoDB `bulkWrite`).
- **Validation, Timing & Error Handling**:
  - Custom `requestTiming` middleware exposing `X-Response-Time`, client-side validation + strict backend **Zod** validation, and unified `{ success: false, error: { code, message, details } }` error envelopes.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Database** | MongoDB, Mongoose ODM (`PantryItem`, `Recipe`, and binary `ImageAsset` schemas, pre-validate normalization hooks, indexes) |
| **Backend** | Node.js, Express.js, Zod, Helmet, CORS, Morgan, dotenv |
| **Frontend** | React.js (v18), Vite, Lucide React, React Bits-inspired micro-animations (`SpotlightCard`, `CountUp`, `BlurText`, `AnimatedContent`), modular CSS variables |
| **Testing** | Vitest, Supertest (API + live MongoDB integration), React Testing Library + jsdom |

---

## Application Architecture

### High-Level Flow

```text
React SPA (Vite :5173)
  │  /api/* proxy (HTTP JSON)
  ▼
Express Router (/api/health, /api/items, /api/recipes)
  │
  ├──► Zod Request Validation Middleware (params / query / body)
  │
  ├──► Controllers (asyncHandler)
  │
  ├──► Services
  │      ├── itemService (freshness calculation, urgency sort, CRUD)
  │      └── recipeService (ingredient matching, urgency scoring, unit conversion & cook deduction)
  │
  ├──► Mongoose Models (PantryItem & Recipe with normalizedName keys)
  │
  └──► Centralized Error Middleware (normalized HTTP error envelopes)
```

### Repository Structure

```text
pantry/
├── package.json                     # Root workspace scripts (dev, seed, test, build)
├── .github/workflows/deploy-pages.yml
├── client/                          # React + Vite frontend
│   ├── index.html                   # Google Fonts + root mount
│   ├── vite.config.js               # Dev proxy (/api -> :5000) + Vitest jsdom setup
│   ├── public/images/               # 13 bundled studio WebP assets for static demo mode
│   └── src/
│       ├── api/                     # Fetch client (http.js) + static localStorage demo (demoStore.js, demoSeed.js)
│       ├── components/              # SummaryBar, AnalyticsPanel, ItemFilters, PantryList, MealMatcher, ShoppingListView, Modals, ImageUploadField & reactbits/
│       ├── constants/               # Categories, 10 cuisines, storage locations, units
│       ├── styles/app.css           # Editorial culinary light/dark CSS tokens & responsive styles
│       ├── tests/                   # App.test.jsx, demoStore.test.js, reactbits.test.jsx
│       ├── utils/formatters.js      # Freshness badge, image payload & error formatters
│       └── App.jsx
└── server/                          # Node.js + Express + Mongoose API
    ├── .env.example
    └── src/
        ├── config/                  # Environment loader & MongoDB connection lifecycle
        ├── controllers/             # health, image, item, recipe HTTP handlers
        ├── middleware/              # Zod request validator, requestTiming & centralized error handler
        ├── models/                  # PantryItem, Recipe & binary ImageAsset Mongoose schemas
        ├── routes/                  # Modular Express routers (/api/health, /api/images, /api/items, /api/recipes)
        ├── seed/                    # seedData.js, seedImages.js & bundled WebP assets
        ├── services/                # Freshness, meal matcher, substitutions, image CRUD, unit conversion & cook deduction
        ├── utils/                   # AppError, asyncHandler, culinary substitutions & ingredient normalization
        ├── validators/              # Zod schemas & regex escaping
        ├── app.js                   # Express app factory
        └── server.js                # Entry point & graceful shutdown
    └── tests/api.test.js            # Supertest + MongoDB integration test suite
```

---

## Setup & Installation

### Prerequisites

- **Node.js** `v18+` (verified on `v22.20.0`) and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env` (and optionally `client/.env.example` to `client/.env`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/pantry
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/pantry_test
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Seed Sample Kitchen Data

Populate MongoDB with 30 sample pantry items (meats, seafood, spices, fresh & dried herbs, produce, grains, and sauces) and 9 multi-cuisine recipes:

```bash
npm run seed
```

To clear and re-seed fresh relative expiry dates from `server/`:

```bash
node src/seed/seedData.js --reset
```

---

## Running the Application & Tests

### Run Full Stack

```bash
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/api/health`

### Run Automated Tests

```bash
npm test
```

- `npm run test:server` — Runs Vitest + Supertest integration tests (`api.test.js`, 7 tests) against `MONGODB_TEST_URI` (`pantry_test`), testing ingredient normalization, Zod validation, `$facet` analytics, unit conversion (`kg → g`), recipe editing (`PATCH /api/recipes/:id`), pantry substitutions, bulk restock, and MongoDB binary image storage (`/api/images`).
- `npm run test:client` — Runs Vitest + React Testing Library tests (`demoStore.test.js`, `reactbits.test.jsx`, `App.test.jsx` — 9 tests total) covering Inventory Grid/Table views, theme switching, Add Item validation, recipe editing & substitution display, serving scaling, and Shopping List workflows.

### Production Frontend Build & GitHub Pages Static Demo

```bash
npm run build
```

A static frontend demo (using seeded `localStorage` data via `VITE_DEMO_MODE=true` so reviewers can explore the UI directly in the browser without running a backend) is deployed via `.github/workflows/deploy-pages.yml`:

- **Live GitHub Pages Demo**: `https://sachinn-alt.github.io/pantry/` *(browser-local static demo; run `npm run dev` locally for live Express + MongoDB persistence)*

---

## Screenshots & Demonstration

### Inventory Dashboard (Grid View, KPIs & Storage Analytics)
![Pantry Inventory](docs/screenshots/inventory.jpg)

### Cook Now — Multi-Cuisine Meal Matcher & Serving Scaler
![Cook Now Meal Matcher](docs/screenshots/cook-now.jpg)

### Buy-List & Estimated Cost Generator
![Shopping List & Cost Estimator](docs/screenshots/shopping-list.png)

### Add / Edit Item Modal (MongoDB Image Upload Dropzone)
![Add Pantry Item Modal](docs/screenshots/modal.jpg)

### Dark Mode View
![Dark Mode Shopping Planner](docs/screenshots/dark-mode.png)

---

## API Reference Summary

| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Check Express uptime and MongoDB connection state |
| `POST /api/images` | Upload and store a PNG/JPG/WebP image binary in MongoDB (`ImageAsset`) |
| `GET /api/images/:id` | Stream a stored image binary directly from MongoDB with cache headers |
| `GET /api/items` | List items (`q`, `category`, `storage`, `freshness`, `shoppingOnly`) + summary counts |
| `GET /api/items/analytics` | Storage/category distribution via MongoDB `$facet` + top cooked dishes |
| `POST /api/items/generate-shopping-list` | Generate buy list from low/expired stock or missing cuisine ingredients |
| `POST /api/items/restock-bulk` | Atomically restock multiple shopping items via MongoDB `bulkWrite` |
| `POST /api/items` | Add a pantry or shopping-list item |
| `GET /api/items/:id` | Get a single pantry item |
| `PATCH /api/items/:id` | Update quantity, expiry date, shopping list flag, or item details |
| `DELETE /api/items/:id` | Remove an item |
| `GET /api/recipes` | List recipes (`q`, `cuisine`, `readyOnly`) scored against live pantry stock |
| `POST /api/recipes` | Add a custom multi-cuisine recipe |
| `PATCH /api/recipes/:id` | Update a recipe's ingredients, servings, instructions, or dish image |
| `POST /api/recipes/:id/cook` | Deduct scaled ingredients (`{ servings }`) and auto-flag low stock |
| `POST /api/recipes/:id/shop-missing` | Add missing/expired recipe ingredients onto the shopping list |
| `DELETE /api/recipes/:id` | Delete a recipe |

---

## Known Limitations

1. **Single-Household Workspace (No Multi-User Auth)**: Designed as a fast single-kitchen MVP without user login/authentication; adding JWT accounts would allow shared family/flatmate pantries.
2. **Unit Conversion Scope**: `cookRecipe` converts compatible mass (`g`/`kg`) and volume (`ml`/`L`/`cup`/`tbsp`/`tsp`) units automatically; incompatible dimension pairs (e.g., `pcs` vs `g`) are safely skipped without altering stock.
3. **No Barcode / Receipt Scanner**: Items are entered manually rather than scanned via barcode/OCR APIs.
4. **In-Memory Matching Scale**: Recipe scoring loads pantry items and recipes per request, which is fast for typical household sizes (tens to hundreds of records) rather than multi-tenant scale.

---

## AI Development Experience (Code0 VS Code Extension)

During development in VS Code, I used **Code0 (`frigga.code0`)** across the following four engineering tasks:

### 1. Ingredient Normalization, UTC Freshness & Substitution Review
- **Code0 Task**: Opened `server/src/utils/pantryHelpers.js` in VS Code and asked Code0 to trace `normalizeIngredientName`, `computeFreshnessStatus`, and `findSubstituteForIngredient`, including edge cases for plural spices/herbs, UTC date boundaries, and substitution keys.
- **What I Independently Verified**: Reviewed Code0's trace of `SINGULAR_EXCEPTIONS` (`rice`, `peas`, `garlic`, `masala`) and irregular plural rules (`leaves` → `leaf`, `chilies`/`chillies` → `chili`, `seeds` → `seed`), confirmed `toUtcDayEpoch()` normalizes expiry comparisons cleanly when `expiryDate` uses ISO strings, and cross-checked Code0's note on date-only strings (`new Date("2025-01-15")` parses as UTC midnight in ES/JS, while explicit `Z` offsets prevent locale parsing ambiguity) as well as `!ingredientsMatch(norm, item.normalizedName)` blocking self-substitution.
- **Final Outcome**: Confirmed spice/herb plural matching and self-substitution guards work as designed, and verified all integration assertions in `server/tests/api.test.js` pass.

### 2. Meal Matching, Unit Conversion & Restock Triggers
- **Code0 Task**: Used Code0 on `server/src/services/recipeService.js` to trace `convertToTargetUnit`, `cookRecipe`, FIFO expiry ordering (`getUsablePantryItems`), `onShoppingList` restock triggers, and `addMissingIngredientsToShoppingList`.
- **What I Independently Verified**: Cross-checked Code0's walkthrough against the actual conversion maps in `recipeService.js` (`MASS_IN_GRAMS` and `VOLUME_IN_ML`, e.g., `tsp: 5`, `tbsp: 15`, `cup: 240`) and `computeFreshnessStatus` (`quantity <= 0` flags `isLowStock: true`), and verified via `server/tests/api.test.js` that cooking 4 scaled servings deducts `0.5 kg` from `1 kg` chicken (`triggering onShoppingList = true` at `nextQty <= minQuantity`) and `3 tsp` (`1 tbsp`) from `3 tbsp` garam masala while incrementing `timesCooked`.
- **Final Outcome**: Confirmed cross-unit cooking deductions, restock thresholds (`<= minQuantity`), and missing-ingredient additions persist cleanly in MongoDB without floating-point or unit-mismatch corruption.

### 3. API Validation & Error Envelope Verification
- **Code0 Task**: Inspected `server/src/middleware/validate.js`, `server/src/validators/itemValidator.js`, `server/src/validators/common.js`, and `server/src/middleware/errorHandler.js` with Code0 to trace invalid MongoDB ObjectIds, negative quantities, and malformed JSON handling across routes and Mongoose schemas.
- **What I Independently Verified**: Confirmed Zod `idParamsSchema` (`24`-char hex regex) rejects invalid `:id` params at route middleware before database queries run, while `min(0)` / `gt(0)` + Mongoose schema bounds act as defense-in-depth; verified in `server/tests/api.test.js` that negative quantity (`-5`), invalid ID (`"invalid-id"`), malformed JSON (`"{oops"`), unknown routes, and missing ObjectIds consistently return `{ success: false, error: { code, message, details? } }` (`400 VALIDATION_ERROR`, `400 INVALID_JSON`, `404 ROUTE_NOT_FOUND`, `404 ITEM_NOT_FOUND`).
- **Final Outcome**: Validated a consistent multi-layer validation and error-formatting pipeline that never leaks stack traces to API responses.

### 4. React State Sync & Automated Test Coverage Review
- **Code0 Task**: Opened `client/src/App.jsx` and `client/src/tests/App.test.jsx` in VS Code with Code0 to trace how `refreshAll()` keeps Inventory, Cook Now, Shopping List counts, and Storage Analytics synchronized across mutations, and to audit React Testing Library coverage.
- **What I Independently Verified**: Cross-checked Code0's walkthrough of `Promise.all([loadItems, loadRecipes, loadAnalytics])` across all 11 state handlers (`handleSaveItem`, `handleAdjustQuantity`, `handleCookRecipe`, `handleRestockItem`, `handleBulkRestock`, `handleSaveRecipe`, etc.) and confirmed `App.test.jsx` actually runs **4** integration specs (Add Item client-side validation + API submission, Analytics/Dark Mode/Grid-Table switching, scaled serving deduction + Buy-List cost calculation, and Culinary Swaps + Recipe Edit — plus 5 more client specs across `demoStore.test.js` and `reactbits.test.jsx`).
- **Final Outcome**: Executed `npm test` and verified all **7** server tests and **9** client tests pass alongside a clean `npm run build` production bundle.
