import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  CreditCard,
  UserCheck,
  Receipt,
  Clock,
  Database,
  X,
  Zap,
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { admin } = useAuth();
  const isMember = admin?.user_type === 'Member';
  const isTrainer = admin?.user_type === 'Trainer';

  const allNavItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/members', label: isTrainer ? 'My Athletes' : 'Members', icon: Users },
    { to: '/trainers', label: isMember ? 'My Coach' : 'Trainers', icon: Dumbbell },
    { to: '/plans', label: 'Membership Plans', icon: CreditCard },
    {
      to: '/assign-membership',
      label: isMember ? 'Choose My Plan' : isTrainer ? 'Client Subscriptions' : 'Member Subscriptions',
      icon: UserCheck,
    },
    { to: '/payments', label: 'Payments', icon: Receipt },
    { to: '/attendance', label: 'Attendance', icon: Clock },
    { to: '/reports', label: 'Reports & DBMS', icon: Database, isSpecial: true },
  ];

  // Role-based navigation filtering:
  // - Trainers: hide Dashboard, Trainers directory, and Payments
  // - Members: hide Dashboard and Members directory
  const navItems = allNavItems.filter((item) => {
    if (isTrainer) {
      if (item.to === '/' || item.to === '/trainers' || item.to === '/payments') return false;
    }
    if (isMember) {
      if (item.to === '/' || item.to === '/members') return false;
    }
    return true;
  });

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            zIndex: 998,
          }}
        />
      )}

      <aside
        style={{
          width: 'var(--sidebar-width)',
          backgroundColor: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border-color)',
          height: '100vh',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          zIndex: 999,
          transition: 'transform 0.3s ease',
          transform: isOpen ? 'translateX(0)' : undefined,
        }}
        className={`sidebar-nav ${isOpen ? 'mobile-open' : ''}`}
      >
        <style>{`
          @media (max-width: 992px) {
            .sidebar-nav {
              transform: translateX(-100%);
            }
            .sidebar-nav.mobile-open {
              transform: translateX(0);
            }
          }
        `}</style>

        {/* Brand Header */}
        <div
          style={{
            padding: '24px 22px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #ff6b00 0%, #ff4500 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(255, 107, 0, 0.35)',
              }}
            >
              <Zap size={22} color="#fff" />
            </div>
            <div>
              <h1
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  background: 'linear-gradient(90deg, #ffffff 0%, #cbd5e1 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                IRONPULSE
              </h1>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '2px' }}>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    color: 'var(--primary)',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  ELITE FITNESS &amp; ATHLETICS
                </span>
                <span
                  style={{
                    fontSize: '0.62rem',
                    color: 'var(--accent-cyan)',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  ⚡ 24/7 ACCESS &bull; PRO COACHING
                </span>
              </div>
            </div>
          </div>

          {/* Close button on mobile */}
          <button
            onClick={onClose}
            className="btn-icon"
            style={{ display: 'none' }}
            id="sidebar-close-btn"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          style={{
            flex: 1,
            padding: '20px 14px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              color: 'var(--text-dim)',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              padding: '6px 12px',
            }}
          >
            Core Operations
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                end={item.to === '/'}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.9rem',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive
                    ? '#ffffff'
                    : item.isSpecial
                    ? 'var(--accent-cyan)'
                    : 'var(--text-muted)',
                  backgroundColor: isActive
                    ? item.isSpecial
                      ? 'rgba(6, 182, 212, 0.16)'
                      : 'var(--primary)'
                    : 'transparent',
                  boxShadow: isActive && !item.isSpecial ? '0 4px 14px var(--primary-glow)' : 'none',
                  border:
                    item.isSpecial && !isActive
                      ? '1px dashed rgba(6, 182, 212, 0.3)'
                      : '1px solid transparent',
                  transition: 'all 0.15s ease',
                })}
              >
                <Icon size={19} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.isSpecial && (
                  <span
                    style={{
                      fontSize: '0.65rem',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: 'rgba(6, 182, 212, 0.2)',
                      color: 'var(--accent-cyan)',
                      fontWeight: 800,
                    }}
                  >
                    SQL
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Gym Status Footer */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid var(--border-color)',
            backgroundColor: 'rgba(0, 0, 0, 0.25)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#10b981', fontWeight: 800 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 8px var(--success)' }}></span>
            <span>GYM FLOOR OPEN NOW</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px', fontWeight: 600 }}>
            💪 Strength &bull; Cardio &bull; Recovery
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
