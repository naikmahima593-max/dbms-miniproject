import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  Clock,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RefreshCw,
  Shield,
  Dumbbell,
} from 'lucide-react';

export const Attendance = () => {
  const { admin } = useAuth();
  const isAdmin = admin?.user_type === 'Admin';
  const isMember = admin?.user_type === 'Member';
  const isTrainer = admin?.user_type === 'Trainer';

  const [attendanceList, setAttendanceList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const attResult = await api.getAttendance({ date: selectedDate });
      if (attResult.success) {
        setAttendanceList(attResult.data);
      }
    } catch (err) {
      console.error('Error loading attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  // Handle Member Quick Check-In
  const handleCheckIn = async (e) => {
    e.preventDefault();
    setCheckingIn(true);
    setActionError('');
    setActionSuccess('');

    try {
      const res = await api.checkIn({
        member_id: parseInt(admin?.admin_id, 10),
        date: selectedDate,
      });

      if (res.success) {
        setActionSuccess(res.message);
        const refreshed = await api.getAttendance({ date: selectedDate });
        if (refreshed.success) setAttendanceList(refreshed.data);
      }
    } catch (err) {
      setActionError(err.message || 'Check-in failed.');
    } finally {
      setCheckingIn(false);
    }
  };

  // Handle Member Check-Out
  const handleCheckOut = async (attendanceId) => {
    try {
      setCheckingOut(true);
      setActionError('');
      const res = await api.checkOut(attendanceId);
      if (res.success) {
        setActionSuccess('Check-out timestamp recorded! Great workout!');
        setTimeout(() => setActionSuccess(''), 4000);
        const refreshed = await api.getAttendance({ date: selectedDate });
        if (refreshed.success) setAttendanceList(refreshed.data);
      }
    } catch (err) {
      setActionError(err.message || 'Failed to record check-out.');
    } finally {
      setCheckingOut(false);
    }
  };

  // Handle Admin Delete Attendance Record
  const handleDeleteAttendance = async (attendanceId) => {
    try {
      const res = await api.deleteAttendance(attendanceId);
      if (res.success) {
        const refreshed = await api.getAttendance({ date: selectedDate });
        if (refreshed.success) setAttendanceList(refreshed.data);
      }
    } catch (err) {
      console.error('Error deleting attendance:', err);
    }
  };

  // Active workout on selected date across gym (where check_out_time is null)
  const activeWorkoutCount = attendanceList.filter((a) => !a.check_out_time).length;

  // Active workout session specifically for this logged-in member
  const myActiveSession = isMember
    ? attendanceList.find(
        (a) => String(a.member_id) === String(admin?.admin_id) && !a.check_out_time
      )
    : null;

  // Completed workout session today for this logged-in member
  const myCompletedSession = isMember
    ? attendanceList.find(
        (a) => String(a.member_id) === String(admin?.admin_id) && a.check_out_time
      )
    : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Tracking</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Real-time gym floor occupancy telemetry and member attendance records'
              : 'Record and manage your daily workout check-in and check-out timestamps'}
          </p>
        </div>

        <button onClick={loadData} className="btn btn-secondary btn-sm">
          <RefreshCw size={15} /> Refresh Station
        </button>
      </div>

      {actionSuccess && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            backgroundColor: 'var(--success-bg)',
            color: '#34d399',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            marginBottom: '20px',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            backgroundColor: 'var(--danger-bg)',
            color: '#f87171',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--danger)',
            marginBottom: '20px',
            fontSize: '0.88rem',
          }}
        >
          <AlertCircle size={18} />
          <span>{actionError}</span>
        </div>
      )}

      {/* MEMBER VIEW: Personal Punch Station ONLY */}
      {isMember && (
        <div style={{ maxWidth: '600px', margin: '0 auto 30px' }}>
          <div className="card">
            {myActiveSession ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    <Dumbbell size={20} color="var(--success)" />
                    Active Workout In Progress
                  </h3>
                  <span
                    style={{
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#34d399',
                      padding: '4px 10px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    LIVE SESSION
                  </span>
                </div>

                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    padding: '16px 20px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Athlete</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{admin?.full_name}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Date</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{myActiveSession.date}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Punched In At</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                      {myActiveSession.check_in_time}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCheckOut(myActiveSession.attendance_id)}
                  disabled={checkingOut}
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center', gap: '8px', padding: '12px' }}
                >
                  <LogOut size={18} />
                  {checkingOut ? 'Recording Check-Out...' : 'Punch Out (Finish Workout)'}
                </button>
              </div>
            ) : myCompletedSession ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    <CheckCircle2 size={20} color="var(--success)" />
                    Today's Workout Complete
                  </h3>
                  <span
                    style={{
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#34d399',
                      padding: '4px 10px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    COMPLETED
                  </span>
                </div>

                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    padding: '16px 20px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Check-In Time</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{myCompletedSession.check_in_time}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Check-Out Time</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{myCompletedSession.check_out_time}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Duration</span>
                    <span style={{ color: 'var(--accent-cyan)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                      {myCompletedSession.duration || 'Session Logged'}
                    </span>
                  </div>
                </div>

                <form onSubmit={handleCheckIn}>
                  <button
                    type="submit"
                    disabled={checkingIn}
                    className="btn btn-secondary"
                    style={{ width: '100%', justifyContent: 'center', gap: '8px' }}
                  >
                    <LogIn size={16} />
                    {checkingIn ? 'Punching in...' : 'Punch In Another Session'}
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <h3 className="card-title">
                  <LogIn size={20} color="var(--primary)" />
                  My Attendance Check-In Station
                </h3>
                <p className="card-subtitle">
                  Punch in your attendance upon arriving at the gym floor
                </p>

                <form onSubmit={handleCheckIn}>
                  <div className="form-group">
                    <label className="form-label">Athlete Name</label>
                    <input
                      type="text"
                      className="form-control"
                      disabled
                      value={`${admin?.full_name} (${admin?.email || admin?.username})`}
                      style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        color: 'var(--text-main)',
                        fontWeight: 600,
                        cursor: 'not-allowed',
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '18px' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                      Live Timestamp: <b>Auto-Logged</b>
                    </span>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={checkingIn}
                      style={{ gap: '8px' }}
                    >
                      <LogIn size={16} />
                      {checkingIn ? 'Recording...' : 'Punch In My Attendance'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TRAINER VIEW: Clean Notice ONLY */}
      {isTrainer && (
        <div style={{ maxWidth: '600px', margin: '0 auto 30px' }}>
          <div className="card" style={{ textAlign: 'center', padding: '36px 24px' }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'rgba(255, 107, 0, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <Shield size={28} color="var(--primary)" />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '8px' }}>
              Trainer Attendance Access
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '420px', margin: '0 auto' }}>
              Global attendance registers and floor telemetry are restricted to Gym Administrators. To view your assigned clients, visit <b>My Athletes</b>.
            </p>
          </div>
        </div>
      )}

      {/* ADMIN VIEW: Display Box of Athletes & Down Box Table ONLY for Admin */}
      {isAdmin && (
        <>
          {/* Display box of number of athletes */}
          <div
            className="card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              background: 'linear-gradient(135deg, #111827 0%, #17233d 100%)',
              marginBottom: '28px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Floor Occupancy Telemetry
                </span>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 10px var(--success)' }} />
              </div>

              <div style={{ margin: '18px 0' }}>
                <h2 style={{ fontSize: '2.4rem', fontWeight: 900, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                  {activeWorkoutCount} Athletes
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Currently inside the gym on selected date without checkout
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Date:</span>
              <input
                type="date"
                className="form-control"
                style={{ width: '180px', padding: '6px 12px' }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
          </div>

          {/* Down box: Attendance Log Table */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 className="card-title">
                  <Clock size={20} color="var(--accent-cyan)" />
                  Attendance Log for {selectedDate} ({attendanceList.length} Entries)
                </h3>
              </div>
            </div>

            {loading ? (
              <LoadingSpinner message="Querying attendance records..." />
            ) : attendanceList.length === 0 ? (
              <EmptyState
                title={`No check-ins on ${selectedDate}`}
                description="Members will appear here once they punch in their attendance upon arrival."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Member Name</th>
                      <th>Contact</th>
                      <th>Check-In Time</th>
                      <th>Check-Out Time</th>
                      <th>Workout Duration</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceList.map((att) => (
                      <tr key={att.attendance_id}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          #{att.attendance_id}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{att.member_name}</div>
                        </td>
                        <td style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                          {att.member_phone}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                          {att.check_in_time}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                          {att.check_out_time ? (
                            att.check_out_time
                          ) : (
                            <span style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.8rem' }}>Active Session</span>
                          )}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.825rem' }}>
                          {att.duration ? (
                            <span style={{ color: 'var(--accent-cyan)' }}>{att.duration}</span>
                          ) : (
                            <span style={{ color: 'var(--success)', fontWeight: 600 }}>Active</span>
                          )}
                        </td>
                        <td>
                          <Badge status={att.check_out_time ? 'Completed' : 'Present'} />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            onClick={() => handleDeleteAttendance(att.attendance_id)}
                            className="btn-icon btn-icon-danger"
                            title="Remove Log"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Attendance;
