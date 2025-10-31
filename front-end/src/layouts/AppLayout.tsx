import { Outlet, Link } from 'react-router-dom';

export default function AppLayout() {
  return (
    <div className="app-layout">
      <nav>
        <Link to="/dashboard">Dashboard</Link>
        <button onClick={() => localStorage.clear()}>Logout</button>
      </nav>
      <main>
        <Outlet /> {/* render children routes */}
      </main>
    </div>
  );
}
