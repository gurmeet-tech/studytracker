"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page">
      <div className="container">
        <div className="card empty" role="alert">
          <strong>Something went wrong while loading this page.</strong>
          <p className="small" style={{ marginTop: 8 }}>
            Your saved study data has not been changed. Try loading the page again.
          </p>
          {error.digest ? <p className="tiny muted">Reference: {error.digest}</p> : null}
          <button type="button" className="btn btn-primary mt-sm" onClick={reset}>
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
