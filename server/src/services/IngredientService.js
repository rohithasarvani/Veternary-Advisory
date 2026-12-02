const fs = require('fs');
const path = require('path');
const Repo = require('../repositories/IngredientRepository');
const UserRepository = require('../repositories/UserRepository');
const ApiError = require('../utils/ApiError');

const CATEGORIES = ['GREEN_FODDER', 'DRY_FODDER', 'LEGUME_GREEN_FODDER', 'CONCENTRATE'];
const NUTRIENT_FIELDS = ['dry_matter_pct', 'crude_protein_pct', 'tdn_pct', 'calcium_pct', 'phosphorus_pct', 'max_inclusion_pct'];

function validate(data, partial) {
  if (!partial || data.category !== undefined) {
    if (!CATEGORIES.includes(data.category)) throw new ApiError(400, 'INVALID_CATEGORY', `Category must be one of ${CATEGORIES.join(', ')}.`);
  }
  if (!partial && !data.name) throw new ApiError(400, 'NAME_REQUIRED', 'Ingredient name is required.');
  NUTRIENT_FIELDS.forEach((f) => {
    if (partial && data[f] === undefined) return;
    const v = Number(data[f]);
    if (!Number.isFinite(v) || v < 0 || v > 100) throw new ApiError(400, 'INVALID_NUTRIENT', `${f} must be a number between 0 and 100.`);
    if ((f === 'dry_matter_pct' || f === 'max_inclusion_pct') && v === 0) throw new ApiError(400, 'INVALID_NUTRIENT', `${f} must be above 0.`);
  });
}

function parseCsvPrices(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const firstLine = lines[0].toLowerCase();
  const hasHeader = firstLine.includes('name') || firstLine.includes('ingredient') || firstLine.includes('feed') || firstLine.includes('price');
  const startIdx = hasHeader ? 1 : 0;
  const headers = hasHeader
    ? lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, '').toLowerCase())
    : ['name', 'price', 'state', 'district'];

  const rows = [];
  for (let i = startIdx; i < lines.length; i++) {
    const vals = lines[i].split(',').map((v) => v.trim().replace(/^["']|["']$/g, ''));
    if (!vals.some(Boolean)) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] || '';
    });
    const name = obj.name || obj.ingredient || obj.feed || vals[0] || '';
    const price = obj.price != null ? obj.price : (obj.price_per_kg != null ? obj.price_per_kg : (obj.rate != null ? obj.rate : vals[1]));
    const state = obj.state || vals[2] || '';
    const district = obj.district || vals[3] || '';
    rows.push({ name, price, state, district });
  }
  return rows;
}

function normalizeJsonPrices(data) {
  if (Array.isArray(data)) {
    return data.map((item) => ({
      name: item.name || item.ingredient || item.feed,
      price: item.price != null ? item.price : item.price_per_kg,
      state: item.state || null,
      district: item.district || null,
    }));
  }
  if (data && typeof data === 'object') {
    const target = data.prices && typeof data.prices === 'object' ? data.prices : data;
    return Object.entries(target)
      .filter(([_, v]) => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v))))
      .map(([name, price]) => ({ name, price: Number(price), state: null, district: null }));
  }
  return [];
}

function parseCsvIngredients(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const firstLine = lines[0].toLowerCase();
  const hasHeader = firstLine.includes('name') || firstLine.includes('category');
  const startIdx = hasHeader ? 1 : 0;
  const headers = hasHeader
    ? lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, '').toLowerCase())
    : ['name', 'category', 'dry_matter_pct', 'crude_protein_pct', 'tdn_pct', 'calcium_pct', 'phosphorus_pct', 'max_inclusion_pct'];

  const rows = [];
  for (let i = startIdx; i < lines.length; i++) {
    const vals = lines[i].split(',').map((v) => v.trim().replace(/^["']|["']$/g, ''));
    if (!vals.some(Boolean)) continue;
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = vals[idx] || ''; });
    rows.push(obj);
  }
  return rows;
}

function normalizeJsonIngredients(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.ingredients)) return data.ingredients;
  if (data && typeof data === 'object') {
    return Object.values(data).filter((x) => x && typeof x === 'object');
  }
  return [];
}

class IngredientService {
  list(active) {
    return Repo.listActive(active === undefined ? true : active === 'true');
  }

  async regionOf(mobile) {
    const u = await UserRepository.findByMobile(mobile);
    return { state: u && u.state, district: u && u.district };
  }

