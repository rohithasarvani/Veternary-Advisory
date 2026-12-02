export function Badge({ type, children }) {
  const cls = `badge badge-${String(type).toLowerCase()}`;
  return <span className={cls}>{children}</span>;
}
