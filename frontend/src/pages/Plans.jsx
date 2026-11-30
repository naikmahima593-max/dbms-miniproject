import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  CreditCard,
  Plus,
  Edit2,
  Trash2,
  Check,
  Calendar,
  Users,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

export const Plans = () => {
  const navigate = useNavigate();
  const { admin } = useAuth();

  if (admin?.user_type === 'Trainer') {
    return <Navigate to="/attendance" replace />;
  }
  const isAdmin = admin?.user_type === 'Admin';
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const initialForm = {
    plan_name: '',
    duration_months: 1,
    price: 1500,
    description: '',
    status: 'Active',
  };
  const [formData, setFormData] = useState(initialForm);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const res = await api.getPlans();
      if (res.success) {
        setPlans(res.data);
      }
    } catch (err) {
      console.error('Error fetching plans:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleOpenEdit = (plan) => {
    setSelectedPlan(plan);
    setFormData({
      plan_name: plan.plan_name,
      duration_months: plan.duration_months,
      price: plan.price,
      description: plan.description || '',
      status: plan.status,
    });
    setActionError('');
    setIsEditOpen(true);
  };

  const handleOpenDelete = (plan) => {
    setSelectedPlan(plan);
    setActionError('');
    setIsDeleteOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    try {
      const res = await api.createPlan(formData);
      if (res.success) {
        setIsAddOpen(false);
        setFormData(initialForm);
        setActionSuccess('Membership tier created successfully!');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchPlans();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to create plan.');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    try {
      const res = await api.updatePlan(selectedPlan.plan_id, formData);
      if (res.success) {
        setIsEditOpen(false);
        setActionSuccess('Membership tier updated!');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchPlans();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to update plan.');
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      const res = await api.deletePlan(selectedPlan.plan_id);
      if (res.success) {
        setIsDeleteOpen(false);
        setActionSuccess('Plan deleted successfully.');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchPlans();
      }
    } catch (err) {
      setActionError(err.message || 'Cannot delete plan: members are currently subscribed.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Membership Plans</h1>
          <p className="page-subtitle">
            Configure subscription tiers: Monthly, Quarterly, Half-Yearly, and Yearly packages
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              setFormData(initialForm);
              setActionError('');
              setIsAddOpen(true);
            }}
            className="btn btn-primary"
          >
            <Plus size={18} /> Create Plan Tier
          </button>
        )}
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

      {loading ? (
        <LoadingSpinner message="Loading subscription plans..." />
      ) : plans.length === 0 ? (
        <EmptyState
          title="No membership plans configured"
          actionText={isAdmin ? "Create First Plan" : undefined}
          onAction={isAdmin ? () => setIsAddOpen(true) : undefined}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '24px',
          }}
        >
          {plans.map((p) => {
            const isYearly = p.duration_months === 12;
            const isExpired = p.status === 'Expired' || p.status === 'Inactive';
            return (
              <div
                key={p.plan_id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  border: isExpired
                    ? '1px dashed rgba(239, 68, 68, 0.45)'
                    : isYearly
                    ? '1px solid rgba(255, 107, 0, 0.4)'
                    : undefined,
                  boxShadow: isYearly && !isExpired ? '0 10px 30px rgba(255, 107, 0, 0.15)' : undefined,
                  opacity: isExpired ? 0.72 : 1,
                  background: isExpired ? 'rgba(239, 68, 68, 0.03)' : undefined,
                }}
              >
                {isYearly && !isExpired && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      background: 'var(--primary)',
                      color: '#fff',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '9999px',
                      textTransform: 'uppercase',
                    }}
                  >
                    BEST VALUE
                  </div>
                )}

                {isExpired && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      background: 'rgba(239, 68, 68, 0.2)',
                      color: '#f87171',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '9999px',
                      textTransform: 'uppercase',
                    }}
                  >
                    PLAN {p.status.toUpperCase()}
                  </div>
                )}

                <div style={{ marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '4px' }}>
                    {p.plan_name}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    <Calendar size={14} color="var(--primary)" />
                    <span>Duration: <b>{p.duration_months} Month{p.duration_months > 1 ? 's' : ''}</b></span>
                  </div>
                </div>

                {/* Price Display */}
                <div style={{ margin: '14px 0 20px 0' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                    <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--primary)' }}>₹</span>
                    <span style={{ fontSize: '2.4rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
                      {Number(p.price).toLocaleString('en-IN')}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                      / {p.duration_months} mo
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    ~ ₹{Math.round(p.price / p.duration_months).toLocaleString('en-IN')} / month
                  </div>
                </div>

                {/* Description */}
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '22px', flex: 1, minHeight: '44px' }}>
                  {p.description || 'Full gym equipment access, locker facility, and fitness evaluation.'}
                </p>

                {/* Active Subscribers Pill */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: 'var(--bg-input)',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '20px',
                    fontSize: '0.825rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Users size={15} color="var(--accent-cyan)" />
                    <span style={{ color: 'var(--text-muted)' }}>Active Subscribers:</span>
                  </div>
                  <b style={{ color: 'var(--accent-cyan)' }}>{p.active_subscribers_count || 0}</b>
                </div>

                {/* Card Actions */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderTop: '1px solid var(--border-color)',
                    paddingTop: '16px',
                  }}
                >
                  <Badge status={p.status} />
                  {isAdmin ? (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleOpenEdit(p)} className="btn-icon" title="Edit Plan">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleOpenDelete(p)} className="btn-icon btn-icon-danger" title="Delete Plan">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ) : isExpired ? (
                    <button
                      disabled
                      className="btn btn-secondary btn-sm"
                      style={{ opacity: 0.5, cursor: 'not-allowed', gap: '6px' }}
                    >
                      Plan Expired / Disabled
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate(`/assign-membership?plan_id=${p.plan_id}`)}
                      className="btn btn-primary btn-sm"
                      style={{ gap: '6px' }}
                    >
                      Choose Plan &rarr;
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 1: ADD PLAN */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Create Membership Plan"
        subtitle="PostgreSQL: INSERT INTO Membership_Plans"
        maxWidth="520px"
      >
        {actionError && (
          <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: '#f87171', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
            {actionError}
          </div>
        )}

        <form onSubmit={handleCreateSubmit}>
          <div className="form-group">
            <label className="form-label">Plan Name *</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. Quarterly Pro, Annual VIP"
              value={formData.plan_name}
              onChange={(e) => setFormData({ ...formData, plan_name: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Duration (Months) *</label>
              <select
                className="form-control"
                value={formData.duration_months}
                onChange={(e) => setFormData({ ...formData, duration_months: parseInt(e.target.value, 10) })}
              >
                <option value={1}>1 Month (Monthly)</option>
                <option value={3}>3 Months (Quarterly)</option>
                <option value={6}>6 Months (Half-Yearly)</option>
                <option value={12}>12 Months (Yearly)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Plan Price (INR) *</label>
              <input
                type="number"
                min="0"
                step="100"
                className="form-control"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Plan Description &amp; Amenities</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="List equipment access, personal trainer perks, group classes..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Expired">Expired</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button type="button" onClick={() => setIsAddOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Plan
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: EDIT PLAN */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Membership Plan"
        subtitle={`Updating Plan #${selectedPlan?.plan_id}`}
        maxWidth="520px"
      >
        {actionError && (
          <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: '#f87171', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
            {actionError}
          </div>
        )}

        <form onSubmit={handleEditSubmit}>
          <div className="form-group">
            <label className="form-label">Plan Name</label>
            <input
              type="text"
              className="form-control"
              required
              value={formData.plan_name}
              onChange={(e) => setFormData({ ...formData, plan_name: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Duration (Months)</label>
              <select
                className="form-control"
                value={formData.duration_months}
                onChange={(e) => setFormData({ ...formData, duration_months: parseInt(e.target.value, 10) })}
              >
                <option value={1}>1 Month</option>
                <option value={3}>3 Months</option>
                <option value={6}>6 Months</option>
                <option value={12}>12 Months</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Price (INR)</label>
              <input
                type="number"
                className="form-control"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Expired">Expired</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button type="button" onClick={() => setIsEditOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Plan
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: DELETE CONFIRMATION */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Delete Membership Plan"
        maxWidth="460px"
      >
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: 'var(--danger-bg)',
              color: 'var(--danger)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
            }}
          >
            <AlertTriangle size={28} />
          </div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>
            Delete {selectedPlan?.plan_name}?
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '16px' }}>
            Note: The <b>ON DELETE RESTRICT</b> constraint prevents deleting plans currently referenced by member subscriptions.
          </p>

          {actionError && (
            <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: '#f87171', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem', textAlign: 'left' }}>
              {actionError}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '20px' }}>
            <button onClick={() => setIsDeleteOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button onClick={handleDeleteConfirm} className="btn btn-danger">
              Confirm Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Plans;
