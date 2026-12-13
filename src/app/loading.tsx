export default function Loading() {
  return (
    <section className="page" aria-busy="true">
      <div className="shell">
        <p className="visually-hidden" role="status">
          Loading...
        </p>
        <div className="skeleton skeleton-title" aria-hidden="true" />
        <div className="skeleton skeleton-line" aria-hidden="true" />
        <div className="skeleton skeleton-line skeleton-short" aria-hidden="true" />
        <div className="skeleton skeleton-block" aria-hidden="true" />
      </div>
    </section>
  );
}
