/**
 * Chromatic Chess — 2P Turn-Based Online Multiplayer Adapter
 * Connects ChromaticChessApp to window.CognotikMultiplayer (/js/multiplayer.js).
 * Supports Classic, Custom, Exotic, Hexagonal, and Timed/Speed Chess online matches.
 */

export function registerMultiplayer(app) {
  const mp = window.CognotikMultiplayer;
  if (!mp || typeof mp.registerGame !== 'function') return null;

  let roomCtx = null;
  let replaying = false;

  function seatToSide(seat) {
    if (!roomCtx) return 'w';
    const swap =
      roomCtx.settings.hostSide === 'b'
        ? 1
        : roomCtx.settings.hostSide === 'random'
          ? Number(BigInt(roomCtx.seed || 0) & 1n)
          : 0;
    return (seat ^ swap ^ (roomCtx.round & 1)) === 0 ? 'w' : 'b';
  }

  function getAssignedSide() {
    if (!roomCtx) return null;
    const mySeat = roomCtx.players.findIndex((p) => p.uid === roomCtx.myUid);
    return mySeat === 0 || mySeat === 1 ? seatToSide(mySeat) : null;
  }

  function notifyUi() {
    if (!roomCtx) {
      app.onMultiplayerUpdate(null);
      return;
    }
    const mySeat = roomCtx.players.findIndex((p) => p.uid === roomCtx.myUid);
    const assignedSide = getAssignedSide();
    const opponent =
      roomCtx.players.find((p, i) => (i === 0 || i === 1) && p.uid !== roomCtx.myUid) || null;
    app.onMultiplayerUpdate({
      roomId: roomCtx.roomId,
      mode: roomCtx.mode,
      round: roomCtx.round,
      mySeat,
      assignedSide,
      waitingForOpponent: roomCtx.players.length < 2,
      opponentName: opponent?.name || null,
      opponentOffline: Boolean(opponent && !opponent.connected),
      pendingDrawPly: roomCtx.pendingDrawPly,
      drawOfferedByMe: roomCtx.drawOfferedByMe,
      rematchVotedByMe: roomCtx.rematchVotes.has(roomCtx.myUid),
      rematchCount: roomCtx.rematchVotes.size,
      shareUrl: typeof mp.getShareUrl === 'function' ? mp.getShareUrl() : window.location.href,
    });
  }

  async function startRound() {
    if (!roomCtx) return;
    const assignedSide = getAssignedSide();
    const bothSeated = roomCtx.players.length >= 2;
    roomCtx.pendingDrawPly = null;
    roomCtx.drawOfferedByMe = false;

    await app.startOnlineRound({
      variant: roomCtx.settings.variant,
      size: roomCtx.settings.size,
      seed: roomCtx.settings.seed,
      customLayout: roomCtx.settings.customLayout,
      clock: roomCtx.settings.clock,
      localSide: bothSeated ? assignedSide : null,
      assignedSide,
    });
    notifyUi();
  }

  mp.registerGame({
    gameId: 'chromatic-chess',
    modes: [
      { id: 'duel', label: 'Online Match (2P)', minPlayers: 2, maxPlayers: 2, turnMode: true },
      { id: 'hex', label: 'Hexagonal Duel (2P)', minPlayers: 2, maxPlayers: 2, turnMode: true },
      { id: 'blitz', label: 'Blitz 3+2 Duel (2P)', minPlayers: 2, maxPlayers: 2, turnMode: true },
    ],
    getSettings: () => app.getOnlineRoomSettings(),
    applyRoomConfig: async ({ roomId, mode, settings = {}, seed = 42, myUid, players = [] }) => {
      const effective =
        mode === 'hex'
          ? {
              variant: 'hex-glinski',
              size: '',
              seed,
              customLayout: '',
              clock: settings.clock || '',
              hostSide: 'random',
            }
          : mode === 'blitz'
            ? {
                variant: 'classic',
                size: '',
                seed,
                customLayout: '',
                clock: '180+2',
                hostSide: 'random',
              }
            : {
                variant: settings.variant || 'classic',
                size: settings.size || '',
                seed: settings.seed ?? seed,
                customLayout: settings.customLayout || '',
                clock: settings.clock || '',
                hostSide: settings.hostSide || 'w',
              };

      roomCtx = {
        roomId,
        mode,
        settings: effective,
        seed: seed ?? 42,
        round: 0,
        myUid,
        players,
        rematchVotes: new Set(),
        pendingDrawPly: null,
        drawOfferedByMe: false,
      };
      replaying = true;
      await startRound();
    },
    onPresence: ({ players = [] }) => {
      if (!roomCtx) return;
      roomCtx.players = players;
      const assignedSide = getAssignedSide();
      if (roomCtx.players.length >= 2 && assignedSide && !app.onlineLocalSide) {
        app.setOnlineLocalSide(assignedSide);
      }
      notifyUi();
    },
    onEvent: async (ev) => {
      if (!roomCtx) return;
      const p = ev.payload || {};
      if (typeof p.round === 'number' && p.round !== roomCtx.round) return;

      if (ev.type === 'turn:move') {
        if (!ev.replayed && ev.senderId === roomCtx.myUid) return;
        const ok = await app.applyRemoteMove(p.uci);
        if (!ok && !ev.replayed && typeof mp.requestReconnect === 'function') {
          mp.requestReconnect();
        }
      } else if (ev.type === 'match:resign') {
        app.applyOnlineResult(p.side === 'w' ? 'resign_w' : 'resign_b');
        notifyUi();
      } else if (ev.type === 'draw:offer') {
        if (ev.senderId !== roomCtx.myUid) {
          roomCtx.pendingDrawPly = p.ply ?? 0;
        } else {
          roomCtx.drawOfferedByMe = true;
        }
        notifyUi();
      } else if (ev.type === 'draw:respond') {
        roomCtx.pendingDrawPly = null;
        roomCtx.drawOfferedByMe = false;
        if (p.accept) {
          app.applyOnlineResult('draw_agreed');
        }
        notifyUi();
      } else if (ev.type === 'match:rematch') {
        roomCtx.rematchVotes.add(ev.senderId);
        if (roomCtx.rematchVotes.size >= 2) {
          roomCtx.round += 1;
          roomCtx.rematchVotes.clear();
          await startRound();
        } else {
          notifyUi();
        }
      }
    },
    onReplayEnd: () => {
      if (!replaying) return;
      replaying = false;
      notifyUi();
    },
    onRoomClosed: () => {
      notifyUi();
    },
    onLeave: () => {
      roomCtx = null;
      app.exitOnlineMode();
      notifyUi();
    },
  });

  return {
    isActive: () => Boolean(roomCtx),
    openLobby: () => {
      if (typeof mp.openLobby === 'function') mp.openLobby();
      else if (typeof mp.open === 'function') mp.open();
    },
    sendMove: (uci, ply, fen) => {
      if (!roomCtx) return;
      roomCtx.pendingDrawPly = null;
      roomCtx.drawOfferedByMe = false;
      mp.send('turn:move', { round: roomCtx.round, ply, uci, fen }, { endTurn: true });
      notifyUi();
    },
    resign: () => {
      const side = getAssignedSide();
      if (!roomCtx || !side) return;
      mp.send('match:resign', { round: roomCtx.round, side }, { claimKey: `end:${roomCtx.round}` });
    },
    offerDraw: (ply) => {
      if (!roomCtx) return;
      mp.send('draw:offer', { round: roomCtx.round, ply }, { claimKey: `draw:${roomCtx.round}:${ply}` });
      roomCtx.drawOfferedByMe = true;
      notifyUi();
    },
    respondDraw: (accept) => {
      if (!roomCtx || roomCtx.pendingDrawPly === null) return;
      const ply = roomCtx.pendingDrawPly;
      mp.send(
        'draw:respond',
        { round: roomCtx.round, ply, accept: Boolean(accept) },
        { claimKey: `draw-resp:${roomCtx.round}:${ply}` },
      );
      roomCtx.pendingDrawPly = null;
      notifyUi();
    },
    voteRematch: () => {
      if (!roomCtx) return;
      mp.send(
        'match:rematch',
        { round: roomCtx.round },
        { claimKey: `rematch:${roomCtx.round}:${roomCtx.myUid}` },
      );
    },
    copyInviteLink: async () => {
      const url = typeof mp.getShareUrl === 'function' ? mp.getShareUrl() : window.location.href;
      try {
        await navigator.clipboard.writeText(url);
        return true;
      } catch {
        return false;
      }
    },
  };
}
