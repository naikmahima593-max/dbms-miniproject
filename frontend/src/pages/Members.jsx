import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Phone,
  Mail,
  Calendar,
  User,
  MapPin,
  HeartPulse,
  CreditCard,
  Clock,
  Receipt,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

export const Members = () => {
  const { admin } = useAuth();

  if (admin?.user_type === 'Member') {
    return <Navigate to="/assign-membership" replace />;
  }

  const isAdmin = admin?.user_type === 'Admin';
  const isTrainer = admin?.user_type === 'Trainer';
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [selectedMember, setSelectedMember] = useState(null);
  const [memberDetails, setMemberDetails] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Form state
  const initialForm = {
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    gender: 'Male',
    date_of_birth: '',
    join_date: new Date().toISOString().slice(0, 10),
    status: 'Active',
    address: '',
    emergency_contact: '',
  };
  const [formData, setFormData] = useState(initialForm);

  // Fetch all members
  const fetchMembers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.q = search;
      if (!isTrainer && statusFilter !== 'All') params.status = statusFilter;

      const res = await api.getMembers(params);
      if (res.success) {
        setMembers(res.data);
      }
    } catch (err) {
      console.error('Failed to load members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchMembers();
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [search, statusFilter]);

  // Open Details Modal
  const handleOpenView = async (member) => {
    setSelectedMember(member);
    setIsViewOpen(true);
    setModalLoading(true);
    try {
      const res = await api.getMemberById(member.member_id);
      if (res.success) {
        setMemberDetails(res.data);
      }
    } catch (err) {
      console.error('Error fetching member profile:', err);
    } finally {
      setModalLoading(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (member) => {
    setSelectedMember(member);
    setFormData({
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email,
      phone: member.phone,
      gender: member.gender,
      date_of_birth: member.date_of_birth,
      join_date: member.join_date,
      status: member.status,
      address: member.address || '',
      emergency_contact: member.emergency_contact || '',
    });
    setActionError('');
    setIsEditOpen(true);
  };

  // Open Delete Modal
  const handleOpenDelete = (member) => {
    setSelectedMember(member);
    setIsDeleteOpen(true);
  };

  // 18+ Age Restriction threshold
  const maxDobDate = new Date(new Date().getFullYear() - 18, new Date().getMonth(), new Date().getDate())
    .toISOString()
    .slice(0, 10);

  // Handle Create Member
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setActionError('');

    if (formData.date_of_birth && formData.date_of_birth > maxDobDate) {
      setActionError('Age restriction violation: Member must be at least 18 years old.');
      return;
    }

    try {
      const res = await api.createMember(formData);
      if (res.success) {
        setIsAddOpen(false);
        setFormData(initialForm);
        setActionSuccess('Member registered successfully!');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchMembers();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to register member.');
    }
  };

  // Handle Edit Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    try {
      const res = await api.updateMember(selectedMember.member_id, formData);
      if (res.success) {
        setIsEditOpen(false);
        setActionSuccess('Member updated successfully!');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchMembers();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to update member.');
    }
  };

  // Handle Delete Confirm
  const handleDeleteConfirm = async () => {
    try {
      const res = await api.deleteMember(selectedMember.member_id);
      if (res.success) {
        setIsDeleteOpen(false);
        setActionSuccess('Member and linked records deleted.');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchMembers();
      }
    } catch (err) {
      console.error('Failed to delete member:', err);
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{isTrainer ? 'My Assigned Athletes' : 'Gym Members'}</h1>
          <p className="page-subtitle">
            {isTrainer
              ? 'Members who selected you as their personal coach for their training package.'
              : 'Manage registrations, contact profiles, active subscriptions, and emergency contacts'}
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
            <Plus size={18} /> Register Member
          </button>
        )}
      </div>

      {/* Success Notification Banner */}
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
            fontSize: '0.9rem',
          }}
        >
          <CheckCircle size={18} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Search and Filters */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {!isTrainer && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Status:</span>
            <select
              className="form-control"
              style={{ width: '140px', padding: '8px 12px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        )}
      </div>

      {/* Members Data Table */}
      {loading ? (
        <LoadingSpinner message="Fetching members from MySQL database..." />
      ) : members.length === 0 ? (
        <EmptyState
          title={isTrainer ? 'No assigned athletes found' : 'No members found'}
          description={
            search
              ? `No members matched "${search}"`
              : isTrainer
              ? 'Members who select you as their personal coach when choosing their subscription plan will appear here.'
              : 'No members registered yet.'
          }
          actionText={isAdmin ? 'Register Member' : undefined}
          onAction={isAdmin ? () => setIsAddOpen(true) : undefined}
        />
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Member Name</th>
                <th>Contact</th>
                <th>Gender</th>
                <th>Joined</th>
                <th>Active Plan</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.member_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    #{m.member_id}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                      {m.first_name} {m.last_name}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                      DOB: {m.date_of_birth}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.825rem' }}>
                      <Phone size={13} color="var(--primary)" />
                      <span>{m.phone}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <Mail size={13} />
                      <span>{m.email}</span>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.85rem' }}>{m.gender}</span>
                  </td>
                  <td style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                    {m.join_date}
                  </td>
                  <td>
                    {m.active_plan ? (
                      <div>
                        <span className="badge badge-plan">{m.active_plan}</span>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px' }}>
                          Exp: {m.plan_expiry}
                        </div>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>No active plan</span>
                    )}
                  </td>
                  <td>
                    <Badge status={m.status} />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => handleOpenView(m)}
                        className="btn-icon"
                        title="View Full Profile"
                      >
                        <Eye size={16} />
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => handleOpenEdit(m)}
                            className="btn-icon"
                            title="Edit Member"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleOpenDelete(m)}
                            className="btn-icon btn-icon-danger"
                            title="Delete Member"
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL 1: ADD MEMBER */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Register New Gym Member"
        subtitle="PostgreSQL: INSERT INTO Members"
        maxWidth="620px"
      >
        {actionError && (
          <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: '#f87171', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
            {actionError}
          </div>
        )}

        <form onSubmit={handleCreateSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-control"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input
                type="tel"
                className="form-control"
                required
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Gender *</label>
              <select
                className="form-control"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-label" style={{ margin: 0 }}>Date of Birth *</label>
                <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 600 }}>Age ≥ 18</span>
              </div>
              <input
                type="date"
                className="form-control"
                max={maxDobDate}
                required
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Join Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={formData.join_date}
                onChange={(e) => setFormData({ ...formData, join_date: e.target.value })}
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
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Residential Address</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. 12th Main, Indiranagar, Bengaluru"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Emergency Contact Phone</label>
            <input
              type="tel"
              className="form-control"
              placeholder="Family / Guardian Contact"
              value={formData.emergency_contact}
              onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button type="button" onClick={() => setIsAddOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Member
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: EDIT MEMBER */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Member Information"
        subtitle={`Updating Member #${selectedMember?.member_id}`}
        maxWidth="620px"
      >
        {actionError && (
          <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: '#f87171', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
            {actionError}
          </div>
        )}

        <form onSubmit={handleEditSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-control"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input
                type="tel"
                className="form-control"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select
                className="form-control"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-label" style={{ margin: 0 }}>Date of Birth</label>
                <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 600 }}>Age ≥ 18</span>
              </div>
              <input
                type="date"
                className="form-control"
                max={maxDobDate}
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Join Date</label>
              <input
                type="date"
                className="form-control"
                value={formData.join_date}
                onChange={(e) => setFormData({ ...formData, join_date: e.target.value })}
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
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Address</label>
            <input
              type="text"
              className="form-control"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Emergency Contact</label>
            <input
              type="tel"
              className="form-control"
              value={formData.emergency_contact}
              onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button type="button" onClick={() => setIsEditOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Update Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: VIEW MEMBER PROFILE */}
      <Modal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        title="Member Dossier & History"
        subtitle={`Member ID: #${selectedMember?.member_id}`}
        maxWidth="680px"
      >
        {modalLoading || !memberDetails ? (
          <LoadingSpinner message="Loading full member profile..." />
        ) : (
          <div>
            {/* Top Bio Banner */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '16px',
                background: 'rgba(255, 255, 255, 0.03)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: '50%',
                  background: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: '#fff',
                }}
              >
                {memberDetails.first_name[0]}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                  {memberDetails.first_name} {memberDetails.last_name}
                </h3>
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  <span>{memberDetails.phone}</span>
                  <span>&bull;</span>
                  <span>{memberDetails.email}</span>
                  <span>&bull;</span>
                  <span>Joined: {memberDetails.join_date}</span>
                </div>
              </div>
              <Badge status={memberDetails.status} />
            </div>

            {/* Address & Emergency Info */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '22px' }}>
              <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: 'var(--radius-sm)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Address
                </span>
                <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>{memberDetails.address || 'Not provided'}</p>
              </div>
              <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: 'var(--radius-sm)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Emergency Contact
                </span>
                <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>{memberDetails.emergency_contact || 'None registered'}</p>
              </div>
            </div>

            {/* Membership History */}
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CreditCard size={16} color="var(--primary)" /> Membership Subscriptions
            </h4>
            {memberDetails.memberships && memberDetails.memberships.length > 0 ? (
              <div className="table-responsive" style={{ marginBottom: '20px' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Plan</th>
                      <th>Trainer</th>
                      <th>Validity</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberDetails.memberships.map((sub) => (
                      <tr key={sub.membership_id}>
                        <td style={{ fontWeight: 600 }}>{sub.plan_name}</td>
                        <td>{sub.trainer_name || 'Unassigned'}</td>
                        <td style={{ fontSize: '0.8rem' }}>{sub.start_date} to {sub.end_date}</td>
                        <td style={{ fontWeight: 700 }}>₹{Number(sub.total_amount).toLocaleString('en-IN')}</td>
                        <td><Badge status={sub.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: '20px' }}>
                No past memberships.
              </p>
            )}

            {/* Payment History */}
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Receipt size={16} color="var(--accent-cyan)" /> Payment Transactions
            </h4>
            {memberDetails.payments && memberDetails.payments.length > 0 ? (
              <div className="table-responsive" style={{ marginBottom: '20px' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>TXN ID</th>
                      <th>Date</th>
                      <th>Method</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberDetails.payments.map((p) => (
                      <tr key={p.payment_id}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{p.transaction_id}</td>
                        <td style={{ fontSize: '0.8rem' }}>{p.payment_date}</td>
                        <td>{p.payment_method}</td>
                        <td style={{ fontWeight: 700 }}>₹{Number(p.amount).toLocaleString('en-IN')}</td>
                        <td><Badge status={p.payment_status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: '20px' }}>
                No payment transactions recorded.
              </p>
            )}

            {/* Attendance History */}
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={16} color="var(--success)" /> Recent Attendance (Last 10 Visits)
            </h4>
            {memberDetails.attendance && memberDetails.attendance.length > 0 ? (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberDetails.attendance.map((att) => (
                      <tr key={att.attendance_id}>
                        <td style={{ fontSize: '0.825rem' }}>{att.date}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{att.check_in_time}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                          {att.check_out_time || <span style={{ color: 'var(--success)' }}>Active</span>}
                        </td>
                        <td><Badge status={att.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                No attendance visits recorded yet.
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* MODAL 4: DELETE CONFIRMATION */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Member Deletion"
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
            Delete {selectedMember?.first_name} {selectedMember?.last_name}?
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '16px' }}>
            This will permanently remove the member along with all associated memberships, payments, and attendance logs due to <b>ON DELETE CASCADE</b> foreign key constraints.
          </p>

          <div className="sql-box" style={{ textAlign: 'left', fontSize: '0.78rem' }}>
            DELETE FROM Members WHERE member_id = {selectedMember?.member_id};
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '20px' }}>
            <button onClick={() => setIsDeleteOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button onClick={handleDeleteConfirm} className="btn btn-danger">
              Delete Member
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Members;
