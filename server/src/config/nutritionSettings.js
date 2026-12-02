/**
 * Ration structure and solver configuration parameters (ICAR 2024 / veterinary guidelines).
 */
const rationStructure = {
  min_green_fodder_pct_of_dm: 10,
  min_dry_fodder_pct_of_dm: 10,
  max_dm_overshoot_factor: 1.1,
  min_plan_days: 30,
  max_plan_days: 365,
  default_feeds_per_day: 2,
};

const yieldEstimate = {
  dmi_capacity_pct_of_body_weight: 3.0,
};

module.exports = rationStructure;
module.exports.yieldEstimate = yieldEstimate;
