import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, RefreshCw, Sparkles, Cpu, User, Users } from 'lucide-react';
import MultiplayerBar from './MultiplayerBar';
import {
  createGameInvite,
  subscribeGameRoom,
  updateGameRoom,
  closeGameRoom,
} from '../../services/multiplayer';

const GRID_SIZE = 6; // 0..5

function distSq(p, q) {
  const dx = p.x - q.x;
  const dy = p.y - q.y;
  return dx * dx + dy * dy;
}

function isSquare4(pts) {
  const ds = [
    distSq(pts[0], pts[1]),
    distSq(pts[0], pts[2]),
    distSq(pts[0], pts[3]),
    distSq(pts[1], pts[2]),
    distSq(pts[1], pts[3]),
    distSq(pts[2], pts[3]),
  ].sort((a, b) => a - b);

  return ds[0] > 0 && ds[0] === ds[1] && ds[1] === ds[2] && ds[2] === ds[3] && ds[4] === ds[5] && ds[4] === 2 * ds[0];
}

function orderSquareVertices(pts) {
  const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
  const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
  return [...pts].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
}

function findSquareForOwnerFlat(boardFlat, owner) {
  const pts = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (boardFlat[y * GRID_SIZE + x] === owner) pts.push({ x, y });
    }
  }
  if (pts.length < 4) return null;

  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      for (let k = j + 1; k < pts.length; k++) {
        for (let l = k + 1; l < pts.length; l++) {
          const quad = [pts[i], pts[j], pts[k], pts[l]];
          if (isSquare4(quad)) {
            const ordered = orderSquareVertices(quad);
            const sideSq = distSq(ordered[0], ordered[1]);
            const dx = Math.abs(ordered[1].x - ordered[0].x);
            const dy = Math.abs(ordered[1].y - ordered[0].y);
            return { vertices: ordered, sideSq, dx, dy };
          }
        }
      }
    }
  }
  return null;
}

function pickAiMoveFlat(boardFlat) {
  const empties = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (boardFlat[y * GRID_SIZE + x] === null) empties.push({ x, y });
    }
  }
  if (empties.length === 0) return null;

  for (const pt of empties) {
    const test = [...boardFlat];
    test[pt.y * GRID_SIZE + pt.x] = 'ai';
    if (findSquareForOwnerFlat(test, 'ai')) return pt;
  }

  for (const pt of empties) {
    const test = [...boardFlat];
    test[pt.y * GRID_SIZE + pt.x] = 'p1';
    if (findSquareForOwnerFlat(test, 'p1')) return pt;
  }

  const sorted = [...empties].sort((a, b) => {
    const da = Math.abs(a.x - 2.5) + Math.abs(a.y - 2.5);
    const db = Math.abs(b.x - 2.5) + Math.abs(b.y - 2.5);
    return da - db;
  });
  const topPool = sorted.slice(0, Math.min(6, sorted.length));
  return topPool[Math.floor(Math.random() * topPool.length)];
}

