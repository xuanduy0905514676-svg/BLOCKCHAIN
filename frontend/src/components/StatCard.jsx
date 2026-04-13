export default function StatCard({ title, value, hint }) {
  return (
    <div className="card stat-card">
      <p className="muted">{title}</p>
      <h3>{value}</h3>
      <p className="tiny">{hint}</p>
    </div>
  );
}
