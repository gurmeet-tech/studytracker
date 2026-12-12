export default function Loading() {
  return (
    <main className="page" aria-busy="true" aria-label="Loading page">
      <div className="container">
        <div className="stack" style={{ gap: 24 }}>
          <div className="stack" style={{ gap: 10 }}>
            <div className="skeleton" style={{ width: 110, height: 11 }} />
            <div className="skeleton" style={{ width: 260, height: 32 }} />
            <div className="skeleton" style={{ width: "min(440px, 80vw)", height: 14 }} />
          </div>

          <div className="grid grid-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="card" style={{ padding: 20 }}>
                <div className="skeleton" style={{ width: "55%", height: 11, marginBottom: 14 }} />
                <div className="skeleton" style={{ width: "72%", height: 26, marginBottom: 12 }} />
                <div className="skeleton" style={{ width: "100%", height: 8 }} />
              </div>
            ))}
          </div>

          <div className="grid grid-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="card" style={{ padding: 24, minHeight: 220 }}>
                <div className="skeleton" style={{ width: "48%", height: 16, marginBottom: 22 }} />
                {Array.from({ length: 4 }).map((__, row) => (
                  <div key={row} className="row" style={{ gap: 12, marginBottom: 16 }}>
                    <div className="skeleton" style={{ width: 24, height: 24, borderRadius: 8 }} />
                    <div className="stack grow" style={{ gap: 7 }}>
                      <div className="skeleton" style={{ width: `${82 - row * 8}%`, height: 11 }} />
                      <div className="skeleton" style={{ width: "44%", height: 9 }} />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
