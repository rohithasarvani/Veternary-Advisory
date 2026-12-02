import { PrimaryButton } from './Button';

export function NetworkError({ onRetry, message = "We couldn't reach the server." }) {
  return (
    <div className="network-error-screen">
      <h3>Connection problem</h3>
      <p className="muted">{message}</p>
      <PrimaryButton onClick={onRetry} style={{ maxWidth: 200 }}>
        Retry
      </PrimaryButton>
    </div>
  );
}

export function Skeleton({ height = 16, width = '100%', style = {} }) {
  return <div className="skeleton" style={{ height, width, ...style }} />;
}
