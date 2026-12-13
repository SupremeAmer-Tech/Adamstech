import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page">
      <div className="shell page-narrow stack">
        <h1 className="page-title">Page not found</h1>
        <p className="lede">That page does not exist, or you do not have access to it.</p>
        <div>
          <Link href="/" className="btn btn-primary">
            Go home
          </Link>
        </div>
      </div>
    </section>
  );
}
