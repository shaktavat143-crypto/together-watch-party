import { useState } from 'react';
import {
  ConnectionState,
  LiveKitRoom,
  VideoConference,
  useConnectionState,
  useParticipants,
  type LocalUserChoices,
} from '@livekit/components-react';
import { CopyIcon, Logo } from './Icons';

type RoomViewProps = {
  room: string;
  url: string;
  token: string;
  choices: LocalUserChoices;
  onLeave: () => void;
  onCopy: (room: string) => void;
};

export default function RoomView({ room, url, token, choices, onLeave, onCopy }: RoomViewProps) {
  return (
    <LiveKitRoom
      className="lk-room-container wt-room"
      serverUrl={url}
      token={token}
      connect
      audio={choices.audioEnabled ? { deviceId: choices.audioDeviceId } : false}
      video={choices.videoEnabled ? { deviceId: choices.videoDeviceId } : false}
      onDisconnected={onLeave}
    >
      <RoomHeader room={room} onCopy={onCopy} />
      <ShareTip />
      <div className="room-content">
        <VideoConference />
      </div>
    </LiveKitRoom>
  );
}

function RoomHeader({ room, onCopy }: { room: string; onCopy: (room: string) => void }) {
  const participants = useParticipants();
  const connectionState = useConnectionState();

  return (
    <header className="room-header">
      <div className="brand"><Logo className="brand-mark" /><span>Together</span></div>
      <div className="room-meta">
        <button className="room-code" onClick={() => onCopy(room)} title="Copy invite link">
          <span className="room-code-label">Room</span>
          <strong>{room}</strong>
          <CopyIcon className="copy-icon" />
        </button>
        <span className="participant-count">{participants.length} {participants.length === 1 ? 'person' : 'people'}</span>
        <span className="connection-state"><ConnectionState /></span>
        <span className="sr-only">Connection: {String(connectionState)}</span>
      </div>
    </header>
  );
}

function ShareTip() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="share-tip" role="note">
      <span>
        <strong>Watching something?</strong> Hit “Share screen”, choose a tab in Chrome or Edge,
        and tick <strong>Share tab audio</strong> so everyone hears it.
      </span>
      <button onClick={() => setDismissed(true)} aria-label="Dismiss tip">×</button>
    </div>
  );
}
