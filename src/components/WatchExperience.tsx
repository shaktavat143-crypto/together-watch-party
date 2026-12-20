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
  CameraOffIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MaximizeIcon,
  MicIcon,
  MicOffIcon,
  MinimizeIcon,
  MinusIcon,
  ScreenShareIcon,
  VideoIcon,
} from './Icons';

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

const nameOf = (ref: TrackReferenceOrPlaceholder) =>
  ref.participant.name?.trim() || ref.participant.identity || 'Guest';

const hasLiveCamera = (ref: TrackReferenceOrPlaceholder) =>
  isTrackReference(ref) && !!ref.publication && !ref.publication.isMuted;

type FloatingProps = {
  candidates: TrackReferenceOrPlaceholder[];
  active: TrackReferenceOrPlaceholder;
  activeIndex: number;
  onSelect: (identity: string) => void;
  stageRef: React.RefObject<HTMLDivElement | null>;
  stateKey: string;
};

/** The partner webcam that follows the shared content, inside the room and in fullscreen. */
function FloatingParticipant({ candidates, active, activeIndex, onSelect, stageRef, stateKey }: FloatingProps) {
  const widgetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; offsetX: number; offsetY: number } | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [minimized, setMinimized] = useState(false);

  // Return to the natural bottom-right spot when the stage or sharing state changes.
  useEffect(() => {
    setPosition(null);
    setMinimized(false);
  }, [stateKey]);

  useEffect(() => {
    const keepInView = () => {
      const stage = stageRef.current;
      const widget = widgetRef.current;
      if (!stage || !widget) return;
      const bounds = stage.getBoundingClientRect();
      setPosition((previous) => {
        if (!previous) return previous;
        const next = {
          x: clamp(previous.x, 8, bounds.width - widget.offsetWidth - 8),
          y: clamp(previous.y, 8, bounds.height - widget.offsetHeight - 8),
        };
        return next.x === previous.x && next.y === previous.y ? previous : next;
      });
    };
    window.addEventListener('resize', keepInView);
    const observer = new ResizeObserver(keepInView);
    if (stageRef.current) observer.observe(stageRef.current);
    return () => {
      window.removeEventListener('resize', keepInView);
      observer.disconnect();
    };
  }, [stageRef]);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const widget = widgetRef.current;
    if (!stage || !widget || (event.target as HTMLElement).closest('button')) return;
    const stageBox = stage.getBoundingClientRect();
    const widgetBox = widget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      offsetX: event.clientX - widgetBox.left,
      offsetY: event.clientY - widgetBox.top,
    };
    setPosition({ x: widgetBox.left - stageBox.left, y: widgetBox.top - stageBox.top });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const widget = widgetRef.current;
    const drag = dragRef.current;
    if (!stage || !widget || !drag || drag.pointerId !== event.pointerId) return;
    const bounds = stage.getBoundingClientRect();
    setPosition({
      x: clamp(event.clientX - bounds.left - drag.offsetX, 8, bounds.width - widget.offsetWidth - 8),
      y: clamp(event.clientY - bounds.top - drag.offsetY, 8, bounds.height - widget.offsetHeight - 8),
    });
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* pointer capture can already be gone */
    }
  };

  const cycle = (direction: number) => {
    const next = (activeIndex + direction + candidates.length) % candidates.length;
    onSelect(candidates[next].participant.identity);
  };

  return (
    <div
      ref={widgetRef}
      className={`floating-participant${minimized ? ' is-minimized' : ''}`}
      style={position ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {minimized ? (
        <button
          type="button"
          className="floating-restore"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => setMinimized(false)}
          aria-label={`Restore ${nameOf(active)}'s video`}
          title={`Restore ${nameOf(active)}'s video`}
        >
          <VideoIcon />
          <span>{nameOf(active)}</span>
        </button>
      ) : (
        <>
          <div className="floating-media">
            {hasLiveCamera(active) && isTrackReference(active) ? (
              <VideoTrack trackRef={active} className="floating-video" />
            ) : (
              <div className="floating-camera-off">
                <CameraOffIcon />
                <span>Camera off</span>
              </div>
            )}
          </div>
          <div className="floating-name">{nameOf(active)}</div>
          <div className="floating-actions">
            {candidates.length > 1 && (
              <>
                <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => cycle(-1)} aria-label="Previous participant" title="Previous participant">
                  <ChevronLeftIcon />
                </button>
                <span className="floating-count">{activeIndex + 1}/{candidates.length}</span>
                <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => cycle(1)} aria-label="Next participant" title="Next participant">
                  <ChevronRightIcon />
                </button>
              </>
            )}
            <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => setMinimized(true)} aria-label="Minimize participant video" title="Minimize">
              <MinusIcon />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ImmersiveControls({ onExit }: { onExit: () => void }) {
  const microphone = useTrackToggle({ source: Track.Source.Microphone });
  const camera = useTrackToggle({ source: Track.Source.Camera });

  return (
    <div className="immersive-controls" aria-label="Fullscreen controls">
      <button
        {...microphone.buttonProps}
        className={`immersive-btn${microphone.enabled ? ' is-on' : ''}`}
        aria-label={microphone.enabled ? 'Mute microphone' : 'Unmute microphone'}
        title={microphone.enabled ? 'Mute microphone' : 'Unmute microphone'}
      >
        {microphone.enabled ? <MicIcon /> : <MicOffIcon />}
        <span>Mic</span>
      </button>
      <button
        {...camera.buttonProps}
        className={`immersive-btn${camera.enabled ? ' is-on' : ''}`}
        aria-label={camera.enabled ? 'Turn camera off' : 'Turn camera on'}
        title={camera.enabled ? 'Turn camera off' : 'Turn camera on'}
      >
        <VideoIcon />
        <span>Camera</span>
      </button>
      <button type="button" className="immersive-btn is-exit" onClick={onExit} aria-label="Exit fullscreen" title="Exit fullscreen (Esc)">
        <MinimizeIcon />
        <span>Exit</span>
      </button>
    </div>
  );
}

