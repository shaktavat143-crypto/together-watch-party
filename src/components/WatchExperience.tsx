import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as React from 'react';
import { isTrackReference, type TrackReferenceOrPlaceholder } from '@livekit/components-core';
import {
  ControlBar,
  GridLayout,
  ParticipantTile,
  RoomAudioRenderer,
  VideoTrack,
  useLocalParticipant,
  useSpeakingParticipants,
  useTrackToggle,
  useTracks,
} from '@livekit/components-react';
import { RoomEvent, Track } from 'livekit-client';
import {
  MaximizeIcon,
  MicIcon,
  MicOffIcon,
  MinimizeIcon,
  VideoIcon,
} from './Icons';

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

const nameOf = (ref: TrackReferenceOrPlaceholder) =>
  ref.participant.name?.trim() || ref.participant.identity || 'Guest';

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'G';

const hasLiveCamera = (ref: TrackReferenceOrPlaceholder) =>
  isTrackReference(ref) && !!ref.publication && !ref.publication.isMuted;

type FloatingProps = {
  refToShow: TrackReferenceOrPlaceholder | null;
  stageRef: React.RefObject<HTMLDivElement | null>;
  minimized: boolean;
  onMinimize: () => void;
  onRestore: () => void;
};

/** One compact, draggable private webcam. It is a local renderer, never a shared track. */
function FloatingParticipant({
  refToShow,
  stageRef,
  minimized,
  onMinimize,
  onRestore,
}: FloatingProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; ox: number; oy: number } | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setPos(null);
  }, [refToShow?.participant.identity]);

  useEffect(() => {
    const keepInView = () => {
      const stage = stageRef.current;
      const box = boxRef.current;
      if (!stage || !box) return;
      const bounds = stage.getBoundingClientRect();
      setPos((previous) => {
        if (!previous) return previous;
        const next = {
          x: clamp(previous.x, 8, Math.max(8, bounds.width - box.offsetWidth - 8)),
          y: clamp(previous.y, 8, Math.max(8, bounds.height - box.offsetHeight - 8)),
        };
        return next.x === previous.x && next.y === previous.y ? previous : next;
      });
    };
    window.addEventListener('resize', keepInView);
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(keepInView);
    if (stageRef.current) observer?.observe(stageRef.current);
    return () => {
      window.removeEventListener('resize', keepInView);
      observer?.disconnect();
    };
  }, [stageRef]);

  if (!refToShow) return null;
  const name = nameOf(refToShow);
  const live = hasLiveCamera(refToShow) && isTrackReference(refToShow);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const box = boxRef.current;
    if (!stage || !box || (event.target as HTMLElement).closest('button')) return;
    const stageBox = stage.getBoundingClientRect();
    const boxBox = box.getBoundingClientRect();
    drag.current = {
      id: event.pointerId,
      ox: event.clientX - boxBox.left,
      oy: event.clientY - boxBox.top,
    };
    setPos({ x: boxBox.left - stageBox.left, y: boxBox.top - stageBox.top });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const box = boxRef.current;
    const active = drag.current;
    if (!stage || !box || !active || active.id !== event.pointerId) return;
    const bounds = stage.getBoundingClientRect();
    setPos({
      x: clamp(event.clientX - bounds.left - active.ox, 8, bounds.width - box.offsetWidth - 8),
      y: clamp(event.clientY - bounds.top - active.oy, 8, bounds.height - box.offsetHeight - 8),
    });
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* Pointer capture can already be gone. */
    }
  };

  if (minimized) {
    return (
      <button
        type="button"
        className="cinema-pip-restore"
        onClick={onRestore}
        aria-label={`Show ${name}`}
        title={`Show ${name}`}
      >
        <VideoIcon />
      </button>
    );
  }

  return (
    <div
      ref={boxRef}
      className="cinema-pip"
      style={pos ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="cinema-pip-media">
        {live ? (
          <VideoTrack trackRef={refToShow} className="cinema-pip-video" />
        ) : (
          <div className="cinema-pip-avatar" aria-label={`${name}, camera off`}>
            <span>{initialsOf(name)}</span>
          </div>
        )}
      </div>
      <button
        type="button"
        className="cinema-pip-min"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={onMinimize}
        aria-label={`Hide ${name}`}
        title="Hide"
      >
        <MinimizeIcon />
      </button>
    </div>
  );
}

