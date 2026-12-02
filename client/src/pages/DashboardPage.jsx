import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { PrimaryButton, SecondaryButton } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { feedPlansApi } from '../api/endpoints';
import { formatINR } from '../utils/constants';

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [selectedLivestock, setSelectedLivestock] = useState('CATTLE');
  const [savedPlans, setSavedPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [selectedPlanDetail, setSelectedPlanDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (user?.role === 'FARMER') {
      loadFarmerPlans();
    }
  }, [user]);

  async function loadFarmerPlans() {
    try {
      setLoadingPlans(true);
      const res = await feedPlansApi.list({ limit: 10 });
      setSavedPlans(res.data?.plans || []);
    } catch {
      // Guest or error
    } finally {
      setLoadingPlans(false);
    }
  }

  async function handleViewDetail(planId) {
    try {
      setDetailLoading(true);
      const res = await feedPlansApi.get(planId);
      setSelectedPlanDetail(res.data);
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to load feed plan details.');
    } finally {
      setDetailLoading(false);
    }
  }

  function handleProceed() {
    navigate('/feed-plan', { state: { preselectedAnimalType: selectedLivestock } });
  }

  return (
    <div>
      {/* Optional Logged-in Farmer Greeting Banner */}
      {user?.role === 'FARMER' && (
        <div
          style={{
            marginBottom: 16,
            padding: '12px 18px',
            background: '#ecfdf5',
            border: '1px solid #86efac',
            borderRadius: 12,
            fontSize: 14,
            color: '#166534',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span>
            <strong>{t('farmerGreeting', { name: user.name }) || `Welcome, ${user.name}!`}</strong>{' '}
            {t('loggedAsFarmer') || 'Logged in as Farmer.'}
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Link to="/profile" className="btn btn-primary" style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600 }}>
              {t('viewMyProfile') || 'View My Profile & Saved Plans'}
            </Link>
          </div>
        </div>
      )}

      {/* Direct Animal Intake Selection Card */}
      <div className="livestock-picker-container">
        <h1 style={{ fontSize: 26, color: '#1b5e20', marginBottom: 16 }}>
          {t('heroTitle')}
        </h1>

        <Card style={{ padding: '24px 20px', borderRadius: 16, boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
          <h2 style={{ fontSize: 19, margin: '0 0 16px' }}>{t('selectLivestock')}</h2>

          <div className="livestock-card-grid">
            {/* Cattle Card */}
            <div
              className={`livestock-btn-card ${selectedLivestock === 'CATTLE' ? 'selected' : ''}`}
              onClick={() => setSelectedLivestock('CATTLE')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedLivestock('CATTLE')}
            >
              <div className="livestock-card-icon">🐄</div>
              <div className="livestock-card-title">{t('cattle')}</div>
            </div>

            {/* Buffalo Card */}
            <div
              className={`livestock-btn-card ${selectedLivestock === 'BUFFALO' ? 'selected' : ''}`}
              onClick={() => setSelectedLivestock('BUFFALO')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedLivestock('BUFFALO')}
            >
              <div className="livestock-card-icon">🐃</div>
              <div className="livestock-card-title">{t('buffalo')}</div>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <PrimaryButton
              style={{ width: '100%', padding: '14px', fontSize: 16, fontWeight: 700 }}
              onClick={handleProceed}
            >
              {t('proceed')} ({selectedLivestock === 'CATTLE' ? t('cattle') : t('buffalo')}) →
            </PrimaryButton>
          </div>
        </Card>
      </div>

      {/* Farmer's Saved Feed Plans & Improvements Tracker */}
      {user?.role === 'FARMER' && (
        <div style={{ marginTop: 24 }}>
          <Card style={{ padding: '20px 24px', borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ fontSize: 18, margin: '0 0 4px', color: '#166534' }}>
                  {t('mySavedPlansTitle') || 'My Saved Feed Plans & Improvements'}
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  {t('mySavedPlansDesc') || 'Track milk production records and cost changes across your farm over time'}
                </p>
              </div>
              <PrimaryButton onClick={loadFarmerPlans} loading={loadingPlans} style={{ fontSize: 12, padding: '6px 12px' }}>
                {t('refresh') || 'Refresh'}
              </PrimaryButton>
            </div>

            {loadingPlans ? (
              <p className="muted" style={{ textAlign: 'center', padding: 20 }}>{t('loadingPlans') || 'Loading your plans...'}</p>
            ) : savedPlans.length === 0 ? (
              <div style={{ padding: '24px 16px', textAlign: 'center', background: '#f8fafc', borderRadius: 8 }}>
                <p className="muted" style={{ margin: '0 0 10px', fontSize: 14 }}>
                  {t('noFarmerPlansYet') || 'You have not saved any feed plans yet. Formulate a ration above and click "Save to My Profile" to track improvements!'}
                </p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                      <th style={{ padding: '8px 12px' }}>{t('date') || 'Date'}</th>
                      <th style={{ padding: '8px 12px' }}>{t('livestock') || 'Animal'}</th>
                      <th style={{ padding: '8px 12px' }}>{t('milkYield') || 'Yield / Day'}</th>
                      <th style={{ padding: '8px 12px' }}>{t('dailyCost') || 'Daily Cost'}</th>
                      <th style={{ padding: '8px 12px' }}>{t('optimizerType') || 'Plan Type'}</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right' }}>{t('action') || 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {savedPlans.map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px', color: '#64748b', fontSize: 12 }}>
                          {new Date(p.created_at).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <strong>{p.animal_type}</strong>
                          <span className="muted" style={{ marginLeft: 6 }}>({p.breed_name})</span>
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{ fontWeight: 700, color: '#166534' }}>
                            {p.actual_milk_yield_l != null ? `${p.actual_milk_yield_l} L/day` : '—'}
                          </span>
                          {p.milk_fat_pct ? <span className="muted" style={{ fontSize: 11, marginLeft: 4 }}>({p.milk_fat_pct}% fat)</span> : null}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                          {p.daily_feed_cost != null ? formatINR(p.daily_feed_cost) : '—'}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <Badge type={p.optimizer_type}>{p.optimizer_type}</Badge>
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: 12 }}
                            onClick={() => handleViewDetail(p.id)}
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
        </div>
      )}

      {/* Plan Detail Modal */}
      {selectedPlanDetail && (
        <Modal
          title={`Feed Plan #${selectedPlanDetail.id} — ${selectedPlanDetail.animal_type} (${selectedPlanDetail.breed_name})`}
          onClose={() => setSelectedPlanDetail(null)}
          footer={
            <SecondaryButton onClick={() => setSelectedPlanDetail(null)}>
              {t('close') || 'Close'}
            </SecondaryButton>
          }
        >
          <div>
            <div className="card-grid cols-3" style={{ gap: 12, marginBottom: 14 }}>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('bodyWeight') || 'Body Weight'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlanDetail.body_weight_kg} kg</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('milkYield') || 'Milk Yield & Fat'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlanDetail.actual_milk_yield_l} L/day ({selectedPlanDetail.milk_fat_pct}% fat)</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('dailyCost') || 'Daily Cost'}</span>
                <div style={{ fontWeight: 600, color: '#166534' }}>{formatINR(selectedPlanDetail.daily_feed_cost)}</div>
              </div>
            </div>

            <h4 style={{ margin: '14px 0 8px', fontSize: 15 }}>{t('dailyRation') || 'Daily Ration & Feeds'}</h4>
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '6px 10px', textAlign: 'left' }}>{t('ingredient') || 'Ingredient'}</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>{t('asFedQty') || 'Daily Amount'}</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>{t('perFeedQty') || 'Per Feed (x2)'}</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>{t('dailyCost') || 'Cost / Day'}</th>
                </tr>
              </thead>
              <tbody>
                {selectedPlanDetail.items?.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 10px', fontWeight: 600 }}>{item.ingredient_name}</td>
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

      {/* Veterinary Expert & Administrator Portal Callout on Main Page */}
      <div style={{ marginTop: 24 }}>
        <Card style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, color: '#166534' }}>
                {user?.role === 'ADMIN'
                  ? (t('adminPortalTitle') || (lang === 'te' ? 'నిర్వాహకుల నియంత్రణ కేంద్రం' : 'Administrator Control Center'))
                  : user?.role === 'VET_EXPERT'
                  ? (t('vetPortalTitle') || (lang === 'te' ? 'వెటర్నరీ నిపుణుల పోర్టల్' : 'Veterinary Expert Portal'))
                  : (t('portalLoginCardTitle') || (lang === 'te' ? 'పోర్టల్ లాగిన్ (రైతు / నిపుణులు / అడ్మిన్)' : 'Portal Login (Farmer / Expert / Admin)'))}
              </h3>
            </div>
            <Link to={user?.role === 'ADMIN' ? '/admin' : '/expert-home'}>
              <PrimaryButton style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
                {user?.role === 'ADMIN'
                  ? (t('goToAdminDashboard') || (lang === 'te' ? 'అడ్మిన్ డ్యాష్‌బోర్డ్‌కు వెళ్లండి →' : 'Go to Admin Dashboard →'))
                  : user?.role === 'VET_EXPERT'
                  ? (t('goToExpertConsole') || (lang === 'te' ? 'నిపుణుల కన్సోల్‌కు వెళ్లండి →' : 'Go to Expert Console →'))
                  : (t('goToLoginPage') || (lang === 'te' ? 'లాగిన్ పేజీకి వెళ్లండి →' : 'Go to Login Page →'))}
              </PrimaryButton>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