/**
 * Watch-party stage: shared content fills the room, partner webcams stay close,
 * and immersive fullscreen never takes the human connection away.
 */
export default function WatchExperience() {
  const stageRef = useRef<HTMLDivElement>(null);
  const immersiveRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedIdentity, setSelectedIdentity] = useState<string | null>(null);

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged] },
  );
  const cameraTracks = useMemo(
    () => tracks.filter((ref) => ref.source === Track.Source.Camera),
    [tracks],
  );
  const screenTrack = useMemo(
    () =>
      tracks.find(
        (ref) => isTrackReference(ref) && ref.publication.source === Track.Source.ScreenShare,
      ),
    [tracks],
  );

  const { localParticipant } = useLocalParticipant();
  const speakers = useSpeakingParticipants();

  const candidates = useMemo(() => {
    const others = cameraTracks.filter(
      (ref) => ref.participant.identity !== localParticipant.identity,
    );
    return others.length ? others : cameraTracks;
  }, [cameraTracks, localParticipant.identity]);

  const activeIndex = useMemo(() => {
    const selected = candidates.findIndex((ref) => ref.participant.identity === selectedIdentity);
    if (selected >= 0) return selected;
    const speaking = candidates.findIndex((ref) =>
      speakers.some((person) => person.identity === ref.participant.identity),
    );
    return speaking >= 0 ? speaking : 0;
  }, [candidates, selectedIdentity, speakers]);

  const floatingRef = candidates[activeIndex] ?? null;

  useEffect(() => {
    const syncFullscreen = () => {
      const active = document.fullscreenElement ?? (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement ?? null;
      setIsFullscreen(
        active === stageRef.current || active === immersiveRef.current,
      );
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const enterFullscreen = useCallback(async () => {
    const desktop = stageRef.current as (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    const mobile = immersiveRef.current as (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    const element = window.matchMedia('(max-width: 760px)').matches ? mobile ?? desktop : desktop;
    if (!element) return;
    try {
      if (element.requestFullscreen) await element.requestFullscreen();
      else if (element.webkitRequestFullscreen) await element.webkitRequestFullscreen();
    } catch {
      // Fullscreen can be denied by policy or browser; the room keeps working.
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => void | Promise<void>;
    };
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
      }
    } catch {
      // Browser Escape also exits; nothing else to clean up here.
    }
  }, []);

  const fullscreenSupported =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled || (document as Document & { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled);
  const sharerName = screenTrack && isTrackReference(screenTrack) ? nameOf(screenTrack) : 'Someone';
  const stageState = `${Boolean(screenTrack)}-${isFullscreen}`;

  return (
    <div className="watch-experience">
      <div
        ref={immersiveRef}
        className={`watch-immersive${screenTrack ? ' is-sharing' : ''}${isFullscreen ? ' is-fullscreen' : ''}`}
      >
        <div ref={stageRef} className={`watch-stage${screenTrack ? ' is-sharing' : ''}${isFullscreen ? ' is-fullscreen' : ''}`}>
        {screenTrack && isTrackReference(screenTrack) ? (
          <>
            <div className="share-video-frame">
              <VideoTrack trackRef={screenTrack} className="share-video" />
            </div>
            <div className="stage-topline">
              <span className="sharing-badge">
                <ScreenShareIcon />
                {sharerName}&apos;s screen
              </span>
              {fullscreenSupported && (
                <button
                  type="button"
                  className="stage-action"
                  onClick={enterFullscreen}
                  aria-label="Enter immersive fullscreen"
                  title="Enter immersive fullscreen"
                >
                  <MaximizeIcon />
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="lk-grid-layout-wrapper">
            <GridLayout tracks={cameraTracks} updateOnlyOn={[RoomEvent.ActiveSpeakersChanged]}>
              <ParticipantTile />
            </GridLayout>
          </div>
        )}

        {screenTrack && floatingRef && (
          <FloatingParticipant
            candidates={candidates}
            active={floatingRef}
            activeIndex={activeIndex}
            onSelect={setSelectedIdentity}
            stageRef={stageRef}
            stateKey={stageState}
          />
        )}

        {isFullscreen && <ImmersiveControls onExit={exitFullscreen} />}
        </div>

        <ControlBar
          className="lk-control-bar room-control-bar"
          controls={{ chat: false, settings: false }}
          saveUserChoices={false}
        />
        <RoomAudioRenderer />
      </div>
    </div>
  );
}
