import { Navigate } from 'react-router-dom';
import { useSuperAdmin } from '../context/useSuperAdmin';

export default function SuperAdminRoute({ children }) {
  const { isAuthenticated } = useSuperAdmin();
  if (!isAuthenticated) return <Navigate to="/super-admin/login" replace />;
  return children;
}
