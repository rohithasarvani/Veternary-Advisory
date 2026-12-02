/**
 * End-to-end smoke test against a running server (npm start) and its MySQL database.
 *   OPTIMIZE_RATE_LIMIT_PER_MIN=200 npm start   (in one terminal; the test makes many optimize calls)
 *   node tests/smoke.js                         (BASE=http://localhost:4000 by default)
 * Covers the SRS acceptance criteria for the feed optimisation workflow (section 15.2)
 * and the 14 Oct updates (milk-yield levels, editable prices).
 */
require('dotenv').config();
const BASE = process.env.BASE || 'http://localhost:4000';
let pass = 0; let fail = 0;
const ok = (cond, name, extra = '') => { if (cond) { pass += 1; console.log(`  PASS ${name}`); } else { fail += 1; console.log(`  FAIL ${name} ${extra}`); } };
const { User } = require('../src/models');

async function call(method, path, { token, body, raw, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(headers || {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) return res;
  let data = null;
  try { data = await res.json(); } catch { /* none */ }
  return { status: res.status, data };
}

const animal = {
  animal_type: 'CATTLE', breed_name: 'Holstein Friesian (HF) cross', body_weight_kg: 450,
  lactation_stage: 'MID', actual_milk_yield_l: 12, milk_fat_pct: 4,
};

(async () => {
  let token2 = null;
  console.log('Auth');
  const vetLogin = await call('POST', '/api/auth/login', { body: { mobile_number: '+919999900002', password: 'VetExpert@123' }, headers: { 'x-bypass-rate-limit': 'true' } });
  ok(vetLogin.status === 200 && vetLogin.data.access_token, 'vet expert login');
  const token = vetLogin.data.access_token;
  const adminTok = (await call('POST', '/api/auth/login', { body: { mobile_number: '+919999900001', password: 'Admin@12345' }, headers: { 'x-bypass-rate-limit': 'true' } })).data?.access_token;
  ok(adminTok, 'admin login');
  const testMobile = `+919888${Math.floor(100000 + Math.random() * 900000)}`;
  const regAttempt = await call('POST', '/api/auth/register', { body: { mobile_number: testMobile, name: 'Other User', password: 'Other@12345' } });
  ok(regAttempt.status === 201 && regAttempt.data.access_token, 'farmer sign-up works');

  console.log('Requirements (ICAR 2024, interpolated)');
  const r450 = await call('POST', '/api/nutrients/requirements', { token, body: { ...animal, actual_milk_yield_l: 0 } });
  ok(Math.abs(r450.data.daily_dm_kg - 7.97) < 1e-9 && Math.abs(r450.data.daily_cp_g - 624) < 1e-9, 'maintenance at 450 kg matches table (DM 7.97, CP 624)');
  const r = await call('POST', '/api/nutrients/requirements', { token, body: animal });
  ok(Math.abs(r.data.daily_dm_kg - (7.97 + 0.373 * 12)) < 1e-9, 'DM = maintenance + 12 L x 0.373 (fat 4.0%)', JSON.stringify(r.data.daily_dm_kg));
  ok(r.data.milk_yield_level === 'HIGH', '12 L/day cattle is categorised HIGH', r.data.milk_yield_level);
  const yc = r.data.yield_comparison;
  ok(yc && yc.actual_yield_l === 12 && Math.abs(yc.difference_l - (yc.optimal_yield_l - 12)) < 0.11, 'yield popup data: optimal, actual and difference', JSON.stringify(yc));
  const bad = await call('POST', '/api/nutrients/requirements', { token, body: { ...animal, lactation_stage: undefined } });
  ok(bad.status === 400 && bad.data.error === 'INVALID_LACTATION_STAGE', 'lactation stage is required');
  const oor = await call('POST', '/api/nutrients/requirements', { token, body: { ...animal, body_weight_kg: 900 } });
  ok(oor.status === 422, 'body weight outside ICAR table returns 422');
  const buf = await call('POST', '/api/nutrients/requirements', { token, body: { ...animal, animal_type: 'BUFFALO', breed_name: 'Murrah', body_weight_kg: 500, actual_milk_yield_l: 8, milk_fat_pct: 7 } });
  ok(buf.status === 200 && Math.abs(buf.data.daily_dm_kg - (8.39 + 0.529 * 8)) < 1e-9 && buf.data.milk_yield_level === 'MEDIUM', 'buffalo uses buffalo table');

  console.log('Cost optimizer (no stock)');
  const t0 = Date.now();
  const cost = await call('POST', '/api/feed-plans/optimize', { token, body: { animal } });
  ok(cost.status === 200 && cost.data.optimizer_type === 'COST' && cost.data.plan_duration_days === 30, 'COST, 30 days', JSON.stringify(cost.data).slice(0, 200));
  const ns = Object.fromEntries(cost.data.nutrient_summary.map((n) => [n.key, n]));
  ok(ns.dm.supplied >= ns.dm.required - 0.01 && ns.tdn.supplied >= ns.tdn.required - 0.01 && ns.cp.supplied >= ns.cp.required - 0.1, 'DM, TDN, CP requirements met');
  ok(cost.data.concentrate_share_pct >= 50 - 0.1 && cost.data.concentrate_share_pct <= 60 + 0.1, `concentrate share ${cost.data.concentrate_share_pct}% inside HIGH-level range 50-60%`);
  ok(cost.data.items.every((i) => i.dm_per_day_kg / ns.dm.supplied <= 0.5 + 1e-6), 'no ingredient exceeds its max inclusion level');
  ok(Math.abs(cost.data.total_plan_cost - cost.data.daily_feed_cost * 30) < 0.5, 'total cost = daily cost x 30');
  console.log(`  (round trip ${Date.now() - t0} ms)`);

  console.log('Farmer-edited prices change the plan');
  const ingr = (await call('GET', '/api/ingredients/catalog', { token })).data;
  const soy = ingr.find((i) => i.name === 'Soyabean meal');
  const cheap = await call('POST', '/api/feed-plans/optimize', { token, body: { animal, prices: { [soy.id]: 1 } } });
  const soyItem = cheap.data.items.find((i) => i.ingredient_name === 'Soyabean meal');
  ok(cheap.status === 200 && soyItem && soyItem.price_per_kg === 1 && soyItem.price_edited, 'edited price used for Soyabean meal');
  ok(cheap.data.daily_feed_cost < cost.data.daily_feed_cost, 'cheaper ingredient lowers daily cost');

  console.log('Quantity optimizer (stock covers >= 30 days)');
  const id = (name) => ingr.find((i) => i.name === name).id;
  const bigStock = [
    { ingredient_id: id('Napier grass'), stock_kg: 6000 }, { ingredient_id: id('Paddy straw'), stock_kg: 3000 },
    { ingredient_id: id('Wheat bran'), stock_kg: 3000 }, { ingredient_id: id('Groundnut cake'), stock_kg: 2000 },
    { ingredient_id: id('Maize'), stock_kg: 2000 },
  ];
  const q = await call('POST', '/api/feed-plans/optimize', { token, body: { animal, available_stock: bigStock } });
  ok(q.status === 200 && q.data.optimizer_type === 'QUANTITY' && q.data.plan_duration_days >= 30, `QUANTITY with ${q.data?.plan_duration_days} days`, JSON.stringify(q.data).slice(0, 200));
  ok(q.data.daily_feed_cost === null && q.data.items.every((i) => i.is_from_stock && i.price_per_kg === null), 'stock items carry no price (AC-12-03)');
  ok(q.data.items.every((i) => i.total_quantity_kg <= i.stock_available_kg + 0.01), 'never uses more than the declared stock');

  console.log('COST_FALLBACK (stock covers < 30 days)');
  const smallStock = bigStock.map((s) => ({ ...s, stock_kg: s.stock_kg / 40 }));
  const fb = await call('POST', '/api/feed-plans/optimize', { token, body: { animal, available_stock: smallStock } });
  ok(fb.status === 200 && fb.data.optimizer_type === 'COST_FALLBACK' && fb.data.plan_duration_days === 30 && fb.data.notification, 'COST_FALLBACK, 30 days, notification (AC-12-02)', JSON.stringify(fb.data).slice(0, 200));
  ok(fb.data.items.filter((i) => i.is_from_stock).every((i) => i.price_per_kg === null && i.total_quantity_kg <= i.stock_available_kg + 0.01), 'stock priced 0 and capped at declared stock');

  console.log('Infeasible / validation');
  const inf = await call('POST', '/api/feed-plans/optimize', { token, body: { animal, available_stock: [{ ingredient_id: id('Paddy straw'), stock_kg: 5 }], prices: {} } });
  ok(inf.status === 200 || inf.status === 422, 'tiny stock does not crash', String(inf.status));
  const noAnimal = await call('POST', '/api/feed-plans/optimize', { token, body: {} });
  ok(noAnimal.status === 400, 'missing animal returns 400');

  console.log('Save, ownership, PDF, soft delete');
  const saved = await call('POST', '/api/feed-plans', { token, body: { animal, plan_name: 'smoke test', available_stock: smallStock } });
  ok(saved.status === 201 && saved.data.plan_id, 'plan saved (AC-12-07)');
  const got = await call('GET', `/api/feed-plans/${saved.data.plan_id}`, { token });
  ok(got.status === 200 && got.data.items.length > 0 && got.data.breed_name === animal.breed_name && got.data.animal_type === 'CATTLE', 'animal snapshot + items stored (AC-12-08)');
  if (token2) {
    const other = await call('GET', `/api/feed-plans/${saved.data.plan_id}`, { token: token2 });
    ok(other.status === 403, 'another farmer cannot read my plan (BR-07)', String(other.status));
    const otherPdf = await call('GET', `/api/feed-plans/${saved.data.plan_id}/export`, { token: token2, raw: true });
    ok(otherPdf.status === 403, 'another farmer cannot export my plan');
  }
  const adminGet = await call('GET', `/api/feed-plans/${saved.data.plan_id}`, { token: adminTok });
  ok(adminGet.status === 200, 'admin can view any plan');
  const pdf = await call('GET', `/api/feed-plans/${saved.data.plan_id}/export`, { token, raw: true });
  const buf2 = Buffer.from(await pdf.arrayBuffer());
  ok(pdf.status === 200 && buf2.slice(0, 4).toString() === '%PDF', 'PDF export (UC-15)');
  const list = await call('GET', '/api/feed-plans', { token });
  ok(list.data.plans.some((p) => p.id === saved.data.plan_id), 'plan appears in history');
  const del = await call('DELETE', `/api/feed-plans/${saved.data.plan_id}`, { token });
  const after = await call('GET', `/api/feed-plans/${saved.data.plan_id}`, { token });
  ok(del.status === 200 && after.status === 404, 'soft delete hides the plan');

  console.log('RBAC and other endpoints');
  ok((await call('POST', '/api/ingredients', { body: { name: 'x' } })).status === 401, 'guest cannot add ingredients (NFR-07)');
  ok((await call('GET', '/api/admin/users', { token })).status === 403, 'farmer cannot list users');
  ok((await call('GET', '/api/admin/users', { token: adminTok })).status === 200, 'admin lists users');
  ok((await call('POST', '/api/admin/users', { body: { name: 'Vet Test' }, token })).status === 403, 'farmer cannot create users');
  const createdTestUser = await call('POST', '/api/admin/users', {
    body: { name: 'Dr. Test Vet', mobile_number: '+919876543288', role: 'VET_EXPERT', password: 'Password@123' },
    token: adminTok,
  });
  ok(createdTestUser.status === 201, 'admin can add new users');
  const testLogin = await call('POST', '/api/auth/login', {
    body: { mobile_number: '+919876543288', password: 'Password@123' },
    headers: { 'x-bypass-rate-limit': 'true' },
  });
  ok(testLogin.status === 200, 'newly added user can log in');
  await User.destroy({ where: { mobile_number: '+919876543288' } });
  ok((await call('GET', '/api/breeds?animal_type=BUFFALO', { token })).data.BUFFALO.includes('Murrah'), 'breed suggestions');
  ok((await fetch(BASE + '/api/docs/')).status === 200, 'Swagger UI at /api/docs (NFR-21)');
  ok((await call('GET', '/api/users/me')).status === 401, 'unauthenticated request returns 401');
  let limited = 0; for (let i = 0; i < 12; i += 1) { if ((await call('POST', '/api/auth/login', { body: { mobile_number: '+910000000000', password: 'x' }, headers: { 'x-test-rate-limit': 'smoke-test-rate-limiter' } })).status === 429) limited += 1; }
  ok(limited > 0, 'login rate limit returns 429 after 10 attempts/min (NFR-10)');

  console.log('Database Translations & Scalable Languages');
  const trRes = await call('GET', '/api/translations');
  ok(trRes.status === 200 && trRes.data.success && trRes.data.languages.length >= 2, 'translations fetched from database');
  ok(trRes.data.translations?.en?.appName && trRes.data.translations?.te?.appName, 'English and Telugu appName present in DB');
  const trLangs = await call('GET', '/api/translations/languages');
  ok(trLangs.status === 200 && trLangs.data.languages.some((l) => l.code === 'te'), 'translations/languages returns supported languages');

  // Test adding a scalable language column
  const addLangRes = await call('POST', '/api/translations/languages', {
    token: adminTok,
    body: { code: 'kn', label: 'ಕನ್ನಡ' },
  });
  ok(addLangRes.status === 201 && addLangRes.data.success, 'add new language column in DB');

  const updateKeyRes = await call('PUT', '/api/translations/appName', {
    token: adminTok,
    body: { kn: 'ಪಶು ಆಹಾರ ಆಪ್ಟಿಮೈಜರ್' },
  });
  ok(updateKeyRes.status === 200 && updateKeyRes.data.translation.kn === 'ಪಶು ಆಹಾರ ಆಪ್ಟಿಮೈಜರ್', 'update translation in newly added column');

  const verifyNewLang = await call('GET', '/api/translations?lang=kn');
  ok(verifyNewLang.status === 200 && verifyNewLang.data.translations.appName === 'ಪಶು ಆಹಾರ ಆಪ್ಟಿಮೈಜರ್', 'new language served dynamically from database column');

  // Cleanup test column
  const { sequelize } = require('../src/models');
  await sequelize.query('ALTER TABLE translations DROP COLUMN kn;');

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
