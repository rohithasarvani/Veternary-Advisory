const { FeedPlan, FeedPlanItem, sequelize } = require('../models');

class FeedPlanRepository {
  // Plan and items are written in one transaction (NFR-20).
  createWithItems(planData, items) {
    return sequelize.transaction(async (t) => {
      const plan = await FeedPlan.create(planData, { transaction: t });
      if (items.length) {
        await FeedPlanItem.bulkCreate(
          items.map((i) => ({ ...i, feed_plan_id: plan.id })),
          { transaction: t }
        );
      }
      return plan;
    });
  }

  findById(id) {
    return FeedPlan.findOne({
      where: { id, active: true },
      include: [{ model: FeedPlanItem, as: 'items' }],
      order: [[{ model: FeedPlanItem, as: 'items' }, 'id', 'ASC']],
    });
  }

  list({ userMobile, scopeAll, offset, limit }) {
    const where = { active: true };
    if (!scopeAll && userMobile) {
      where.user_mobile = userMobile;
    }
    return FeedPlan.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
    });
  }

  // Soft deletion only (BR-04).
  softDelete(id) {
    return FeedPlan.update({ active: false }, { where: { id } });
  }
}

module.exports = new FeedPlanRepository();
