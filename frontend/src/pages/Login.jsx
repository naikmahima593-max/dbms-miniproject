import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import {
  Zap,
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Sparkles,
  Shield,
  Dumbbell,
  UserCheck,
  Calendar,
} from 'lucide-react';

export const Login = () => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [age, setAge] = useState('28');
  const [selectedRole, setSelectedRole] = useState('admin');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAgePopup, setShowAgePopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    setError('');
    if (role === 'admin') {
      setUsername('admin');
      setPassword('admin123');
      setAge('28');
    } else if (role === 'trainer') {
      setUsername('vikram.trainer@ironpulse.com');
      setPassword('trainer123');
      setAge('26');
    } else if (role === 'member') {
      setUsername('ananya.i@gmail.com');
      setPassword('member123');
      setAge('22');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Age restriction validation
    const parsedAge = parseInt(age, 10);
    if (!age || isNaN(parsedAge)) {
      const msg = 'Please fill in your age to continue.';
      setError(msg);
      setPopupMessage(msg);
      setShowAgePopup(true);
      return;
    }

    if (selectedRole === 'admin' && parsedAge <= 20) {
      const msg = 'You are not eligible to login as you are below 20';
      setError(msg);
      setPopupMessage(msg);
      setShowAgePopup(true);
      alert(msg);
      return;
    }

    if (selectedRole === 'trainer' && parsedAge <= 20) {
      const msg = 'You are not eligible to login as you are below 20';
      setError(msg);
      setPopupMessage(msg);
      setShowAgePopup(true);
      alert(msg);
      return;
    }

    if (selectedRole === 'member' && parsedAge < 18) {
      const msg = 'You are not eligible to login as you are below 18';
      setError(msg);
      setPopupMessage(msg);
      setShowAgePopup(true);
      alert(msg);
      return;
    }

    setLoading(true);

    try {
      const res = await login(username, password, parsedAge);
      if (selectedRole === 'trainer' || res?.admin?.user_type === 'Trainer') {
        navigate('/attendance');
      } else if (selectedRole === 'member' || res?.admin?.user_type === 'Member') {
        navigate('/assign-membership');
      } else {
        navigate('/');
      }
    } catch (err) {
      const errMsg = err.message || 'Login failed. Please check your credentials.';
      setError(errMsg);
      if (
        errMsg.toLowerCase().includes('below 20') ||
        errMsg.toLowerCase().includes('below 18') ||
        errMsg.toLowerCase().includes('eligible') ||
        errMsg.toLowerCase().includes('age restriction')
      ) {
        setPopupMessage(errMsg);
        setShowAgePopup(true);
        alert(errMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: '#070b14',
        backgroundImage: `
          radial-gradient(circle at 15% 20%, rgba(255, 107, 0, 0.15) 0%, transparent 45%),
          radial-gradient(circle at 85% 80%, rgba(6, 182, 212, 0.12) 0%, transparent 45%)
        `,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-xl)',
          padding: '38px 32px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6)',
          position: 'relative',
        }}
      >
        {/* Brand Logo */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #ff6b00 0%, #ff4500 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(255, 107, 0, 0.45)',
              marginBottom: '14px',
            }}
          >
            <Zap size={32} color="#fff" />
          </div>
          <h1 style={{ fontSize: '1.9rem', fontWeight: 900, letterSpacing: '-0.02em', margin: 0 }}>
            IRONPULSE
          </h1>
          <div
            style={{
              display: 'inline-block',
              marginTop: '6px',
              padding: '4px 12px',
              borderRadius: '9999px',
              background: 'rgba(255, 107, 0, 0.12)',
              border: '1px solid rgba(255, 107, 0, 0.25)',
              color: 'var(--primary)',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            ⚡ Elite Fitness &amp; Athletics Club
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '6px' }}>
            Where Dedication Meets Pure Performance
          </p>
        </div>

        {/* Role Quick Selector Tabs */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
            Select Login Portal
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleSelectRole('admin')}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                padding: '10px 6px',
                borderRadius: 'var(--radius-md)',
                border: selectedRole === 'admin' ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                backgroundColor: selectedRole === 'admin' ? 'rgba(255, 107, 0, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                color: selectedRole === 'admin' ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Shield size={18} />
              <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectRole('trainer')}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                padding: '10px 6px',
                borderRadius: 'var(--radius-md)',
                border: selectedRole === 'trainer' ? '2px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                backgroundColor: selectedRole === 'trainer' ? 'rgba(6, 182, 212, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                color: selectedRole === 'trainer' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Dumbbell size={18} />
              <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>Coach</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectRole('member')}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                padding: '10px 6px',
                borderRadius: 'var(--radius-md)',
                border: selectedRole === 'member' ? '2px solid #10b981' : '1px solid var(--border-color)',
                backgroundColor: selectedRole === 'member' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                color: selectedRole === 'member' ? '#10b981' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <UserCheck size={18} />
              <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>Member</span>
            </button>
          </div>
        </div>

        {/* Credentials Info Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '9px 12px',
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '20px',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Sparkles size={14} color="var(--primary)" />
            <span>
              Fill: <b style={{ color: 'var(--text-main)' }}>{username}</b>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
              key: {password}
            </span>
            <span
              style={{
                color: selectedRole === 'member' ? '#10b981' : 'var(--accent-cyan)',
                fontWeight: 700,
                fontSize: '0.72rem',
              }}
            >
              &bull; {selectedRole === 'member' ? 'Age ≥ 18' : 'Age > 20 (21+)'}
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 14px',
              backgroundColor: 'var(--danger-bg)',
              border: '1px solid var(--danger)',
              borderRadius: 'var(--radius-md)',
              color: '#fca5a5',
              fontSize: '0.85rem',
              marginBottom: '20px',
            }}
          >
            <AlertCircle size={18} color="var(--danger)" style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">
              {selectedRole === 'admin' ? 'Username or Email' : selectedRole === 'trainer' ? 'Trainer Email or Phone' : 'Member Email or Phone'}
            </label>
            <div style={{ position: 'relative' }}>
              <User
                size={18}
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-dim)',
                }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '42px' }}
                placeholder={selectedRole === 'admin' ? 'admin' : selectedRole === 'trainer' ? 'trainer email' : 'member email'}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Role-Based Age Restriction Input */}
          <div className="form-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label className="form-label" style={{ margin: 0 }}>
                {selectedRole === 'admin'
                  ? 'Administrator Age'
                  : selectedRole === 'trainer'
                  ? 'Trainer Age'
                  : 'Member Age'}{' '}
                <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: selectedRole === 'member' ? '#10b981' : 'var(--accent-cyan)',
                  background: selectedRole === 'member' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(6, 182, 212, 0.12)',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  border: selectedRole === 'member' ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(6, 182, 212, 0.25)',
                }}
              >
                {selectedRole === 'member' ? 'Age Restriction: Age ≥ 18' : 'Age Restriction: Above 20+ (21+)'}
              </span>
            </div>
            <div style={{ position: 'relative' }}>
              <Calendar
                size={18}
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-dim)',
                }}
              />
              <input
                type="number"
                className="form-control"
                style={{ paddingLeft: '42px' }}
                placeholder={selectedRole === 'member' ? 'Enter your age (e.g. 21)' : 'Enter your age (Must be above 20)'}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
              />
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '4px', marginBottom: 0 }}>
              {selectedRole === 'admin'
                ? 'IronPulse policy requires administrators to be above 20 years of age.'
                : selectedRole === 'trainer'
                ? 'Certified fitness instructors and coaches must be above 20 years of age.'
                : 'IronPulse Gym policy requires all registered members to be 18 years or older.'}
            </p>
          </div>

          <div className="form-group" style={{ marginBottom: '26px' }}>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-dim)',
                }}
              />
              <input
                type="password"
                className="form-control"
                style={{ paddingLeft: '42px' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '0.95rem' }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : `Enter as ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}`}
            <ArrowRight size={18} />
          </button>
        </form>

        <div
          style={{
            textAlign: 'center',
            marginTop: '24px',
            fontSize: '0.74rem',
            color: 'var(--text-dim)',
            letterSpacing: '0.04em',
            fontWeight: 600,
          }}
        >
          💪 STRENGTH &bull; ENDURANCE &bull; DISCIPLINE &bull; RESULTS
        </div>
      </div>

      {/* Age Eligibility Pop-up Modal */}
      <Modal
        isOpen={showAgePopup}
        onClose={() => setShowAgePopup(false)}
        title="Eligibility Verification Alert"
        subtitle="IronPulse Club Age Requirement Policy"
        maxWidth="440px"
      >
        <div style={{ textAlign: 'center', padding: '10px 6px 6px' }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              backgroundColor: 'rgba(239, 68, 68, 0.14)',
              border: '2px solid rgba(239, 68, 68, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <AlertCircle size={32} color="var(--danger)" />
          </div>

          <h3
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              color: '#f87171',
              marginBottom: '10px',
              lineHeight: 1.4,
            }}
          >
            {popupMessage}
          </h3>

          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.88rem',
              lineHeight: 1.5,
              marginBottom: '22px',
            }}
          >
            {selectedRole === 'member'
              ? 'Members must be 18 years or older to register and access gym facilities.'
              : 'Administrators and personal trainers must be above 20 years of age (21+) to access portal operations.'}
          </p>

          <button
            type="button"
            onClick={() => setShowAgePopup(false)}
            className="btn btn-primary"
            style={{ width: '100%', padding: '11px', justifyContent: 'center', fontWeight: 700 }}
          >
            Understood
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default Login;
