import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  Clock,
  UserCheck,
  LogIn,
  LogOut,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Users,
  Search,
  Trash2,
  RefreshCw,
  Shield,
  Sparkles,
} from 'lucide-react';

export const Attendance = () => {
  const { admin } = useAuth();
  const isAdmin = admin?.user_type === 'Admin';
  const isMember = admin?.user_type === 'Member';

  const [attendanceList, setAttendanceList] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  const [checkingIn, setCheckingIn] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [attResult, memResult] = await Promise.allSettled([
        api.getAttendance({ date: selectedDate }),
        api.getMembers(),
      ]);

      if (attResult.status === 'fulfilled' && attResult.value.success) {
        setAttendanceList(attResult.value.data);
      }
      if (memResult.status === 'fulfilled' && memResult.value.success) {
        setMembers(memResult.value.data);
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

  // Handle Quick Check-In
  const handleCheckIn = async (e) => {
    e.preventDefault();
    const effectiveMemberId = isMember ? admin?.admin_id : selectedMemberId;
    if (!effectiveMemberId) {
      setActionError('Please select a member to check in.');
      return;
    }

    setCheckingIn(true);
    setActionError('');
    setActionSuccess('');

    try {
      const res = await api.checkIn({
        member_id: parseInt(effectiveMemberId, 10),
        date: selectedDate,
      });

      if (res.success) {
        setActionSuccess(res.message);
        setSelectedMemberId('');
        // Refresh attendance list
        const refreshed = await api.getAttendance({ date: selectedDate });
        if (refreshed.success) setAttendanceList(refreshed.data);
      }
    } catch (err) {
      setActionError(err.message || 'Check-in failed.');
    } finally {
      setCheckingIn(false);
    }
  };

  // Handle Check-Out
  const handleCheckOut = async (attendanceId) => {
    try {
      const res = await api.checkOut(attendanceId);
      if (res.success) {
        setActionSuccess('Check-out timestamp recorded!');
        setTimeout(() => setActionSuccess(''), 3000);
        const refreshed = await api.getAttendance({ date: selectedDate });
        if (refreshed.success) setAttendanceList(refreshed.data);
      }
    } catch (err) {
      setActionError(err.message || 'Failed to record check-out.');
    }
  };

  // Handle Delete Attendance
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

  // Count active workouts on selected date (where check_out_time is null)
  const activeWorkoutCount = attendanceList.filter((a) => !a.check_out_time).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Tracking</h1>
          <p className="page-subtitle">
            Daily member check-in &amp; check-out station with real-time floor occupancy and timestamps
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

      {/* Check-In Console & Stats Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: !isAdmin ? 'repeat(auto-fit, minmax(360px, 1fr))' : '1fr',
          gap: '24px',
          marginBottom: '28px',
        }}
      >
        {!isAdmin && (
          <div className="card">
            <h3 className="card-title">
              <LogIn size={20} color="var(--primary)" />
              My Attendance Check-In Station
            </h3>
            <p className="card-subtitle">
              Verify active subscription &amp; record your check-in timestamp
            </p>

            <form onSubmit={handleCheckIn}>
              <div className="form-group">
                <label className="form-label">Athlete Name (You)</label>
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
                  Live System Time: <b>Auto-Logged</b>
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

        {/* Real-time Gym Floor Headcount Pill */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #111827 0%, #17233d 100%)',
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
      </div>

      {/* Attendance Log Table */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 className="card-title">
              <Clock size={20} color="var(--accent-cyan)" />
              Attendance Log for {selectedDate} ({attendanceList.length} Entries)
            </h3>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Query: <code>INNER JOIN Attendance + Members</code> with <code>TIMEDIFF()</code> workout duration
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Querying attendance records..." />
        ) : attendanceList.length === 0 ? (
          <EmptyState
            title={`No check-ins on ${selectedDate}`}
            description="Use the check-in station above to mark attendance for members arriving at the gym."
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
                      ) : !isAdmin && isMember && String(att.member_id) === String(admin?.admin_id) ? (
                        <button
                          onClick={() => handleCheckOut(att.attendance_id)}
                          className="btn btn-primary btn-sm"
                          style={{ padding: '4px 10px', fontSize: '0.75rem', gap: '4px' }}
                        >
                          <LogOut size={13} /> Punch Out
                        </button>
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
    </div>
  );
};

export default Attendance;