  // Active ingredients with their default price for the farmer's region (BR-05 fallback chain).
  async catalog({ state, district }) {
    const rows = await Repo.listActive(true);
    return Promise.all(
      rows.map(async (r) => ({ ...r.get({ plain: true }), default_price_per_kg: await Repo.resolvePrice(r.id, state, district) }))
    );
  }

  async get(id) {
    const x = await Repo.findById(id);
    if (!x) throw new ApiError(404, 'INGREDIENT_NOT_FOUND', 'Ingredient not found.');
    return x;
  }

  async create(data, actor) {
    validate(data, false);
    if (await Repo.findByNameCaseInsensitive(data.name)) throw new ApiError(409, 'DUPLICATE_NAME', 'Ingredient already exists.');
    return Repo.create({ ...data, created_by: actor, updated_by: actor });
  }

  async update(id, data, actor) {
    await this.get(id);
    validate(data, true);
    const { id: _ignore, active: _active, created_by: _cb, ...safe } = data;
    await Repo.update(id, { ...safe, updated_by: actor });
    return this.get(id);
  }

  async deactivate(id, actor) {
    await this.get(id);
    await Repo.deactivate(id, actor);
    return { message: 'Ingredient deactivated.' };
  }

  getPrices(id) {
    return this.get(id).then(() => Repo.getPrices(id));
  }

  async upsertPrice(id, data, actor) {
    const price = Number(data.price_per_kg);
    if (!(price > 0)) throw new ApiError(400, 'INVALID_PRICE', 'Price must be a positive number.');
    await this.get(id);
    return Repo.upsertPrice({ ingredient_id: id, state: data.state, district: data.district, price_per_kg: price, updated_by: actor });
  }

  /**
   * Bulk upload prices from CSV or JSON.
   * Updates database ingredient_regional_prices and syncs server/data/default_ingredient_prices.json.
   */
  async bulkUploadPrices({ format = 'auto', content }, actor) {
    let rows = [];
    if (typeof content === 'string') {
      const trimmed = content.trim();
      if (format === 'json' || trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          rows = normalizeJsonPrices(parsed);
        } catch (e) {
          throw new ApiError(400, 'INVALID_JSON', 'Failed to parse JSON content: ' + e.message);
        }
      } else {
        rows = parseCsvPrices(trimmed);
      }
    } else if (typeof content === 'object') {
      rows = normalizeJsonPrices(content);
    } else {
      throw new ApiError(400, 'INVALID_CONTENT', 'Content must be a CSV string or JSON object/array.');
    }

    if (!rows.length) {
      throw new ApiError(400, 'NO_DATA', 'No price entries found in uploaded data.');
    }

    let updated = 0;
    let inserted = 0;
    const errors = [];
    const nationalUpdates = {};

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rawName = String(row.name || row.ingredient || row.feed || '').trim();
      const price = Number(row.price != null ? row.price : (row.price_per_kg != null ? row.price_per_kg : row.rate));
      if (!rawName) {
        errors.push(`Row ${i + 1}: Missing ingredient name.`);
        continue;
      }
      if (!Number.isFinite(price) || price <= 0) {
        errors.push(`Row ${i + 1} (${rawName}): Price must be a positive number (got ${row.price}).`);
        continue;
      }

      const ing = await Repo.findByNameCaseInsensitive(rawName);
      if (!ing) {
        errors.push(`Row ${i + 1} (${rawName}): Ingredient not found in database.`);
        continue;
      }

      const state = row.state ? String(row.state).trim() : null;
      const district = row.district ? String(row.district).trim() : null;

