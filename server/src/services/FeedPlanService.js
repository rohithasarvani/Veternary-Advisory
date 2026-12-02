const FeedPlanRepository = require('../repositories/FeedPlanRepository');
const UserRepository = require('../repositories/UserRepository');
const NutrientService = require('./NutrientService');
const Optimizer = require('./OptimizerSelectionService');
const ApiError = require('../utils/ApiError');

class FeedPlanService {
  // The server recomputes requirements from the farmer's animal inputs and uses the farmer's own
  // profile region, so the client cannot submit tampered requirements or a different region.
  async compute(userMobile, payload) {
    if (!payload || !payload.animal) throw new ApiError(400, 'ANIMAL_REQUIRED', 'Animal details are required.');
    const requirements = await NutrientService.requirements(payload.animal);
    const user = userMobile ? await UserRepository.findByMobile(userMobile) : null;
    const result = await Optimizer.generate({
      requirements,
      prices: payload.prices || {},
      available_stock: payload.available_stock || [],
      current_feeding: payload.current_feeding || [],
      available_ingredients: payload.available_ingredients || [],
      excluded_ingredients: payload.excluded_ingredients || [],
      state: user && user.state,
      district: user && user.district,
      feeds_per_day: payload.feeds_per_day,
    });
    return { requirements, result, user };
  }

  async optimize(userMobile, payload) {
    const { requirements, result } = await this.compute(userMobile, payload);
    return { requirements, ...result };
  }

  async save(userMobile, payload) {
    const { requirements: r, result, user } = await this.compute(userMobile, payload);
    const planName = payload.plan_name ? String(payload.plan_name).slice(0, 200) : null;
    const plan = await FeedPlanRepository.createWithItems(
      {
        user_mobile: userMobile || null,
        plan_name: planName,
        animal_type: r.animal_type,
        breed_name: r.breed_name,
        body_weight_kg: r.body_weight_kg,
        lactation_stage: r.lactation_stage,
        actual_milk_yield_l: r.actual_milk_yield_l,
        milk_yield_level: r.milk_yield_level,
        milk_fat_pct: r.milk_fat_pct,
        daily_dm_kg: r.daily_dm_kg,
        daily_tdn_kg: r.daily_tdn_kg,
        daily_me_mcal: r.daily_me_mcal,
        daily_cp_g: r.daily_cp_g,
        daily_mp_g: r.daily_mp_g,
        daily_rdp_g: r.daily_rdp_g,
        daily_rup_g: r.daily_rup_g,
        daily_calcium_g: r.daily_calcium_g,
        daily_phosphorus_g: r.daily_phosphorus_g,
        optimizer_type: result.optimizer_type,
        plan_duration_days: result.plan_duration_days,
        feeds_per_day: result.feeds_per_day,
        has_stock: result.has_stock,
        daily_feed_cost: result.daily_feed_cost,
        total_plan_cost: result.total_plan_cost,
        state: user && user.state,
        district: user && user.district,
      },
      result.items.map((i) => ({
        ingredient_id: i.ingredient_id,
        ingredient_name: i.ingredient_name,
        category: i.category,
        quantity_per_feed_kg: i.quantity_per_feed_kg,
        quantity_per_day_kg: i.quantity_per_day_kg,
        total_quantity_kg: i.total_quantity_kg,
        dm_per_day_kg: i.dm_per_day_kg,
        is_from_stock: i.is_from_stock,
        stock_available_kg: i.stock_available_kg,
        price_per_kg: i.price_per_kg,
        cost_per_day: i.cost_per_day,
        item_cost: i.item_cost,
        tdn_contribution_kg: i.tdn_contribution_kg,
        protein_contribution_g: i.protein_contribution_g,
        calcium_contribution_g: i.calcium_contribution_g,
        phosphorus_contribution_g: i.phosphorus_contribution_g,
      }))
    );
    return plan.id;
  }

  // BR-07: a farmer can only see their own plans. Admins may see all (for analytics).
  async get(id, user) {
    const plan = await FeedPlanRepository.findById(id);
    if (!plan) throw new ApiError(404, 'PLAN_NOT_FOUND', 'Feed plan not found.');
    if (plan.user_mobile && user?.mobile_number && plan.user_mobile !== user.mobile_number && user.role !== 'ADMIN' && user.role !== 'VET_EXPERT') {
      throw new ApiError(403, 'FORBIDDEN', 'Access denied.');
    }
    return plan;
  }

  async remove(id, user) {
    const plan = await this.get(id, user);
    await FeedPlanRepository.softDelete(plan.id);
    return { message: 'Feed plan deleted.' };
  }

  async list({ userMobile, scopeAll, page = 1, limit = 10 }) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const { rows, count } = await FeedPlanRepository.list({ userMobile, scopeAll, offset: (p - 1) * l, limit: l });
    return {
      plans: rows.map((x) => ({
        id: x.id,
        user_mobile: x.user_mobile,
        plan_name: x.plan_name,
        animal_type: x.animal_type,
        breed_name: x.breed_name,
        body_weight_kg: x.body_weight_kg,
        actual_milk_yield_l: x.actual_milk_yield_l,
        milk_fat_pct: x.milk_fat_pct,
        milk_yield_level: x.milk_yield_level,
        optimizer_type: x.optimizer_type,
        plan_duration_days: x.plan_duration_days,
        daily_feed_cost: x.daily_feed_cost,
        total_plan_cost: x.total_plan_cost,
        created_at: x.createdAt,
      })),
      total: count,
      page: p,
      limit: l,
    };
  }
}

module.exports = new FeedPlanService();
