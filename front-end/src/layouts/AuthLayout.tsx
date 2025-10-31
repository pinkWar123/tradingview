import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <h2>Authentication</h2>
      <Outlet /> {/* render Login/Register/Confirm */}
    </div>
  );
}