type CinemaControlsProps = {
  onPoke: () => void;
  onExit: () => void;
};

function CinemaControls({ onPoke, onExit }: CinemaControlsProps) {
  const microphone = useTrackToggle({ source: Track.Source.Microphone });
  const camera = useTrackToggle({ source: Track.Source.Camera });

  return (
    <div
      className="cinema-controls"
      aria-label="Cinema controls"
      onPointerDown={onPoke}
      onPointerMove={onPoke}
      onPointerUp={onPoke}
      onClick={onPoke}
    >
      <button
        {...microphone.buttonProps}
        className={`cinema-control${microphone.enabled ? ' is-on' : ''}`}
        aria-label={microphone.enabled ? 'Mute microphone' : 'Unmute microphone'}
        title={microphone.enabled ? 'Mute microphone' : 'Unmute microphone'}
      >
        {microphone.enabled ? <MicIcon /> : <MicOffIcon />}
      </button>
      <button
        {...camera.buttonProps}
        className={`cinema-control${camera.enabled ? ' is-on' : ''}`}
        aria-label={camera.enabled ? 'Turn camera off' : 'Turn camera on'}
        title={camera.enabled ? 'Turn camera off' : 'Turn camera on'}
      >
        <VideoIcon />
      </button>
      <button
        type="button"
        className="cinema-control is-exit"
        onClick={onExit}
        aria-label="Exit cinema mode"
        title="Exit cinema mode"
      >
        <MinimizeIcon />
      </button>
    </div>
  );
}

type WatchExperienceProps = {
  cinema: boolean;
  onCinemaChange: (value: boolean) => void;
};

