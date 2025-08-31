// src/routes/RequireManager.js
import { useAuth } from '../context/AuthContext';

export default function RequireManager({ children }) {
  const { currentUser, role, loading } = useAuth();
  if (loading) return null;
  if (!currentUser) {
    return <div style={{padding: 40, color: 'red', fontWeight: 'bold'}}>You must be logged in to access this page.</div>;
  }
  if (role === 'manager') return children;
  return <div style={{padding: 40, color: 'red', fontWeight: 'bold'}}>Access denied: You do not have manager permissions.<br/>If you believe this is an error, contact your administrator.</div>;
}
