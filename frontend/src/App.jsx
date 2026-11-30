import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import LoadingSpinner from './components/LoadingSpinner';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import Trainers from './pages/Trainers';
import Plans from './pages/Plans';
import AssignMembership from './pages/AssignMembership';
import Payments from './pages/Payments';
import Attendance from './pages/Attendance';
import Reports from './pages/Reports';

const ProtectedLayout = () => {
  const { admin, isAuthenticated, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isTrainer = admin?.user_type === 'Trainer';
  const isMember = admin?.user_type === 'Member';

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Verifying admin credentials..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const defaultHome = isTrainer ? '/attendance' : isMember ? '/assign-membership' : '/';

  return (
    <div className="app-container">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-content">
        <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="page-wrapper">
          <Routes>
            <Route
              path="/"
              element={
                isTrainer ? (
                  <Navigate to="/attendance" replace />
                ) : isMember ? (
                  <Navigate to="/assign-membership" replace />
                ) : (
                  <Dashboard />
                )
              }
            />
            <Route
              path="/members"
              element={isMember ? <Navigate to="/assign-membership" replace /> : <Members />}
            />
            <Route
              path="/trainers"
              element={isTrainer ? <Navigate to="/attendance" replace /> : <Trainers />}
            />
            <Route
              path="/plans"
              element={isTrainer ? <Navigate to="/attendance" replace /> : <Plans />}
            />
            <Route path="/assign-membership" element={<AssignMembership />} />
            <Route
              path="/payments"
              element={isTrainer ? <Navigate to="/attendance" replace /> : <Payments />}
            />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/reports" element={<Navigate to={defaultHome} replace />} />
            <Route path="*" element={<Navigate to={defaultHome} replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export const App = () => {
  const { isAuthenticated, loading } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          !loading && isAuthenticated ? <Navigate to="/" replace /> : <Login />
        }
      />
      <Route path="/*" element={<ProtectedLayout />} />
    </Routes>
  );
};

export default App;
