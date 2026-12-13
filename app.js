(() => {
  const $ = (selector) => document.querySelector(selector);
  const views = [$('#home-view'), $('#join-view'), $('#room-view')];
  const nameModal = $('#name-modal');
  const toast = $('#toast');
  const themeToggles = document.querySelectorAll('.theme-toggle');
  let displayName = localStorage.getItem('gather-name') || '';
  let roomCode = new URLSearchParams(location.search).get('room') || '';
  let micStream = null;
  let shareStream = null;
  let muted = false;
  let roomStartedAt = 0;
  let timerId = null;
  let toastTimer = null;

  const savedTheme = localStorage.getItem('gather-theme');
  const initialTheme = savedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = initialTheme;
  const updateThemeToggle = () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    themeToggles.forEach((button) => {
      button.setAttribute('aria-label', `Switch to ${nextTheme} mode`);
      button.title = `Switch to ${nextTheme} mode`;
    });
  };
  const setTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('gather-theme', theme);
    updateThemeToggle();
  };
  updateThemeToggle();
  themeToggles.forEach((button) => {
    button.addEventListener('click', () => {
      const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!document.startViewTransition || reduceMotion) {
        setTheme(nextTheme);
        return;
      }

      const rect = button.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const transition = document.startViewTransition(() => setTheme(nextTheme));
      transition.ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    });
  });

  const code = () => Math.random().toString(36).slice(2, 6) + '-' + Math.random().toString(36).slice(2, 6);
  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  };
  const showView = (view) => {
    views.forEach((item) => item.classList.toggle('active', item === view));
    window.scrollTo(0, 0);
  };
  const setRoomUrl = (room) => {
    const url = new URL(location.href);
    url.searchParams.set('room', room);
    history.replaceState({}, '', url);
  };
  const clearRoomUrl = () => {
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState({}, '', url);
  };
  const enterRoom = (room) => {
    roomCode = room || code();
    setRoomUrl(roomCode);
    $('#room-name').textContent = 'Meeting room';
    $('#self-name').textContent = displayName || 'You';
    $('#self-initial').textContent = (displayName || 'Y').trim().charAt(0).toUpperCase();
    $('#waiting-copy').textContent = 'Share the invite link to let others join.';
    document.querySelector('.app-shell').classList.add('in-room');
    showView($('#room-view'));
    roomStartedAt = Date.now();
    clearInterval(timerId);
    timerId = setInterval(() => {
      const total = Math.floor((Date.now() - roomStartedAt) / 1000);
      $('#room-time').textContent = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    }, 1000);
  };
  const leaveRoom = () => {
    clearInterval(timerId);
    if (micStream) micStream.getTracks().forEach((track) => track.stop());
    micStream = null;
    stopSharing(false);
    muted = false;
    $('#muted-indicator').classList.add('hidden');
    $('#mic-label').textContent = 'Mute';
    $('#mic-toggle').setAttribute('aria-label', 'Turn microphone off');
    clearRoomUrl();
    document.querySelector('.app-shell').classList.remove('in-room');
    showView($('#home-view'));
  };

  $('#start-meeting').addEventListener('click', () => {
    if (!displayName) {
      nameModal.classList.remove('hidden');
      $('#host-name').focus();
    } else enterRoom(code());
  });
  $('#close-modal').addEventListener('click', () => nameModal.classList.add('hidden'));
  nameModal.addEventListener('click', (event) => { if (event.target === nameModal) nameModal.classList.add('hidden'); });
  $('#start-form').addEventListener('submit', (event) => {
    event.preventDefault();
    displayName = $('#host-name').value.trim();
    if (!displayName) return;
    localStorage.setItem('gather-name', displayName);
    nameModal.classList.add('hidden');
    enterRoom(code());
  });
  $('#open-join').addEventListener('click', () => showView($('#join-view')));
  $('[data-back]').addEventListener('click', () => showView($('#home-view')));
  $('[data-home]').addEventListener('click', leaveRoom);
  $('#join-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const raw = $('#room-code').value.trim();
    const name = $('#guest-name').value.trim();
    if (!name) return;
    const fromLink = raw.match(/[?&]room=([^&]+)/);
    const extracted = fromLink ? decodeURIComponent(fromLink[1]) : raw.split('/').filter(Boolean).pop();
    if (!extracted) { showToast('Enter a meeting link or room code first.'); return; }
    displayName = name;
    localStorage.setItem('gather-name', displayName);
    enterRoom(extracted.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24));
  });
  $('#copy-link').addEventListener('click', async () => {
    const invite = new URL(location.href);
    invite.searchParams.set('room', roomCode);
    try {
      await navigator.clipboard.writeText(invite.toString());
      showToast('Invite link copied.');
    } catch {
      showToast(invite.toString());
    }
  });
  $('#leave-button').addEventListener('click', leaveRoom);
  $('#mic-toggle').addEventListener('click', async () => {
    if (!micStream) {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        muted = false;
        showToast('Microphone connected on this device.');
      } catch {
        showToast('Microphone access was blocked. Check your browser permissions.');
        return;
      }
    } else muted = !muted;
    micStream.getAudioTracks().forEach((track) => { track.enabled = !muted; });
    $('#mic-label').textContent = muted ? 'Unmute' : 'Mute';
    $('#mic-toggle').setAttribute('aria-label', muted ? 'Turn microphone on' : 'Turn microphone off');
    $('#muted-indicator').classList.toggle('hidden', !muted);
  });
  const stopSharing = (notify = true) => {
    if (shareStream) shareStream.getTracks().forEach((track) => track.stop());
    shareStream = null;
    $('#share-video').srcObject = null;
    $('#share-stage').classList.add('hidden');
    $('#empty-stage').classList.remove('hidden');
    $('#share-label').textContent = 'Share screen';
    $('#share-toggle').setAttribute('aria-label', 'Share screen');
    if (notify) showToast('Screen sharing stopped.');
  };
  $('#share-toggle').addEventListener('click', async () => {
    if (shareStream) { stopSharing(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      showToast('Screen sharing needs a supported desktop browser.');
      return;
    }
    try {
      shareStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      $('#share-video').srcObject = shareStream;
      $('#share-stage').classList.remove('hidden');
      $('#empty-stage').classList.add('hidden');
      $('#share-label').textContent = 'Stop sharing';
      $('#share-toggle').setAttribute('aria-label', 'Stop sharing screen');
      shareStream.getVideoTracks()[0].addEventListener('ended', () => stopSharing(false), { once: true });
    } catch (error) {
      if (error.name !== 'NotAllowedError') showToast('Could not start screen sharing. Try again.');
    }
  });

  if (roomCode) {
    displayName = displayName || '';
    $('#join-view').classList.add('active');
    $('#home-view').classList.remove('active');
    $('#room-view').classList.remove('active');
    $('#room-code').value = roomCode;
    $('#guest-name').value = displayName;
  }
})();
