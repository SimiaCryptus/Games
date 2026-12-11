/* ============================================================
   js/multiplayer.js
   Shared zero-dependency multiplayer client SDK & Shadow DOM
   lobby popover for Cognotik Games (window.CognotikMultiplayer).

   - Zero network requests in single-player (only connects when
     ?room=<id> is in the URL or the user opens the Multiplayer UI).
   - Same-origin /api/mp/* & /ws/mp/* (strict CSP safe).
   ============================================================ */

(() => {
  'use strict';

  if (window.CognotikMultiplayer) return;

  let gameDesc = null;
  let authUser = null; // { uid, name, admin } | null
  let ws = null;
  let roomId = null;
  let roomMeta = null;
  let players = [];
  let activeSeat = 0;
  let lastSeq = 0;
  let welcomeSeq = 0;
  let replayPending = false;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let manualClose = false;
  let apiBase = ''; // same-origin by default

  // Shadow DOM UI state
  let hostEl = null;
  let shadow = null;
  let panelOpen = false;
  let statusMsg = '';

  const GUEST_ID_KEY = 'cognotik:mp-guest-id';
  const GUEST_NAME_KEY = 'cognotik:mp-guest-name';

  function getOrCreateGuestToken() {
    try {
      let tok = localStorage.getItem(GUEST_ID_KEY);
      if (tok && tok.length >= 8) return tok;
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      tok = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(GUEST_ID_KEY, tok);
      return tok;
    } catch {
      return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    }
  }

  function getGuestName() {
    try {
      return (localStorage.getItem(GUEST_NAME_KEY) || '').trim() || 'Guest';
    } catch {
      return 'Guest';
    }
  }

  function getRoomParam() {
    try {
      return new URLSearchParams(window.location.search).get('room') || null;
    } catch {
      return null;
    }
  }

  function setRoomParam(id) {
    try {
      const url = new URL(window.location.href);
      if (id) url.searchParams.set('room', id);
      else url.searchParams.delete('room');
      window.history.replaceState(null, '', url.toString());
    } catch {
      /* ignore */
    }
  }

  function getShareUrl() {
    try {
      const url = new URL(window.location.href);
      if (roomId) url.searchParams.set('room', roomId);
      return url.toString();
    } catch {
      return window.location.href;
    }
  }

  function wsOrigin() {
    if (apiBase) {
      return apiBase.replace(/^http/, 'ws');
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}`;
  }

  async function fetchAuth() {
    try {
      const res = await fetch(`${apiBase}/api/mp/auth/me`, { credentials: 'include' });
      if (res.ok) {
        authUser = await res.json();
        return authUser;
      }
    } catch {
      /* offline or server unavailable */
    }
    authUser = null;
    return null;
  }

  function login(provider = 'google', extraQuery = '') {
    const returnTo = encodeURIComponent(window.location.href);
    const extra = extraQuery ? `&${extraQuery.replace(/^&/, '')}` : '';
    window.location.href = `${apiBase}/api/mp/auth/login/${encodeURIComponent(provider)}?returnTo=${returnTo}${extra}`;
  }

  async function logout() {
    leaveRoom();
    try {
      await fetch(`${apiBase}/api/mp/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      /* ignore */
    }
    authUser = null;
    renderUi();
  }

  async function hostRoom({ modeId } = {}) {
    if (!gameDesc) throw new Error('No game registered with CognotikMultiplayer');
    const user = await fetchAuth();
    if (!user) {
      statusMsg = 'Sign in first to host a room.';
      openPanel();
      return null;
    }

    const modeObj = (gameDesc.modes || []).find((m) => m.id === modeId) ||
      (gameDesc.modes || [])[0] || {
        id: 'default',
        maxPlayers: 2,
        turnMode: false,
      };

    const settings =
      typeof gameDesc.getSettings === 'function' ? gameDesc.getSettings(modeObj.id) : {};

    statusMsg = 'Creating room…';
    renderUi();

    const res = await fetch(`${apiBase}/api/mp/rooms`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId: gameDesc.gameId,
        mode: modeObj.id,
        settings,
        maxPlayers: modeObj.maxPlayers ?? 2,
        turnMode: Boolean(modeObj.turnMode),
      }),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      statusMsg = `Could not create room (${res.status}${txt ? ': ' + txt : ''}).`;
      renderUi();
      return null;
    }

    const data = await res.json();
    roomId = data.roomId;
    setRoomParam(roomId);
    statusMsg = '';
    await connectSocket(roomId, 0);
    renderUi();
    return { roomId, shareUrl: getShareUrl() };
  }

  async function joinRoom(id) {
    if (!id) return false;
    roomId = id;
    // Login is only required to host; guests join immediately with the room link.
    await fetchAuth();
    statusMsg = 'Connecting…';
    renderUi();
    await connectSocket(id, 0);
    return true;
  }

  function clearReconnect() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  async function connectSocket(id, since) {
    clearReconnect();
    if (ws) {
      manualClose = true;
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      ws = null;
    }

    manualClose = false;
    let qs = `since=${encodeURIComponent(since)}`;
    if (!authUser) {
      qs += `&guest=${encodeURIComponent(getOrCreateGuestToken())}&name=${encodeURIComponent(getGuestName())}`;
    }
    const url = `${wsOrigin()}/ws/mp/rooms/${encodeURIComponent(id)}?${qs}`;
    const sock = new WebSocket(url);
    ws = sock;

    sock.onopen = () => {
      reconnectAttempts = 0;
      statusMsg = '';
      renderUi();
    };

    sock.onmessage = (msgEv) => {
      let ev;
      try {
        ev = JSON.parse(msgEv.data);
      } catch {
        return;
      }

      if (ev.type === 'sys:welcome') {
        const p = ev.payload || {};
        roomMeta = p;
        players = Array.isArray(p.players) ? p.players : [];
        activeSeat = p.activeSeat ?? 0;
        welcomeSeq = Number(p.seq || 0);
        replayPending = welcomeSeq > since;

        if (since === 0 && gameDesc && typeof gameDesc.applyRoomConfig === 'function') {
          gameDesc.applyRoomConfig({
            roomId: p.roomId,
            gameId: p.gameId,
            mode: p.mode,
            hostId: p.hostId,
            settings: p.settings || {},
            seed: p.seed,
            turnMode: Boolean(p.turnMode),
            activeSeat,
            myUid: p.localUid,
            players,
          });
        }
        if (!replayPending && gameDesc && typeof gameDesc.onReplayEnd === 'function') {
          gameDesc.onReplayEnd();
        }
        renderUi();
        return;
      }

      if (ev.type === 'sys:presence') {
        const p = ev.payload || {};
        players = Array.isArray(p.players) ? p.players : players;
        if (typeof p.activeSeat === 'number') activeSeat = p.activeSeat;
        if (gameDesc && typeof gameDesc.onPresence === 'function') {
          gameDesc.onPresence({ players, activeSeat });
        }
        renderUi();
        return;
      }

      if (ev.type === 'sys:room_closed') {
        manualClose = true;
        statusMsg = `Room closed (${ev.payload?.reason || 'ended'}).`;
        if (gameDesc && typeof gameDesc.onRoomClosed === 'function') {
          gameDesc.onRoomClosed(ev.payload || {});
        }
        renderUi();
        return;
      }

      if (ev.type === 'sys:error') {
        const code = ev.payload?.code || 'error';
        if (code === 'lagged_reconnect_required') {
          requestReconnect();
          return;
        }
        if (code === 'room_full' || code === 'room_closed' || code === 'banned') {
          manualClose = true;
          statusMsg = `Disconnected: ${code.replace(/_/g, ' ')}`;
          renderUi();
        }
        if (gameDesc && typeof gameDesc.onError === 'function') {
          gameDesc.onError(ev.payload || { code });
        }
        return;
      }

      if (ev.type === 'sys:pong') return;

      if (typeof ev.seq === 'number') {
        const isReplayed = replayPending && ev.seq <= welcomeSeq;
        lastSeq = Math.max(lastSeq, ev.seq);
        ev.replayed = isReplayed;
        if (gameDesc && typeof gameDesc.onEvent === 'function') {
          gameDesc.onEvent(ev);
        }
        if (replayPending && ev.seq >= welcomeSeq) {
          replayPending = false;
          if (gameDesc && typeof gameDesc.onReplayEnd === 'function') {
            gameDesc.onReplayEnd();
          }
        }
      }
    };

    sock.onclose = () => {
      if (ws === sock) ws = null;
      if (manualClose || !roomId) {
        renderUi();
        return;
      }
      if (gameDesc && typeof gameDesc.onDisconnect === 'function') {
        gameDesc.onDisconnect();
      }
      const delay = Math.min(10000, 1000 * Math.pow(2, reconnectAttempts++));
      statusMsg = `Reconnecting in ${Math.round(delay / 1000)}s…`;
      renderUi();
      reconnectTimer = setTimeout(() => {
        if (roomId && !manualClose) {
          connectSocket(roomId, lastSeq);
        }
      }, delay);
    };
  }

  function send(type, payload = {}, opts = {}) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    const msg = { type, payload };
    if (opts.targetId) msg.targetId = opts.targetId;
    if (opts.claimKey) msg.claimKey = opts.claimKey;
    if (opts.endTurn) msg.endTurn = true;
    ws.send(JSON.stringify(msg));
    return true;
  }

  function requestReconnect() {
    if (!roomId) return;
    lastSeq = 0;
    connectSocket(roomId, 0);
  }

  function leaveRoom() {
    manualClose = true;
    clearReconnect();
    if (ws) {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      ws = null;
    }
    const hadRoom = Boolean(roomId);
    roomId = null;
    roomMeta = null;
    players = [];
    lastSeq = 0;
    welcomeSeq = 0;
    replayPending = false;
    statusMsg = '';
    setRoomParam(null);
    if (hadRoom && gameDesc && typeof gameDesc.onLeave === 'function') {
      gameDesc.onLeave();
    }
    renderUi();
  }

  // ---- Shadow DOM Popover UI ----------------------------------------------------------
  function ensureUi() {
    if (hostEl) return;
    hostEl = document.createElement('div');
    hostEl.id = 'cognotik-mp-host';
    hostEl.style.cssText =
      'position:fixed;bottom:14px;left:14px;z-index:2147482900;font-family:system-ui,-apple-system,sans-serif;';
    shadow = hostEl.attachShadow({ mode: 'open' });
    document.body.appendChild(hostEl);
    renderUi();
  }

  function openPanel() {
    ensureUi();
    panelOpen = true;
    fetchAuth().then(() => renderUi());
    renderUi();
  }

  function closePanel() {
    panelOpen = false;
    renderUi();
  }

  function esc(s) {
    return String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  }

  // ---- Zero-Dependency ISO/IEC 18004 QR Code SVG Generator (Versions 1–9, ECC-L, Byte Mode) ----
  const QR_VERSIONS = [
    null,
    { size: 21, dataCw: 19, ecPerBlock: 7, blocks: 1, align: [] },
    { size: 25, dataCw: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
    { size: 29, dataCw: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
    { size: 33, dataCw: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
    { size: 37, dataCw: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
    { size: 41, dataCw: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
    { size: 45, dataCw: 156, ecPerBlock: 20, blocks: 2, align: [6, 22, 38], verBits: 0x07c94 },
    { size: 49, dataCw: 194, ecPerBlock: 24, blocks: 2, align: [6, 24, 42], verBits: 0x085bc },
    { size: 53, dataCw: 232, ecPerBlock: 30, blocks: 2, align: [6, 26, 46], verBits: 0x09a99 },
  ];

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsCompute(data, ecLen) {
    let gen = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(gen.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], factor);
      }
      gen = next;
    }
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return rem;
  }

  function qrFormatBits(mask) {
    const data = (1 << 3) | mask; // ECC-L = 01
    let rem = data << 10;
    for (let i = 4; i >= 0; i--) {
      if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function buildQrMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 0;
    for (let v = 1; v < QR_VERSIONS.length; v++) {
      if (bytes.length + 2 <= QR_VERSIONS[v].dataCw) {
        ver = v;
        break;
      }
    }
    if (!ver) return null;
    const spec = QR_VERSIONS[ver];
    const size = spec.size;

    // 1. Encode byte-mode bit stream
    const bits = [];
    const pushBits = (val, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const totalDataBits = spec.dataCw * 8;
    const term = Math.min(4, totalDataBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const dataCws = new Uint8Array(spec.dataCw);
    let bi = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      dataCws[bi++] = v;
    }
    for (let padIdx = 0; bi < spec.dataCw; padIdx++) {
      dataCws[bi++] = padIdx % 2 === 0 ? 0xec : 0x11;
    }

    // 2. Split into blocks, compute Reed-Solomon EC, and interleave
    const blockDataLen = spec.dataCw / spec.blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const slice = dataCws.subarray(b * blockDataLen, (b + 1) * blockDataLen);
      dataBlocks.push(slice);
      ecBlocks.push(rsCompute(slice, spec.ecPerBlock));
    }
    const allCws = [];
    for (let i = 0; i < blockDataLen; i++) {
      for (let b = 0; b < spec.blocks; b++) allCws.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) allCws.push(ecBlocks[b][i]);
    }

    // 3. Place function patterns
    const grid = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const setFn = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      grid[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr;
          const c = tc + dc;
          if (r < 0 || c < 0 || r >= size || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const core = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFn(r, c, inOuter && (border || core));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      setFn(6, i, i % 2 === 0);
      setFn(i, 6, i % 2 === 0);
    }

    for (const r of spec.align) {
      for (const c of spec.align) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFn(r + dr, c + dc, dist !== 1);
          }
        }
      }
    }

    // Reserve format info cells & dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFn(8, i, false);
        setFn(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFn(8, size - 1 - i, false);
      setFn(size - 1 - i, 8, false);
    }
    setFn(size - 8, 8, true);

    // Version info for V7+
    if (spec.verBits) {
      for (let i = 0; i < 18; i++) {
        const bit = (spec.verBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFn(a, b, bit === 1);
        setFn(b, a, bit === 1);
      }
    }

    // 4. Zigzag data placement
    let cwIdx = 0;
    let bitIdx = 7;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (isFunc[r][c]) continue;
          let bit = 0;
          if (cwIdx < allCws.length) {
            bit = (allCws[cwIdx] >> bitIdx) & 1;
            if (--bitIdx < 0) {
              bitIdx = 7;
              cwIdx++;
            }
          }
          grid[r][c] = bit;
        }
      }
      upward = !upward;
    }

    // 5. Pick lowest-penalty mask (0..7)
    const maskCond = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
    ];

    let bestGrid = null;
    let bestScore = Infinity;

    for (let m = 0; m < 8; m++) {
      const g = grid.map((row) => row.slice());
      const cond = maskCond[m];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && cond(r, c)) g[r][c] ^= 1;
        }
      }
      const fb = qrFormatBits(m);
      const setFmt = (r, c, bitPos) => {
        g[r][c] = (fb >> bitPos) & 1;
      };
      for (let i = 0; i <= 5; i++) setFmt(i, 8, i);
      setFmt(7, 8, 6);
      setFmt(8, 8, 7);
      setFmt(8, 7, 8);
      for (let i = 9; i < 15; i++) setFmt(8, 14 - i, i);
      for (let i = 0; i < 8; i++) setFmt(8, size - 1 - i, i);
      for (let i = 8; i < 15; i++) setFmt(size - 15 + i, 8, i);

      // Simple balance + run-length penalty
      let score = 0;
      let dark = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 0; c < size; c++) {
          if (g[r][c]) dark++;
          if (c > 0 && g[r][c] === g[r][c - 1]) {
            if (++run === 5) score += 3;
            else if (run > 5) score += 1;
          } else {
            run = 1;
          }
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (g[r][c] === g[r - 1][c]) {
            if (++run === 5) score += 3;
            else if (run > 5) score += 1;
          } else {
            run = 1;
          }
        }
      }
      const pct = Math.abs((dark * 100) / (size * size) - 50);
      score += Math.floor(pct / 5) * 10;
      if (score < bestScore) {
        bestScore = score;
        bestGrid = g;
      }
    }
    return bestGrid;
  }

  function renderQrSvg(text, pxSize = 152) {
    const matrix = buildQrMatrix(text);
    if (!matrix) return '';
    const n = matrix.length;
    const quiet = 3;
    const total = n + quiet * 2;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          d += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pxSize}" height="${pxSize}" shape-rendering="crispEdges" role="img" aria-label="Room invite QR code"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${d}" fill="#000000"/></svg>`;
  }

  function renderUi() {
    if (!shadow || !gameDesc) return;
    const connected = Boolean(ws && ws.readyState === WebSocket.OPEN);
    const pillLabel = roomId
      ? connected
        ? `Online (${players.filter((p) => p.connected).length}/${roomMeta?.maxPlayers || 2})`
        : 'Reconnecting…'
      : 'Multiplayer';

    const modes = gameDesc.modes || [{ id: 'default', label: 'Multiplayer' }];

    let bodyHtml = '';
    if (roomId) {
      const localUid = roomMeta?.localUid || authUser?.uid || null;
      const roster = players
        .map(
          (p) =>
            `<li class="${p.connected ? 'on' : 'off'}"><span class="dot"></span>${esc(p.name)}${p.uid === localUid ? ' (you)' : ''}</li>`
        )
        .join('');
      const shareUrl = getShareUrl();
      const qrSvg = renderQrSvg(shareUrl, 148);
      bodyHtml = `
        <div class="row between">
          <span>Room <code>${esc(roomId)}</code></span>
          <span class="tag ${connected ? 'ok' : 'warn'}">${connected ? 'Connected' : 'Offline'}</span>
        </div>
        ${
          qrSvg
            ? `<div class="qr-wrap">${qrSvg}<div class="qr-cap">Scan to join (no login needed)</div></div>`
            : ''
        }
        <div class="row">
          <button class="btn primary" data-action="copy">Copy Invite Link</button>
          <button class="btn danger" data-action="leave">Leave</button>
        </div>
        <ul class="roster">${roster || '<li class="muted">Waiting for players…</li>'}</ul>
      `;
    } else if (!authUser) {
      const isLocal =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      bodyHtml = `
        <p class="muted">Sign in to host a room. Joining via an invite link requires no account.</p>
        <div class="col">
          <button class="btn primary" data-action="login-google">Sign in with Google</button>
          <button class="btn" data-action="login-github">Sign in with GitHub</button>
          ${isLocal ? '<button class="btn" data-action="login-dev">Dev Sign-In (Local)</button>' : ''}
        </div>
      `;
    } else {
      const modeOpts = modes
        .map((m) => `<option value="${esc(m.id)}">${esc(m.label || m.id)}</option>`)
        .join('');
      bodyHtml = `
        <div class="row between">
          <span class="muted">Signed in as <strong>${esc(authUser.name)}</strong></span>
          <button class="link" data-action="logout">Sign out</button>
        </div>
        <label class="field">
          <span>Mode</span>
          <select id="mp-mode">${modeOpts}</select>
        </label>
        <button class="btn primary" data-action="host">Host Room</button>
      `;
    }

    shadow.innerHTML = `
      <style>
        :host { all: initial; font-family: system-ui, -apple-system, sans-serif; color: #eef2ff; }
        .pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 12px; border-radius: 999px;
          background: rgba(18, 22, 34, 0.92); color: #eef2ff;
          border: 1px solid rgba(124, 92, 255, 0.5);
          font-size: 13px; font-weight: 600; cursor: pointer;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
          backdrop-filter: blur(8px);
        }
        .pill:hover { border-color: #9b82ff; }
        .pill .dot { width: 8px; height: 8px; border-radius: 50%; background: ${roomId ? (connected ? '#3fb950' : '#d29922') : '#7c5cff'}; }
        .panel {
          margin-bottom: 8px; width: 290px; max-width: calc(100vw - 28px);
          background: rgba(16, 20, 31, 0.97); color: #eef2ff;
          border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 12px;
          padding: 14px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(12px);
        }
        .hdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
        .hdr h3 { margin: 0; font-size: 14px; font-weight: 700; }
        .close { background: none; border: none; color: #9aa4bf; font-size: 18px; cursor: pointer; padding: 0 4px; }
        .muted { font-size: 12px; color: #9aa4bf; margin: 0 0 10px; line-height: 1.4; }
        .status { font-size: 12px; color: #f2cc60; margin: 8px 0 0; }
        .col { display: flex; flex-direction: column; gap: 8px; }
        .row { display: flex; gap: 8px; align-items: center; margin-bottom: 10px; }
        .between { justify-content: space-between; }
        .field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; font-size: 12px; color: #9aa4bf; }
        select {
          background: #1c2235; color: #eef2ff; border: 1px solid rgba(255,255,255,0.16);
          border-radius: 6px; padding: 7px 8px; font-size: 13px;
        }
        .btn {
          width: 100%; padding: 8px 10px; border-radius: 7px;
          border: 1px solid rgba(255, 255, 255, 0.18); background: #22293e; color: #eef2ff;
          font-size: 13px; font-weight: 600; cursor: pointer;
        }
        .btn:hover { background: #2b344f; }
        .btn.primary { background: #7c5cff; border-color: #7c5cff; color: #fff; }
        .btn.primary:hover { background: #6b4ae8; }
        .btn.danger { background: transparent; border-color: #e55353; color: #ff8080; width: auto; }
        .link { background: none; border: none; color: #9aa4bf; text-decoration: underline; cursor: pointer; font-size: 12px; }
        .tag { font-size: 11px; padding: 2px 7px; border-radius: 999px; font-weight: 600; }
        .tag.ok { background: rgba(63, 185, 80, 0.18); color: #3fb950; }
        .tag.warn { background: rgba(210, 153, 34, 0.2); color: #d29922; }
        code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; background: rgba(255,255,255,0.08); padding: 2px 5px; border-radius: 4px; }
        .roster { list-style: none; padding: 0; margin: 6px 0 0; display: flex; flex-direction: column; gap: 5px; font-size: 13px; }
        .roster li { display: flex; align-items: center; gap: 7px; }
        .roster li .dot { width: 7px; height: 7px; border-radius: 50%; background: #3fb950; }
        .roster li.off { opacity: 0.55; }
        .roster li.off .dot { background: #8b95a8; }
        .qr-wrap { display: flex; flex-direction: column; align-items: center; margin: 8px 0 10px; }
        .qr-wrap svg { border-radius: 8px; display: block; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3); }
        .qr-cap { font-size: 11px; color: #9aa4bf; margin-top: 5px; }
      </style>
      ${
        panelOpen
          ? `<div class="panel">
              <div class="hdr">
                <h3>Multiplayer</h3>
                <button class="close" data-action="close" aria-label="Close">&times;</button>
              </div>
              ${bodyHtml}
              ${statusMsg ? `<div class="status">${esc(statusMsg)}</div>` : ''}
            </div>`
          : ''
      }
      <button class="pill" data-action="toggle">
        <span class="dot"></span>
        <span>${esc(pillLabel)}</span>
      </button>
    `;

    shadow.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', async () => {
        const act = el.getAttribute('data-action');
        if (act === 'toggle') {
          if (panelOpen) closePanel();
          else openPanel();
        } else if (act === 'close') {
          closePanel();
        } else if (act === 'login-google') {
          login('google');
        } else if (act === 'login-github') {
          login('github');
        } else if (act === 'login-dev') {
          const name = window.prompt('Dev display name:', 'Player') || 'Player';
          login('dev', `name=${encodeURIComponent(name)}`);
        } else if (act === 'logout') {
          await logout();
        } else if (act === 'host') {
          const sel = shadow.getElementById('mp-mode');
          await hostRoom({ modeId: sel ? sel.value : undefined });
        } else if (act === 'copy') {
          const url = getShareUrl();
          try {
            await navigator.clipboard.writeText(url);
            statusMsg = 'Invite link copied!';
          } catch {
            statusMsg = url;
          }
          renderUi();
        } else if (act === 'leave') {
          leaveRoom();
        }
      });
    });
  }

  function registerGame(desc) {
    gameDesc = desc;
    if (document.body) ensureUi();
    else window.addEventListener('DOMContentLoaded', ensureUi, { once: true });

    const initialRoom = getRoomParam();
    if (initialRoom) {
      joinRoom(initialRoom);
    }
  }

  window.CognotikMultiplayer = {
    registerGame,
    getAuth: fetchAuth,
    login,
    logout,
    hostRoom,
    joinRoom,
    send,
    requestReconnect,
    leaveRoom,
    openPanel,
    closePanel,
    getShareUrl,
    renderQrSvg,
    setApiBase: (base) => {
      apiBase = String(base || '').replace(/\/+$/, '');
    },
    getState: () => ({
      roomId,
      myUid: roomMeta?.localUid || authUser?.uid || null,
      players: players.slice(),
      activeSeat,
      connected: Boolean(ws && ws.readyState === WebSocket.OPEN),
      shareUrl: getShareUrl(),
    }),
  };
})();
