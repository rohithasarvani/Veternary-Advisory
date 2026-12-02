const { Op } = require('sequelize');
const { FeedIngredient, IngredientRegionalPrice } = require('../models');

const today = () => new Date().toISOString().slice(0, 10);

class IngredientRepository {
  listActive(active = true) {
    return FeedIngredient.findAll({ where: { active }, order: [['category', 'ASC'], ['name', 'ASC']] });
  }

  findById(id) {
    return FeedIngredient.findByPk(id);
  }

  findByNameCaseInsensitive(name, excludeId = null) {
    const where = { name: { [Op.like]: name } };
    if (excludeId) where.id = { [Op.ne]: excludeId };
    return FeedIngredient.findOne({ where });
  }

  create(data) {
    return FeedIngredient.create(data);
  }

  update(id, data) {
    return FeedIngredient.update(data, { where: { id } });
  }

  // Soft delete (BR-04).
  deactivate(id, actor) {
    return FeedIngredient.update({ active: false, updated_by: actor }, { where: { id } });
  }

  getPrices(id) {
    return IngredientRegionalPrice.findAll({ where: { ingredient_id: id }, order: [['state', 'ASC'], ['district', 'ASC']] });
  }

  async upsertPrice({ ingredient_id, state, district, price_per_kg, updated_by }) {
    const where = { ingredient_id, state: state || null, district: district || null };
    const existing = await IngredientRegionalPrice.findOne({ where });
    if (existing) {
      existing.price_per_kg = price_per_kg;
      existing.effective_date = today();
      existing.updated_by = updated_by || existing.updated_by;
      await existing.save();
      return existing;
    }
    return IngredientRegionalPrice.create({ ...where, price_per_kg, effective_date: today(), updated_by });
  }

  // Price fallback chain (BR-05): district, then state average, then national default.
  async resolvePrice(ingredientId, state, district) {
    const rows = await this.getPrices(ingredientId);
    const exact = district && rows.find((x) => x.state === state && x.district === district);
    if (exact) return Number(exact.price_per_kg);
    const stateRow = state && rows.find((x) => x.state === state && !x.district);
    if (stateRow) return Number(stateRow.price_per_kg);
    const national = rows.find((x) => !x.state && !x.district);
    return national ? Number(national.price_per_kg) : null;
  }
}

module.exports = new IngredientRepository();
