export default function WorkspaceLoading() {
  return (
    <div aria-busy="true" aria-live="polite" aria-label="Loading workspace">
      <div className="hv-loading-header" style={{ marginBottom: 24 }}>
        <div className="hv-skeleton" style={{ width: 110, height: 12 }} />
        <div className="hv-skeleton" style={{ width: 'min(420px, 70%)', height: 34 }} />
        <div className="hv-skeleton" style={{ width: 'min(620px, 92%)', height: 14 }} />
      </div>
      <div className="hv-loading-grid">
        {[0, 1, 2].map((item) => (
          <div className="hv-loading-card" key={item}>
            <div className="hv-skeleton" style={{ width: '40%', height: 12 }} />
            <div className="hv-skeleton" style={{ width: '65%', height: 22 }} />
            <div className="hv-skeleton" style={{ width: '85%', height: 12 }} />
          </div>
        ))}
      </div>
      <div className="hv-loading-card" style={{ marginTop: 16 }}>
        <div className="hv-skeleton" style={{ width: 120, height: 14 }} />
        {[0, 1, 2, 3].map((row) => (
          <div className="hv-skeleton" key={row} style={{ width: `${92 - row * 6}%`, height: 18 }} />
        ))}
      </div>
    </div>
  );
}
