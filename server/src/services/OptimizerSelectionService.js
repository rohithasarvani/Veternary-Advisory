/**
 * Automatic optimizer selection (SRS UC-12, BR-10, BR-11). The farmer never picks an optimizer.
 *
 *   stock declared and Quantity Optimizer reaches >= 30 days  -> QUANTITY
 *   stock declared but it cannot sustain 30 days              -> COST_FALLBACK (stock priced 0)
 *   no stock                                                  -> COST
 *
 * Prices: the farmer's edited price for an ingredient wins; otherwise the system default for the
 * farmer's district, then state, then national default (BR-05). Ingredients with no price at any
 * level are left out with a warning.
 */
const IngredientRepository = require('../repositories/IngredientRepository');
const QuantityOptimizer = require('./optimizers/QuantityOptimizerStrategy');
const CostOptimizer = require('./optimizers/CostOptimizerStrategy');
const structure = require('../config/nutritionSettings');
const ApiError = require('../utils/ApiError');

const round = (v, d = 3) => Number(Number(v).toFixed(d));

class OptimizerSelectionService {
  async generate({ requirements, prices = {}, available_stock = [], current_feeding = [], state, district, feeds_per_day, excluded_ingredients = [], available_ingredients = [] }) {
    const feeds = Number(feeds_per_day) > 0 ? Math.round(Number(feeds_per_day)) : structure.default_feeds_per_day;
    const stockMap = new Map();
    (available_stock || []).forEach((s) => {
      const id = Number(s.ingredient_id);
      const kg = Number(s.stock_kg);
      if (id && kg > 0) stockMap.set(id, (stockMap.get(id) || 0) + kg);
    });

    const currentFeedingMap = new Map();
    (current_feeding || []).forEach((c) => {
      const id = Number(c.ingredient_id);
      const kg = Number(c.daily_kg);
      if (id && kg > 0) currentFeedingMap.set(id, (currentFeedingMap.get(id) || 0) + kg);
    });

    const availableSet = new Set((available_ingredients || []).map(Number).filter((id) => id > 0));
    stockMap.forEach((_, id) => availableSet.add(id));

    const active = (await IngredientRepository.listActive(true)).map((m) => m.get({ plain: true }));
    for (const id of stockMap.keys()) {
      if (!active.find((a) => a.id === id)) throw new ApiError(400, 'UNKNOWN_STOCK_INGREDIENT', `Stock ingredient ${id} is not an active ingredient.`);
    }

    const excludedSet = new Set((excluded_ingredients || []).map(Number));
    const warnings = [];
    const all = [];
    for (const ing of active) {
      if (excludedSet.has(ing.id)) continue;
      const edited = Number(prices[ing.id]);
      const price = edited > 0 ? edited : await IngredientRepository.resolvePrice(ing.id, state, district);
      const inStock = stockMap.has(ing.id);
      if (price === null && !inStock) {
        warnings.push(`${ing.name} was left out because no price is available for it.`);
        continue;
      }
      all.push({
        id: ing.id,
        name: ing.name,
        category: ing.category,
        dm_pct: ing.dry_matter_pct,
        cp_pct: ing.crude_protein_pct,
        tdn_pct: ing.tdn_pct,
        ca_pct: ing.calcium_pct,
        p_pct: ing.phosphorus_pct,
        max_incl_pct: ing.max_inclusion_pct,
        price: price === null ? 0 : price,
        price_edited: edited > 0,
        ...(inStock ? { stock_kg: stockMap.get(ing.id) } : {}),
      });
    }
    if (!all.some((x) => x.stock_kg === undefined)) {
      // only stock ingredients are available and none has a price: cost mode cannot run
      if (!stockMap.size) throw new ApiError(422, 'NO_PRICES', 'No ingredient prices are available for your region.');
    }
    if (!all.length) throw new ApiError(422, 'NO_PRICES', 'No ingredient prices are available for your region.');

    const concentrateRange = requirements.concentrate_range_pct;
    const hasStock = stockMap.size > 0;
    let optimizerType;
    let plan = null;
    let notification = null;

    if (hasStock) {
      plan = await QuantityOptimizer.run({
        stockIngredients: all.filter((x) => x.stock_kg !== undefined),
        requirements,
        concentrateRange,
        structure,
      });
      if (plan) {
        optimizerType = 'QUANTITY';
        notification = 'Your feed plan was formulated entirely from your available on-farm stock (0 cost).';
      }
    }

    if (!plan) {
      // Priority Tier 1 & 2: First attempt to solve with ONLY the ingredients available to the farmer
      const availableList = availableSet.size > 0 ? all.filter((x) => availableSet.has(x.id)) : [];
      if (availableList.length > 0) {
        plan = await CostOptimizer.run({
          ingredients: availableList,
          requirements,
          concentrateRange,
          structure,
          fallback: hasStock,
        });
        if (plan) {
          optimizerType = hasStock ? 'COST_FALLBACK' : 'COST';
          if (hasStock) {
            notification = 'Your feed plan was formulated using your available on-farm stock (free) supplemented with prioritized feeds from your local market.';
          } else {
            notification = 'Your feed plan was formulated prioritizing the feeds available to you in your local market.';
          }
        }
      }

      // Priority Tier 3: If available list alone is not sufficient (e.g. missing required green fodder or protein), or no available set specified,
      // solve on all ingredients with priority penalty on non-available ingredients so remaining feeds are only supplemented if needed.
      if (!plan) {
        plan = await CostOptimizer.run({
          ingredients: all,
          requirements,
          concentrateRange,
          structure,
          fallback: hasStock,
          prioritySet: availableSet.size > 0 ? availableSet : null,
        });
        if (plan) {
          optimizerType = hasStock ? 'COST_FALLBACK' : 'COST';
          if (availableSet.size > 0) {
            const supplemented = all.filter((x) => (plan.dm_kg[x.id] || 0) > 1e-4 && !availableSet.has(x.id));
            if (supplemented.length > 0) {
              const names = supplemented.map((s) => s.name).join(', ');
              notification = `Your feed plan prioritizes your available feeds, and was supplemented with ${names} from the local market to satisfy ICAR nutrition requirements.`;
            } else if (hasStock) {
              notification = 'Your feed plan was formulated using your on-farm stock (free) and prioritized feeds from your local market.';
            } else {
              notification = 'Your feed plan was formulated prioritizing the feeds available to you in your local market.';
            }
          } else if (hasStock) {
            notification =
              'Your existing stock is insufficient for 1 month (30 days). The system has been supplemented with additional ingredients to ensure a 30-day sustainable plan.';
          }
        }
      }
    }

    if (!plan) {
      throw new ApiError(
        422,
        'INFEASIBLE',
        'No feasible feed plan found for these nutrient requirements, ingredient limits and stock. Try adding more ingredients to your stock or check the animal details.'
      );
    }

    let currentSupplied = null;
    if (currentFeedingMap.size > 0) {
      currentSupplied = { dm_kg: 0, tdn_kg: 0, cp_g: 0, ca_g: 0, p_g: 0 };
      for (const [id, kg] of currentFeedingMap.entries()) {
        const ing = active.find((a) => a.id === id);
        if (ing) {
          const dm = kg * (ing.dry_matter_pct / 100);
          const tdn = (dm * ing.tdn_pct) / 100;
          const cp = dm * ing.crude_protein_pct * 10;
          const ca = dm * ing.calcium_pct * 10;
          const p = dm * ing.phosphorus_pct * 10;
          currentSupplied.dm_kg += dm;
          currentSupplied.tdn_kg += tdn;
          currentSupplied.cp_g += cp;
          currentSupplied.ca_g += ca;
          currentSupplied.p_g += p;
        }
      }
    }

    return this.format({ plan, all, optimizerType, requirements, feeds, notification, warnings, hasStock, availableSet, currentSupplied });
  }

