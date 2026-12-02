import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { usersApi, ingredientsApi } from '../../api/endpoints';

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    userCount: null,
    ingredientCount: null,
    loading: true,
  });

  useEffect(() => {
    let isMounted = true;
    async function loadStats() {
      try {
        const [uRes, iRes] = await Promise.allSettled([
          usersApi.list({}),
          ingredientsApi.list({}),
        ]);

        let userCount = 0;
        if (uRes.status === 'fulfilled') {
          const d = uRes.value.data;
          userCount = d?.total || (Array.isArray(d) ? d.length : d?.users?.length || 0);
        }

        let ingredientCount = 0;
        if (iRes.status === 'fulfilled') {
          const d = iRes.value.data;
          ingredientCount = Array.isArray(d) ? d.length : 0;
        }

        if (isMounted) {
          setStats({ userCount, ingredientCount, loading: false });
        }
      } catch {
        if (isMounted) setStats((s) => ({ ...s, loading: false }));
      }
    }
    loadStats();
    return () => {
      isMounted = false;
    };
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/expert-home');
  }

  return (
    <div style={{ maxWidth: 1050, margin: '0 auto', padding: '10px 0' }}>
      {/* Header */}
      <div className="page-title-row flex-between" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: '0 0 6px' }}>Administrator Control Center</h1>
          <p className="muted" style={{ margin: 0 }}>
            Welcome, <strong>{user?.name || 'Administrator'}</strong> ·{' '}
            <Badge type="ADMIN">SUPER ADMIN</Badge> · {user?.mobile_number}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/dashboard">
            <SecondaryButton>← {t('navHome') || 'Home'}</SecondaryButton>
          </Link>
          <button className="btn btn-secondary" onClick={handleLogout}>
            {t('logout') || 'Log Out'}
          </button>
        </div>
      </div>

      {/* Admin Quick Stat Overview */}
      <div className="card-grid cols-3" style={{ marginBottom: 24 }}>
        <Card className="stat-card">
          <span className="muted">System Status</span>
          <span className="stat-value" style={{ color: '#16a34a', fontSize: 20 }}>
            ● Operational
          </span>
          <span style={{ fontSize: 12, color: '#64748b' }}>All Services Active</span>
        </Card>
        <Card className="stat-card">
          <span className="muted">Platform Accounts</span>
          <span className="stat-value">
            {stats.loading ? '…' : stats.userCount ?? '2'}
          </span>
          <span style={{ fontSize: 12, color: '#64748b' }}>Admins & Vet Experts</span>
        </Card>
        <Card className="stat-card">
          <span className="muted">Active Feed Ingredients</span>
          <span className="stat-value">
            {stats.loading ? '…' : stats.ingredientCount ?? '30+'}
          </span>
          <span style={{ fontSize: 12, color: '#64748b' }}>Nutritional Requirements Master</span>
        </Card>
      </div>

      {/* Admin Action Cards */}
      <div className="card-grid cols-3" style={{ gap: 20 }}>
        {/* User Administration */}
        <Card>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: '0 0 6px' }}>User & Role Administration</h3>
            <span className="badge badge-admin">Security & Accounts</span>
          </div>
          <div style={{ marginTop: 18 }}>
            <Link to="/admin/users">
              <PrimaryButton style={{ width: '100%' }}>Manage Users & Roles →</PrimaryButton>
            </Link>
          </div>
        </Card>

        {/* Ingredients Catalog */}
        <Card>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: '0 0 6px' }}>Feed Ingredient Catalog</h3>
            <span className="badge badge-vet_expert">Nutritional Standards</span>
          </div>
          <div style={{ marginTop: 18 }}>
            <Link to="/admin/ingredients">
              <PrimaryButton style={{ width: '100%' }}>Open Ingredient Catalog →</PrimaryButton>
            </Link>
          </div>
        </Card>

        {/* Regional Market Prices */}
        <Card>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: '0 0 6px' }}>Regional Market Price Master</h3>
            <span className="badge badge-vet_expert">State & District Pricing</span>
          </div>
          <div style={{ marginTop: 18 }}>
            <Link to="/admin/prices">
              <PrimaryButton style={{ width: '100%' }}>Configure Market Prices →</PrimaryButton>
            </Link>
          </div>
        </Card>

        {/* Database Languages & Translations */}
        <Card>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: '0 0 6px' }}>Languages & Translations</h3>
            <span className="badge badge-admin">Scalable DB Columns</span>
          </div>
          <div style={{ marginTop: 18 }}>
            <Link to="/admin/translations">
              <PrimaryButton style={{ width: '100%' }}>Manage Languages & DB Translations →</PrimaryButton>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
