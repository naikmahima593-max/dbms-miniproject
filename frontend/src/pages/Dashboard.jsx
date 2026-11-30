import React, { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  Users,
  Dumbbell,
  CreditCard,
  IndianRupee,
  Clock,
  ArrowRight,
  TrendingUp,
  UserPlus,
  CheckCircle2,
  Receipt,
  RefreshCw,
} from 'lucide-react';

export const Dashboard = () => {
  const { admin } = useAuth();

  if (admin?.user_type === 'Trainer') {
    return <Navigate to="/attendance" replace />;
  }
  if (admin?.user_type === 'Member') {
    return <Navigate to="/assign-membership" replace />;
  }

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.getDashboardStats();
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Calculating dashboard statistics from MySQL..." />;
  }

  if (error) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
        <h3 style={{ color: 'var(--danger)', marginBottom: '10px' }}>Connection Error</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>{error}</p>
        <button onClick={fetchStats} className="btn btn-primary">
          <RefreshCw size={16} /> Retry Connection
        </button>
      </div>
    );
  }

  const { metrics, recent_memberships, monthly_revenue, plan_distribution, current_gym_attendees } = data || {};

  // Find max monthly revenue for chart scaling
  const maxRevenue = monthly_revenue?.reduce((max, item) => Math.max(max, Number(item.revenue)), 1) || 1;

  return (
    <div>
      {/* Header with Quick Actions */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span>Fitness Club Overview</span>
          </h1>
          <p className="page-subtitle">
            Live database telemetry powered by PostgreSQL &bull; Node.js Express Backend
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button onClick={fetchStats} className="btn btn-secondary btn-sm" title="Refresh metrics">
            <RefreshCw size={15} /> Refresh
          </button>
          <Link to="/attendance" className="btn btn-secondary btn-sm">
            <Clock size={15} /> Check-In Member
          </Link>
          <Link to="/assign-membership" className="btn btn-primary btn-sm">
            <CreditCard size={15} /> Assign Plan
          </Link>
        </div>
      </div>

      {/* 5 Core Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '20px',
          marginBottom: '28px',
        }}
      >
        <StatCard
          title="Total Members"
          value={metrics?.total_members || 0}
          subtitle="Registered athletes"
          icon={Users}
          color="#38bdf8"
          gradient="linear-gradient(90deg, #38bdf8, #0284c7)"
        />
        <StatCard
          title="Active Trainers"
          value={metrics?.total_trainers || 0}
          subtitle="Certified fitness staff"
          icon={Dumbbell}
          color="#a855f7"
          gradient="linear-gradient(90deg, #a855f7, #7c3aed)"
        />
        <StatCard
          title="Active Memberships"
          value={metrics?.active_memberships || 0}
          subtitle="Current subscriptions"
          icon={CreditCard}
          color="#10b981"
          gradient="linear-gradient(90deg, #10b981, #059669)"
        />
        <StatCard
          title="Total Revenue"
          value={`₹${(metrics?.total_revenue || 0).toLocaleString('en-IN')}`}
          subtitle="Total paid transactions"
          icon={IndianRupee}
          color="#ff6b00"
          gradient="linear-gradient(90deg, #ff6b00, #ea580c)"
        />
        <StatCard
          title="Today's Attendance"
          value={metrics?.today_attendance || 0}
          subtitle="Check-ins recorded today"
          icon={Clock}
          color="#f59e0b"
          gradient="linear-gradient(90deg, #f59e0b, #d97706)"
        />
      </div>

      {/* Middle Grid: Revenue Trends Chart & Plan Distribution */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '24px',
          marginBottom: '28px',
        }}
      >
        {/* Monthly Revenue Trend Visualization */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div>
              <h3 className="card-title">
                <TrendingUp size={20} color="var(--primary)" />
                Monthly Revenue Analytics
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>
                Aggregated with MySQL <code>SUM(amount)</code> &amp; <code>GROUP BY</code>
              </p>
            </div>
            <Link to="/payments" style={{ fontSize: '0.825rem', color: 'var(--primary)', fontWeight: 600 }}>
              View Payments &rarr;
            </Link>
          </div>

          {monthly_revenue && monthly_revenue.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '10px' }}>
              {monthly_revenue.map((item, idx) => {
                const percentage = Math.round((Number(item.revenue) / maxRevenue) * 100);
                return (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600 }}>{item.month_label}</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        <b style={{ color: 'var(--text-main)' }}>₹{Number(item.revenue).toLocaleString('en-IN')}</b> ({item.transactions} txns)
                      </span>
                    </div>
                    <div
                      style={{
                        height: '10px',
                        background: 'rgba(255, 255, 255, 0.06)',
                        borderRadius: '9999px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${percentage}%`,
                          background: 'linear-gradient(90deg, #ff6b00 0%, #ff9500 100%)',
                          borderRadius: '9999px',
                          transition: 'width 0.6s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '30px 0' }}>
              No payments logged yet.
            </p>
          )}
        </div>

        {/* Plan Distribution Breakdown */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div>
              <h3 className="card-title">
                <CreditCard size={20} color="var(--accent-cyan)" />
                Popular Membership Plans
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>
                Member distribution by plan tier
              </p>
            </div>
            <Link to="/plans" style={{ fontSize: '0.825rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
              Manage Plans &rarr;
            </Link>
          </div>

          {plan_distribution && plan_distribution.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '10px' }}>
              {plan_distribution.map((plan, idx) => {
                const totalActive = metrics?.active_memberships || 1;
                const ratio = Math.round((Number(plan.active_subscribers) / totalActive) * 100);
                return (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600 }}>{plan.plan_name}</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        <b style={{ color: 'var(--text-main)' }}>{plan.active_subscribers}</b> active ({ratio}%)
                      </span>
                    </div>
                    <div
                      style={{
                        height: '10px',
                        background: 'rgba(255, 255, 255, 0.06)',
                        borderRadius: '9999px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(ratio, 100)}%`,
                          background: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%)',
                          borderRadius: '9999px',
                          transition: 'width 0.6s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '30px 0' }}>
              No plans registered yet.
            </p>
          )}
        </div>
      </div>

      {/* Bottom Grid: Recent Memberships & Currently Inside Gym */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
          gap: '24px',
        }}
      >
        {/* Recent Memberships Table */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 className="card-title">
                <Users size={20} color="var(--primary)" />
                Recent Memberships
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>
                Query: <code>INNER JOIN</code> Members + Membership_Plans
              </p>
            </div>
            <Link to="/memberships" style={{ fontSize: '0.825rem', color: 'var(--primary)', fontWeight: 600 }}>
              View All &rarr;
            </Link>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Plan</th>
                  <th>Valid Till</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent_memberships && recent_memberships.length > 0 ? (
                  recent_memberships.map((m) => (
                    <tr key={m.membership_id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{m.member_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.member_phone}</div>
                      </td>
                      <td>
                        <span className="badge badge-plan">{m.plan_name}</span>
                      </td>
                      <td style={{ fontSize: '0.825rem' }}>{m.end_date}</td>
                      <td style={{ fontWeight: 700 }}>₹{Number(m.total_amount).toLocaleString('en-IN')}</td>
                      <td>
                        <Badge status={m.status} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '24px' }}>
                      No memberships created yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-time Gym Floor: Attendees Today */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 className="card-title">
                <Clock size={20} color="var(--success)" />
                Today's Workout Floor
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>
                Members active or recently checked in today
              </p>
            </div>
            <Link to="/attendance" style={{ fontSize: '0.825rem', color: 'var(--success)', fontWeight: 600 }}>
              Live Log &rarr;
            </Link>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {current_gym_attendees && current_gym_attendees.length > 0 ? (
                  current_gym_attendees.map((att) => (
                    <tr key={att.attendance_id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{att.member_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{att.phone}</div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                        {att.check_in_time}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                        {att.check_out_time ? (
                          att.check_out_time
                        ) : (
                          <span style={{ color: 'var(--success)', fontWeight: 700 }}>● In Gym</span>
                        )}
                      </td>
                      <td>
                        <Badge status={att.check_out_time ? 'Completed' : 'Working Out'} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '24px' }}>
                      No check-ins recorded today. Use the Attendance tab to check in members!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
