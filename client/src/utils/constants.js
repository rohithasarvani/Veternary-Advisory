export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Punjab',
  'Haryana',
  'Uttar Pradesh',
  'Rajasthan',
  'Gujarat',
  'Maharashtra',
  'Karnataka',
  'Tamil Nadu',
  'Bihar',
  'Madhya Pradesh',
  'West Bengal',
  'Kerala',
].map((s) => ({ value: s, label: s }));

export const LACTATION_STAGES = [
  { value: 'EARLY', label: 'Early (0–3 months)' },
  { value: 'MID', label: 'Mid (3–6 months)' },
  { value: 'LATE', label: 'Late (6–9 months)' },
  { value: 'DRY', label: 'Dry' },
];

export const NUTRIENT_LABELS = {
  protein_g: 'Protein (g)',
  tdn_kg: 'TDN (kg)',
  energy_mcal: 'ME (Mcal)',
  cp_g: 'Crude Protein (g)',
  mp_g: 'Metabolizable Protein (g)',
  rdp_g: 'RDP (g)',
  rup_g: 'RUP (g)',
  calcium_g: 'Calcium (g)',
  phosphorus_g: 'Phosphorus (g)',
};

export function gapSeverity(gapValue, requirementValue) {
  if (!requirementValue) return 'green';
  const ratio = gapValue / requirementValue;
  if (ratio <= 0.01) return 'green';
  if (ratio < 0.3) return 'amber';
  return 'red';
}

export function formatINR(amount) {
  if (amount === null || amount === undefined) return '—';
  return `₹${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || fallback;
}

export function getErrorCode(err) {
  return err?.response?.data?.error;
}

export const CATEGORY_LABELS = {
  GREEN_FODDER: 'Green fodder',
  DRY_FODDER: 'Dry fodder',
  LEGUME_GREEN_FODDER: 'Legume green fodder',
  CONCENTRATE: 'Concentrate',
};

export const OPTIMIZER_LABELS = {
  QUANTITY: 'Quantity plan (uses your stock)',
  COST: 'Minimum cost plan',
  COST_FALLBACK: 'Minimum cost plan (stock supplemented)',
};
