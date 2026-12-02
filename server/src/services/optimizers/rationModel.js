/**
 * Shared LP model builder for the Quantity and Cost optimizers.
 *
 * Units
 *   decision variable d_i = kilograms of DRY MATTER of ingredient i per day.
 *   CP, TDN, Ca and P in the vet feed table are percentages of dry matter, so
 *   nutrient supply is linear in d_i:
 *       TDN (kg) = d_i * tdn%/100        CP (g) = d_i * cp% * 10
 *       Ca  (g)  = d_i * ca%  * 10       P  (g) = d_i * p%  * 10
 *   Fresh (as-fed) kg = d_i / (dry_matter_pct/100). Prices are INR per fresh kg.
 *
 * Constraints (all per day)
 *   - dry matter between the ICAR requirement and `max_dm_overshoot_factor` times it
 *   - TDN >= requirement, CP >= requirement (Ca, P only if a requirement exists)
 *   - concentrate share of ration DM within the range for the animal's milk-yield level
 *     (vet table note: concentrate is 40 to 60 percent of the ration as per milk yield)
 *   - green fodder (incl. legume) and dry fodder each at least a minimum share of DM
 *     (vet table note: ration should include green fodder, dry fodder and concentrate)
 *   - each ingredient at most its "maximum inclusion level" as a share of ration DM
 */
const GREEN = ['GREEN_FODDER', 'LEGUME_GREEN_FODDER'];

function varName(i) {
  return `d${i}`;
}

function share(vars, predicate, fraction, sign) {
  // sign = +1 : sum(selected) - fraction * total  (use with <= 0  for max share)
  // sign = -1 : fraction * total - sum(selected)  (use with <= 0  for min share)
  const coeffs = {};
  vars.forEach((v, i) => {
    const inSet = predicate(i) ? 1 : 0;
    coeffs[v] = sign * (inSet - fraction);
  });
  return coeffs;
}

/**
 * @param {object[]} list  ingredients: { id, name, category, dm_pct, tdn_pct, cp_pct, ca_pct, p_pct, max_incl_pct }
 */
function buildConstraints(list, req, concentrateRange, structure) {
  const vars = list.map((_, i) => varName(i));
  const constraints = [];
  const sumOf = (fn) => Object.fromEntries(list.map((x, i) => [vars[i], fn(x)]));

  constraints.push({ name: 'dm', coeffs: sumOf(() => 1), lb: req.daily_dm_kg, ub: req.daily_dm_kg * structure.max_dm_overshoot_factor });
  constraints.push({ name: 'tdn', coeffs: sumOf((x) => x.tdn_pct / 100), lb: req.daily_tdn_kg });
  constraints.push({ name: 'cp', coeffs: sumOf((x) => x.cp_pct * 10), lb: req.daily_cp_g });
  if (req.daily_calcium_g != null) constraints.push({ name: 'ca', coeffs: sumOf((x) => x.ca_pct * 10), lb: req.daily_calcium_g });
  if (req.daily_phosphorus_g != null) constraints.push({ name: 'p', coeffs: sumOf((x) => x.p_pct * 10), lb: req.daily_phosphorus_g });

  const isConc = (i) => list[i].category === 'CONCENTRATE';
  const isGreen = (i) => GREEN.includes(list[i].category);
  const isDry = (i) => list[i].category === 'DRY_FODDER';
  const [cMin, cMax] = concentrateRange.map((p) => p / 100);
  constraints.push({ name: 'conc_max', coeffs: share(vars, isConc, cMax, +1), ub: 0 });
  constraints.push({ name: 'conc_min', coeffs: share(vars, isConc, cMin, -1), ub: 0 });
  constraints.push({ name: 'green_min', coeffs: share(vars, isGreen, structure.min_green_fodder_pct_of_dm / 100, -1), ub: 0 });
  constraints.push({ name: 'dry_min', coeffs: share(vars, isDry, structure.min_dry_fodder_pct_of_dm / 100, -1), ub: 0 });

  list.forEach((x, i) => {
    const m = x.max_incl_pct / 100;
    if (m < 1) constraints.push({ name: `max_${i}`, coeffs: share(vars, (k) => k === i, m, +1), ub: 0 });
  });
  return { vars, constraints };
}

module.exports = { buildConstraints, varName, GREEN };
