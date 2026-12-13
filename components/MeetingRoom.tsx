import type { MouseEventHandler, RefObject } from 'react';
import type { Track } from 'livekit-client';
import { LogoMark, ThemeButton, type Theme } from './Branding';

export type RoomParticipant = { identity: string; name: string };
export type ScreenTrackInfo = { track: Track; participantName: string; isLocal: boolean } | null;
export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected' | 'error';

export function MeetingRoom({
  theme,
  onThemeToggle,
  onCopyInviteLink,
  onLeave,
  elapsed,
  screenContentRef,
  audioContainerRef,
  screenTrackInfo,
  remoteParticipants,
  displayName,
  muted,
  onToggleMic,
  onToggleSharing,
  connectionStatus,
  connectionError,
}: {
  theme: Theme;
  onThemeToggle: MouseEventHandler<HTMLButtonElement>;
  onCopyInviteLink: MouseEventHandler<HTMLButtonElement>;
  onLeave: MouseEventHandler<HTMLButtonElement>;
  elapsed: string;
  screenContentRef: RefObject<HTMLDivElement | null>;
  audioContainerRef: RefObject<HTMLDivElement | null>;
  screenTrackInfo: ScreenTrackInfo;
  remoteParticipants: RoomParticipant[];
  displayName: string;
  muted: boolean;
  onToggleMic: MouseEventHandler<HTMLButtonElement>;
  onToggleSharing: MouseEventHandler<HTMLButtonElement>;
  connectionStatus: ConnectionStatus;
  connectionError: string;
}) {
  const sharing = Boolean(screenTrackInfo);
  const waitingTitle = connectionStatus === 'connecting' || connectionStatus === 'reconnecting'
    ? 'Connecting…'
    : connectionStatus === 'error' || connectionStatus === 'disconnected'
      ? 'Could not connect to the meeting'
      : remoteParticipants.length
        ? `${remoteParticipants.length + 1} participants connected`
        : 'Waiting for participants';
  const waitingMessage = connectionError || (connectionStatus === 'connected'
    ? 'Share the invite link to let others join.'
    : 'Checking the meeting connection.');

  return (
    <section id="room-view" className="room-view view active" aria-label="Meeting room">
      <div className="room-topline">
        <button className="room-brand" onClick={onLeave}><LogoMark /> gather</button>
        <div className="room-title"><span>Meeting room</span><span className="room-divider">·</span><span>{elapsed}</span></div>
        <div className="room-tools"><ThemeButton theme={theme} onClick={onThemeToggle} /><button id="copy-link" className="copy-link" onClick={onCopyInviteLink}><span>↗</span> <span className="copy-label">Copy invite link</span></button></div>
      </div>
      <div className="meeting-stage">
        <div className={`share-stage${sharing ? '' : ' hidden'}`}>
          <div ref={screenContentRef} className="shared-screen-content" />
          <div className="share-caption"><span className="share-live" /> {screenTrackInfo?.isLocal ? 'You’re sharing your screen' : `${screenTrackInfo?.participantName || 'A participant'} is sharing their screen`}</div>
        </div>
        <div className={`empty-stage${sharing ? ' hidden' : ''}`}><div className="empty-copy"><h2>{waitingTitle}</h2><p>{waitingMessage}</p></div></div>
        <div className="participant-strip">
          <div className="participant-tile self-tile"><div className="tile-avatar self-avatar"><span>{(displayName || 'Y').trim().charAt(0).toUpperCase()}</span></div><span className="tile-name"><span>{displayName || 'You'}</span>{muted && <span className="muted-indicator">⌁̸</span>}</span><span className="you-tag">YOU</span></div>
          {remoteParticipants.map((participant) => <div className="participant-tile" key={participant.identity}><div className="tile-avatar self-avatar"><span>{participant.name.trim().charAt(0).toUpperCase()}</span></div><span className="tile-name">{participant.name}</span></div>)}
        </div>
      </div>
      <div className="control-bar"><div className="controls">
        <button id="mic-toggle" className="control-button" aria-label={muted ? 'Turn microphone on' : 'Turn microphone off'} onClick={onToggleMic}><span className="control-glyph mic-glyph">⌁</span><span>{muted ? 'Unmute' : 'Mute'}</span></button>
        <button id="share-toggle" className="control-button" aria-label={sharing ? 'Stop sharing screen' : 'Share screen'} onClick={onToggleSharing}><span className="control-glyph share-glyph">▣</span><span>{sharing ? 'Stop sharing' : 'Share screen'}</span></button>
        <button id="leave-button" className="control-button leave-button" onClick={onLeave}><span className="control-glyph leave-glyph">↗</span><span>Leave</span></button>
      </div></div>
      <div className="remote-audio" ref={audioContainerRef} aria-hidden="true" />
    </section>
  );
}
