import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function FullPageSpinner() {
  return (
    <div className="full-page-loader">
      <span className="spinner spinner-dark" style={{ width: 32, height: 32, borderWidth: 3 }} />
      <p>Loading…</p>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

export function RoleRoute({ minRole, children }) {
  const { hasRole, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  if (!hasRole(minRole)) return <Navigate to="/expert-home" replace />;
  return children;
}

export function PublicOnlyRoute({ children }) {
  const { isExpert, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  if (isExpert) return <Navigate to="/expert-home" replace />;
  return children;
}
