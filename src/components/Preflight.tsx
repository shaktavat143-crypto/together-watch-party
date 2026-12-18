import { PreJoin, type LocalUserChoices } from '@livekit/components-react';
import { Logo } from './Icons';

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
    <div className="page compact">
      <header className="site-header">
        <div className="brand"><Logo className="brand-mark" /><span>Together</span></div>
        <span className="room-tag">Room · {room}</span>
      </header>

      <main className="preflight">
        <div className="preflight-intro">
          <span className="eyebrow"><span className="live-dot" /> Almost there</span>
          <h1>Ready for movie night?</h1>
          <p>Set your name, camera and mic before you settle in.</p>
        </div>

        <div className="preflight-card">
          <PreJoin
            defaults={{ username: name, audioEnabled: true, videoEnabled: true }}
            onSubmit={onSubmit}
            onValidate={(values) => values.username.trim().length > 0}
            joinLabel={busy ? 'Connecting…' : 'Join room'}
            micLabel="Microphone"
            camLabel="Camera"
            userLabel="Your name"
            persistUserChoices
          />
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>

        <div className="preflight-tip">
          <strong>For sound with your share:</strong> in Chrome or Edge, pick a browser tab and tick “Share tab audio”. Safari and Firefox can share video only.
        </div>

        <button className="text-button" onClick={onBack}>← Back to start</button>
      </main>
    </div>
  );
}