      try {
        const res = await Repo.upsertPrice({
          ingredient_id: ing.id,
          state: state || null,
          district: district || null,
          price_per_kg: price,
          updated_by: actor,
        });
        if (res.isNewRecord) inserted++; else updated++;

        if (!state && !district) {
          nationalUpdates[ing.name] = price;
        }
      } catch (err) {
        errors.push(`Row ${i + 1} (${rawName}): ${err.message}`);
      }
    }

    // Update server/data/default_ingredient_prices.json
    try {
      const pricesFilePath = path.resolve(__dirname, '../../data/default_ingredient_prices.json');
      if (fs.existsSync(pricesFilePath) && Object.keys(nationalUpdates).length > 0) {
        const fileContent = JSON.parse(fs.readFileSync(pricesFilePath, 'utf8'));
        if (!fileContent.prices) fileContent.prices = {};
        Object.entries(nationalUpdates).forEach(([k, v]) => {
          fileContent.prices[k] = v;
        });
        fs.writeFileSync(pricesFilePath, JSON.stringify(fileContent, null, 1) + '\n');
      }
    } catch (fsErr) {
      console.warn('Could not update default_ingredient_prices.json:', fsErr.message);
    }

    return {
      success: true,
      total_rows: rows.length,
      updated,
      inserted,
      errors,
    };
  }

  /**
   * Bulk upload ingredients from CSV or JSON.
   * Updates database feed_ingredients and syncs server/data/vet_feed_fodder_table.json.
   */
  async bulkUploadIngredients({ format = 'auto', content }, actor) {
    let rows = [];
    if (typeof content === 'string') {
      const trimmed = content.trim();
      if (format === 'json' || trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          rows = normalizeJsonIngredients(parsed);
        } catch (e) {
          throw new ApiError(400, 'INVALID_JSON', 'Failed to parse JSON content: ' + e.message);
        }
      } else {
        rows = parseCsvIngredients(trimmed);
      }
    } else if (typeof content === 'object') {
      rows = normalizeJsonIngredients(content);
    } else {
      throw new ApiError(400, 'INVALID_CONTENT', 'Content must be a CSV string or JSON object/array.');
    }

    if (!rows.length) {
      throw new ApiError(400, 'NO_DATA', 'No ingredient entries found in uploaded data.');
    }

    let updated = 0;
    let created = 0;
    const errors = [];
    const savedIngredients = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const name = String(row.name || '').trim();
      const rawCategory = String(row.category || '').toUpperCase().trim();
      const category = rawCategory.replace(/\s+/g, '_');

      if (!name) {
        errors.push(`Row ${i + 1}: Missing ingredient name.`);
        continue;
      }
      if (!CATEGORIES.includes(category)) {
        errors.push(`Row ${i + 1} (${name}): Invalid category '${rawCategory}'. Allowed: ${CATEGORIES.join(', ')}`);
        continue;
      }

      const dm_pct = Number(row.dry_matter_pct != null ? row.dry_matter_pct : (row.dm_pct != null ? row.dm_pct : 90));
      const cp_pct = Number(row.crude_protein_pct != null ? row.crude_protein_pct : (row.cp_pct != null ? row.cp_pct : 10));
      const tdn_pct = Number(row.tdn_pct != null ? row.tdn_pct : 60);
      const ca_pct = Number(row.calcium_pct != null ? row.calcium_pct : (row.ca_pct != null ? row.ca_pct : 0.5));
      const p_pct = Number(row.phosphorus_pct != null ? row.phosphorus_pct : (row.p_pct != null ? row.p_pct : 0.3));
      const max_incl_pct = Number(row.max_inclusion_pct != null ? row.max_inclusion_pct : (row.max_pct != null ? row.max_pct : 45));

      const payload = {
        name,
        category,
        dry_matter_pct: dm_pct,
        crude_protein_pct: cp_pct,
        tdn_pct,
        calcium_pct: ca_pct,
        phosphorus_pct: p_pct,
        max_inclusion_pct: max_incl_pct,
        source_note: row.source_note || null,
      };

      try {
        validate(payload, false);
        const existing = await Repo.findByNameCaseInsensitive(name);
        if (existing) {
          await Repo.update(existing.id, { ...payload, updated_by: actor });
          updated++;
        } else {
          await Repo.create({ ...payload, created_by: actor, updated_by: actor });
          created++;
        }
        savedIngredients.push(payload);
      } catch (err) {
        errors.push(`Row ${i + 1} (${name}): ${err.message}`);
      }
    }

    // Update server/data/vet_feed_fodder_table.json
    try {
      const feedsFilePath = path.resolve(__dirname, '../../data/vet_feed_fodder_table.json');
      if (fs.existsSync(feedsFilePath) && savedIngredients.length > 0) {
        const fileContent = JSON.parse(fs.readFileSync(feedsFilePath, 'utf8'));
        if (!Array.isArray(fileContent.ingredients)) fileContent.ingredients = [];
        savedIngredients.forEach((item) => {
          const idx = fileContent.ingredients.findIndex(
            (x) => x.name.toLowerCase() === item.name.toLowerCase()
          );
          if (idx >= 0) {
            fileContent.ingredients[idx] = { ...fileContent.ingredients[idx], ...item };
          } else {
            fileContent.ingredients.push(item);
          }
        });
        fs.writeFileSync(feedsFilePath, JSON.stringify(fileContent, null, 1) + '\n');
      }
    } catch (fsErr) {
      console.warn('Could not update vet_feed_fodder_table.json:', fsErr.message);
    }

    return {
      success: true,
      total_rows: rows.length,
      updated,
      created,
      errors,
    };
  }
}

module.exports = new IngredientService();
