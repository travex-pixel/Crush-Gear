// Spotify owns the controls inside its player. Only a local file or a bundled
// recording can use the game's autoplay, gesture retry and menu lifecycle.
function savedSong(action: 'load' | 'store' | 'remove', song?: File) {
  return new Promise<File | undefined>((resolve, reject) => {
    const request = indexedDB.open('crush-gear-opening', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('music');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('music', action === 'load' ? 'readonly' : 'readwrite');
      const music = tx.objectStore('music');
      const read = action === 'load' ? music.get('opening') : undefined;
      tx.oncomplete = () => resolve(read?.result);
      tx.onabort = () => reject(tx.error);
      try {
        if (action === 'store') music.put(song, 'opening');
        if (action === 'remove') music.delete('opening');
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export function installOpening(muted: boolean, restore: boolean) {
  const audio = document.querySelector<HTMLAudioElement>('#openingTrack')!;
  const bundled = audio.getAttribute('src');
  const key = document.querySelector<HTMLButtonElement>('#musicKey')!;
  const panel = document.getElementById('musicPanel')!;
  const player = document.getElementById('musicPlayer')!;
  const status = document.getElementById('musicStatus')!;
  const input = document.querySelector<HTMLInputElement>('#musicInput')!;
  const choose = document.querySelector<HTMLButtonElement>('#musicChoose')!;
  const stop = document.querySelector<HTMLButtonElement>('#musicStop')!;
  const remove = document.querySelector<HTMLButtonElement>('#musicRemove')!;
  const track = panel.querySelector('a')!.pathname;
  let localURL = '';
  let temporary = false;
  let active = false;
  let retry = true;
  let revision = 0;
  audio.volume = 0.46;

  function refresh() {
    const online = active && !audio.hasAttribute('src') && !muted && !document.hidden;
    if (!online) player.replaceChildren();
    else if (!panel.hidden && !player.firstChild) {
      const frame = document.createElement('iframe');
      frame.title = 'Opening track on Spotify';
      frame.src = 'https://open.spotify.com/embed' + track;
      frame.height = '80';
      frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
      player.append(frame);
    }
    stop.hidden = !player.firstChild;
    audio.hidden = muted || !audio.hasAttribute('src');
    remove.hidden = !localURL;
    if (muted) status.textContent = 'Turn sound on in Settings to hear the opening.';
    else if (!audio.hasAttribute('src'))
      status.textContent =
        'Press play for home and lobby music. Choose an audio file to loop it on this device.';
    else if (audio.error) status.textContent = 'This browser could not play the file. Try an MP3.';
    else if (temporary)
      status.textContent = 'Storage unavailable. The song will play for this session only.';
    else if (retry && audio.paused) status.textContent = 'Tap to start menu music.';
    else status.textContent = localURL ? 'Menu music • Saved on this device' : 'Crush Gear Turbo · English opening';
  }
  function close() {
    panel.hidden = true;
    key.setAttribute('aria-expanded', 'false');
    // Minimise on navigation. Recreating an iframe loses its playhead.
  }
  stop.onclick = () => {
    player.replaceChildren();
    close();
    key.focus();
  };
  function canPlay() {
    return active && !muted && !document.hidden && audio.hasAttribute('src');
  }
  function unlock() {
    if (!retry || !canPlay() || !audio.paused || audio.error) return;
    // Retry a blocked autoplay from the actual input event, including touchend.
    void audio.play().catch(() => {
      if (!panel.hidden) refresh();
    });
  }
  function sync() {
    if (!canPlay()) {
      if (!audio.paused) retry = true;
      audio.pause();
    } else unlock();
    refresh();
  }
  function select(file?: File) {
    audio.pause();
    if (localURL) URL.revokeObjectURL(localURL);
    temporary = false;
    localURL = file ? URL.createObjectURL(file) : '';
    if (localURL || bundled) audio.src = localURL || bundled!;
    else audio.removeAttribute('src');
    retry = true;
    sync();
  }
  audio.onplaying = () => {
    retry = false;
    key.classList.add('playing');
    refresh();
  };
  audio.onpause = () => key.classList.remove('playing');
  audio.onerror = refresh;
  key.onclick = () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    key.setAttribute('aria-expanded', 'true');
    refresh();
  };
  function dismissOutside(e: Event) {
    const target = e.target as Node;
    if (!panel.hidden && !panel.contains(target) && !key.contains(target)) close();
  }
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
  document.addEventListener('keydown', (e) => {
    if (!panel.hidden && e.key === 'Escape') {
      e.preventDefault();
      close();
      key.focus();
    }
  });
  choose.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    ++revision;
    // Test decodability before replacing a working song.
    const probe = new Audio();
    const url = URL.createObjectURL(file);
    choose.disabled = remove.disabled = true;
    try {
      const valid = await new Promise<boolean>((resolve) => {
        probe.onloadedmetadata = () => resolve(true);
        probe.onerror = () => resolve(false);
        probe.src = url;
      });
      if (!valid) {
        status.textContent = 'Could not read that audio file. Try an MP3.';
        return;
      }
      select(file);
      await savedSong('store', file);
    } catch {
      temporary = true;
      refresh();
    } finally {
      URL.revokeObjectURL(url);
      choose.disabled = remove.disabled = false;
    }
  };
  remove.onclick = async () => {
    ++revision;
    try {
      await savedSong('remove');
      select();
    } catch {
      status.textContent = 'Could not remove the saved song. Check browser storage.';
    }
  };
  audio.onended = () => {
    retry = false;
  };
  if (restore) {
    void savedSong('load')
      .then((file) => {
        if (file && !revision) select(file);
      })
      .catch(() => {});
  }
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {
    close();
    player.replaceChildren();
    if (!audio.paused) retry = true;
    audio.pause();
  });
  window.addEventListener('pageshow', sync);
  return {
    unlock,
    mute(value: boolean) {
      muted = value;
      sync();
    },
    menu(value: boolean) {
      if (value === active) return;
      active = value;
      close();
      retry = true;
      if (!active && audio.currentTime) audio.currentTime = 0;
      sync();
    },
  };
}
