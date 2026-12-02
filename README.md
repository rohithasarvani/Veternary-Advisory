# Livestock Feed Optimizer

Web app that turns a farmer's animal details into a minimum-cost, nutritionally complete feed plan based on ICAR 2024 standards and veterinary feed analysis data. Built per `SRS_Livestock_Feed_Optimizer.md` and vet-expert specifications.

**Stack:** React 18 + Vite 5 (client), Node.js 20+ + Express 4 (API), Sequelize 6 + **MySQL 8.0** (Docker), glpk.js (Linear Programming solver), JWT auth, Swagger UI.

---

## Quick Start

### 1. Database (MySQL 8.0 in Docker)
```bash
docker compose up -d
```
*(MySQL starts on host port `3307`, user `feed`, password `feedpass`, database `feed_optimizer`).*

### 2. Backend Server
```bash
cd server
npm install
npm start                     # Running on http://localhost:4000
                              # Swagger UI: http://localhost:4000/api/docs
```

### 3. Frontend Client
```bash
cd client
npm install
npm run dev                   # Running on http://localhost:5173
```

---

## User Roles & Login Credentials

* **Farmers**: Open public access by default. No login is required to formulate rations, check requirements, adjust feed prices, or view results.
  * **Sign Up & Login**: Farmers can sign up by entering their Mobile Number, Password, Confirm Password, and optional Name at `/register`. Subsequent visits use `/login`.
  * **Saved Plans & Improvements Tracker**: When logged in, farmers can click "Save to My Profile" on the results page. Their personal dashboard displays historical rations, milk yield benchmarks, and cost trends over time.
  * **Test Farmer Account**: Mobile: `9876543210` | Password: `Farmer@123`
* **Veterinary Experts**: Access the **Veterinary Control Center** (`/expert-home`) to inspect farmer feed plans, manage feed ingredients, regional market prices, and database translations.
  * Mobile: `9999900002`
  * Password: `VetExpert@123`
* **Administrators**: Access the **Administrator Control Center** (`/admin`) with full super-admin permissions (user management, catalog, pricing, translations, and farmer feed plans).
  * Mobile: `9999900001`
  * Password: `Admin@12345`

Run backend verification anytime:
```bash
cd server && npm run test:smoke   # 46 passed, 0 failed
```

---

## Key Features & Recent Updates

### 1. Farmer-Friendly Recommendation Paragraph
* The final feed plan recommendation replaces complex, confusing raw tables with an easy-to-understand **paragraph**:
  > *"Daily recommended feed formulation for your animal: Sorghum stover (4.49 kg), Wheat bran (4.46 kg), Hedge Lucerne (2.92 kg), Groundnut cake (680 gms) and Paddy straw (570 gms). Total feed price: ₹184.46 per day (₹5,533.90 for 30 days)."*
* **Small Weight Formatting in Grams**: Any ingredient with a recommended quantity under 1 kg (e.g. `0.xx kg`) is automatically formatted in **grams** (`680 gms`, `570 gms` / `గ్రాములు`), matching practical on-farm measuring practices.
* An optional technical breakdown table remains available under an expandable details toggle.

### 2. Ingredient Remove / Exclude Option
* In Step 2 (Ingredient Prices & Stock), farmers can click **"✕ Remove"** on any feed ingredient they cannot or do not want to feed their animal.
* Excluded feeds are visually hidden from the table, a clear alert bar shows the count of excluded feeds with a 1-click **"Restore All Feeds"** option, and the LP optimizer excludes them from the formulation constraints.

### 3. Optimal Milk Yield Benchmarking & Alerts
* **Pop-Up Yield Check**: A modal prompt appears immediately upon calculating requirements:
  * If actual yield is below breed optimal benchmark: highlights the gap (e.g., `-1.5 L/day`) and explains how balanced feeding helps bridge it.
  * If actual yield meets or exceeds breed optimal benchmark: acknowledges good production and encourages sustained balanced feeding.
* **Persistent Top Banner**: When yield is below optimal, a sleek, compact horizontal banner stays pinned at the top throughout the session (Step 1, Step 2, and Results). When yield meets or exceeds optimal, the top banner is hidden.

### 4. Farmer Profiles & Improvement History
* Logged-in farmers can save their balanced feed plans directly to their profile.
* The farmer's dashboard tracks previous feeding rations, actual daily milk yield records, and daily feeding costs, helping farmers monitor productivity gains over time.
* **Veterinary Field Analysis**: Veterinary Experts and Admins can view all saved farmer feed plans across districts via `/admin/feed-plans` for field adoption studies and nutritional analysis.

### 5. Streamlined Farmer Wizard (No Technical Nutrient Clutter)
* **No Unnecessary Nutrient Math on Screen**: Technical nutrient calculations (DM, TDN, ME, CP, MP, RDP, RUP) are computed silently in the background for the Linear Programming optimizer. Farmers are not burdened with complex laboratory nutrient tables.
* **Direct Progression**: Farmers fill in simple animal parameters (type, breed, body weight, lactation stage, milk yield, fat %) and click **"Continue to Feed Ingredients →"** to immediately access the ingredient selection table.
* **Contained Ingredient Scrolling**: On Step 2, ingredients are contained within a dedicated scrollable table with handy **"↑ Prev"** and **"Next Feeds ↓"** toolbar buttons.

### 6. Database-Driven Multilingual Support (English & Telugu)
* **Code is 100% English**: All source code, API keys, database column names, and log messages are strictly in English.
* **All Translations in MySQL**: Language strings are stored in the `translations` table in MySQL (`en`, `te`, etc.).
* **Dynamic Scalability**: New language columns (e.g., Hindi, Kannada) can be added dynamically to the database without any code changes.
* **Veterinary Expert Access**: Veterinary Experts and Administrators can manage translations and language columns directly from the Control Center (`/admin/translations`).

