import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useLanguage } from '../../context/LanguageContext';
import { feedPlansApi } from '../../api/endpoints';
import { formatINR } from '../../utils/constants';

export default function AdminFeedPlansPage() {
  const { t } = useLanguage();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [total, setTotal] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [filterAnimal, setFilterAnimal] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    try {
      setLoading(true);
      setError(null);
      const res = await feedPlansApi.list({ limit: 50 });
      setPlans(res.data?.plans || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load feed plans.');
    } finally {
      setLoading(false);
    }
  }

  async function handleViewDetail(planId) {
    try {
      setDetailLoading(true);
      const res = await feedPlansApi.get(planId);
      setSelectedPlan(res.data);
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to load feed plan details.');
    } finally {
      setDetailLoading(false);
    }
  }

  const filteredPlans = plans.filter((p) => {
    if (filterAnimal !== 'ALL' && p.animal_type !== filterAnimal) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchMobile = p.user_mobile && p.user_mobile.toLowerCase().includes(q);
      const matchBreed = p.breed_name && p.breed_name.toLowerCase().includes(q);
      const matchName = p.plan_name && p.plan_name.toLowerCase().includes(q);
      if (!matchMobile && !matchBreed && !matchName) return false;
    }
    return true;
  });

  return (
    <div>
      <div className="page-title-row flex-between" style={{ marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, color: '#166534' }}>
            {t('farmerPlansTitle') || 'Farmer Feed Plans & Field Analysis'}
          </h1>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('farmerPlansSubtitle') || 'Analyze field feeding practices, milk production, and optimized ration adoptions'}
          </p>
        </div>
        <PrimaryButton onClick={loadPlans} loading={loading}>
          {t('refresh') || 'Refresh'}
        </PrimaryButton>
      </div>

      {error && (
        <div style={{ padding: 12, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#991b1b', marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <Card style={{ marginBottom: 16, padding: '14px 16px' }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
              {t('filterAnimal') || 'Livestock Type'}
            </label>
            <select
              value={filterAnimal}
              onChange={(e) => setFilterAnimal(e.target.value)}
              style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13 }}
            >
              <option value="ALL">{t('all') || 'All Animals'}</option>
              <option value="CATTLE">{t('cattle') || 'Cattle'}</option>
              <option value="BUFFALO">{t('buffalo') || 'Buffalo'}</option>
            </select>
          </div>

          <div style={{ flex: 1, minWidth: 200 }}>
            <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
              {t('search') || 'Search by Mobile, Breed or Plan Name'}
            </label>
            <input
              type="text"
              placeholder={t('searchPlaceholder') || 'e.g. Sahiwal, 9876...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13 }}
            />
          </div>

          <div style={{ alignSelf: 'flex-end', fontSize: 13, color: '#64748b' }}>
            {t('showingCount', { count: filteredPlans.length, total }) || `Showing ${filteredPlans.length} of ${total} plans`}
          </div>
        </div>
      </Card>

      {/* Plans Table */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
            {t('loadingPlans') || 'Loading saved feed plans...'}
          </div>
        ) : filteredPlans.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
            {t('noPlansFound') || 'No saved feed plans match your filter.'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '10px 14px' }}>{t('date') || 'Date'}</th>
                  <th style={{ padding: '10px 14px' }}>{t('farmerMobile') || 'Farmer Mobile'}</th>
                  <th style={{ padding: '10px 14px' }}>{t('livestock') || 'Animal & Breed'}</th>
                  <th style={{ padding: '10px 14px' }}>{t('bodyWeight') || 'Body Wt'}</th>
                  <th style={{ padding: '10px 14px' }}>{t('actualMilkYield') || 'Milk Yield'}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dailyCost') || 'Daily Cost'}</th>
                  <th style={{ padding: '10px 14px' }}>{t('optimizerType') || 'Optimizer'}</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>{t('action') || 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlans.map((plan) => (
                  <tr key={plan.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12 }}>
                      {new Date(plan.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600 }}>
                      {plan.user_mobile || <span className="muted">Guest</span>}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontWeight: 600 }}>{plan.animal_type}</span>
                      <span className="muted" style={{ marginLeft: 6 }}>({plan.breed_name})</span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      {plan.body_weight_kg ? `${plan.body_weight_kg} kg` : '—'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <strong>{plan.actual_milk_yield_l ?? '—'} L/day</strong>
                      {plan.milk_fat_pct ? <span className="muted" style={{ fontSize: 11, marginLeft: 4 }}>({plan.milk_fat_pct}% fat)</span> : null}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#166534' }}>
                      {plan.daily_feed_cost != null ? formatINR(plan.daily_feed_cost) : '—'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <Badge type={plan.optimizer_type}>{plan.optimizer_type}</Badge>
                    </td>
                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => handleViewDetail(plan.id)}
                        disabled={detailLoading}
                      >
                        {t('viewRationBtn') || 'View Ration'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detail Modal */}
      {selectedPlan && (
        <Modal
          title={`Feed Plan #${selectedPlan.id} — ${selectedPlan.animal_type} (${selectedPlan.breed_name})`}
          onClose={() => setSelectedPlan(null)}
          footer={
            <SecondaryButton onClick={() => setSelectedPlan(null)}>
              {t('close') || 'Close'}
            </SecondaryButton>
          }
        >
          <div style={{ marginBottom: 16 }}>
            <div className="card-grid cols-3" style={{ gap: 12, marginBottom: 14 }}>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('farmer') || 'Farmer Mobile'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlan.user_mobile || 'Guest'}</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('bodyWeight') || 'Body Weight'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlan.body_weight_kg} kg</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('milkYield') || 'Milk Yield & Fat'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlan.actual_milk_yield_l} L/day ({selectedPlan.milk_fat_pct}% fat)</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('lactationStage') || 'Lactation Stage'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlan.lactation_stage}</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('dailyCost') || 'Daily Cost'}</span>
                <div style={{ fontWeight: 600, color: '#166534' }}>{formatINR(selectedPlan.daily_feed_cost)}</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('planDuration') || 'Duration'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlan.plan_duration_days} days</div>
              </div>
            </div>

            <h4 style={{ margin: '16px 0 8px', fontSize: 15 }}>{t('formulatedIngredients') || 'Formulated Ingredients (Daily Ration)'}</h4>
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '6px 10px', textAlign: 'left' }}>{t('ingredient') || 'Ingredient'}</th>
                  <th style={{ padding: '6px 10px', textAlign: 'left' }}>{t('category') || 'Category'}</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>{t('asFedQty') || 'Daily (kg)'}</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>{t('perFeedQty') || 'Per Feed (kg)'}</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>{t('dailyCost') || 'Daily Cost (₹)'}</th>
                </tr>
              </thead>
              <tbody>
                {selectedPlan.items?.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 10px', fontWeight: 600 }}>{item.ingredient_name}</td>
                    <td style={{ padding: '6px 10px', color: '#64748b' }}>{item.category || '—'}</td>
                    <td style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 600 }}>
                      {Number(item.quantity_per_day_kg).toFixed(2)} kg
                    </td>
                    <td style={{ padding: '6px 10px', textAlign: 'right' }}>
                      {Number(item.quantity_per_feed_kg).toFixed(2)} kg
                    </td>
                    <td style={{ padding: '6px 10px', textAlign: 'right', color: '#166534' }}>
                      {item.cost_per_day != null ? formatINR(item.cost_per_day) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}
