# API contract (base path `/api`, interactive docs at `/api/docs`)

Auth: `POST /auth/register`, `/auth/register/verify`, `/auth/login` (10/min per IP), `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/forgot-password/verify`, `/auth/reset-password`.
Profile: `GET/PUT /users/me`. Admin: `GET /admin/users`, `PATCH /admin/users/:mobile/role|deactivate|reactivate`.

## POST `/nutrients/requirements`
Body: `animal_type` (CATTLE|BUFFALO), `breed_name`, `body_weight_kg`, `lactation_stage` (EARLY|MID|LATE|DRY), `actual_milk_yield_l`, `milk_fat_pct`.
Returns daily `daily_dm_kg, daily_tdn_kg, daily_me_mcal, daily_cp_g, daily_mp_g, daily_rdp_g, daily_rup_g`, `milk_yield_level`, `concentrate_range_pct`. `daily_calcium_g` and `daily_phosphorus_g` are null (not in the supplied ICAR table). No yield prediction is returned.

## GET `/breeds?animal_type=` , GET `/ingredients/catalog`
Breed suggestions; active ingredients with nutrient values and the default price for the user's region.

## POST `/feed-plans/optimize`
Body: `{ animal, prices?: {ingredientId: pricePerKg}, available_stock?: [{ingredient_id, stock_kg}], available_ingredients?: number[], feeds_per_day?, excluded_ingredients?: number[] }`.
Returns `optimizer_type` (QUANTITY | COST | COST_FALLBACK), `plan_duration_days`, `items[]`, `daily_feed_cost`, `total_plan_cost` (null for QUANTITY), `nutrient_summary[]`, `notification`, `warnings[]`. Errors: 422 `INFEASIBLE`, 422 `NO_PRICES`, 400 validation.

## POST `/feed-plans` , GET `/feed-plans` , GET|DELETE `/feed-plans/:id` , GET `/feed-plans/:id/export`
Same body as optimize plus optional `plan_name`; the server recomputes and stores the plan. Plans are visible only to their owner (admins see all). Export returns a PDF.

## Ingredients (VET_EXPERT or above for writes)
`GET /ingredients`, `GET /ingredients/:id`, `POST /ingredients`, `PUT /ingredients/:id`, `PATCH /ingredients/:id/deactivate`, `GET|PUT /ingredients/:id/prices` (`price_per_kg`, optional `state`, `district`).

## Database Translations & I18n
`GET /translations` (all keys and detected languages), `GET /translations?lang=<code>`, `GET /translations/languages`, `POST /translations/languages` (add new language column in DB, VET_EXPERT+), `PUT /translations/:key` (update translations across columns, VET_EXPERT+), `GET /translations/admin/table`.

Crop endpoints are intentionally absent in this version.
