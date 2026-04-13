export default function Panel({ title, subtitle, children }) {
  return (
    <section className="card">
      <div className="section-head">
        <h2>{title}</h2>
        {subtitle ? <p className="muted">{subtitle}</p> : null}
      </div>
      {children}
    </section>
  );
}
