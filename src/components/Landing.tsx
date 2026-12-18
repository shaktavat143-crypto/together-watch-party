import { useState, type FormEvent, type MouseEvent } from 'react';
import { ArrowRightIcon, InfoIcon, LinkIcon, Logo, SyncIcon, VideoIcon } from './Icons';

type LandingProps = {
  name: string;
  roomInput: string;
  error: string;
  busy: boolean;
  onNameChange: (value: string) => void;
  onRoomChange: (value: string) => void;
  onCreate: () => void;
  onJoin: () => void;
};

export default function Landing({
  name,
  roomInput,
  error,
  busy,
  onNameChange,
  onRoomChange,
  onCreate,
  onJoin,
}: LandingProps) {
  const [creating, setCreating] = useState(false);
  const pending = busy || creating;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    onJoin();
  };

  const handleCreate = () => {
    if (pending) return;
    setCreating(true);
    onCreate();
    // Safety net: if for any reason the screen doesn't change, release the button.
    window.setTimeout(() => setCreating(false), 1200);
  };

  const scrollToTop = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const focusStart = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('start')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    window.setTimeout(() => document.getElementById('display-name')?.focus({ preventScroll: true }), reduceMotion ? 0 : 350);
  };

  return (
    <div className="site landing">
      <header className="site-header">
        <div className="container nav-inner">
          <a className="brand" href="/" onClick={scrollToTop} aria-label="Together — back to top">
            <Logo className="brand-mark" />
            <span className="brand-word">Together</span>
          </a>
          <nav className="site-nav" aria-label="Primary">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
            <a className="nav-cta" href="#start" onClick={focusStart}>
              Start watching
              <ArrowRightIcon className="nav-cta-icon" />
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" id="start" aria-labelledby="hero-title">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">Date night, anywhere</p>
              <h1 className="hero-title" id="hero-title">
                Watch together.
                <br />
                <span>Feel closer.</span>
              </h1>
              <p className="hero-lead">
                A simple way to watch movies, shows and videos together in real time — with video,
                audio and reactions, wherever you are.
              </p>
            </div>

            <section className="join-card" aria-label="Start or join a room">
              <div className="field">
                <label className="field-label" htmlFor="display-name">
                  Your name
                </label>
                <input
                  id="display-name"
                  className="text-input"
                  type="text"
                  placeholder="e.g. Alex"
                  value={name}
                  maxLength={40}
                  autoComplete="name"
                  onChange={(event) => onNameChange(event.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={pending}
                aria-busy={pending}
              >
                {pending ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Creating room…
                  </>
                ) : (
                  'Create a room'
                )}
              </button>

              <div className="divider" role="separator" aria-label="Or join friends">
                <span>or join friends</span>
              </div>

              <form className="join-row" onSubmit={handleSubmit}>
                <input
                  className="text-input"
                  type="text"
                  placeholder="Enter room code"
                  aria-label="Room code"
                  value={roomInput}
                  maxLength={48}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(event) => onRoomChange(event.target.value)}
                />
                <button className="btn btn-secondary" type="submit" disabled={busy}>
                  Join
                </button>
              </form>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <p className="card-tip">
                <InfoIcon className="tip-icon" />
                <span>
                  <strong>Tip:</strong> Share from Chrome or Edge to include tab audio. Everyone else
                  can join from any device.
                </span>
              </p>
            </section>
          </div>
        </section>

        <section className="section how" id="how-it-works" aria-labelledby="how-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2 id="how-title">From link to movie night in a minute.</h2>
            </div>
            <ol className="steps">
              <li className="step">
                <span className="step-number" aria-hidden="true">01</span>
                <h3>Create a room</h3>
                <p>Add your name and open a private room in one click.</p>
              </li>
              <li className="step">
                <span className="step-number" aria-hidden="true">02</span>
                <h3>Share one link</h3>
                <p>Send the room link to your partner or friends — no downloads, no accounts.</p>
              </li>
              <li className="step">
                <span className="step-number" aria-hidden="true">03</span>
                <h3>Press play together</h3>
                <p>Share a browser tab with audio, settle in and enjoy the same moment.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="section features" id="features" aria-labelledby="features-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Features</p>
              <h2 id="features-title">Everything a night in needs.</h2>
            </div>
            <div className="feature-grid">
              <article className="feature-card">
                <VideoIcon className="feature-icon" />
                <h3>Share the whole moment</h3>
                <p>Watch your favorite movies, shows or videos together in real time.</p>
              </article>
              <article className="feature-card">
                <SyncIcon className="feature-icon" />
                <h3>Stay perfectly in sync</h3>
                <p>Enjoy real-time video and audio, so your reactions are always live.</p>
              </article>
              <article className="feature-card">
                <LinkIcon className="feature-icon" />
                <h3>One link, two hearts</h3>
                <p>Create a room, share the link and join instantly from any device.</p>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <div className="brand brand-small">
              <Logo className="brand-mark" />
              <span className="brand-word">Together</span>
            </div>
            <span className="footer-copy">© {new Date().getFullYear()} Together</span>
          </div>
          <p className="footer-tagline">Watch together. Feel closer.</p>
        </div>
      </footer>
    </div>
  );
}