export default function SquareItGame({
  onBack,
  onWin,
  currentChild,
  onlineProfiles = [],
  activeRoomId = null,
  onLeaveRoomCleanup,
}) {
  const [opponentMode, setOpponentMode] = useState(activeRoomId ? 'online' : 'ai');
  const [roomId, setRoomId] = useState(activeRoomId);
  const [room, setRoom] = useState(null);
  const claimedRoundRef = useRef(0);

  const [boardFlat, setBoardFlat] = useState(() => Array(GRID_SIZE * GRID_SIZE).fill(null));
  const [turn, setTurn] = useState('p1');
  const [winSquare, setWinSquare] = useState(null);
  const [status, setStatus] = useState(null);
  const [wins, setWins] = useState(0);
  const [onlineReward, setOnlineReward] = useState(null);

  const resetGame = useCallback(() => {
    setBoardFlat(Array(GRID_SIZE * GRID_SIZE).fill(null));
    setTurn('p1');
    setWinSquare(null);
    setStatus(null);
  }, []);

  const handleSelectOpponentMode = (nextMode) => {
    setOpponentMode(nextMode);
    if (nextMode !== 'online') {
      resetGame();
    }
  };

  useEffect(() => {
    if (!roomId) return undefined;
    const unsub = subscribeGameRoom(roomId, (nextRoom) => {
      setRoom(nextRoom);
      if (
        nextRoom &&
        nextRoom.status === 'finished' &&
        nextRoom.state?.winner &&
        nextRoom.state.winner !== 'draw' &&
        claimedRoundRef.current !== nextRoom.roundNumber
      ) {
        const myRole = nextRoom.hostId === currentChild?.id ? 'host' : 'guest';
        if (nextRoom.state.winner === myRole) {
          claimedRoundRef.current = nextRoom.roundNumber;
          setWins((w) => w + 1);
          const sq = nextRoom.state.winSquare;
          const isTilted = sq && sq.dx > 0 && sq.dy > 0;
          const fullReward = isTilted ? 18 : 15;
          const awarded = onWin?.(fullReward, 'Square It (Online)') ?? fullReward;
          setOnlineReward(awarded);
        }
      }
    });
    return () => unsub();
  }, [roomId, currentChild?.id, onWin]);

  useEffect(() => {
    if (opponentMode !== 'ai' || turn !== 'ai' || winSquare) return;
    const t = setTimeout(() => {
      const move = pickAiMoveFlat(boardFlat);
      if (!move) {
        setStatus({ type: 'info', msg: 'Seri! Semua titik pada grid telah penuh.' });
        return;
      }
      const next = [...boardFlat];
      next[move.y * GRID_SIZE + move.x] = 'ai';
      setBoardFlat(next);

      const sq = findSquareForOwnerFlat(next, 'ai');
      if (sq) {
        setWinSquare({ ...sq, owner: 'ai' });
        setStatus({
          type: 'error',
          msg: `AI berjaya bina segi empat sama! (Sisi: Δx=${sq.dx}, Δy=${sq.dy} → c² = ${sq.sideSq})`,
        });
      } else {
        setTurn('p1');
      }
    }, 550);
    return () => clearTimeout(t);
  }, [opponentMode, turn, winSquare, boardFlat]);

  const handleInviteProfile = async (guestChild) => {
    if (!currentChild) return;
    const newRoomId = await createGameInvite({
      gameType: 'squareit',
      hostChild: currentChild,
      guestChild,
      initialState: {
        boardFlat: Array(GRID_SIZE * GRID_SIZE).fill(null),
        turn: 'host',
        winner: null,
        winSquare: null,
      },
    });
    claimedRoundRef.current = 0;
    setRoomId(newRoomId);
  };

  const handleLeaveRoom = async () => {
    if (roomId) await closeGameRoom(roomId, 'cancelled');
    setRoomId(null);
    setRoom(null);
    onLeaveRoomCleanup?.();
  };

  const isOnlineActive = opponentMode === 'online' && room && (room.status === 'active' || room.status === 'finished');
  const myRole = room && currentChild?.id === room.hostId ? 'host' : 'guest';
  const onlineState = room?.state;

  const activeBoardFlat = isOnlineActive ? onlineState.boardFlat : boardFlat;
  const activeWinSquare = isOnlineActive ? onlineState.winSquare : winSquare;

  const canInteractDot = (x, y) => {
    if (activeBoardFlat[y * GRID_SIZE + x] !== null) return false;
    if (isOnlineActive) {
      return room.status === 'active' && onlineState.turn === myRole;
    }
    if (winSquare) return false;
    return opponentMode === 'local' || turn === 'p1';
  };

  const handleDotClick = async (x, y) => {
    if (!canInteractDot(x, y)) return;

    if (isOnlineActive) {
      const next = [...activeBoardFlat];
      next[y * GRID_SIZE + x] = myRole;
      const sq = findSquareForOwnerFlat(next, myRole);
      const isDraw = !sq && next.every((c) => c !== null);

      await updateGameRoom(room.id, {
        status: sq || isDraw ? 'finished' : 'active',
        state: {
          ...onlineState,
          boardFlat: next,
          turn: myRole === 'host' ? 'guest' : 'host',
          winner: sq ? myRole : isDraw ? 'draw' : null,
          winSquare: sq ? { ...sq, owner: myRole } : null,
        },
      });
      return;
    }

    const next = [...boardFlat];
    const mark = opponentMode === 'local' ? turn : 'p1';
    next[y * GRID_SIZE + x] = mark;
    setBoardFlat(next);
    setStatus(null);

    const sq = findSquareForOwnerFlat(next, mark);
    if (sq) {
      setWinSquare({ ...sq, owner: mark });
      const isTilted = sq.dx > 0 && sq.dy > 0;
      if (opponentMode === 'local') {
        const winnerName = turn === 'p1' ? 'Pemain 1 (Biru)' : 'Pemain 2 (Merah Jambu)';
        const fullReward = isTilted ? 6 : 5;
        const reward = onWin?.(fullReward, 'Square It (2P)') ?? fullReward;
        setStatus({
          type: 'success',
          msg: isTilted
            ? `Hebat! ${winnerName} bina SEGI EMPAT CONDONG! (${sq.dx}² + ${sq.dy}² = ${sq.sideSq}) (+${reward} mata 🌟)`
            : `Syabas! ${winnerName} bina segi empat sama! (+${reward} mata 🌟)`,
        });
      } else {
        setWins((w) => w + 1);
        const fullReward = isTilted ? 16 : 12;
        const reward = onWin?.(fullReward, 'Square It (Pythagoras)') ?? fullReward;
        setStatus({
          type: 'success',
          msg: isTilted
            ? `Hebat! Anda bina SEGI EMPAT CONDONG! (${sq.dx}² + ${sq.dy}² = ${sq.sideSq}) (+${reward} mata 🌟)`
            : `Syabas! Anda bina segi empat sama bersisi ${Math.sqrt(sq.sideSq)} unit! (+${reward} mata 🌟)`,
        });
      }
    } else if (next.every((cell) => cell !== null)) {
      setStatus({ type: 'info', msg: 'Seri! Grid sudah penuh.' });
    } else if (opponentMode === 'local') {
      setTurn(turn === 'p1' ? 'p2' : 'p1');
    } else {
      setTurn('ai');
    }
  };

  const handleOnlineRematch = async () => {
    if (!room) return;
    setOnlineReward(null);
    await updateGameRoom(room.id, {
      status: 'active',
      roundNumber: (room.roundNumber || 1) + 1,
      state: {
        boardFlat: Array(GRID_SIZE * GRID_SIZE).fill(null),
        turn: (room.roundNumber || 1) % 2 === 1 ? 'guest' : 'host',
        winner: null,
        winSquare: null,
      },
    });
  };

  const toSvg = (v) => 45 + v * 54;

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }}
            onClick={async () => {
              if (roomId) await handleLeaveRoom();
              onBack();
            }}
          >
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🔷 Square It (Segi Empat Condong)</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Bergilir-gilir tanda titik untuk membentuk satu segi empat sama (termasuk segi empat condong menggunakan konsep Pythagoras!).
            </p>
          </div>
        </div>

        {!isOnlineActive && (
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={resetGame}>
            <RefreshCw size={15} /> Mula Semula
          </button>
        )}
      </div>

      <MultiplayerBar
        opponentMode={opponentMode}
        onSelectOpponentMode={handleSelectOpponentMode}
        onlineProfiles={onlineProfiles}
        room={room}
        currentChild={currentChild}
        onInviteProfile={handleInviteProfile}
        onLeaveRoom={handleLeaveRoom}
      />

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Menang: {wins}
            </span>
            {isOnlineActive ? (
              <span className={`game-badge ${onlineState.turn === myRole ? 'game-badge-emerald' : 'game-badge-pink'}`}>
                {room.status === 'finished'
                  ? '🏁 Tamat'
                  : onlineState.turn === myRole
                  ? `✅ Giliran Anda (${myRole === 'host' ? 'Biru' : 'Merah Jambu'})`
                  : `⏳ Giliran ${onlineState.turn === 'host' ? room.hostName : room.guestName}`}
              </span>
            ) : opponentMode === 'local' ? (
              <span className={`game-badge ${turn === 'p1' ? 'game-badge-indigo' : 'game-badge-pink'}`}>
                <Users size={14} /> {turn === 'p1' ? 'Giliran Pemain 1 (Biru)' : 'Giliran Pemain 2 (Merah Jambu)'}
              </span>
            ) : (
              <span className={`game-badge ${turn === 'p1' ? 'game-badge-emerald' : 'game-badge-pink'}`}>
                {turn === 'p1' ? <><User size={14} /> Giliran Anda (Biru)</> : <><Cpu size={14} /> Giliran AI (Merah Jambu)</>}
              </span>
            )}
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            Tip: Segi empat condong sukar disekat lawan!
          </span>
        </div>

        <div className="cartesian-wrap">
          <svg viewBox="0 0 360 360" className="cartesian-svg">
            {Array.from({ length: GRID_SIZE }, (_, i) => i).map((v) => (
              <g key={v}>
                <line x1={toSvg(v)} y1={toSvg(0)} x2={toSvg(v)} y2={toSvg(GRID_SIZE - 1)} stroke="#e2e8f0" strokeWidth="1.5" />
                <line x1={toSvg(0)} y1={toSvg(v)} x2={toSvg(GRID_SIZE - 1)} y2={toSvg(v)} stroke="#e2e8f0" strokeWidth="1.5" />
              </g>
            ))}

            {activeWinSquare && (
              <polygon
                points={activeWinSquare.vertices.map((p) => `${toSvg(p.x)},${toSvg(p.y)}`).join(' ')}
                fill={activeWinSquare.owner === 'p1' || activeWinSquare.owner === 'host' ? 'rgba(99, 102, 241, 0.22)' : 'rgba(236, 72, 153, 0.22)'}
                stroke={activeWinSquare.owner === 'p1' || activeWinSquare.owner === 'host' ? '#4f46e5' : '#db2777'}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            )}

            {Array.from({ length: GRID_SIZE }, (_, y) =>
              Array.from({ length: GRID_SIZE }, (__, x) => {
                const owner = activeBoardFlat[y * GRID_SIZE + x];
                const isBlue = owner === 'p1' || owner === 'host';
                const isPink = owner === 'ai' || owner === 'p2' || owner === 'guest';
                return (
                  <g
                    key={`${x}-${y}`}
                    style={{ cursor: canInteractDot(x, y) ? 'pointer' : 'default' }}
                    onClick={() => handleDotClick(x, y)}
                  >
                    <circle cx={toSvg(x)} cy={toSvg(y)} r="17" fill="transparent" />
                    <circle
                      cx={toSvg(x)}
                      cy={toSvg(y)}
                      r={owner ? 10 : 5.5}
                      fill={isBlue ? '#6366f1' : isPink ? '#ec4899' : '#cbd5e1'}
                      stroke="white"
                      strokeWidth="2.5"
                    />
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {isOnlineActive && room.status === 'finished' && (
          <div className={`game-feedback ${onlineState.winner === myRole ? 'success' : onlineState.winner === 'draw' ? 'info' : 'error'}`}>
            <span>
              {onlineState.winner === 'draw'
                ? 'Seri! Grid sudah penuh.'
                : onlineState.winner === myRole
                ? `🎉 Tahniah ${currentChild?.name}! Anda berjaya membina segi empat sama! (+${onlineReward ?? (activeWinSquare?.dx > 0 && activeWinSquare?.dy > 0 ? 18 : 15)} mata 🌟)`
                : `🏆 ${onlineState.winner === 'host' ? room.hostName : room.guestName} berjaya membina segi empat sama!`}
            </span>
            <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={handleOnlineRematch}>
              Main Pusingan Baharu →
            </button>
          </div>
        )}

        {!isOnlineActive && status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {(winSquare || status.type === 'info') && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={resetGame}>
                Main Pusingan Baharu →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
