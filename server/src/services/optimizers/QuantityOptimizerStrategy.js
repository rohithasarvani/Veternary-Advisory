/**
 * Quantity Optimizer (SRS 12.1): the farmer has stock. Find the largest number of days D the
 * declared stock can sustain a nutritionally complete ration.
 *
 * The SRS objective "maximise D = min_i s_i / (x_i f)" is bilinear. Because feasibility is
 * monotone in D (a longer plan only tightens the per-ingredient daily caps s_i / D), the
 * maximum D is found exactly by binary search over whole days, solving one LP per step:
 *      d_i <= s_i * dm_i / D        (stock cap, in dry-matter kg/day)
 * Only ingredients the farmer has in stock are used.
 */
const { solve } = require('../../lp/glpkSolver');
const { buildConstraints, varName } = require('./rationModel');

class QuantityOptimizerStrategy {
  async run({ stockIngredients, requirements, concentrateRange, structure }) {
    const list = stockIngredients;
    if (!list.length) return null;
    const { vars, constraints } = buildConstraints(list, requirements, concentrateRange, structure);
    let solveMs = 0;

    const attempt = async (days) => {
      const upper = {};
      list.forEach((x, i) => { upper[varName(i)] = (x.stock_kg * (x.dm_pct / 100)) / days; });
      const res = await solve({ vars, upper, constraints });
      solveMs += res.ms;
      return res.status === 'OPTIMAL' ? res : null;
    };

    const minDays = structure.min_plan_days;
    if (!(await attempt(minDays))) return null; // stock cannot sustain the minimum plan -> COST_FALLBACK

    let lo = minDays;
    let hi = structure.max_plan_days;
    if (await attempt(hi)) {
      lo = hi;
    } else {
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (await attempt(mid)) lo = mid; else hi = mid;
      }
    }
    const best = await attempt(lo);
    return {
      days: lo,
      dm_kg: Object.fromEntries(list.map((x, i) => [x.id, best.x[varName(i)] || 0])),
      solve_ms: solveMs,
    };
  }
}

module.exports = new QuantityOptimizerStrategy();