/** Cinema-mode watch stage with compact local webcam and on-demand controls. */
export default function WatchExperience({ cinema, onCinemaChange }: WatchExperienceProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const pointerActive = useRef(false);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [pipMinimized, setPipMinimized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged] },
  );
  const cameraTracks = useMemo(
    () => tracks.filter((track) => track.source === Track.Source.Camera),
    [tracks],
  );
  const screenTrack = useMemo(
    () =>
      tracks.find(
        (track) => isTrackReference(track) && track.publication.source === Track.Source.ScreenShare,
      ),
    [tracks],
  );

  const { localParticipant } = useLocalParticipant();
  const speakers = useSpeakingParticipants();
  const remoteScreen =
    isTrackReference(screenTrack) && screenTrack.participant.identity !== localParticipant.identity;

  const remoteCameras = useMemo(
    () => cameraTracks.filter((track) => track.participant.identity !== localParticipant.identity),
    [cameraTracks, localParticipant.identity],
  );
  const remoteCamera = useMemo(() => {
    if (!remoteCameras.length) return null;
    const speaking = remoteCameras.find((track) =>
      speakers.some((person) => person.identity === track.participant.identity),
    );
    return speaking ?? remoteCameras[0];
  }, [remoteCameras, speakers]);

  const inlineWebcamVisible = Boolean(screenTrack && remoteCamera);

  // Cinema mode is driven by someone else's shared screen. Manual exit sticks
  // until the share changes, so exiting never rejoins or stops a track.
  useEffect(() => {
    onCinemaChange(remoteScreen);
  }, [remoteScreen, onCinemaChange]);

  const pokeControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (!pointerActive.current) setControlsVisible(false);
    }, 3000);
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const active =
        document.fullscreenElement ??
        (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement ??
        null;
      setIsFullscreen(active === stageRef.current);
      if (cinema) pokeControls();
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, [cinema, pokeControls]);

  useEffect(() => {
    if (!cinema) {
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
      setControlsVisible(true);
      return;
    }
    pokeControls();
    return () => {
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    };
  }, [cinema, pokeControls]);

  useEffect(() => {
    if (!cinema) return;
    const onKeyDown = () => pokeControls();
    const onPointerEnd = () => {
      pointerActive.current = false;
      pokeControls();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
    };
  }, [cinema, pokeControls]);

  const canFullscreen =
    typeof document !== 'undefined' &&
    Boolean(
      document.fullscreenEnabled ||
        (document as Document & { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled,
    );

  const enterFullscreen = useCallback(async () => {
    const element = stageRef.current as (HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    }) | null;
    if (!element) return;
    try {
      if (element.requestFullscreen) await element.requestFullscreen();
      else if (element.webkitRequestFullscreen) await element.webkitRequestFullscreen();
    } catch {
      /* Fullscreen can be denied by browser policy; the room keeps working. */
    }
    pokeControls();
  }, [pokeControls]);

  const exitFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
      }
    } catch {
      /* The browser Escape key also exits; no room cleanup is needed here. */
    }
    pokeControls();
  }, [pokeControls]);

  const showChrome = !cinema || controlsVisible;
  const stageClasses = [
    'watch-stage',
    screenTrack ? 'is-sharing' : '',
    cinema ? 'is-cinema' : '',
    isFullscreen ? 'is-fullscreen' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`watch-experience${cinema ? ' is-cinema' : ''}`}>
      <div className="watch-immersive">
        <div
          ref={stageRef}
          className={stageClasses}
          onPointerMove={cinema ? pokeControls : undefined}
          onPointerDown={
            cinema
              ? () => {
                  pointerActive.current = true;
                  pokeControls();
                }
              : undefined
          }
          onPointerUp={
            cinema
              ? () => {
                  pointerActive.current = false;
                  pokeControls();
                }
              : undefined
          }
          onPointerCancel={
            cinema
              ? () => {
                  pointerActive.current = false;
                  pokeControls();
                }
              : undefined
          }
          onClick={cinema ? pokeControls : undefined}
        >
          {screenTrack && isTrackReference(screenTrack) ? (
            <div className="share-video-frame">
              <VideoTrack trackRef={screenTrack} className="share-video" />
            </div>
          ) : (
            <div className="lk-grid-layout-wrapper">
              <GridLayout tracks={cameraTracks}>
                <ParticipantTile />
              </GridLayout>
            </div>
          )}

          {cinema && showChrome && (
            <>
              <div className="cinema-topbar">
                {canFullscreen && !isFullscreen && (
                  <button
                    type="button"
                    className="cinema-icon-btn"
                    onClick={enterFullscreen}
                    aria-label="Enter fullscreen"
                    title="Enter fullscreen"
                  >
                    <MaximizeIcon />
                  </button>
                )}
                {isFullscreen && (
                  <button
                    type="button"
                    className="cinema-icon-btn"
                    onClick={exitFullscreen}
                    aria-label="Exit fullscreen"
                    title="Exit fullscreen (Esc)"
                  >
                    <MinimizeIcon />
                  </button>
                )}
              </div>
              <CinemaControls
                onPoke={pokeControls}
                onExit={() => {
                  onCinemaChange(false);
                  pokeControls();
                }}
              />
            </>
          )}

          {inlineWebcamVisible && (
            <FloatingParticipant
              refToShow={remoteCamera}
              stageRef={stageRef}
              minimized={pipMinimized}
              onMinimize={() => setPipMinimized(true)}
              onRestore={() => {
                setPipMinimized(false);
                pokeControls();
              }}
            />
          )}
        </div>

        <div className={`room-control-wrap${cinema ? ' is-hidden' : ''}`}>
          <ControlBar
            className="lk-control-bar room-control-bar"
            controls={{ chat: false, settings: false }}
            saveUserChoices={false}
            onDeviceError={() => {}}
          />
        </div>
        <RoomAudioRenderer />
      </div>
    </div>
  );
}
