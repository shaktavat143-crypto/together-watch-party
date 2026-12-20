import { useCallback, useState } from 'react';
import {
  LiveKitRoom,
  useConnectionState,
  useParticipants,
  type LocalUserChoices,
} from '@livekit/components-react';
import { ConnectionState, type RoomOptions, type VideoCaptureOptions } from 'livekit-client';
import { CloseIcon, CopyIcon, InfoIcon, Logo, UsersIcon } from './Icons';
import WatchExperience from './WatchExperience';

// A watch party is mostly about the shared screen: keep reaction cameras light
// so encoding, bandwidth and decoding stay smooth on everyday laptops.
const roomOptions: RoomOptions = {
  adaptiveStream: true,
  dynacast: true,
  publishDefaults: {
    simulcast: false,
    videoEncoding: { maxBitrate: 500_000, maxFramerate: 20 },
    screenShareEncoding: { maxBitrate: 2_500_000, maxFramerate: 15 },
    dtx: true,
  },
};

const cameraCapture: VideoCaptureOptions = {
  resolution: { width: 640, height: 360 },
  frameRate: 20,
};

type RoomViewProps = {
  room: string;
  url: string;
  token: string;
  choices: LocalUserChoices;
  onLeave: () => void;
  onCopy: (room: string) => void;
};

export default function RoomView({ room, url, token, choices, onLeave, onCopy }: RoomViewProps) {
  const [cinema, setCinema] = useState(false);
  const handleCinemaChange = useCallback((value: boolean) => setCinema(value), []);

  return (
    <LiveKitRoom
      className={`lk-room-container wt-room${cinema ? ' is-cinema' : ''}`}
      serverUrl={url}
      token={token}
      connect
      audio={choices.audioEnabled ? { deviceId: choices.audioDeviceId } : false}
      video={
        choices.videoEnabled
          ? { deviceId: choices.videoDeviceId, ...cameraCapture }
          : false
      }
      options={roomOptions}
      onDisconnected={onLeave}
    >
      <RoomHeader room={room} onCopy={onCopy} />
      <div className="room-main">
        {!cinema && <ShareTip />}
        <div className="room-content">
          <WatchExperience cinema={cinema} onCinemaChange={handleCinemaChange} />
        </div>
      </div>
    </LiveKitRoom>
  );
}

function connectionInfo(state: ConnectionState) {
  switch (state) {
    case ConnectionState.Connected:
      return { label: 'Connected', tone: 'success' };
    case ConnectionState.Reconnecting:
    case ConnectionState.SignalReconnecting:
      return { label: 'Reconnecting', tone: 'warn' };
    case ConnectionState.Connecting:
      return { label: 'Connecting', tone: 'idle' };
    case ConnectionState.Disconnected:
      return { label: 'Disconnected', tone: 'error' };
    default:
      return { label: 'Connecting', tone: 'idle' };
  }
}

function RoomHeader({ room, onCopy }: { room: string; onCopy: (room: string) => void }) {
  const participants = useParticipants();
  const connectionState = useConnectionState();
  const connection = connectionInfo(connectionState);
  const countLabel = participants.length === 1 ? 'person' : 'people';

  return (
    <header className="room-header">
      <div className="brand">
        <Logo className="brand-mark" />
        <span className="brand-word">Together</span>
      </div>

      <div className="room-meta">
        <button
          type="button"
          className="room-code"
          onClick={() => onCopy(room)}
          title="Copy room link"
          aria-label={`Copy room link for ${room}`}
        >
          <span className="room-code-label">Room</span>
          <strong className="room-code-value">{room}</strong>
          <CopyIcon className="copy-icon" />
        </button>

        <span className="meta-divider" aria-hidden="true" />

        <span
          className="participant-count"
          aria-label={`${participants.length} ${countLabel} in the room`}
        >
          <UsersIcon className="meta-icon" />
          <span className="count-number">{participants.length}</span>
          <span className="count-label">{countLabel}</span>
        </span>

        <span className="meta-divider" aria-hidden="true" />

        <span
          className={`connection-state is-${connection.tone}`}
          role="status"
          aria-live="polite"
          title={`Connection: ${connection.label}`}
        >
          <span className="status-dot" aria-hidden="true" />
          <span className="connection-label">{connection.label}</span>
        </span>
      </div>
    </header>
  );
}

function ShareTip() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="share-tip" role="note">
      <InfoIcon className="share-tip-icon" />
      <p>Share a Chrome or Edge tab with audio for the best viewing experience.</p>
      <button
        type="button"
        className="share-tip-close"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss tip"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
