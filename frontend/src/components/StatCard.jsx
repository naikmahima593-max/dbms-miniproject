import React from 'react';

export const StatCard = ({ title, value, subtitle, icon: Icon, color = 'var(--primary)', gradient }) => {
  return (
    <div
      className="card"
      style={{
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '22px 24px',
      }}
    >
      {/* Top Accent line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: gradient || `linear-gradient(90deg, ${color}, transparent)`,
        }}
      />

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {title}
          </span>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '6px', color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            {value}
          </h2>
        </div>
        {Icon && (
          <div
            style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              background: `rgba(255, 255, 255, 0.04)`,
              border: `1px solid var(--border-color)`,
              color: color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={24} />
          </div>
        )}
      </div>

      {subtitle && (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>{subtitle}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
