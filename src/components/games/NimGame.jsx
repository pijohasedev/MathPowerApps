import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, RotateCcw, Lightbulb, Sparkles, Cpu, User, Users } from 'lucide-react';
import MultiplayerBar from './MultiplayerBar';
import {
  createGameInvite,
  subscribeGameRoom,
  updateGameRoom,
  closeGameRoom,
} from '../../services/multiplayer';

export default function NimGame({
  onBack,
  onWin,
  currentChild,
  onlineProfiles = [],
  activeRoomId = null,
  onLeaveRoomCleanup,
}) {
  const [opponentMode, setOpponentMode] = useState(activeRoomId ? 'online' : 'ai'); // 'ai' | 'local' | 'online'
  const [roomId, setRoomId] = useState(activeRoomId);
  const [room, setRoom] = useState(null);
  const claimedRoundRef = useRef(0);

  const [totalStones, setTotalStones] = useState(15);
  const [aiLevel, setAiLevel] = useState('pintar'); // 'biasa' | 'pintar'
  const [remaining, setRemaining] = useState(15);
  const [turn, setTurn] = useState('player'); // 'player' | 'ai' | 'p2'
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [wins, setWins] = useState(0);
  const [onlineReward, setOnlineReward] = useState(null);

  const resetGame = useCallback((stones, starter = 'player') => {
    setRemaining(stones);
    setTurn(starter);
    setLogs([]);
    setStatus(null);
    setShowHint(false);
    setUsedHint(false);
  }, []);

  const handleSelectOpponentMode = (nextMode) => {
    setOpponentMode(nextMode);
    if (nextMode !== 'online') {
      setTotalStones(15);
      resetGame(15, 'player');
    }
  };

  const handleConfigChange = (stones, level = aiLevel) => {
    setTotalStones(stones);
    setAiLevel(level);
    const starter = opponentMode === 'ai' && stones === 16 ? 'ai' : 'player';
    resetGame(stones, starter);
  };

  // Online Room Subscription
  useEffect(() => {
    if (!roomId) return undefined;
    const unsub = subscribeGameRoom(roomId, (nextRoom) => {
      setRoom(nextRoom);
      if (
        nextRoom &&
        nextRoom.status === 'finished' &&
        nextRoom.state?.winner &&
        claimedRoundRef.current !== nextRoom.roundNumber
      ) {
        const myRole = nextRoom.hostId === currentChild?.id ? 'host' : 'guest';
        if (nextRoom.state.winner === myRole) {
          claimedRoundRef.current = nextRoom.roundNumber;
          setWins((w) => w + 1);
          const awarded = onWin?.(15, 'Strategi Nim (Online)') ?? 15;
          setOnlineReward(awarded);
        }
      }
    });
    return () => unsub();
  }, [roomId, currentChild?.id, onWin]);

  // AI Turn Effect
  useEffect(() => {
    if (opponentMode !== 'ai' || turn !== 'ai' || remaining <= 0 || status) return;

    const timer = setTimeout(() => {
      let take;
      if (remaining <= 3) {
        take = remaining;
      } else if (aiLevel === 'pintar') {
        const mod = remaining % 4;
        take = mod !== 0 ? mod : Math.floor(Math.random() * 3) + 1;
      } else {
        const mod = remaining % 4;
        if (mod !== 0 && Math.random() < 0.45) {
          take = mod;
        } else {
          take = Math.floor(Math.random() * Math.min(3, remaining)) + 1;
        }
      }

      const nextRem = remaining - take;
      setRemaining(nextRem);
      setLogs((prev) => [`🤖 AI ambil ${take} batu (baki ${nextRem})`, ...prev]);

      if (nextRem === 0) {
        setStatus({
          type: 'error',
          msg: 'AI mengambil batu terakhir! Cuba fikirkan: baki nombor apa yang memaksa AI kalah?',
        });
      } else {
        setTurn('player');
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [opponentMode, turn, remaining, aiLevel, status]);

  const handleInviteProfile = async (guestChild) => {
    if (!currentChild) return;
    const stones = 15;
    const newRoomId = await createGameInvite({
      gameType: 'nim',
      hostChild: currentChild,
      guestChild,
      initialState: {
        totalStones: stones,
        remaining: stones,
        turn: 'host',
        logs: [],
        winner: null,
      },
    });
    claimedRoundRef.current = 0;
    setRoomId(newRoomId);
  };

  const handleLeaveRoom = async () => {
    if (roomId) {
      await closeGameRoom(roomId, 'cancelled');
    }
    setRoomId(null);
    setRoom(null);
    onLeaveRoomCleanup?.();
  };

  const isOnlineActive = opponentMode === 'online' && room && (room.status === 'active' || room.status === 'finished');
  const myRole = room && currentChild?.id === room.hostId ? 'host' : 'guest';
  const onlineState = room?.state;

  const handlePlayerTake = async (take) => {
    if (isOnlineActive) {
      if (room.status !== 'active' || onlineState.turn !== myRole || take > onlineState.remaining) return;
      const nextRem = onlineState.remaining - take;
      const actorName = myRole === 'host' ? room.hostName : room.guestName;
      const nextLogs = [`🧑 ${actorName} ambil ${take} batu (baki ${nextRem})`, ...(onlineState.logs || [])];
      const nextTurn = myRole === 'host' ? 'guest' : 'host';
      const isWin = nextRem === 0;
      await updateGameRoom(room.id, {
        status: isWin ? 'finished' : 'active',
        state: {
          ...onlineState,
          remaining: nextRem,
          turn: nextTurn,
          logs: nextLogs,
          winner: isWin ? myRole : null,
        },
      });
      return;
    }

    if (remaining <= 0 || take > remaining || status) return;
    if (opponentMode === 'ai' && turn !== 'player') return;

    const nextRem = remaining - take;
    setRemaining(nextRem);
    const label =
      opponentMode === 'local'
        ? turn === 'player'
          ? '🔵 Pemain 1'
          : '🩷 Pemain 2'
        : '🧑 Anda';
    setLogs((prev) => [`${label} ambil ${take} batu (baki ${nextRem})`, ...prev]);

    if (nextRem === 0) {
      if (opponentMode === 'local') {
        const winnerName = turn === 'player' ? 'Pemain 1 (Biru)' : 'Pemain 2 (Merah Jambu)';
        const reward = onWin?.(5, 'Strategi Nim (2P)') ?? 5;
        setStatus({
          type: 'success',
          msg: `Tahniah! ${winnerName} mengambil batu terakhir dan menang! (+${reward} mata 🌟)`,
        });
      } else {
        setWins((w) => w + 1);
        const base = aiLevel === 'pintar' ? 12 : 8;
        const fullReward = usedHint ? Math.floor(base / 2) : base;
        const reward = onWin?.(fullReward, 'Strategi Nim') ?? fullReward;
        setStatus({
          type: 'success',
          msg: `Hebat! Anda mengambil batu terakhir dan mengalahkan AI! (+${reward} mata 🌟)`,
        });
      }
    } else if (opponentMode === 'local') {
      setTurn(turn === 'player' ? 'p2' : 'player');
    } else {
      setTurn('ai');
    }
  };

  const handleOnlineRematch = async () => {
    if (!room) return;
    setOnlineReward(null);
    const stones = onlineState?.totalStones || 15;
    await updateGameRoom(room.id, {
      status: 'active',
      roundNumber: (room.roundNumber || 1) + 1,
      state: {
        totalStones: stones,
        remaining: stones,
        turn: (room.roundNumber || 1) % 2 === 1 ? 'guest' : 'host',
        logs: [],
        winner: null,
      },
    });
  };

  const displayTotal = isOnlineActive ? onlineState.totalStones : totalStones;
  const displayRemaining = isOnlineActive ? onlineState.remaining : remaining;
  const displayLogs = isOnlineActive ? onlineState.logs || [] : logs;
  const removedCount = displayTotal - displayRemaining;

  const canClickTake = (n) => {
    if (n > displayRemaining) return false;
    if (isOnlineActive) {
      return room.status === 'active' && onlineState.turn === myRole;
    }
    if (status) return false;
    if (opponentMode === 'ai') return turn === 'player';
    return true;
  };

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
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🪨 Strategi Nim</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Ambil 1, 2, atau 3 batu setiap giliran. Siapa yang mengambil batu terakhir, dialah pemenang!
            </p>
          </div>
        </div>

        {!isOnlineActive && (
          <div className="game-pill-group">
            <button
              type="button"
              className={`game-pill ${totalStones === 15 ? 'active' : ''}`}
              onClick={() => handleConfigChange(15, aiLevel)}
            >
              15 Batu
            </button>
            {opponentMode === 'ai' && (
              <button
                type="button"
                className={`game-pill ${totalStones === 16 ? 'active' : ''}`}
                onClick={() => handleConfigChange(16, aiLevel)}
              >
                16 Batu (AI Mula)
              </button>
            )}
            <button
              type="button"
              className={`game-pill ${totalStones === 21 ? 'active' : ''}`}
              onClick={() => handleConfigChange(21, aiLevel)}
            >
              21 Batu
            </button>
          </div>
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
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Menang: {wins}
            </span>
            {isOnlineActive ? (
              <span className={`game-badge ${onlineState.turn === myRole ? 'game-badge-emerald' : 'game-badge-pink'}`}>
                {room.status === 'finished'
                  ? '🏁 Tamat'
                  : onlineState.turn === myRole
                  ? '✅ Giliran Anda!'
                  : `⏳ Giliran ${onlineState.turn === 'host' ? room.hostName : room.guestName}`}
              </span>
            ) : opponentMode === 'local' ? (
              <span className={`game-badge ${turn === 'player' ? 'game-badge-indigo' : 'game-badge-pink'}`}>
                <Users size={14} /> {turn === 'player' ? 'Giliran Pemain 1 (Biru)' : 'Giliran Pemain 2 (Merah Jambu)'}
              </span>
            ) : (
              <span className={`game-badge ${turn === 'player' ? 'game-badge-emerald' : 'game-badge-pink'}`}>
                {turn === 'player' ? <><User size={14} /> Giliran Anda</> : <><Cpu size={14} /> AI Sedang Berfikir...</>}
              </span>
            )}
          </div>

          {opponentMode === 'ai' && (
            <div className="game-pill-group">
              <button
                type="button"
                className={`game-pill ${aiLevel === 'biasa' ? 'active' : ''}`}
                onClick={() => handleConfigChange(totalStones, 'biasa')}
              >
                AI Biasa
              </button>
              <button
                type="button"
                className={`game-pill ${aiLevel === 'pintar' ? 'active' : ''}`}
                onClick={() => handleConfigChange(totalStones, 'pintar')}
              >
                AI Pintar
              </button>
            </div>
          )}
        </div>

        <div className="text-center">
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Baki Batu
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--primary-color)', lineHeight: 1.1 }}>
            {displayRemaining} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/ {displayTotal}</span>
          </div>
        </div>

        {/* Stone Pool */}
        <div className="nim-stones-box">
          {Array.from({ length: displayTotal }, (_, idx) => {
            const isRemoved = idx < removedCount;
            return (
              <div key={idx} className={`nim-stone ${isRemoved ? 'removed' : ''}`}>
                {idx + 1}
              </div>
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4" style={{ flexWrap: 'wrap' }}>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              className="btn btn-primary"
              style={{ minWidth: '120px' }}
              disabled={!canClickTake(n)}
              onClick={() => handlePlayerTake(n)}
            >
              Ambil {n} Batu
            </button>
          ))}
        </div>

        {isOnlineActive && room.status === 'finished' && (
          <div className={`game-feedback ${onlineState.winner === myRole ? 'success' : 'error'}`}>
            <span>
              {onlineState.winner === myRole
                ? `🎉 Tahniah ${currentChild?.name}! Anda menang perlawanan online! (+${onlineReward ?? 15} mata 🌟)`
                : `🏆 ${onlineState.winner === 'host' ? room.hostName : room.guestName} mengambil batu terakhir dan menang!`}
            </span>
            <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={handleOnlineRematch}>
              Main Pusingan Baharu →
            </button>
          </div>
        )}

        {!isOnlineActive && status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
              onClick={() => resetGame(totalStones, opponentMode === 'ai' && totalStones === 16 ? 'ai' : 'player')}
            >
              Main Semula →
            </button>
          </div>
        )}

        {showHint && !isOnlineActive && (
          <div className="game-feedback info">
            <span>
              💡 <strong>Rahsia Strategi:</strong> Fikir secara songsang! Jika tinggal <strong>4 batu</strong> pada giliran lawan, apa sahaja yang lawan ambil (1, 2, atau 3), anda pasti dapat mengambil batu terakhir. Jadi sentiasa tinggalkan baki <strong>gandaan 4</strong> (4, 8, 12, 16...) untuk lawan!
            </span>
          </div>
        )}

        {displayLogs.length > 0 && (
          <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '0.75rem', fontSize: '0.84rem', color: '#475569', maxHeight: '120px', overflowY: 'auto' }}>
            {displayLogs.map((entry, idx) => (
              <div key={idx}>{entry}</div>
            ))}
          </div>
        )}

        {!isOnlineActive && (
          <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={() => resetGame(totalStones, opponentMode === 'ai' && totalStones === 16 ? 'ai' : 'player')}
            >
              <RotateCcw size={15} /> Mula Semula
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={() => {
                setShowHint((h) => {
                  const next = !h;
                  if (next) setUsedHint(true);
                  return next;
                });
              }}
            >
              <Lightbulb size={15} /> {showHint ? 'Tutup Rahsia Strategi' : 'Petunjuk Strategi (50% mata)'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
