export default function SessionLoading() {
  return <main className="session-check" role="status" aria-live="polite">
    <span className="session-spinner" aria-hidden="true" />
    <span>Memeriksa sesi SWAPIN…</span>
  </main>;
}
