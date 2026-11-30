import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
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
  Calendar,
  BarChart2,
  Users,
  Award,
} from 'lucide-react';

export const Attendance = () => {
  const { admin } = useAuth();
  const isAdmin = admin?.user_type === 'Admin';
  const isMember = admin?.user_type === 'Member';
  const isTrainer = admin?.user_type === 'Trainer';

  // View Mode: 'daily' (by specific date) or 'monthly' (by month)
  const [viewMode, setViewMode] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  const [attendanceList, setAttendanceList] = useState([]);
  const [monthlySummaryList, setMonthlySummaryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [memberPlanStatus, setMemberPlanStatus] = useState(null);

  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const navigate = useNavigate();
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [expiredModalMsg, setExpiredModalMsg] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      if (viewMode === 'daily') {
        const attResult = await api.getAttendance({ date: selectedDate });
        if (attResult.success) {
          setAttendanceList(attResult.data);
        }
      } else {
        const [attResult, sumResult] = await Promise.all([
          api.getAttendance({ month: selectedMonth }),
          api.getMonthlyAttendanceSummary({ month: selectedMonth }),
        ]);
        if (attResult.success) setAttendanceList(attResult.data);
        if (sumResult.success) setMonthlySummaryList(sumResult.data);
      }

      // Check plan validity for member attendance access
      if (isMember) {
        try {
          const memRes = await api.getMemberships();
          if (memRes.success) {
            const subs = memRes.data || [];
            const activeSub = subs.find(
              (s) => s.status === 'Active' && Number(s.days_remaining) >= 0
            );
            if (activeSub) {
              setMemberPlanStatus({
                hasActivePlan: true,
                planName: activeSub.plan_name,
                endDate: activeSub.end_date,
              });
            } else if (subs.length > 0) {
              setMemberPlanStatus({
                hasActivePlan: false,
                planName: subs[0].plan_name,
                endDate: subs[0].end_date,
                isExpired: true,
              });
            } else {
              setMemberPlanStatus({
                hasActivePlan: false,
                noPlan: true,
              });
            }
          }
        } catch (planErr) {
          console.warn('Membership verification note:', planErr.message);
        }
      }
    } catch (err) {
      console.error('Error loading attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [viewMode, selectedDate, selectedMonth]);

  // Handle Quick Check-In (Members & Trainers only)
  const handleCheckIn = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    // Pre-check: If member tries to punch in but subscription is expired or inactive
    if (isMember && memberPlanStatus && !memberPlanStatus.hasActivePlan) {
      const msg = memberPlanStatus.endDate
        ? `Your subscription is expired! (Expired on ${memberPlanStatus.endDate}). Attendance punching is disabled until your membership plan is renewed.`
        : 'Your subscription is expired! Please subscribe to a membership plan in "Choose My Plan" to punch attendance.';
      setExpiredModalMsg(msg);
      setShowExpiredModal(true);
      return;
    }

    setCheckingIn(true);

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
      const errMsg = err.message || 'Check-in failed.';
      setActionError(errMsg);
      if (
        errMsg.toLowerCase().includes('expired') ||
        errMsg.toLowerCase().includes('subscription') ||
        errMsg.toLowerCase().includes('disabled') ||
        errMsg.toLowerCase().includes('active membership')
      ) {
        setExpiredModalMsg(errMsg);
        setShowExpiredModal(true);
      }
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

  // User's summary in monthly mode
  const myMonthlyRecord = monthlySummaryList.find(
    (r) => String(r.member_id) === String(admin?.admin_id)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Tracking</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Real-time daily gym occupancy telemetry & monthly attendance audit reports'
              : 'Record and punch your daily gym check-in, check-out, and review monthly attendance'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* View Mode Switcher: Daily (Date) vs Monthly */}
          <div
            style={{
              display: 'inline-flex',
              padding: '4px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              gap: '4px',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: viewMode === 'daily' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'daily' ? '#fff' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <Calendar size={14} />
              Daily by Date
            </button>
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: viewMode === 'monthly' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'monthly' ? '#fff' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <BarChart2 size={14} />
              Monthly Attendance
            </button>
          </div>

          <button onClick={loadData} className="btn btn-secondary btn-sm">
            <RefreshCw size={15} /> Refresh Station
          </button>
        </div>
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
      {(isMember || isTrainer) && viewMode === 'daily' && (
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
                    style={{
                      width: '100%',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <LogIn size={16} />
                    {checkingIn
                      ? 'Punching in...'
                      : isMember && memberPlanStatus && !memberPlanStatus.hasActivePlan
                      ? 'Punch In (Check Subscription)'
                      : 'Punch In Another Session'}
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

                {isMember && memberPlanStatus && !memberPlanStatus.hasActivePlan && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '14px 16px',
                      backgroundColor: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      borderRadius: 'var(--radius-md)',
                      color: '#fca5a5',
                      marginBottom: '18px',
                    }}
                  >
                    <AlertCircle size={22} color="var(--danger)" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 700, color: '#f87171', fontSize: '0.92rem' }}>
                        Attendance Disabled: Membership Plan Expired
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {memberPlanStatus.endDate
                          ? `Your membership plan expired on ${memberPlanStatus.endDate}. Attendance punching is disabled until your plan is renewed in the Membership Portal.`
                          : 'No active membership plan found. Please select and subscribe to a plan to enable attendance punching.'}
                      </div>
                    </div>
                  </div>
                )}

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
                      style={{
                        gap: '8px',
                        cursor: 'pointer',
                      }}
                    >
                      <LogIn size={16} />
                      {checkingIn
                        ? 'Recording...'
                        : 'Punch In My Attendance'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MEMBER & TRAINER: Monthly Attendance Progress */}
      {(isMember || isTrainer) && viewMode === 'monthly' && (
        <div style={{ maxWidth: '640px', margin: '0 auto 30px' }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 className="card-title" style={{ margin: 0 }}>
                  <Award size={20} color="var(--primary)" />
                  My Monthly Attendance Record
                </h3>
                <p className="card-subtitle" style={{ margin: '4px 0 0' }}>
                  Attendance consistency for {selectedMonth}
                </p>
              </div>

              <input
                type="month"
                className="form-control"
                style={{ width: '170px', padding: '6px 12px' }}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </div>

            {loading ? (
              <LoadingSpinner message="Querying monthly attendance records..." />
            ) : myMonthlyRecord ? (
              <div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Days Present</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--primary)', marginTop: '4px' }}>
                      {myMonthlyRecord.total_visits}
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Completed Sessions</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--success)', marginTop: '4px' }}>
                      {myMonthlyRecord.completed_sessions}
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Month Range</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '8px' }}>
                      {myMonthlyRecord.first_visit_date || selectedMonth} &rarr; {myMonthlyRecord.last_visit_date || selectedMonth}
                    </div>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Check-In</th>
                        <th>Check-Out</th>
                        <th>Duration</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceList.map((att) => (
                        <tr key={att.attendance_id}>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{att.date}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{att.check_in_time}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{att.check_out_time || 'In Session'}</td>
                          <td style={{ color: 'var(--accent-cyan)', fontWeight: 600, fontSize: '0.85rem' }}>
                            {att.duration || 'Active'}
                          </td>
                          <td>
                            <Badge status={att.check_out_time ? 'Completed' : 'Present'} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState
                title={`No attendance logged in ${selectedMonth}`}
                description="Your workouts and attendance for this month will show up here as you punch in."
              />
            )}
          </div>
        </div>
      )}

      {/* ADMIN VIEW: DAILY MODE */}
      {isAdmin && viewMode === 'daily' && (
        <>
          {/* Display box of number of active attendees on date */}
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

          {/* Down box: Daily Attendance Log Table */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 className="card-title">
                  <Clock size={20} color="var(--accent-cyan)" />
                  Daily Attendance Log for {selectedDate} ({attendanceList.length} Entries)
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ADMIN VIEW: MONTHLY ATTENDANCE MODE */}
      {isAdmin && viewMode === 'monthly' && (
        <>
          {/* Monthly Attendance Analytics Header */}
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
                  Monthly Attendance Audit &amp; Analytics
                </span>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent-cyan)', boxShadow: '0 0 10px var(--accent-cyan)' }} />
              </div>

              <div style={{ margin: '18px 0' }}>
                <h2 style={{ fontSize: '2.4rem', fontWeight: 900, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                  {monthlySummaryList.length} Active Attendees
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Total unique athletes and coaches who attended IronPulse Gym during {selectedMonth}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Month:</span>
              <input
                type="month"
                className="form-control"
                style={{ width: '180px', padding: '6px 12px' }}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </div>
          </div>

          {/* Monthly Attendance Summary Table */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 className="card-title">
                  <BarChart2 size={20} color="var(--primary)" />
                  Monthly Attendance Ledger for {selectedMonth} ({monthlySummaryList.length} Attendees)
                </h3>
                <p className="card-subtitle">
                  Aggregated attendance counts, visit dates, and session completion metrics
                </p>
              </div>
            </div>

            {loading ? (
              <LoadingSpinner message="Calculating monthly attendance summaries..." />
            ) : monthlySummaryList.length === 0 ? (
              <EmptyState
                title={`No attendance recorded in ${selectedMonth}`}
                description="When members and trainers punch in during this month, their monthly summary will automatically appear here."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Attendee</th>
                      <th>Role</th>
                      <th>Contact</th>
                      <th>Total Days Present</th>
                      <th>Completed Sessions</th>
                      <th>First Visit</th>
                      <th>Latest Visit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlySummaryList.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{item.attendee_name}</div>
                        </td>
                        <td>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              background: item.attendee_type === 'Trainer' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 107, 0, 0.15)',
                              color: item.attendee_type === 'Trainer' ? '#60a5fa' : 'var(--primary)',
                            }}
                          >
                            {item.attendee_type}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                          {item.phone}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)', fontSize: '0.95rem' }}>
                          {item.total_visits} Days
                        </td>
                        <td>
                          <span style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.85rem' }}>
                            {item.completed_sessions} Sessions
                          </span>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                          {item.first_visit_date}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.825rem', color: 'var(--text-main)', fontWeight: 600 }}>
                          {item.last_visit_date}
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

      {/* Expired Subscription Alert Modal Popup */}
      <Modal
        isOpen={showExpiredModal}
        onClose={() => setShowExpiredModal(false)}
        title="Subscription Expired"
      >
        <div style={{ textAlign: 'center', padding: '10px 0 20px' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(239, 68, 68, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <AlertCircle size={36} color="var(--danger)" />
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '10px' }}>
            Your Subscription is Expired
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.5', marginBottom: '24px' }}>
            {expiredModalMsg || 'Your subscription is expired! Please renew your membership package to punch gym attendance and enjoy facility access.'}
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowExpiredModal(false)}
            >
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setShowExpiredModal(false);
                navigate('/assign-membership');
              }}
              style={{ gap: '8px' }}
            >
              <Dumbbell size={16} />
              Renew / Choose My Plan
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Attendance;
