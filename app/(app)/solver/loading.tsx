export default function SolverDashboardLoading() {
  return (
    <div aria-busy="true" aria-live="polite" aria-label="Loading solver decisions">
      <div className="hv-loading-header" style={{ marginBottom: 24 }}>
        <div className="hv-skeleton" style={{ width: 140, height: 12 }} />
        <div className="hv-skeleton" style={{ width: "min(380px, 70%)", height: 34 }} />
        <div className="hv-skeleton" style={{ width: "min(620px, 92%)", height: 14 }} />
      </div>
      <div className="hv-loading-grid">
        {[0, 1, 2].map((item) => (
          <div className="hv-loading-card" key={item}>
            <div className="hv-skeleton" style={{ width: "45%", height: 12 }} />
            <div className="hv-skeleton" style={{ width: "70%", height: 22 }} />
            <div className="hv-skeleton" style={{ width: "85%", height: 12 }} />
          </div>
        ))}
      </div>
      <div className="hv-loading-card" style={{ marginTop: 16 }}>
        <div className="hv-skeleton" style={{ width: 140, height: 14 }} />
        {[0, 1, 2, 3].map((row) => (
          <div className="hv-skeleton" key={row} style={{ width: "100%", height: 16, marginTop: 10 }} />
        ))}
      </div>
    </div>
  );
}
