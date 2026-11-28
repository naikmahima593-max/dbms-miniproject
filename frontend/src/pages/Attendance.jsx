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
  Dumbbell,
  UserCheck,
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

  // Handle Quick Check-In (Members & Trainers only)
  const handleCheckIn = async (e) => {
    e.preventDefault();
    setCheckingIn(true);
    setActionError('');
    setActionSuccess('');

    try {
      const res = await api.checkIn({
        date: selectedDate,
        member_id: isMember ? parseInt(admin?.admin_id, 10) : undefined,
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

  // Handle Quick Check-Out (Members & Trainers only)
  const handleCheckOut = async (attendanceId) => {
    try {
      setCheckingOut(true);
      setActionError('');
      const res = await api.checkOut(attendanceId);
      if (res.success) {
        setActionSuccess('Check-out timestamp recorded successfully!');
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

  // Total active attendance entries across gym on selected date without checkout
  const activeWorkoutCount = attendanceList.filter((a) => !a.check_out_time).length;

  // Active workout/shift session specifically for this logged-in member or trainer
  const myActiveSession = isMember
    ? attendanceList.find(
        (a) => String(a.member_id) === String(admin?.admin_id) && !a.check_out_time
      )
    : isTrainer
    ? attendanceList.find(
        (a) => String(a.trainer_id) === String(admin?.admin_id) && !a.check_out_time
      )
    : null;

  // Completed workout/shift session today for this logged-in member or trainer
  const myCompletedSession = isMember
    ? attendanceList.find(
        (a) => String(a.member_id) === String(admin?.admin_id) && a.check_out_time
      )
    : isTrainer
    ? attendanceList.find(
        (a) => String(a.trainer_id) === String(admin?.admin_id) && a.check_out_time
      )
    : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Tracking</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Real-time gym floor occupancy telemetry and member & trainer attendance records'
              : 'Record and punch your daily gym check-in and check-out timestamps'}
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

      {/* MEMBER & TRAINER VIEW: Personal Punch Station ONLY */}
      {(isMember || isTrainer) && (
        <div style={{ maxWidth: '600px', margin: '0 auto 30px' }}>
          <div className="card">
            {myActiveSession ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    <Dumbbell size={20} color="var(--success)" />
                    {isTrainer ? 'Active Trainer Shift In Progress' : 'Active Workout In Progress'}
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
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Attendee</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {admin?.full_name} ({admin?.role || admin?.user_type})
                    </span>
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
                  {checkingOut
                    ? 'Recording Check-Out...'
                    : `Punch Out (${isTrainer ? 'Finish Shift' : 'Finish Workout'})`}
                </button>
              </div>
            ) : myCompletedSession ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    <CheckCircle2 size={20} color="var(--success)" />
                    Today's Session Complete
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
                  My Attendance Punch Station
                </h3>
                <p className="card-subtitle">
                  {isTrainer
                    ? 'Punch in your trainer shift attendance upon arriving at the gym'
                    : 'Punch in your workout attendance upon arriving at the gym floor'}
                </p>

                <form onSubmit={handleCheckIn}>
                  <div className="form-group">
                    <label className="form-label">{isTrainer ? 'Trainer Name' : 'Athlete Name'}</label>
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

      {/* ADMIN VIEW: Display Box of Attendees & Down Box Table ONLY for Admin */}
      {isAdmin && (
        <>
          {/* Display box of number of active attendees */}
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
                  {activeWorkoutCount} Active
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
                description="Members and trainers will appear here once they punch in their attendance upon arrival."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Attendee Name</th>
                      <th>Role</th>
                      <th>Contact</th>
                      <th>Check-In Time</th>
                      <th>Check-Out Time</th>
                      <th>Duration</th>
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
                        <td>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              background: att.attendee_type === 'Trainer' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 107, 0, 0.15)',
                              color: att.attendee_type === 'Trainer' ? '#60a5fa' : 'var(--primary)',
                            }}
                          >
                            {att.attendee_type || (att.trainer_id ? 'Trainer' : 'Member')}
                          </span>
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
