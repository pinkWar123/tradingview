// src/routes/ProtectedRoute.tsx
import { Navigate } from 'react-router-dom';
import type { JSX } from 'react/jsx-dev-runtime';

export default function ProtectedRoute({ children }: { children: JSX.Element }) {
  const token = localStorage.getItem('idToken');
  if (!token) return <Navigate to="/auth/login" replace />;
  return children;
}
