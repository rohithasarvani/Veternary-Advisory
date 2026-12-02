import { useState } from 'react';

export function NotificationBanner({ type = 'info', children, dismissible = false }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <div className={`banner banner-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <div style={{ flex: 1 }}>{children}</div>
      {dismissible && (
        <button className="banner-dismiss" aria-label="Dismiss" onClick={() => setVisible(false)}>
          ✕
        </button>
      )}
    </div>
  );
}
