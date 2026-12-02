import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';

export function PortalLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'ADMIN';
  const portalHome = isAdmin ? '/admin' : '/expert-home';
  const portalTitle = isAdmin ? 'Admin Portal' : 'Vet Expert Portal';
  const portalRoleBadge = isAdmin ? 'SUPER ADMIN' : 'VET EXPERT';

  const navItems = [
    ...(isAdmin
      ? [
          {
            to: '/admin/users',
            label: 'User & Role Administration',
            badge: 'ADMIN',
            badgeType: 'admin',
            isActive: location.pathname === '/admin/users',
          },
        ]
      : []),
    {
      to: '/admin/ingredients',
      label: 'Feed Ingredient Catalog',
      badge: 'NUTRITION',
      badgeType: 'vet_expert',
      isActive: location.pathname === '/admin/ingredients',
    },
    {
      to: '/admin/prices',
      label: 'Regional Market Price Master',
      badge: 'PRICES',
      badgeType: 'vet_expert',
      isActive: location.pathname.includes('/prices'),
    },
    {
      to: '/admin/feed-plans',
      label: 'Farmer Feed Plans & Field Analysis',
      badge: 'FIELD DATA',
      badgeType: 'vet_expert',
      isActive: location.pathname === '/admin/feed-plans',
    },
    {
      to: '/admin/translations',
      label: 'Database Translations & Languages',
      badge: 'I18N',
      badgeType: 'admin',
      isActive: location.pathname === '/admin/translations',
    },
  ];

  return (
    <div className="portal-layout-container">
      {/* Sidebar */}
      <aside className="portal-sidebar">
        {/* Dynamic Back Button based on user's login activity */}
        <Link to={portalHome} className="portal-sidebar-back-btn">
          <span className="portal-back-arrow">←</span>
          <span className="portal-back-text">Back to {portalTitle}</span>
        </Link>

        {/* User Identity and Portal Information */}
        <div className="portal-sidebar-info">
          <div className="portal-sidebar-portal-name">{portalTitle}</div>
          <div className="portal-sidebar-user-row">
            <span className="portal-sidebar-user-name">{user?.name || 'Staff User'}</span>
            <Badge type={isAdmin ? 'ADMIN' : 'VET_EXPERT'}>{portalRoleBadge}</Badge>
          </div>
          {user?.mobile_number && (
            <div className="portal-sidebar-user-mobile">{user.mobile_number}</div>
          )}
        </div>

        {/* Operations Navigation Links */}
        <nav className="portal-sidebar-nav">
          <div className="portal-sidebar-nav-title">Portal Operations</div>
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`portal-nav-link ${item.isActive ? 'active' : ''}`}
            >
              <span className="portal-nav-label">{item.label}</span>
              {item.badge && (
                <span className={`badge badge-${item.badgeType} portal-nav-badge`}>
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Sidebar Footer with Home & Logout */}
        <div className="portal-sidebar-footer">
          <Link to="/dashboard" className="portal-footer-link">
            Farmer Home →
          </Link>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', marginTop: 10 }}
            onClick={async () => {
              await logout();
              navigate('/expert-home');
            }}
          >
            Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="portal-content-area">
        {/* Top Quick-Back Banner */}
        <div className="portal-top-banner">
          <Link to={portalHome} className="portal-top-back-link">
            <span>←</span>
            <span>Back to {portalTitle}</span>
          </Link>
          <div className="portal-top-user-meta">
            <span className="muted" style={{ marginRight: 6 }}>Logged in as</span>
            <strong>{user?.name || 'Staff User'}</strong>
            <span style={{ margin: '0 6px', color: '#94a3b8' }}>·</span>
            <Badge type={isAdmin ? 'ADMIN' : 'VET_EXPERT'}>{portalRoleBadge}</Badge>
          </div>
        </div>

        {/* Child page content */}
        <div className="portal-content-body">
          {children || <Outlet />}
        </div>
      </div>
    </div>
  );
}
