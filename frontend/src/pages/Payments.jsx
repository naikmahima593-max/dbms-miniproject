import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  Receipt,
  Plus,
  Search,
  IndianRupee,
  Calendar,
  CreditCard,
  Printer,
  CheckCircle,
  Eye,
  Filter,
} from 'lucide-react';

export const Payments = () => {
  const navigate = useNavigate();
  const { admin } = useAuth();

  if (admin?.user_type === 'Trainer') {
    return <Navigate to="/attendance" replace />;
  }

  const isAdmin = admin?.user_type === 'Admin';
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Members for manual payment
  const [members, setMembers] = useState([]);
  const [memberships, setMemberships] = useState([]);

  // Form State
  const initialForm = {
    member_id: '',
    membership_id: '',
    amount: '',
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: 'Cash',
    payment_status: 'Paid',
    transaction_id: '',
  };
  const [formData, setFormData] = useState(initialForm);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchPaymentsData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (methodFilter !== 'All') params.payment_method = methodFilter;
      if (statusFilter !== 'All') params.status = statusFilter;

      const [paymentsRes, statsRes] = await Promise.all([
        api.getPayments(params),
        api.getPaymentStats(),
      ]);

      if (paymentsRes.success) setPayments(paymentsRes.data);
      if (statsRes.success) setStats(statsRes.data);
    } catch (err) {
      console.error('Error loading payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentsData();
  }, [methodFilter, statusFilter]);

  const handleOpenReceipt = async (payment) => {
    try {
      const res = await api.getPaymentById(payment.payment_id);
      if (res.success) {
        setSelectedPayment(res.data);
        setIsReceiptOpen(true);
      }
    } catch (err) {
      console.error('Failed to load receipt:', err);
    }
  };

  const handleOpenAdd = async () => {
    try {
      const [membersRes, membershipsRes] = await Promise.all([
        api.getMembers(),
        api.getMemberships(),
      ]);
      if (membersRes.success) setMembers(membersRes.data);
      if (membershipsRes.success) setMemberships(membershipsRes.data);
      setFormData(initialForm);
      setActionError('');
      setIsAddOpen(true);
    } catch (err) {
      console.error('Error preparing payment modal:', err);
    }
  };

  const handleRecordSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    try {
      const res = await api.recordPayment({
        ...formData,
        member_id: parseInt(formData.member_id, 10),
        membership_id: parseInt(formData.membership_id, 10),
        amount: parseFloat(formData.amount),
      });

      if (res.success) {
        setIsAddOpen(false);
        setActionSuccess('Payment transaction recorded successfully!');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchPaymentsData();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to record payment.');
    }
  };

  // Filtered by search term
  const filteredPayments = payments.filter((p) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      p.member_name.toLowerCase().includes(term) ||
      p.transaction_id.toLowerCase().includes(term) ||
      p.plan_name.toLowerCase().includes(term)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isAdmin ? 'Payment Records & Financial Ledger' : 'My Invoices & Payment History'}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Real-time ledger of member subscription payments, tax receipts, and revenue telemetry.'
              : 'View your personal subscription transaction history and download official tax receipts.'}
          </p>
        </div>

        {!isAdmin && (
          <button onClick={() => navigate('/assign-membership')} className="btn btn-primary">
            <CreditCard size={18} /> Choose / Renew Membership Plan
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

      {/* Aggregate Statistics Header */}
      {stats && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginBottom: '28px',
          }}
        >
          <div className="card" style={{ padding: '18px 22px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              SUM(amount) Collected
            </span>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)', marginTop: '4px' }}>
              ₹{Number(stats.aggregates.total_revenue).toLocaleString('en-IN')}
            </h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {stats.aggregates.total_transactions} Total Transactions
            </span>
          </div>

          <div className="card" style={{ padding: '18px 22px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              AVG(amount) Per Txn
            </span>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--accent-cyan)', marginTop: '4px' }}>
              ₹{Number(stats.aggregates.average_payment).toLocaleString('en-IN')}
            </h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Average Transaction Value</span>
          </div>

          <div className="card" style={{ padding: '18px 22px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              MIN &bull; MAX Range
            </span>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '4px' }}>
              ₹{Number(stats.aggregates.min_payment).toLocaleString('en-IN')} - ₹{Number(stats.aggregates.max_payment).toLocaleString('en-IN')}
            </h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>MySQL Aggregation Demo</span>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Search by transaction ID, member name, plan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Method:</span>
            <select
              className="form-control"
              style={{ width: '130px' }}
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
            >
              <option value="All">All Methods</option>
              <option value="UPI">UPI</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Cash">Cash</option>
              <option value="Net Banking">Net Banking</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Status:</span>
            <select
              className="form-control"
              style={{ width: '120px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      {loading ? (
        <LoadingSpinner message="Fetching payment transactions from MySQL..." />
      ) : filteredPayments.length === 0 ? (
        <EmptyState
          title="No payment records found"
          description="Transactions generated from membership assignments or recorded manually will appear here."
        />
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>TXN ID</th>
                <th>Member</th>
                <th>Plan Tier</th>
                <th>Amount</th>
                <th>Payment Date</th>
                <th>Method</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((p) => (
                <tr key={p.payment_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>
                    {p.transaction_id}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{p.member_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{p.member_phone}</div>
                  </td>
                  <td>
                    <span className="badge badge-plan">{p.plan_name}</span>
                  </td>
                  <td style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                    ₹{Number(p.amount).toLocaleString('en-IN')}
                  </td>
                  <td style={{ fontSize: '0.825rem' }}>{p.payment_date}</td>
                  <td>
                    <span style={{ fontSize: '0.85rem' }}>{p.payment_method}</span>
                  </td>
                  <td>
                    <Badge status={p.payment_status} />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => handleOpenReceipt(p)}
                      className="btn btn-secondary btn-sm"
                      title="View printable tax receipt"
                    >
                      <Eye size={14} /> Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL 1: VIEW INVOICE RECEIPT */}
      <Modal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        title="Official Fitness Receipt"
        subtitle={`Transaction: ${selectedPayment?.transaction_id}`}
        maxWidth="540px"
      >
        {selectedPayment && (
          <div id="gym-receipt-content" style={{ padding: '8px 0' }}>
            {/* Gym Header */}
            <div style={{ textAlign: 'center', borderBottom: '1px dashed var(--border-light)', paddingBottom: '16px', marginBottom: '18px' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--primary)' }}>IRONPULSE FITNESS CLUB</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Elite Athletics & High-Performance Training &bull; Bengaluru, Karnataka
              </p>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                GSTIN: 29AABCU9603R1ZM &bull; contact@ironpulse.com
              </div>
            </div>

            {/* Bill To */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '18px', fontSize: '0.85rem' }}>
              <div>
                <span style={{ color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700 }}>
                  Billed To
                </span>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: '2px' }}>{selectedPayment.member_name}</div>
                <div style={{ color: 'var(--text-muted)' }}>{selectedPayment.member_phone}</div>
                <div style={{ color: 'var(--text-muted)' }}>{selectedPayment.member_email}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700 }}>
                  Payment Info
                </span>
                <div style={{ fontWeight: 600, marginTop: '2px' }}>Date: {selectedPayment.payment_date}</div>
                <div style={{ color: 'var(--text-muted)' }}>Method: {selectedPayment.payment_method}</div>
                <div>Status: <Badge status={selectedPayment.payment_status} /></div>
              </div>
            </div>

            {/* Line Items Table */}
            <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: '14px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.825rem', color: 'var(--text-dim)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '8px', fontWeight: 700 }}>
                <span>Item &amp; Description</span>
                <span>Amount</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '6px' }}>
                <div>
                  <b>{selectedPayment.plan_name} Membership</b>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                    Validity: {selectedPayment.start_date} to {selectedPayment.end_date}
                  </div>
                </div>
                <div style={{ fontWeight: 800 }}>
                  ₹{Number(selectedPayment.amount).toLocaleString('en-IN')}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '10px', fontSize: '1.1rem', fontWeight: 900 }}>
                <span>Total Paid</span>
                <span style={{ color: 'var(--primary)' }}>
                  ₹{Number(selectedPayment.amount).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => window.print()} className="btn btn-secondary btn-sm">
                <Printer size={15} /> Print Receipt
              </button>
              <button onClick={() => setIsReceiptOpen(false)} className="btn btn-primary btn-sm">
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 2: RECORD PAYMENT */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Record Manual Payment"
        subtitle="PostgreSQL: INSERT INTO Payments"
        maxWidth="520px"
      >
        {actionError && (
          <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: '#f87171', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
            {actionError}
          </div>
        )}

        <form onSubmit={handleRecordSubmit}>
          <div className="form-group">
            <label className="form-label">Select Member *</label>
            <select
              className="form-control"
              required
              value={formData.member_id}
              onChange={(e) => {
                const memId = e.target.value;
                setFormData({ ...formData, member_id: memId });
              }}
            >
              <option value="">-- Choose Member --</option>
              {members.map((m) => (
                <option key={m.member_id} value={m.member_id}>
                  #{m.member_id} - {m.first_name} {m.last_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Select Active Membership *</label>
            <select
              className="form-control"
              required
              value={formData.membership_id}
              onChange={(e) => {
                const subId = e.target.value;
                const matched = memberships.find((sub) => String(sub.membership_id) === String(subId));
                setFormData({
                  ...formData,
                  membership_id: subId,
                  amount: matched ? matched.total_amount : formData.amount,
                });
              }}
            >
              <option value="">-- Choose Membership --</option>
              {memberships
                .filter((sub) => !formData.member_id || String(sub.member_id) === String(formData.member_id))
                .map((sub) => (
                  <option key={sub.membership_id} value={sub.membership_id}>
                    #{sub.membership_id} - {sub.member_name} ({sub.plan_name})
                  </option>
                ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Payment Amount (INR) *</label>
              <input
                type="number"
                min="1"
                step="50"
                className="form-control"
                required
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Payment Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={formData.payment_date}
                onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <select
                className="form-control"
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Net Banking">Net Banking</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-control"
                value={formData.payment_status}
                onChange={(e) => setFormData({ ...formData, payment_status: e.target.value })}
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button type="button" onClick={() => setIsAddOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Record Transaction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Payments;