### 7. Prioritized Feed Selection & Zero-Cost On-Farm Stock Optimizer
* **Interactive First Prompt in Step 2**: Immediately upon entering the ingredients step, the wizard asks the farmer: *"What feeds do you have available?"* and *"How much quantity (kg) do you have on hand?"*.
* **Daily Feeding & Stock Intake**:
  * **Daily Fed (kg/day)**: Farmers input what they currently give their animal daily.
  * **Total Stock (kg)**: Farmers enter the total quantity available in their barn or farm.
  * Both fields are directly editable inside the feeds table.
* **Multi-Tier Priority Optimization**:
  * **Priority 1 (On-Farm Stock, Quantity > 0)**: Feeds with declared stock are treated at **₹0 cost**. If the stock can sustain the ration for 30+ days, the pure **Quantity Optimizer** runs. If stock is insufficient for 30 days, stock quantities are utilized at ₹0 cost and supplemented.
  * **Priority 2 (Available in Local Market, Stock = 0)**: When a farmer marks feeds as available to him (e.g., 5 ingredients available locally) but currently has 0 stock, the LP solver prioritizes formulating the ration strictly from those local market feeds at regional prices.
  * **Priority 3 (Remaining Catalog Feeds)**: Catalog feeds not marked as available are held as lower-priority backups. The LP solver only supplements from them if the farmer's available feeds cannot satisfy mandatory ICAR nutritional standards (e.g. minimum green fodder share or protein balance).
* **Transparent Formulation Output**: The final recommendation clearly identifies feed sources with badges (`[from stock (free)]`, `Local Market Feed`, `Market Supplement`).

### 8. Live Nutrient Gap Analysis (Feed Plan Difference)
* **Real-Time Nutrient Evaluation**: As the farmer enters daily feeding amounts (`kg/day`), the system computes the actual nutrients delivered on a dry-matter basis:
  * **Dry Matter (DM, kg)**
  * **Energy (TDN, kg)**
  * **Crude Protein (CP, g)**
* **Direct ICAR Benchmark Comparison**: Compares currently fed nutrients directly against the animal's ICAR 2024 requirements in a clean 4-column table:
  * `Nutrient` | `Animal Needs (ICAR)` | `Current Daily Fed` | `Difference / Gap`
  * Clearly highlights nutritional deficits (e.g., `-391.8 g (Deficit)` in red) and balanced amounts in green.
* **Nutrient Gap Resolved on Results Page**:
  * The Results page layout presents **Daily Barn Ration & Feeding Schedule** first, followed immediately by the **Nutrient Gap Resolved** comparison.
  * Demonstrates how the optimizer bridged the farmer's initial daily feeding deficits to achieve 100% nutritional adequacy.

### 9. Complete Bilingual Localization (English & Telugu) & Clean UI
* **100% Telugu (తెలుగు) Coverage**: Every screen, button, input placeholder, table column, unit (`కిలోలు`, `గ్రాములు`), and nutritional guidance message has full Telugu translations stored in the MySQL database.
* **Dynamic Translation of Server Notifications**: Server notifications (e.g., supplemented feeds from the local market) are dynamically translated into Telugu with translated ingredient names.

---

## Veterinary Expert Consultation Pitch Deck

A dedicated, **single-page** pitch presentation has been generated at:
* **PowerPoint**: `../Livestock_Feed_Optimizer_Pitch.pptx`
* **PDF**: `../Livestock_Feed_Optimizer_Pitch.pdf`

It focuses exclusively on the key field questions and data needed from veterinary nutrition experts:
1. **Optimal Milk Yield Calculation & Influencing Factors**: Breed potential, lactation stage curves, and feeding economics.
2. **Practical Estimation of Body Weight**: Farmer field proxies (Shaeffer's heart-girth tape formula vs breed-standard defaults).
3. **Upper and Lower Inclusion Limits for Ingredients**: Mandatory minimum thresholds for green and dry fodder across production tiers.
4. **Handling Discontinuous Body Weight Values**: Continuous 2D linear interpolation vs metabolic body weight ($BW^{0.75}$) scaling.

---

## Where Data is Stored (MySQL 8.0)

All data is stored in the MySQL 8.0 database `feed_optimizer` running in Docker. No operational, nutritional, or reference data is hard-coded in files.

| Table | Content |
|---|---|
| `icar_requirements` | ICAR 2024 cattle and buffalo tables (DM, TDN, ME, CP, MP, RDP, RUP) |
| `feed_ingredients` | 30 vet-table feeds (DM, CP, TDN, Ca, P, max inclusion %) |
| `ingredient_regional_prices` | Regional and state default feed prices (INR per kg) |
| `milk_yield_levels` | Low / Medium / High classification cut-offs and concentrate ranges |
| `translations` | Database translations with scalable runtime language columns (`en`, `te`, etc.) |
| `users`, `refresh_tokens` | User accounts (Admin, Vet Expert, Farmer) and authentication tokens |
| `feed_plans`, `feed_plan_items` | Saved feed plans with full animal profiles and ration snapshots |
| `analytics_events` | Usage metrics and optimization events |

---

## Verification & Automated Tests

Run the full end-to-end smoke test suite:
```bash
cd server && npm run test:smoke
```
Includes 46 automated checks across authentication, ICAR requirement interpolation, cost and quantity optimization, stock fallbacks, PDF export, access control, and database translation management.