  format({ plan, all, optimizerType, requirements, feeds, notification, warnings, hasStock, availableSet, currentSupplied }) {
    const T = plan.days;
    const items = [];
    const supplied = { dm_kg: 0, tdn_kg: 0, cp_g: 0, ca_g: 0, p_g: 0 };
    let dailyCost = 0;

    for (const x of all) {
      const dm = plan.dm_kg[x.id] || 0;
      if (dm < 1e-4) continue;
      const fresh = dm / (x.dm_pct / 100);
      const fromStock = x.stock_kg !== undefined && (optimizerType === 'QUANTITY' || optimizerType === 'COST_FALLBACK');
      const isFree = fromStock; // stock is priced at zero
      const lineDaily = isFree ? null : fresh * x.price;
      if (lineDaily !== null) dailyCost += lineDaily;
      const isAvailable = availableSet ? availableSet.has(x.id) : false;
      const isSupplement = availableSet && availableSet.size > 0 && !isAvailable && !fromStock;
      const tdn = (dm * x.tdn_pct) / 100;
      const cp = dm * x.cp_pct * 10;
      const ca = dm * x.ca_pct * 10;
      const p = dm * x.p_pct * 10;
      supplied.dm_kg += dm; supplied.tdn_kg += tdn; supplied.cp_g += cp; supplied.ca_g += ca; supplied.p_g += p;
      items.push({
        ingredient_id: x.id,
        ingredient_name: x.name,
        category: x.category,
        quantity_per_day_kg: round(fresh),
        quantity_per_feed_kg: round(fresh / feeds),
        total_quantity_kg: round(fresh * T),
        dm_per_day_kg: round(dm, 4),
        is_from_stock: fromStock,
        is_available: isAvailable,
        is_supplement: isSupplement,
        stock_available_kg: x.stock_kg === undefined ? null : round(x.stock_kg),
        price_per_kg: isFree ? null : round(x.price, 2),
        price_edited: x.price_edited,
        cost_per_day: lineDaily === null ? null : round(lineDaily, 2),
        item_cost: lineDaily === null ? null : round(lineDaily * T, 2),
        tdn_contribution_kg: round(tdn, 4),
        protein_contribution_g: round(cp, 2),
        calcium_contribution_g: round(ca, 2),
        phosphorus_contribution_g: round(p, 2),
      });
    }
    items.sort((a, b) => b.dm_per_day_kg - a.dm_per_day_kg);

    const concentrateDm = items.filter((i) => i.category === 'CONCENTRATE').reduce((s, i) => s + i.dm_per_day_kg, 0);
    const costed = optimizerType !== 'QUANTITY';
    return {
      optimizer_type: optimizerType,
      plan_duration_days: T,
      feeds_per_day: feeds,
      has_stock: hasStock,
      daily_feed_cost: costed ? round(dailyCost, 2) : null,
      total_plan_cost: costed ? round(dailyCost * T, 2) : null,
      items,
      nutrient_summary: [
        {
          key: 'dm',
          label: 'Dry matter',
          unit: 'kg',
          required: round(requirements.daily_dm_kg, 2),
          supplied: round(supplied.dm_kg, 2),
          ...(currentSupplied ? { current_fed: round(currentSupplied.dm_kg, 2), gap_diff: round(currentSupplied.dm_kg - requirements.daily_dm_kg, 2) } : {}),
        },
        {
          key: 'tdn',
          label: 'TDN',
          unit: 'kg',
          required: round(requirements.daily_tdn_kg, 2),
          supplied: round(supplied.tdn_kg, 2),
          ...(currentSupplied ? { current_fed: round(currentSupplied.tdn_kg, 2), gap_diff: round(currentSupplied.tdn_kg - requirements.daily_tdn_kg, 2) } : {}),
        },
        {
          key: 'cp',
          label: 'Crude protein',
          unit: 'g',
          required: round(requirements.daily_cp_g, 1),
          supplied: round(supplied.cp_g, 1),
          ...(currentSupplied ? { current_fed: round(currentSupplied.cp_g, 1), gap_diff: round(currentSupplied.cp_g - requirements.daily_cp_g, 1) } : {}),
        },
        {
          key: 'ca',
          label: 'Calcium',
          unit: 'g',
          required: requirements.daily_calcium_g,
          supplied: round(supplied.ca_g, 1),
          ...(currentSupplied ? { current_fed: round(currentSupplied.ca_g, 1) } : {}),
        },
        {
          key: 'p',
          label: 'Phosphorus',
          unit: 'g',
          required: requirements.daily_phosphorus_g,
          supplied: round(supplied.p_g, 1),
          ...(currentSupplied ? { current_fed: round(currentSupplied.p_g, 1) } : {}),
        },
      ],
      current_feeding_summary: currentSupplied
        ? {
            dm_kg: round(currentSupplied.dm_kg, 2),
            tdn_kg: round(currentSupplied.tdn_kg, 2),
            cp_g: round(currentSupplied.cp_g, 1),
          }
        : null,
      concentrate_share_pct: supplied.dm_kg ? round((concentrateDm / supplied.dm_kg) * 100, 1) : 0,
      notification,
      warnings,
      note:
        'The supplied feed table gives DM, CP, TDN, Ca and P (percent of dry matter) but no ME values. ME, MP, RDP and RUP are shown as requirement references and are not used as LP constraints.',
    };
  }
}

module.exports = new OptimizerSelectionService();
