import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  Dumbbell,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Phone,
  Mail,
  Calendar,
  Award,
  Users,
  IndianRupee,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

export const Trainers = () => {
  const navigate = useNavigate();
  const { admin } = useAuth();

  if (admin?.user_type === 'Trainer') {
    return <Navigate to="/attendance" replace />;
  }

  const isAdmin = admin?.user_type === 'Admin';
  const isMember = admin?.user_type === 'Member';
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [trainerDetails, setTrainerDetails] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const initialForm = {
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    specialty: 'Strength & Conditioning',
    experience_years: 2,
    salary: 40000,
    hire_date: new Date().toISOString().slice(0, 10),
    status: 'Active',
  };
  const [formData, setFormData] = useState(initialForm);

  const fetchTrainers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;

      const res = await api.getTrainers(params);
      if (res.success) {
        setTrainers(res.data);
      }
    } catch (err) {
      console.error('Error fetching trainers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrainers();
  }, [statusFilter]);

  const handleOpenView = async (trainer) => {
    setSelectedTrainer(trainer);
    setIsViewOpen(true);
    setModalLoading(true);
    try {
      const res = await api.getTrainerById(trainer.trainer_id);
      if (res.success) {
        setTrainerDetails(res.data);
      }
    } catch (err) {
      console.error('Error loading trainer info:', err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleOpenEdit = (trainer) => {
    setSelectedTrainer(trainer);
    setFormData({
      first_name: trainer.first_name,
      last_name: trainer.last_name,
      email: trainer.email,
      phone: trainer.phone,
      specialty: trainer.specialty,
      experience_years: trainer.experience_years,
      salary: trainer.salary,
      hire_date: trainer.hire_date,
      status: trainer.status,
    });
    setActionError('');
    setIsEditOpen(true);
  };

  const handleOpenDelete = (trainer) => {
    setSelectedTrainer(trainer);
    setIsDeleteOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    try {
      const res = await api.createTrainer(formData);
      if (res.success) {
        setIsAddOpen(false);
        setFormData(initialForm);
        setActionSuccess('Trainer registered successfully!');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchTrainers();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to register trainer.');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    try {
      const res = await api.updateTrainer(selectedTrainer.trainer_id, formData);
      if (res.success) {
        setIsEditOpen(false);
        setActionSuccess('Trainer profile updated!');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchTrainers();
      }
    } catch (err) {
      setActionError(err.message || 'Failed to update trainer.');
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      const res = await api.deleteTrainer(selectedTrainer.trainer_id);
      if (res.success) {
        setIsDeleteOpen(false);
        setActionSuccess('Trainer deleted successfully.');
        setTimeout(() => setActionSuccess(''), 3000);
        fetchTrainers();
      }
    } catch (err) {
      console.error('Failed to delete trainer:', err);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isMember ? 'My Assigned Coach' : 'Fitness Trainers'}</h1>
          <p className="page-subtitle">
            {isMember
              ? 'Personal fitness coach chosen for your membership package'
              : 'Manage instructors, coaching specializations, payroll, and assigned client rosters'}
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
            <Plus size={18} /> Register Trainer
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

      {/* Filter Bar (Admin Only) */}
      {isAdmin && (
        <div className="filter-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Filter Status:</span>
            <select
              className="form-control"
              style={{ width: '150px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Trainers</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading trainer roster..." />
      ) : trainers.length === 0 ? (
        <EmptyState
          title={isMember ? 'No Coach Assigned' : 'No trainers found'}
          description={
            isMember
              ? 'You have not selected a personal coach yet. When subscribing to a package in Choose My Plan, you can pick your preferred certified trainer.'
              : 'Certified fitness instructors will appear here.'
          }
          actionText={isMember ? 'Choose My Plan' : isAdmin ? 'Register Trainer' : undefined}
          onAction={isMember ? () => navigate('/assign-membership') : isAdmin ? () => setIsAddOpen(true) : undefined}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMember
              ? 'minmax(320px, 460px)'
              : 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '22px',
          }}
        >
          {(isMember ? trainers.slice(0, 1) : trainers).map((t) => (
            <div key={t.trainer_id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                    }}
                  >
                    {t.first_name[0]}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                      {t.first_name} {t.last_name}
                    </h3>
                    <span style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600 }}>
                      {t.specialty}
                    </span>
                  </div>
                </div>
                <Badge status={t.status} />
              </div>

              {/* Stats Row */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isAdmin ? '1fr 1fr' : '1fr',
                  gap: '10px',
                  background: 'var(--bg-input)',
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '16px',
                  fontSize: '0.825rem',
                }}
              >
                <div>
                  <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 700 }}>
                    Experience &amp; Coaching
                  </span>
                  <div style={{ fontWeight: 700, marginTop: '2px' }}>{t.experience_years} Years Experience</div>
                </div>
                {isAdmin && (
                  <>
                    <div>
                      <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 700 }}>
                        Active Clients
                      </span>
                      <div style={{ fontWeight: 700, marginTop: '2px', color: 'var(--accent-cyan)' }}>
                        {t.active_clients_count || 0} Members
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 700 }}>
                        Monthly Salary
                      </span>
                      <div style={{ fontWeight: 700, marginTop: '2px' }}>
                        ₹{Number(t.salary).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 700 }}>
                        Hire Date
                      </span>
                      <div style={{ fontWeight: 600, marginTop: '2px', fontSize: '0.8rem' }}>
                        {t.hire_date}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Contact info */}
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '18px', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Phone size={14} color="var(--primary)" />
                  <span>{t.phone}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={14} />
                  <span>{t.email}</span>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '14px' }}>
                {isAdmin ? (
                  <>
                    <button
                      onClick={() => handleOpenView(t)}
                      className="btn btn-secondary btn-sm"
                      style={{ gap: '6px' }}
                    >
                      <Users size={14} /> View Clients ({t.active_clients_count || 0})
                    </button>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleOpenEdit(t)} className="btn-icon" title="Edit Trainer">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleOpenDelete(t)} className="btn-icon btn-icon-danger" title="Delete Trainer">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 700, fontSize: '0.85rem' }}>
                    <CheckCircle size={16} color="var(--primary)" />
                    <span>Your Assigned Personal Coach</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: ADD TRAINER */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Register Certified Trainer"
        subtitle="PostgreSQL: INSERT INTO Trainers"
        maxWidth="600px"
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
              <label className="form-label">Fitness Specialty *</label>
              <select
                className="form-control"
                value={formData.specialty}
                onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
              >
                <option value="Strength & Conditioning">Strength & Conditioning</option>
                <option value="Yoga & Flexibility">Yoga & Flexibility</option>
                <option value="Bodybuilding & Hypertrophy">Bodybuilding & Hypertrophy</option>
                <option value="HIIT & Weight Loss">HIIT & Weight Loss</option>
                <option value="CrossFit & Functional">CrossFit & Functional</option>
                <option value="Calisthenics">Calisthenics</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Experience (Years) *</label>
              <input
                type="number"
                min="0"
                className="form-control"
                required
                value={formData.experience_years}
                onChange={(e) => setFormData({ ...formData, experience_years: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Monthly Salary (INR) *</label>
              <input
                type="number"
                min="0"
                step="500"
                className="form-control"
                required
                value={formData.salary}
                onChange={(e) => setFormData({ ...formData, salary: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Hire Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={formData.hire_date}
                onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button type="button" onClick={() => setIsAddOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Register Trainer
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: EDIT TRAINER */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Trainer Profile"
        subtitle={`Updating Trainer #${selectedTrainer?.trainer_id}`}
        maxWidth="600px"
      >
        {actionError && (
          <div style={{ padding: '10px 14px', background: 'var(--danger-bg)', color: '#f87171', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
            {actionError}
          </div>
        )}

        <form onSubmit={handleEditSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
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
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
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
              <label className="form-label">Specialty</label>
              <select
                className="form-control"
                value={formData.specialty}
                onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
              >
                <option value="Strength & Conditioning">Strength & Conditioning</option>
                <option value="Yoga & Flexibility">Yoga & Flexibility</option>
                <option value="Bodybuilding & Hypertrophy">Bodybuilding & Hypertrophy</option>
                <option value="HIIT & Weight Loss">HIIT & Weight Loss</option>
                <option value="CrossFit & Functional">CrossFit & Functional</option>
                <option value="Calisthenics">Calisthenics</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Experience (Years)</label>
              <input
                type="number"
                min="0"
                className="form-control"
                required
                value={formData.experience_years}
                onChange={(e) => setFormData({ ...formData, experience_years: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Salary (INR)</label>
              <input
                type="number"
                className="form-control"
                required
                value={formData.salary}
                onChange={(e) => setFormData({ ...formData, salary: parseFloat(e.target.value) || 0 })}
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
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button type="button" onClick={() => setIsEditOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: VIEW ASSIGNED CLIENTS */}
      <Modal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        title={`Trainer Roster: ${selectedTrainer?.first_name} ${selectedTrainer?.last_name}`}
        subtitle={`Specialty: ${selectedTrainer?.specialty}`}
        maxWidth="640px"
      >
        {modalLoading || !trainerDetails ? (
          <LoadingSpinner message="Fetching assigned trainees..." />
        ) : (
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px' }}>
              Currently Assigned Gym Members ({trainerDetails.trainees?.length || 0})
            </h4>

            {trainerDetails.trainees && trainerDetails.trainees.length > 0 ? (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Plan</th>
                      <th>Duration</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trainerDetails.trainees.map((tr) => (
                      <tr key={tr.member_id}>
                        <td style={{ fontWeight: 600 }}>{tr.member_name}</td>
                        <td><span className="badge badge-plan">{tr.plan_name}</span></td>
                        <td style={{ fontSize: '0.8rem' }}>{tr.start_date} to {tr.end_date}</td>
                        <td><Badge status={tr.membership_status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '24px' }}>
                No members currently assigned to this trainer.
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* MODAL 4: DELETE CONFIRMATION */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Trainer Deletion"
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
            Delete Coach {selectedTrainer?.first_name} {selectedTrainer?.last_name}?
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '16px' }}>
            Due to the <b>ON DELETE SET NULL</b> foreign key constraint on Memberships, existing client memberships will have their trainer set to Unassigned without deleting their memberships.
          </p>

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

export default Trainers;
