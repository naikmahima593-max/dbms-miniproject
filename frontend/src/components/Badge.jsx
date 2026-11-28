import React from 'react';

export const Badge = ({ status, text, type }) => {
  const normalized = (status || type || text || '').toLowerCase().replace(/\s+/g, '-');
  const displayText = text || status;

  return (
    <span className={`badge badge-${normalized}`}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }}></span>
      {displayText}
    </span>
  );
};

export default Badge;
