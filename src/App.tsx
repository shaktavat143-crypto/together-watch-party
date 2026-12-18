import { useEffect, useRef, useState } from 'react';
import type { LocalUserChoices } from '@livekit/components-react';
import Landing from './components/Landing';
import Preflight from './components/Preflight';
import RoomView from './components/Room';
import SetupCard from './components/SetupCard';
import { CheckIcon, InfoIcon, Logo } from './components/Icons';

type Stage = 'landing' | 'prejoin' | 'room';
type Config = { configured: boolean; url: string | null };
type Session = { room: string; name: string };
type Credentials = { room: string; url: string; token: string; choices: LocalUserChoices };
type Toast = { text: string; ok: boolean };

const NAME_KEY = 'together.name';
const roomPattern = /^[A-Za-z0-9_-]{3,48}$/;

const adjectives = ['sunny', 'cosy', 'quiet', 'bright', 'wild', 'calm', 'neon', 'golden'];
const nouns = ['tiger', 'river', 'planet', 'comet', 'forest', 'ocean', 'lantern', 'meadow'];

function makeRoomCode() {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  return `${pick(adjectives)}-${pick(nouns)}-${Math.floor(Math.random() * 90 + 10)}`;
}

async function requestToken(room: string, name: string): Promise<{ token: string; url: string }> {
  const response = await fetch(`/api/token?room=${encodeURIComponent(room)}&name=${encodeURIComponent(name)}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Could not create the room. Please try again.');
  return { token: data.token, url: data.url };
}

export default function App() {
  const [stage, setStage] = useState<Stage>('landing');
  const [config, setConfig] = useState<Config | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [roomInput, setRoomInput] = useState('');
  const [nameInput, setNameInput] = useState(() => localStorage.getItem(NAME_KEY) || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    fetch('/api/config')
      .then((response) => response.json())
      .then((data: Config) => setConfig(data))
      .catch(() => setConfig({ configured: false, url: null }));
  }, []);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('room')?.trim() || '';
    if (!roomPattern.test(code)) return;
    const storedName = localStorage.getItem(NAME_KEY) || '';
    setRoomInput(code);
    setNameInput(storedName);
    setSession({ room: code, name: storedName });
    setStage('prejoin');
  }, []);

  useEffect(() => {
    if (stage !== 'landing') window.scrollTo({ top: 0, left: 0 });
  }, [stage]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = (text: string, ok = true) => {
    setToast({ text, ok });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const syncUrl = (room: string | null) => {
    const url = new URL(window.location.href);
    if (room) url.searchParams.set('room', room);
    else url.searchParams.delete('room');
    window.history.replaceState({}, '', url);
  };

  const enterRoom = (rawCode: string) => {
    const code = rawCode.trim().replace(/\s+/g, '-');
    if (!roomPattern.test(code)) {
      setError('Room codes use 3–48 letters, numbers, dashes or underscores.');
      return;
    }
    setError('');
    localStorage.setItem(NAME_KEY, nameInput);
    setSession({ room: code, name: nameInput });
    setRoomInput(code);
    syncUrl(code);
    setStage('prejoin');
  };

  const handlePreJoinSubmit = async (choices: LocalUserChoices) => {
    if (!session || !config?.url || busy) return;
    setBusy(true);
    setError('');
    localStorage.setItem(NAME_KEY, choices.username);
    try {
      const { token, url } = await requestToken(session.room, choices.username);
      setCredentials({ room: session.room, url, token, choices });
      setStage('room');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const copyInvite = async (room: string) => {
    const link = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(room)}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast('Room link copied!');
    } catch {
      showToast(`Copy this link: ${link}`, false);
    }
  };

  const leaveRoom = () => {
    setCredentials(null);
    setSession(null);
    syncUrl(null);
    setStage('landing');
  };

  if (config === null) {
    return (
      <div className="boot" role="status" aria-live="polite">
        <div className="boot-brand">
          <Logo className="brand-mark" />
          <span className="brand-word">Together</span>
        </div>
        <span className="spinner" aria-hidden="true" />
        <p className="boot-text">Getting your room ready…</p>
      </div>
    );
  }

  if (!config.configured) return <SetupCard />;

  if (stage === 'room' && credentials) {
    return (
      <>
        <RoomView
          room={credentials.room}
          url={credentials.url}
          token={credentials.token}
          choices={credentials.choices}
          onLeave={leaveRoom}
          onCopy={copyInvite}
        />
        {toast && (
          <div className="toast" role="status" aria-live="polite" key={toast.text}>
            {toast.ok ? (
              <CheckIcon className="toast-icon" />
            ) : (
              <InfoIcon className="toast-icon toast-icon-info" />
            )}
            <span>{toast.text}</span>
          </div>
        )}
      </>
    );
  }

  if (stage === 'prejoin' && session) {
    return (
      <Preflight
        room={session.room}
        name={session.name}
        busy={busy}
        error={error}
        onBack={() => {
          setStage('landing');
          setError('');
          syncUrl(null);
        }}
        onSubmit={handlePreJoinSubmit}
      />
    );
  }

  return (
    <Landing
      name={nameInput}
      roomInput={roomInput}
      error={error}
      busy={busy}
      onNameChange={(value) => {
        setNameInput(value);
        localStorage.setItem(NAME_KEY, value);
      }}
      onRoomChange={(value) => {
        setRoomInput(value);
        setError('');
      }}
      onCreate={() => enterRoom(makeRoomCode())}
      onJoin={() => enterRoom(roomInput)}
    />
  );
}
