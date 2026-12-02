import { Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export function AppShell() {
  const { user, logout } = useAuth();
  const { lang, setLanguage, t, availableLanguages } = useLanguage();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/expert-home');
  }

  return (
    <div className="app-shell">
      {/* Top Navigation Header */}
      <header className="crop-header">
        <Link to="/dashboard" className="crop-brand">
          <span className="logo-mark" style={{ width: 36, height: 36, fontSize: 16 }}>VD</span>
          <div>
            <div className="crop-brand-title">{t('appName') || (lang === 'te' ? 'వెట్ దర్పణ్' : 'Vet Darpan')}</div>
            <div className="crop-brand-sub">{t('appSubtitle') || (lang === 'te' ? 'సమతుల్య పశు దాణా ప్రణాళిక' : 'Livestock Feed Formulation')}</div>
          </div>
        </Link>

        <div className="crop-topbar-actions">
          {/* Dynamic Language Selector Dropdown (Backed by Database Columns) */}
          <div className="lang-select-box">
            <select
              value={lang}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Language selection"
            >
              {(availableLanguages || [
                { code: 'en', label: 'English' },
                { code: 'te', label: 'Telugu' },
              ]).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label || l.code}
                </option>
              ))}
            </select>
          </div>

          {/* User profile & portal navigation */}
          {user?.role === 'ADMIN' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link to="/admin" className="expert-nav-link" style={{ background: '#ecfdf5', color: '#047857' }}>
                <span>{t('adminPortal') || 'Admin Portal'}</span>
                <span className="badge badge-admin" style={{ fontSize: 11, padding: '2px 6px' }}>ADMIN</span>
              </Link>
              <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                {t('logout')}
              </button>
            </div>
          ) : user?.role === 'VET_EXPERT' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link to="/expert-home" className="expert-nav-link">
                <span>{t('navExpertHome')}</span>
                <span className="badge badge-vet_expert" style={{ fontSize: 11, padding: '2px 6px' }}>VET</span>
              </Link>
              <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                {t('logout')}
              </button>
            </div>
          ) : user?.role === 'FARMER' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link
                to="/profile"
                style={{
                  background: location.pathname === '/profile' ? '#166534' : '#ecfdf5',
                  color: location.pathname === '/profile' ? '#ffffff' : '#166534',
                  border: '1px solid #86efac',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  textDecoration: 'none',
                  padding: '6px 14px',
                  borderRadius: 8,
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{user.name || t('farmerRole') || 'My Profile'}</span>
                <span className="badge badge-success" style={{ fontSize: 10, padding: '2px 5px', background: location.pathname === '/profile' ? 'rgba(255,255,255,0.25)' : undefined, color: location.pathname === '/profile' ? '#fff' : undefined }}>
                  {t('profile') || 'PROFILE'}
                </span>
              </Link>
              <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                {t('logout') || 'Log Out'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link to="/login" className="btn btn-secondary btn-sm" style={{ padding: '6px 12px', fontSize: 13 }}>
                {t('login') || (lang === 'te' ? 'లాగిన్' : 'Log In')}
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" style={{ padding: '6px 14px', fontSize: 13, fontWeight: 600 }}>
                {t('signUp') || (lang === 'te' ? 'నమోదు' : 'Sign Up')}
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="main-area">
        <Outlet />
      </main>
    </div>
  );
}
