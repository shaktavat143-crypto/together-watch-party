import { Logo } from './Icons';

export default function SetupCard() {
  return (
    <div className="site setup-page">
      <header className="site-header">
        <div className="container nav-inner">
          <div className="brand">
            <Logo className="brand-mark" />
            <span className="brand-word">Together</span>
          </div>
        </div>
      </header>

      <main className="setup-wrap">
        <section className="setup-card">
          <p className="eyebrow">One-time setup</p>
          <h1>Connect your LiveKit project</h1>
          <p>
            The app is built and ready. Add your free LiveKit Cloud credentials, then reload —
            you’ll have a private, low-latency room of your own.
          </p>
          <ol>
            <li>
              Sign up at <a href="https://cloud.livekit.io" target="_blank" rel="noreferrer">cloud.livekit.io</a> and create a project.
            </li>
            <li>Copy <code>.env.example</code> to <code>.env</code> in this folder.</li>
            <li>
              Fill in <code>LIVEKIT_URL</code>, <code>LIVEKIT_API_KEY</code> and <code>LIVEKIT_API_SECRET</code> from your project keys.
            </li>
            <li>Restart the app with <code>npm run dev</code>, then reload this page.</li>
          </ol>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            I’ve done it — reload
          </button>
          <p className="setup-footnote">Keep <code>.env</code> secret. Never commit it.</p>
        </section>
      </main>
    </div>
  );
}
