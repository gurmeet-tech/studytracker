import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <div className="container">
        <div className="card empty">
          <span className="eyebrow">404</span>
          <h1 className="page-title" style={{ marginTop: 6 }}>
            That page is not here.
          </h1>
          <p className="lead" style={{ marginTop: 8 }}>
            The link may be old, or the page may have moved. Your workspace is still intact.
          </p>
          <div className="row center mt-sm" style={{ justifyContent: "center" }}>
            <Link href="/" className="btn btn-primary" prefetch={false}>
              Back to dashboard
            </Link>
            <Link href="/plan" className="btn btn-secondary" prefetch={false}>
              Open daily plan
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
