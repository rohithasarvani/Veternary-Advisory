import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { InputField } from '../../components/ui/InputField';
import { NotificationBanner } from '../../components/ui/NotificationBanner';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { feedPlansApi, usersApi } from '../../api/endpoints';
import { formatINR } from '../../utils/constants';

export default function FarmerProfilePage() {
  const { user, setUser, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [state, setState] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  useEffect(() => {
    loadSavedPlans();
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setState(user.state || '');
      setDistrict(user.district || '');
    }
  }, [user]);

  async function loadSavedPlans() {
    try {
      setLoadingPlans(true);
      const res = await feedPlansApi.list({ limit: 50 });
      setPlans(res.data?.plans || []);
    } catch {
      // Ignored
    } finally {
      setLoadingPlans(false);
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

  async function handleDeletePlan(planId) {
    if (!window.confirm(t('confirmDeletePlan') || 'Are you sure you want to delete this feed plan?')) return;
    try {
      await feedPlansApi.remove(planId);
      setPlans((prev) => prev.filter((p) => p.id !== planId));
    } catch (err) {
      alert(err?.response?.data?.message || 'Could not delete feed plan.');
    }
  }

  async function handleSaveProfile(e) {
    if (e) e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await usersApi.updateMe({ name: name.trim(), state: state.trim(), district: district.trim() });
      setUser((prev) => ({ ...prev, ...res.data }));
      setEditing(false);
      setProfileMsg({ type: 'success', text: t('profileUpdated') || 'Profile details updated successfully.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err?.response?.data?.message || 'Failed to update profile.' });
    } finally {
      setSavingProfile(false);
    }
  }

  // Calculate statistics
  const totalPlans = plans.length;
  const avgCost = totalPlans > 0
    ? (plans.reduce((sum, p) => sum + (Number(p.daily_feed_cost) || 0), 0) / totalPlans).toFixed(2)
    : '0';

  return (
    <div style={{ maxWidth: 960, margin: '16px auto 40px', padding: '0 16px' }}>
      {/* Page Header */}
      <div className="page-title-row flex-between" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, color: '#166534' }}>
            {t('farmerProfileHeading') || 'Farmer Profile'}
          </h1>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('farmerProfileSubtitle') || 'View and manage your registered farm credentials, historical feed plans, and livestock milk improvements.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/feed-plan">
            <PrimaryButton style={{ fontSize: 13, padding: '8px 16px' }}>
              + {t('newFeedPlanBtn') || 'Calculate New Feed Plan'}
            </PrimaryButton>
          </Link>
          <SecondaryButton onClick={logout} style={{ fontSize: 13, padding: '8px 14px' }}>
            {t('logout') || 'Log Out'}
          </SecondaryButton>
        </div>
      </div>

      {profileMsg && (
        <div style={{ marginBottom: 16 }}>
          <NotificationBanner type={profileMsg.type}>{profileMsg.text}</NotificationBanner>
        </div>
      )}

      {/* Profile Overview Card */}
      <Card style={{ padding: '24px 22px', borderRadius: 16, marginBottom: 20, boxShadow: '0 4px 14px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: '#ecfdf5',
                color: '#166534',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                fontWeight: 700,
                border: '2px solid #86efac',
              }}
            >
              FP
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 20, color: '#0f172a' }}>{user?.name || 'Farmer'}</h2>
                <span className="badge badge-success" style={{ fontSize: 11, padding: '3px 8px' }}>
                  {t('verifiedFarmer') || 'Verified Farmer'}
                </span>
              </div>
              <div style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
                <strong>{user?.mobile_number}</strong>
                {user?.district && <span style={{ marginLeft: 12 }}>{user.district}, {user.state}</span>}
              </div>
            </div>
          </div>

          <SecondaryButton onClick={() => setEditing((v) => !v)} style={{ fontSize: 12, padding: '6px 14px' }}>
            {editing ? (t('cancel') || 'Cancel') : (t('editProfile') || 'Edit Profile')}
          </SecondaryButton>
        </div>

        {/* Edit Profile Form */}
        {editing && (
          <form onSubmit={handleSaveProfile} style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: 14 }}>{t('editProfileTitle') || 'Update Profile Information'}</h4>
            <div className="card-grid cols-3" style={{ gap: 12 }}>
              <InputField
                label={t('farmerNameLabel') || 'Farmer Name'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                required
              />
              <InputField
                label={t('state') || 'State'}
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Andhra Pradesh"
              />
              <InputField
                label={t('district') || 'District'}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Guntur"
              />
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
              <PrimaryButton type="submit" loading={savingProfile} style={{ fontSize: 13, padding: '8px 16px' }}>
                {t('saveChanges') || 'Save Changes'}
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setEditing(false)} style={{ fontSize: 13 }}>
                {t('cancel') || 'Cancel'}
              </SecondaryButton>
            </div>
          </form>
        )}

        {/* Quick Stats Grid */}
        <div className="card-grid cols-3" style={{ gap: 14, marginTop: 20, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
          <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: 10 }}>
            <div className="muted" style={{ fontSize: 11 }}>{t('totalSavedPlans') || 'Total Formulated Plans'}</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: '#166534', marginTop: 2 }}>
              {totalPlans}
            </div>
          </div>
          <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: 10 }}>
            <div className="muted" style={{ fontSize: 11 }}>{t('avgDailyFeedCost') || 'Average Daily Feed Cost'}</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
              {totalPlans > 0 ? formatINR(avgCost) : '₹0'}
            </div>
          </div>
          <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: 10 }}>
            <div className="muted" style={{ fontSize: 11 }}>{t('memberSince') || 'Account Created'}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#475569', marginTop: 6 }}>
              {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}
            </div>
          </div>
        </div>
      </Card>

      {/* Saved Feed Plans & Improvements Table */}
      <Card style={{ padding: '22px 20px', borderRadius: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#166534' }}>
              {t('savedPlansHistoryTitle') || 'Saved Feed Plans & Production Improvements'}
            </h2>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
              {t('savedPlansHistoryDesc') || 'Review previous feeding rations and track recorded milk yields over time'}
            </p>
          </div>
          <SecondaryButton onClick={loadSavedPlans} loading={loadingPlans} style={{ fontSize: 12, padding: '6px 12px' }}>
            {t('refresh') || 'Refresh'}
          </SecondaryButton>
        </div>

        {loadingPlans ? (
          <p className="muted" style={{ textAlign: 'center', padding: 24 }}>{t('loadingPlans') || 'Loading saved plans...'}</p>
        ) : plans.length === 0 ? (
          <div style={{ padding: '36px 16px', textAlign: 'center', background: '#f8fafc', borderRadius: 12 }}>
            <p style={{ margin: '0 0 14px', fontSize: 15, color: '#475569' }}>
              {t('noPlansYetDesc') || 'You have not saved any feed plans yet. Formulate a balanced ration to start tracking improvements!'}
            </p>
            <Link to="/feed-plan">
              <PrimaryButton style={{ fontSize: 14, padding: '10px 20px' }}>
                {t('createFirstPlan') || 'Calculate First Feed Plan'}
              </PrimaryButton>
            </Link>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>{t('date') || 'Date'}</th>
                  <th style={{ padding: '10px 12px' }}>{t('livestock') || 'Animal & Breed'}</th>
                  <th style={{ padding: '10px 12px' }}>{t('bodyWeight') || 'Body Wt'}</th>
                  <th style={{ padding: '10px 12px' }}>{t('milkYield') || 'Milk Yield'}</th>
                  <th style={{ padding: '10px 12px' }}>{t('dailyCost') || 'Daily Cost'}</th>
                  <th style={{ padding: '10px 12px' }}>{t('optimizerType') || 'Ration Type'}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>{t('actions') || 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 12px', color: '#64748b', fontSize: 12 }}>
                      {new Date(p.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <strong>{p.animal_type}</strong>
                      <span className="muted" style={{ marginLeft: 6 }}>({p.breed_name})</span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {p.body_weight_kg ? `${p.body_weight_kg} kg` : '—'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <strong style={{ color: '#166534' }}>{p.actual_milk_yield_l ?? '—'} L/day</strong>
                      {p.milk_fat_pct ? <span className="muted" style={{ fontSize: 11, marginLeft: 4 }}>({p.milk_fat_pct}% fat)</span> : null}
                    </td>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                      {p.daily_feed_cost != null ? formatINR(p.daily_feed_cost) : '—'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <Badge type={p.optimizer_type}>{p.optimizer_type}</Badge>
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: 12, marginRight: 6 }}
                        onClick={() => handleViewDetail(p.id)}
                        disabled={detailLoading}
                      >
                        {t('viewRationBtn') || 'View Ration'}
                      </button>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 8px', fontSize: 12, color: '#dc2626' }}
                        onClick={() => handleDeletePlan(p.id)}
                      >
                        {t('delete') || 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Plan Detail Modal */}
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
          <div>
            <div className="card-grid cols-3" style={{ gap: 12, marginBottom: 14 }}>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('bodyWeight') || 'Body Weight'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlan.body_weight_kg} kg</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('milkYield') || 'Milk Yield & Fat'}</span>
                <div style={{ fontWeight: 600 }}>{selectedPlan.actual_milk_yield_l} L/day ({selectedPlan.milk_fat_pct}% fat)</div>
              </div>
              <div>
                <span className="muted" style={{ fontSize: 11 }}>{t('dailyCost') || 'Daily Cost'}</span>
                <div style={{ fontWeight: 600, color: '#166534' }}>{formatINR(selectedPlan.daily_feed_cost)}</div>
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
                {selectedPlan.items?.map((item) => (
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
    </div>
  );
}
