import { PreJoin, type LocalUserChoices } from '@livekit/components-react';
import { ArrowLeftIcon, InfoIcon, Logo } from './Icons';

type PreflightProps = {
  room: string;
  name: string;
  busy: boolean;
  error: string;
  onBack: () => void;
  onSubmit: (choices: LocalUserChoices) => void;
};

export default function Preflight({ room, name, busy, error, onBack, onSubmit }: PreflightProps) {
  return (
    <div className="site prejoin-page">
      <header className="site-header">
        <div className="container nav-inner">
          <a
            className="brand"
            href="/"
            onClick={(event) => {
              event.preventDefault();
              onBack();
            }}
            aria-label="Together — back to start"
          >
            <Logo className="brand-mark" />
            <span className="brand-word">Together</span>
          </a>
          <span className="room-pill" title={`Room: ${room}`}>
            <span className="room-pill-label">Room</span>
            <span className="room-pill-code">{room}</span>
          </span>
        </div>
      </header>

      <main className="prejoin">
        <div className="prejoin-head">
          <p className="eyebrow">Almost there</p>
          <h1>Ready for movie night?</h1>
          <p>Check your camera and microphone before joining.</p>
        </div>

        <div className="prejoin-card">
          <PreJoin
            defaults={{ username: name, audioEnabled: true, videoEnabled: true }}
            onSubmit={onSubmit}
            onValidate={(values) => !busy && values.username.trim().length > 0}
            joinLabel={busy ? 'Connecting…' : 'Join room'}
            micLabel="Microphone"
            camLabel="Camera"
            userLabel="Your name"
            persistUserChoices={false}
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="prejoin-tip" role="note">
          <InfoIcon className="tip-icon" />
          <p>Find a comfortable spot, check your lighting and enjoy your movie night.</p>
        </div>

        <button type="button" className="back-link" onClick={onBack}>
          <ArrowLeftIcon className="back-icon" />
          Back to start
        </button>
      </main>
    </div>
  );
}
