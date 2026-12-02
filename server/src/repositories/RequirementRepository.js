const { IcarRequirement, MilkYieldLevel } = require('../models');

class RequirementRepository {
  async icarRows(animalType, rowType) {
    const rows = await IcarRequirement.findAll({
      where: { animal_type: animalType, row_type: rowType },
      order: [['key_value', 'ASC']],
    });
    return rows.map((r) => r.get({ plain: true }));
  }

  async milkLevels(animalType) {
    const rows = await MilkYieldLevel.findAll({ where: { animal_type: animalType }, order: [['min_l', 'ASC']] });
    return rows.map((r) => r.get({ plain: true }));
  }
}

module.exports = new RequirementRepository();
