'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Room, RoomEvent, Track, type LocalTrackPublication, type RemoteParticipant, type RemoteTrack, type RemoteTrackPublication } from 'livekit-client';
import type { FormEvent, MouseEvent } from 'react';
import { ThemeButton, type Theme } from './Branding';
import { HomeScreen, SiteHeader } from './HomeScreen';
import { JoinScreen } from './JoinScreen';
import { MeetingRoom, type ConnectionStatus, type RoomParticipant, type ScreenTrackInfo } from './MeetingRoom';
import { NameModal, Toast } from './NameModal';

export default function GatherApp() {
  const [view, setView] = useState<'home' | 'join' | 'room'>('home');
  const [theme, setTheme] = useState<Theme>('light');
  const [displayName, setDisplayName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [hostName, setHostName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [muted, setMuted] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [connectionError, setConnectionError] = useState('');
  const [remoteParticipants, setRemoteParticipants] = useState<RoomParticipant[]>([]);
  const [screenTrackInfo, setScreenTrackInfo] = useState<ScreenTrackInfo>(null);
  const [elapsed, setElapsed] = useState('00:00');
  const screenContentRef = useRef<HTMLDivElement | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<Room | null>(null);
  const toastTimerRef = useRef<number | undefined>(undefined);
  const roomStartedAtRef = useRef<number>(0);

  useEffect(() => {
    const savedTheme = localStorage.getItem('gather-theme');
    const initialTheme: Theme = savedTheme === 'dark' || savedTheme === 'light'
      ? savedTheme
      : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = initialTheme;
    setTheme(initialTheme);

    const savedName = localStorage.getItem('gather-name') || '';
    setDisplayName(savedName);
    setHostName(savedName);
    setGuestName(savedName);

    const currentRoom = new URLSearchParams(window.location.search).get('room');
    if (currentRoom) {
      setRoomInput(currentRoom);
      setView('join');
    }

    return () => {
      clearTimeout(toastTimerRef.current);
      roomRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (view !== 'room') return undefined;
    roomStartedAtRef.current = Date.now();
    const timer = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - roomStartedAtRef.current) / 1000);
      setElapsed(`${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view, roomCode]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2400);
  }, []);

  useEffect(() => {
    if (view !== 'room' || !roomCode || !displayName) return undefined;

    let active = true;
    const room = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = room;
    setConnectionStatus('connecting');
    setConnectionError('');
    setRemoteParticipants([]);
    setScreenTrackInfo(null);

    const syncParticipants = () => {
      setRemoteParticipants(Array.from(room.remoteParticipants.values()).map((participant) => ({
        identity: participant.identity,
        name: participant.name || 'Guest',
      })));
    };
    const handleTrackSubscribed = (track: RemoteTrack, publication: RemoteTrackPublication, participant: RemoteParticipant) => {
      if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
        const audio = track.attach();
        audio.autoplay = true;
        audioContainerRef.current.appendChild(audio);
      }
      if (publication.source === Track.Source.ScreenShare && track.kind === Track.Kind.Video) {
        setScreenTrackInfo({ track, participantName: participant.name || 'Participant', isLocal: false });
      }
      syncParticipants();
    };
    const handleTrackUnsubscribed = (track: RemoteTrack) => {
      track.detach().forEach((element) => element.remove());
      setScreenTrackInfo((current) => current?.track === track ? null : current);
      syncParticipants();
    };
    const handleLocalTrackPublished = (publication: LocalTrackPublication) => {
      if (publication.source === Track.Source.ScreenShare && publication.track) {
        setScreenTrackInfo({ track: publication.track, participantName: displayName, isLocal: true });
      }
    };
    const handleLocalTrackUnpublished = (publication: LocalTrackPublication) => {
      if (publication.source === Track.Source.ScreenShare) {
        publication.track?.detach().forEach((element) => element.remove());
        setScreenTrackInfo((current) => current?.isLocal ? null : current);
      }
    };

    room.on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
    room.on(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
    room.on(RoomEvent.LocalTrackPublished, handleLocalTrackPublished);
    room.on(RoomEvent.LocalTrackUnpublished, handleLocalTrackUnpublished);
    room.on(RoomEvent.ParticipantConnected, syncParticipants);
    room.on(RoomEvent.ParticipantDisconnected, syncParticipants);
    room.on(RoomEvent.Reconnecting, () => active && setConnectionStatus('reconnecting'));
    room.on(RoomEvent.Reconnected, () => active && setConnectionStatus('connected'));
    room.on(RoomEvent.Disconnected, () => active && setConnectionStatus('disconnected'));

    const connect = async () => {
      try {
        const response = await fetch('/api/livekit-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room: roomCode, name: displayName }),
        });
        const credentials = await response.json() as { url?: string; token?: string; error?: string };
        if (!response.ok) throw new Error(credentials.error || 'Could not get meeting access.');
        if (!credentials.url || !credentials.token) throw new Error('The meeting token response was incomplete.');
        if (!active) return;
        await room.connect(credentials.url, credentials.token);
        if (!active) {
          await room.disconnect();
          return;
        }
        setConnectionStatus('connected');
        syncParticipants();
      } catch (error) {
        if (!active) return;
        setConnectionStatus('error');
        setConnectionError(error instanceof Error ? error.message : 'Could not connect to the meeting.');
      }
    };
    connect();

    return () => {
      active = false;
      room.removeAllListeners();
      room.disconnect();
      if (roomRef.current === room) roomRef.current = null;
      audioContainerRef.current?.replaceChildren();
    };
  }, [view, roomCode, displayName]);

  useEffect(() => {
    const track = screenTrackInfo?.track;
    const container = screenContentRef.current;
    if (!track || !container) return undefined;
    const element = track.attach();
    container.replaceChildren(element);
    return () => {
      track.detach(element);
      element.remove();
    };
  }, [screenTrackInfo]);

  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const applyTheme = () => {
      document.documentElement.dataset.theme = nextTheme;
      localStorage.setItem('gather-theme', nextTheme);
      setTheme(nextTheme);
    };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduceMotion) {
      applyTheme();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(() => flushSync(applyTheme));
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  };

  const updateRoomUrl = (code: string) => {
    const url = new URL(window.location.href);
    if (code) url.searchParams.set('room', code);
    else url.searchParams.delete('room');
    window.history.replaceState({}, '', url);
  };

  const enterRoom = (code: string) => {
    const nextCode = code || Math.random().toString(36).slice(2, 6) + '-' + Math.random().toString(36).slice(2, 6);
    setRoomCode(nextCode);
    setMuted(true);
    setConnectionStatus('connecting');
    updateRoomUrl(nextCode);
    setView('room');
  };

  const startMeeting = () => {
    if (!displayName) {
      setNameModalOpen(true);
      return;
    }
    enterRoom('');
  };

  const submitHostName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = hostName.trim();
    if (!name) return;
    localStorage.setItem('gather-name', name);
    setDisplayName(name);
    setGuestName(name);
    setNameModalOpen(false);
    enterRoom('');
  };

  const submitJoin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = guestName.trim();
    const raw = roomInput.trim();
    if (!name || !raw) return;
    const fromLink = raw.match(/[?&]room=([^&]+)/);
    const extracted = fromLink ? decodeURIComponent(fromLink[1]) : raw.split('/').filter(Boolean).pop();
    if (!extracted) {
      showToast('Enter a meeting link or room code first.');
      return;
    }
    const normalizedCode = extracted.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24);
    if (!normalizedCode) {
      showToast('Enter a valid meeting link or room code.');
      return;
    }
    localStorage.setItem('gather-name', name);
    setDisplayName(name);
    enterRoom(normalizedCode);
  };

  const leaveRoom = () => {
    roomRef.current?.disconnect();
    setConnectionStatus('idle');
    setConnectionError('');
    setRemoteParticipants([]);
    setScreenTrackInfo(null);
    setMuted(true);
    updateRoomUrl('');
    setView('home');
  };

  const copyInviteLink = async () => {
    const invite = new URL(window.location.href);
    invite.searchParams.set('room', roomCode);
    try {
      await navigator.clipboard.writeText(invite.toString());
      showToast('Invite link copied.');
    } catch {
      showToast(invite.toString());
    }
  };

  const toggleMic = async () => {
    const room = roomRef.current;
    if (!room || connectionStatus !== 'connected') {
      showToast('Connecting to the meeting…');
      return;
    }
    const nextMuted = !muted;
    try {
      await room.localParticipant.setMicrophoneEnabled(!nextMuted);
      setMuted(nextMuted);
    } catch {
      showToast('Microphone access was blocked. Check your browser permissions.');
    }
  };

  const toggleSharing = async () => {
    const room = roomRef.current;
    if (!room || connectionStatus !== 'connected') {
      showToast('Connecting to the meeting…');
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      showToast('Screen sharing needs a supported desktop browser.');
      return;
    }
    try {
      await room.localParticipant.setScreenShareEnabled(!room.localParticipant.isScreenShareEnabled, { audio: false });
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') showToast('Could not start screen sharing. Try again.');
    }
  };

  const shellClass = `app-shell${view === 'room' ? ' in-room' : ''}`;

  return (
    <div className={shellClass}>
      <SiteHeader theme={theme} onThemeToggle={toggleTheme} />
      <main>
        <div className={`view${view === 'home' ? ' active' : ''}`}>
          <HomeScreen onStart={startMeeting} onJoin={() => setView('join')} />
        </div>
        <div className={`view${view === 'join' ? ' active' : ''}`}>
          <JoinScreen
            roomInput={roomInput}
            guestName={guestName}
            onRoomInputChange={(event) => setRoomInput(event.target.value)}
            onGuestNameChange={(event) => setGuestName(event.target.value)}
            onSubmit={submitJoin}
            onBack={() => setView('home')}
          />
        </div>
        <div className={`view${view === 'room' ? ' active' : ''}`}>
          <MeetingRoom
            theme={theme}
            onThemeToggle={toggleTheme}
            onCopyInviteLink={copyInviteLink}
            onLeave={leaveRoom}
            elapsed={elapsed}
            screenContentRef={screenContentRef}
            audioContainerRef={audioContainerRef}
            screenTrackInfo={screenTrackInfo}
            remoteParticipants={remoteParticipants}
            displayName={displayName}
            muted={muted}
            onToggleMic={toggleMic}
            onToggleSharing={toggleSharing}
            connectionStatus={connectionStatus}
            connectionError={connectionError}
          />
        </div>
      </main>
      <Toast message={toast} />
      <NameModal
        open={nameModalOpen}
        name={hostName}
        onNameChange={(event) => setHostName(event.target.value)}
        onSubmit={submitHostName}
        onClose={() => setNameModalOpen(false)}
      />
    </div>
  );
}
