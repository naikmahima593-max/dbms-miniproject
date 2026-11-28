import React from 'react';

export const EmptyState = ({ title = 'No records found', description = 'There are no items to display matching your criteria.', actionText, onAction }) => {
  return (
    <div style={{
      textAlign: 'center',
      padding: '48px 24px',
      background: 'rgba(255, 255, 255, 0.02)',
      borderRadius: 'var(--radius-lg)',
      border: '1px dashed var(--border-color)',
      margin: '20px 0'
    }}>
      <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📋</div>
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '6px' }}>{title}</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '400px', margin: '0 auto 18px auto' }}>
        {description}
      </p>
      {actionText && onAction && (
        <button onClick={onAction} className="btn btn-primary btn-sm">
          {actionText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
