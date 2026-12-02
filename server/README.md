# Livestock Feed Optimizer API

Node.js, Express 4, Sequelize 6, MySQL 8.0, glpk.js. See the top-level README for setup and data storage.

- `src/config/database.js`: MySQL connection from `.env`. `src/config/ensureDatabase.js` creates the database if missing.
- `src/models`: tables. `src/repositories`: all database access.
- `src/services/NutrientService.js`: ICAR requirement lookup and interpolation (reads the database).
- `src/services/OptimizerSelectionService.js` and `src/services/optimizers/*`: Quantity, Cost and Cost-fallback LPs on a dry-matter basis; `src/lp/glpkSolver.js` wraps glpk.js.
- `data/*.json`: source copies of the vet tables and settings, loaded by `npm run seed`.
- `tests/smoke.js`: end-to-end API checks (`npm run test:smoke`).
