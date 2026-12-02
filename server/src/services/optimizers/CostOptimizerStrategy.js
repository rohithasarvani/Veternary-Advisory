/**
 * Cost Optimizer (SRS 12.2): minimise daily feed cost subject to the ration constraints.
 *
 *   COST           no stock; every ingredient is bought at its (default or farmer-edited) price.
 *   COST_FALLBACK  stock was too small for the minimum plan; stock ingredients cost 0 but cannot
 *                  exceed the declared stock over the plan period (d_i * T <= stock), other
 *                  ingredients are bought at their price (BR-12).
 *
 * Cost of one DM kg of ingredient i = price_per_fresh_kg / (dm_pct / 100).
 */
const { solve } = require('../../lp/glpkSolver');
const { buildConstraints, varName } = require('./rationModel');

class CostOptimizerStrategy {
  async run({ ingredients, requirements, concentrateRange, structure, fallback, prioritySet }) {
    const T = structure.min_plan_days;
    const { vars, constraints } = buildConstraints(ingredients, requirements, concentrateRange, structure);
    const cost = {};
    const upper = {};
    const PENALTY = 10000;
    ingredients.forEach((x, i) => {
      const fromStock = fallback && x.stock_kg !== undefined;
      const baseCost = fromStock ? 0 : x.price / (x.dm_pct / 100);
      const isPriority = !prioritySet || prioritySet.size === 0 || prioritySet.has(x.id);
      cost[varName(i)] = isPriority ? baseCost : baseCost + PENALTY;
      if (fromStock) upper[varName(i)] = (x.stock_kg * (x.dm_pct / 100)) / T;
    });
    const res = await solve({ vars, cost, upper, constraints });
    if (res.status !== 'OPTIMAL') return null;
    return {
      days: T,
      dm_kg: Object.fromEntries(ingredients.map((x, i) => [x.id, res.x[varName(i)] || 0])),
      solve_ms: res.ms,
    };
  }
}

module.exports = new CostOptimizerStrategy();
