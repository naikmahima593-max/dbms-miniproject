import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import {
  CreditCard,
  UserCheck,
  Dumbbell,
  Calendar,
  CheckCircle,
  IndianRupee,
  RefreshCw,
  Search,
  AlertCircle,
  Clock,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';

export const AssignMembership = () => {
  const { admin } = useAuth();
  const isAdmin = admin?.user_type === 'Admin';
  const isMember = admin?.user_type === 'Member';
  const [searchParams] = useSearchParams();

  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State (For Member Self-Service)
  const [selectedPlanId, setSelectedPlanId] = useState(searchParams.get('plan_id') || '');
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  // Status update modal (Admin only)
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [selectedMembership, setSelectedMembership] = useState(null);
  const [newStatus, setNewStatus] = useState('Active');

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [membersRes, plansRes, trainersRes, membershipsRes] = await Promise.all([
        api.getMembers(),
        api.getPlans(),
        api.getTrainers({ for_selection: 'true' }),
        api.getMemberships(),
      ]);

      if (membersRes.success) setMembers(membersRes.data);
      if (plansRes.success) setPlans(plansRes.data);
      if (trainersRes.success) setTrainers(trainersRes.data);
      if (membershipsRes.success) setMemberships(membershipsRes.data);
    } catch (err) {
      console.error('Error loading subscription options:', err);
      setActionError(err.message || 'Failed to load data from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    const urlPlanId = searchParams.get('plan_id');
    if (urlPlanId) setSelectedPlanId(urlPlanId);
  }, [searchParams]);

  // Compute End Date & Price Preview
  const hasActivePlan = memberships.some(
    (m) => m.status === 'Active' && Number(m.days_remaining) >= 0 && (!m.end_date || new Date(m.end_date) >= new Date(new Date().toDateString()))
  );
  const hasExpiredPlan = memberships.some(
    (m) => m.status === 'Expired' || Number(m.days_remaining) < 0 || (m.end_date && new Date(m.end_date) < new Date(new Date().toDateString()))
  );

  // Active Assigned Coach (Single Coach Policy until subscription ends)
  const activeCoachMembership = memberships.find(
    (m) =>
      m.status === 'Active' &&
      Number(m.days_remaining) >= 0 &&
      m.trainer_id &&
      (!m.end_date || new Date(m.end_date) >= new Date(new Date().toDateString()))
  );

  const selectedPlan = plans.find((p) => String(p.plan_id) === String(selectedPlanId));
  let calculatedEndDate = '';
  if (selectedPlan && startDate) {
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + Number(selectedPlan.duration_months));
    calculatedEndDate = d.toISOString().slice(0, 10);
  }

  const handleMemberSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPlanId || !startDate) {
      setActionError('Please select a membership plan and start date.');
      return;
    }

    setSubmitting(true);
    setActionError('');
    setActionSuccess('');

    const finalTrainerId = activeCoachMembership
      ? activeCoachMembership.trainer_id
      : selectedTrainerId ? parseInt(selectedTrainerId, 10) : null;

    try {
      const res = await api.assignMembership({
        plan_id: parseInt(selectedPlanId, 10),
        trainer_id: finalTrainerId,
        start_date: startDate,
        payment_method: paymentMethod,
        payment_status: 'Paid',
      });

      if (res.success) {
        setActionSuccess(`Congratulations! Your membership plan is active. Payment TXN: ${res.transaction_id}`);
        setSelectedPlanId('');
        setSelectedTrainerId('');
        // Refresh memberships list
        const refreshed = await api.getMemberships();
        if (refreshed.success) setMemberships(refreshed.data);
      }
    } catch (err) {
      setActionError(err.message || 'Failed to activate membership.');
    } finally {
      setSubmitting(false);
    }
  };

  // Status Change Submit
  const handleStatusChangeSubmit = async () => {
    try {
      const res = await api.updateMembershipStatus(selectedMembership.membership_id, newStatus);
      if (res.success) {
        setIsStatusModalOpen(false);
        setActionSuccess('Membership status updated.');
        setTimeout(() => setActionSuccess(''), 3000);
        const refreshed = await api.getMemberships();
        if (refreshed.success) setMemberships(refreshed.data);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isAdmin ? 'Member Subscriptions' : isMember ? 'Choose Your Membership Plan' : 'Subscriptions Ledger'}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Real-time ledger of members and the membership packages they chose for themselves.'
              : 'Select your preferred gym package and optional personal coach to activate your membership.'}
          </p>
        </div>

        <button onClick={loadInitialData} className="btn btn-secondary btn-sm">
          <RefreshCw size={15} /> Refresh List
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
          <CheckCircle size={18} />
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

      {/* 2. MEMBER VIEW: Self-Service Plan Selection Form */}
      {isMember && (
        <>
          {/* Expired Plan Alert for Members */}
          {hasExpiredPlan && !hasActivePlan && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '16px 20px',
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '24px',
                color: '#fca5a5',
              }}
            >
              <AlertCircle size={24} color="var(--danger)" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#f87171' }}>
                  Your Membership Plan Has Expired (Privileges Disabled)
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Your subscription validity has ended after its duration. Gym attendance punch-in and facility access are disabled. Please choose a package below to renew your plan.
                </div>
              </div>
            </div>
          )}

          <div className="card" style={{ marginBottom: '32px' }}>
            <h3 className="card-title">
              <Sparkles size={20} color="var(--primary)" />
              {hasExpiredPlan && !hasActivePlan ? 'Renew Your Membership Package' : 'Select Your Membership Package'}
            </h3>
            <p className="card-subtitle">
              Instant activation with automatic ACID transaction &amp; official receipt generation
            </p>

            {loading ? (
              <LoadingSpinner message="Loading membership plans..." />
            ) : (
              <form onSubmit={handleMemberSubmit}>
                <div className="form-row">
                  {/* Member locked to logged-in user */}
                  <div className="form-group">
                    <label className="form-label">Subscribing Member (You)</label>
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

                  {/* Plan Selection */}
                  <div className="form-group">
                    <label className="form-label">Choose Plan Tier *</label>
                    <select
                      className="form-control"
                      required
                      value={selectedPlanId}
                      onChange={(e) => setSelectedPlanId(e.target.value)}
                    >
                      <option value="">-- Choose Your Plan Tier --</option>
                      {plans.map((p) => {
                        const isExpiredOrInactive = p.status === 'Inactive' || p.status === 'Expired';
                        return (
                          <option
                            key={p.plan_id}
                            value={p.plan_id}
                            disabled={isExpiredOrInactive}
                          >
                            {p.plan_name} ({p.duration_months} mo) - ₹{Number(p.price).toLocaleString('en-IN')}
                            {isExpiredOrInactive ? ` [${p.status} - Disabled]` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                {/* Personal Trainer (Optional) - Single Coach Policy until subscription ends */}
                <div className="form-group">
                  <label className="form-label">
                    Select Personal Trainer (Optional)
                    {activeCoachMembership && (
                      <span style={{ color: 'var(--accent-cyan)', fontSize: '0.78rem', marginLeft: '8px', fontWeight: 600 }}>
                        (Assigned Coach)
                      </span>
                    )}
                  </label>
                  {activeCoachMembership ? (
                    <div>
                      <input
                        type="text"
                        className="form-control"
                        disabled
                        value={`Coach ${activeCoachMembership.trainer_name} (${activeCoachMembership.trainer_specialty || 'Personal Coach'})`}
                        style={{
                          background: 'rgba(255, 255, 255, 0.04)',
                          color: 'var(--accent-cyan)',
                          fontWeight: 700,
                          cursor: 'not-allowed',
                        }}
                      />
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-muted)',
                          marginTop: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Shield size={14} color="var(--primary)" />
                        <span>
                          Assigned to <b>Coach {activeCoachMembership.trainer_name}</b> until your subscription ends on <b>{activeCoachMembership.end_date}</b>.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <select
                      className="form-control"
                      value={selectedTrainerId}
                      onChange={(e) => setSelectedTrainerId(e.target.value)}
                    >
                      <option value="">-- No Trainer / General Floor Access --</option>
                      {trainers
                        .filter((t) => t.status === 'Active')
                        .map((t) => (
                          <option key={t.trainer_id} value={t.trainer_id}>
                            Coach {t.first_name} {t.last_name} ({t.specialty})
                          </option>
                        ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="form-row">
                {/* Start Date */}
                <div className="form-group">
                  <label className="form-label">Membership Start Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                {/* Calculated End Date */}
                <div className="form-group">
                  <label className="form-label">Calculated Expiry Date</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled
                    value={calculatedEndDate || 'Auto-computed from plan duration'}
                    style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--accent-cyan)' }}
                  />
                </div>

                {/* Payment Method */}
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-control"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="UPI">UPI / Google Pay / PhonePe</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Cash">Cash at Front Desk</option>
                    <option value="Net Banking">Net Banking</option>
                  </select>
                </div>
              </div>

              {/* Price Preview & Submit Button */}
              {selectedPlan && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    background: 'rgba(255, 107, 0, 0.08)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid rgba(255, 107, 0, 0.25)',
                    margin: '10px 0 10px 0',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      Total Subscription Fee for <b>{selectedPlan.plan_name}</b> ({selectedPlan.duration_months} Months)
                    </div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--primary)', marginTop: '2px' }}>
                      ₹{Number(selectedPlan.price).toLocaleString('en-IN')}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting}
                    style={{ padding: '12px 24px', fontSize: '0.95rem' }}
                  >
                    {submitting ? 'Activating Subscription...' : 'Confirm & Subscribe to Plan →'}
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </>
    )}

      {/* 3. TABLE: Subscriptions */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '6px' }}>
          <CreditCard size={20} color="var(--accent-cyan)" />
          {isAdmin ? 'All Member Subscriptions' : 'My Active Subscriptions'}
        </h3>
        <p className="card-subtitle">
          {isAdmin
            ? 'Complete ledger of all gym members and their selected subscription tiers'
            : 'Your personal membership status, validity period, and assigned trainer'}
        </p>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Member</th>
                <th>Plan Tier</th>
                <th>Assigned Trainer</th>
                <th>Validity Window</th>
                <th>Remaining</th>
                <th>Total Fee</th>
                <th>Status</th>
                {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {memberships.length > 0 ? (
                memberships.map((m) => {
                  const isExpired =
                    m.status === 'Expired' ||
                    Number(m.days_remaining) < 0 ||
                    (m.end_date && new Date(m.end_date) < new Date(new Date().toDateString()));
                  return (
                    <tr
                      key={m.membership_id}
                      style={{
                        backgroundColor: isExpired ? 'rgba(239, 68, 68, 0.05)' : undefined,
                        opacity: isExpired ? 0.78 : 1,
                      }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                        #{m.membership_id}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {m.member_name}
                          {isExpired && (
                            <span
                              style={{
                                fontSize: '0.65rem',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: 'rgba(239, 68, 68, 0.2)',
                                color: '#f87171',
                                fontWeight: 800,
                              }}
                            >
                              EXPIRED
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{m.member_phone}</div>
                      </td>
                      <td>
                        <span className="badge badge-plan">{m.plan_name}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.85rem' }}>{m.trainer_name || 'Unassigned'}</span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: isExpired ? 'var(--text-muted)' : 'inherit' }}>
                        {m.start_date} &rarr; {m.end_date}
                      </td>
                      <td>
                        {!isExpired && m.days_remaining >= 0 ? (
                          <span style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.825rem' }}>
                            {m.days_remaining} Days
                          </span>
                        ) : (
                          <span
                            style={{
                              color: 'var(--danger)',
                              fontWeight: 700,
                              fontSize: '0.825rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <AlertCircle size={13} />
                            Expired ({Math.abs(Number(m.days_remaining) || 0)}d ago)
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        ₹{Number(m.total_amount).toLocaleString('en-IN')}
                      </td>
                      <td>
                        <Badge status={isExpired ? 'Expired' : m.status} />
                      </td>
                      {isAdmin && (
                        <td style={{ textAlign: 'right' }}>
                          <button
                            onClick={() => {
                              setSelectedMembership(m);
                              setNewStatus(isExpired ? 'Expired' : m.status);
                              setIsStatusModalOpen(true);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Change Status
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-dim)' }}>
                    No memberships subscribed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: UPDATE MEMBERSHIP STATUS (Admin Only) */}
      <Modal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        title="Update Subscription Status"
        subtitle={`Membership #${selectedMembership?.membership_id} (${selectedMembership?.member_name})`}
        maxWidth="420px"
      >
        <div>
          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label className="form-label">Subscription Status</label>
            <select
              className="form-control"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <option value="Active">Active</option>
              <option value="Frozen">Frozen / Paused</option>
              <option value="Expired">Expired</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleStatusChangeSubmit}
              className="btn btn-primary"
            >
              Save Changes
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AssignMembership;
