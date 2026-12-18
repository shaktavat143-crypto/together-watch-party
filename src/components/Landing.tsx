import type { FormEvent } from 'react';
import { ArrowIcon, BoltIcon, LinkIcon, Logo, SparkleIcon, VideoIcon } from './Icons';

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
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onJoin();
  };

  return (
    <div className="page">
      <header className="site-header">
        <a className="brand" href="/" onClick={(event) => event.preventDefault()}>
          <Logo className="brand-mark" />
          <span>Together</span>
        </a>
      </header>

      <main className="hero">
        <div className="floating-hearts" aria-hidden="true">
          <span>♥</span><span>♥</span><span>♥</span><span>♥</span>
        </div>

        <div className="hero-copy">
          <span className="eyebrow"><SparkleIcon className="eyebrow-icon" /> Date night, anywhere</span>
          <h1>
            Watch together.<br />
            <span>Feel closer.</span>
          </h1>
          <p className="hero-subtitle">
            Share what you’re watching, hear each other laugh, and turn a long-distance movie night into the same room.
          </p>
        </div>

        <section className="join-card" aria-label="Start or join a room">
          <div className="card-glow" aria-hidden="true" />
          <label className="field-label" htmlFor="display-name">Your name</label>
          <input
            id="display-name"
            className="text-input"
            placeholder="e.g. Alex"
            value={name}
            maxLength={40}
            onChange={(event) => onNameChange(event.target.value)}
          />

          <button className="primary-button" onClick={onCreate} disabled={busy}>
            <VideoIcon className="button-icon" />
            Create a room
            <ArrowIcon className="button-arrow" />
          </button>

          <div className="separator"><span>or join friends</span></div>

          <form className="join-row" onSubmit={handleSubmit}>
            <input
              className="text-input"
              placeholder="Enter room code"
              value={roomInput}
              maxLength={48}
              onChange={(event) => onRoomChange(event.target.value)}
              aria-label="Room code"
            />
            <button className="secondary-button" type="submit" disabled={busy}>Join</button>
          </form>

          {error && <p className="form-error" role="alert">{error}</p>}

          <p className="card-footnote">
            Tip: share from <strong>Chrome or Edge</strong> to include tab audio. Everyone else can join from any device.
          </p>
        </section>

        <section className="features" aria-label="Why Together">
          <article className="feature-card">
            <span className="feature-icon violet"><VideoIcon /></span>
            <h3>Share the whole moment</h3>
            <p>Crystal-clear video and sound, so it feels like you’re on the same couch.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon cyan"><BoltIcon /></span>
            <h3>Stay perfectly in sync</h3>
            <p>One smooth stream for everyone — no awkward pauses between reactions.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon pink"><LinkIcon /></span>
            <h3>One link, two hearts</h3>
            <p>No installs. Send the link and settle in together.</p>
          </article>
        </section>
      </main>

      <footer className="site-footer">Made for the nights you wish you were in the same room. ♥</footer>
    </div>
  );
}
