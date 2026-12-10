import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, RefreshCw, Sparkles, Cpu, User, Users } from 'lucide-react';
import MultiplayerBar from './MultiplayerBar';
import {
  createGameInvite,
  subscribeGameRoom,
  updateGameRoom,
  closeGameRoom,
} from '../../services/multiplayer';

const POOL_A = [-5, -3, -1, 2, 4];
const POOL_B = [-4, -2, 1, 3, 5];

function computeAllPossibleValues() {
  const vals = new Set();
  for (const a of POOL_A) {
    for (const b of POOL_B) {
      vals.add(a + b);
      vals.add(a - b);
    }
  }
  return [...vals];
}

function generateBoard() {
  const allVals = computeAllPossibleValues().sort(() => Math.random() - 0.5);
  return allVals.slice(0, 16);
}

const WIN_LINES = [
  [0, 1, 2], [1, 2, 3],
  [4, 5, 6], [5, 6, 7],
  [8, 9, 10], [9, 10, 11],
  [12, 13, 14], [13, 14, 15],
  [0, 4, 8], [4, 8, 12],
  [1, 5, 9], [5, 9, 13],
  [2, 6, 10], [6, 10, 14],
  [3, 7, 11], [7, 11, 15],
  [0, 5, 10], [5, 10, 15],
  [1, 6, 11], [4, 9, 14],
  [2, 5, 8], [3, 6, 9], [6, 9, 12], [7, 10, 13],
];

function checkWinner(owners) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (owners[a] && owners[a] === owners[b] && owners[a] === owners[c]) {
      return { winner: owners[a], line };
    }
  }
  return null;
}

function findAvailableMoveFor(owners, board, player, aiLevel = 'sukar') {
  const availableMoves = [];
  for (const a of POOL_A) {
    for (const b of POOL_B) {
      for (const op of ['+', '−']) {
        const res = op === '+' ? a + b : a - b;
        const idx = board.indexOf(res);
        if (idx !== -1 && owners[idx] === null) {
          availableMoves.push({ a, b, op, res, idx });
        }
      }
    }
  }
  if (availableMoves.length === 0) return null;

  if (aiLevel === 'senang') {
    if (Math.random() < 0.35) {
      for (const m of availableMoves) {
        const test = [...owners];
        test[m.idx] = player;
        if (checkWinner(test)) return m;
      }
    }
    return availableMoves[Math.floor(Math.random() * availableMoves.length)];
  }

  for (const m of availableMoves) {
    const test = [...owners];
    test[m.idx] = player;
    if (checkWinner(test)) return m;
  }
  const opp = player === 'ai' ? 'p1' : 'ai';
  for (const m of availableMoves) {
    const test = [...owners];
    test[m.idx] = opp;
    if (checkWinner(test)) return m;
  }

  let bestScore = -1;
  let bestMoves = [];
  const centerCells = new Set([5, 6, 9, 10]);

  for (const m of availableMoves) {
    let score = centerCells.has(m.idx) ? 3 : 0;
    for (const line of WIN_LINES) {
      if (!line.includes(m.idx)) continue;
      const marks = line.map((cellIdx) => owners[cellIdx]);
      const hasOpp = marks.includes(opp);
      const hasAi = marks.includes(player);
      if (!hasOpp && hasAi) score += 10;
      else if (!hasOpp && !hasAi) score += 2;
      else if (hasOpp && !hasAi) score += 4;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [m];
    } else if (score === bestScore) {
      bestMoves.push(m);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

export default function ConnectThreeGame({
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

  const [aiLevel, setAiLevel] = useState('sukar'); // 'senang' | 'sukar'
  const [board, setBoard] = useState(() => generateBoard());
  const [owners, setOwners] = useState(() => Array(16).fill(null));
  const [turn, setTurn] = useState('p1'); // 'p1' | 'ai' | 'p2'
  const [pickA, setPickA] = useState(null);
  const [pickOp, setPickOp] = useState('+');
  const [pickB, setPickB] = useState(null);
  const [winInfo, setWinInfo] = useState(null);
  const [status, setStatus] = useState(null);
  const [lastLog, setLastLog] = useState('');
  const [wins, setWins] = useState(0);
  const [onlineReward, setOnlineReward] = useState(null);

  const resetGame = useCallback((nextLevel = aiLevel) => {
    setAiLevel(nextLevel);
    setBoard(generateBoard());
    setOwners(Array(16).fill(null));
    setTurn('p1');
    setPickA(null);
    setPickOp('+');
    setPickB(null);
    setWinInfo(null);
    setStatus(null);
    setLastLog('');
  }, [aiLevel]);

  const handleSelectOpponentMode = (nextMode) => {
    setOpponentMode(nextMode);
    if (nextMode !== 'online') {
      resetGame(aiLevel);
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
          const awarded = onWin?.(15, 'First Connect Three (Online)') ?? 15;
          setOnlineReward(awarded);
        }
      }
    });
    return () => unsub();
  }, [roomId, currentChild?.id, onWin]);

  useEffect(() => {
    if (opponentMode !== 'ai' || turn !== 'ai' || winInfo) return;
    const t = setTimeout(() => {
      const move = findAvailableMoveFor(owners, board, 'ai', aiLevel);
      if (!move) {
        setStatus({ type: 'info', msg: 'Seri! Tiada lagi langkah sah pada papan.' });
        return;
      }
      const nextOwners = [...owners];
      nextOwners[move.idx] = 'ai';
      setOwners(nextOwners);
      const aStr = move.a < 0 ? `(${move.a})` : `${move.a}`;
      const bStr = move.b < 0 ? `(${move.b})` : `${move.b}`;
      setLastLog(`🤖 AI kira: ${aStr} ${move.op} ${bStr} = ${move.res}`);

      const resWin = checkWinner(nextOwners);
      if (resWin) {
        setWinInfo(resWin);
        setStatus({ type: 'error', msg: 'AI berjaya sambung 3 sebaris! Cuba sekat laluan AI pada pusingan seterusnya.' });
      } else {
        setTurn('p1');
      }
    }, 700);
    return () => clearTimeout(t);
  }, [opponentMode, turn, winInfo, owners, board, aiLevel]);

  const handleInviteProfile = async (guestChild) => {
    if (!currentChild) return;
    const newRoomId = await createGameInvite({
      gameType: 'connect3',
      hostChild: currentChild,
      guestChild,
      initialState: {
        board: generateBoard(),
        owners: Array(16).fill(null),
        turn: 'host',
        lastLog: '',
        winner: null,
        winLine: null,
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

  const activeBoard = isOnlineActive ? onlineState.board : board;
  const activeOwners = isOnlineActive ? onlineState.owners : owners;
  const activeLastLog = isOnlineActive ? onlineState.lastLog : lastLog;
  const activeWinLine = isOnlineActive ? onlineState.winLine : winInfo?.line;

  const previewResult =
    pickA !== null && pickB !== null ? (pickOp === '+' ? pickA + pickB : pickA - pickB) : null;
  const previewIndex = previewResult !== null ? activeBoard.indexOf(previewResult) : -1;
  const isTargetAvailable = previewIndex !== -1 && activeOwners[previewIndex] === null;

  const isMyTurn = isOnlineActive
    ? room.status === 'active' && onlineState.turn === myRole
    : !winInfo && (opponentMode === 'local' || turn === 'p1');

  const handleClaim = async () => {
    if (!isMyTurn || previewResult === null) return;
    if (!isTargetAvailable) {
      setStatus({
        type: 'error',
        msg:
          previewIndex === -1
            ? `Hasil ${previewResult} tiada di papan grid! Cuba pasangan nombor atau operasi lain.`
            : `Petak ${previewResult} sudah ditanda! Pilih kombinasi lain.`,
      });
      return;
    }

    const aStr = pickA < 0 ? `(${pickA})` : `${pickA}`;
    const bStr = pickB < 0 ? `(${pickB})` : `${pickB}`;

    if (isOnlineActive) {
      const nextOwners = [...activeOwners];
      nextOwners[previewIndex] = myRole;
      const actorName = myRole === 'host' ? room.hostName : room.guestName;
      const logText = `🧑 ${actorName} kira: ${aStr} ${pickOp} ${bStr} = ${previewResult}`;
      const resWin = checkWinner(nextOwners);
      const isDraw = !resWin && nextOwners.every((o) => o !== null);

      setPickA(null);
      setPickB(null);
      setStatus(null);

      await updateGameRoom(room.id, {
        status: resWin || isDraw ? 'finished' : 'active',
        state: {
          ...onlineState,
          owners: nextOwners,
          turn: myRole === 'host' ? 'guest' : 'host',
          lastLog: logText,
          winner: resWin ? myRole : isDraw ? 'draw' : null,
          winLine: resWin ? resWin.line : null,
        },
      });
      return;
    }

    const nextOwners = [...owners];
    const mark = opponentMode === 'local' ? turn : 'p1';
    nextOwners[previewIndex] = mark;
    setOwners(nextOwners);

    const logActor =
      opponentMode === 'local'
        ? turn === 'p1'
          ? '🔵 Pemain 1'
          : '🩷 Pemain 2'
        : '🧑 Anda';
    setLastLog(`${logActor} kira: ${aStr} ${pickOp} ${bStr} = ${previewResult}`);
    setPickA(null);
    setPickB(null);
    setStatus(null);

    const resWin = checkWinner(nextOwners);
    if (resWin) {
      setWinInfo(resWin);
      if (opponentMode === 'local') {
        const winnerName = turn === 'p1' ? 'Pemain 1 (Biru)' : 'Pemain 2 (Merah Jambu)';
        const reward = onWin?.(5, 'First Connect Three (2P)') ?? 5;
        setStatus({
          type: 'success',
          msg: `Tahniah! ${winnerName} berjaya sambung 3 petak sebaris! (+${reward} mata 🌟)`,
        });
      } else {
        setWins((w) => w + 1);
        const fullReward = aiLevel === 'sukar' ? 14 : 8;
        const reward = onWin?.(fullReward, 'First Connect Three') ?? fullReward;
        setStatus({
          type: 'success',
          msg: `Tahniah! Anda berjaya sambung 3 petak sebaris! (+${reward} mata 🌟)`,
        });
      }
    } else if (nextOwners.every((o) => o !== null)) {
      setStatus({ type: 'info', msg: 'Seri! Semua petak telah penuh.' });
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
        board: generateBoard(),
        owners: Array(16).fill(null),
        turn: (room.roundNumber || 1) % 2 === 1 ? 'guest' : 'host',
        lastLog: '',
        winner: null,
        winLine: null,
      },
    });
    setPickA(null);
    setPickB(null);
    setStatus(null);
  };

  const mapOwnerClass = (owner) => {
    if (!owner) return '';
    if (owner === 'p1' || owner === 'host') return 'p1';
    return 'ai';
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
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">⭕ First Connect Three (+/−)</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Pilih 1 nombor dari Set A, operasi (+ atau −), dan 1 nombor dari Set B untuk menanda 3 petak sebaris!
            </p>
          </div>
        </div>

        {!isOnlineActive && (
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            {opponentMode === 'ai' && (
              <div className="game-pill-group">
                <button type="button" className={`game-pill ${aiLevel === 'senang' ? 'active' : ''}`} onClick={() => resetGame('senang')}>
                  AI Senang
                </button>
                <button type="button" className={`game-pill ${aiLevel === 'sukar' ? 'active' : ''}`} onClick={() => resetGame('sukar')}>
                  AI Sukar
                </button>
              </div>
            )}
            <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => resetGame(aiLevel)}>
              <RefreshCw size={15} /> Papan Baharu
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
          {activeLastLog && (
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#475569' }}>{activeLastLog}</span>
          )}
        </div>

        <div className="c3-board">
          {activeBoard.map((val, idx) => {
            const ownerCls = mapOwnerClass(activeOwners[idx]);
            const isWinCell = activeWinLine?.includes(idx);
            const isPreview = isMyTurn && isTargetAvailable && idx === previewIndex;
            return (
              <div
                key={idx}
                className={`c3-cell ${ownerCls} ${isWinCell || isPreview ? 'highlight' : ''}`}
              >
                {val > 0 ? `+${val}` : val}
              </div>
            );
          })}
        </div>

        {/* Selector */}
        <div className="flex flex-col gap-2 items-center" style={{ background: '#f8fafc', padding: '1rem', borderRadius: '1rem' }}>
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>Set A:</span>
            {POOL_A.map((a) => (
              <button
                key={a}
                type="button"
                className={`game-pill ${pickA === a ? 'active' : ''}`}
                style={pickA === a ? { background: '#6366f1', color: 'white' } : { background: 'white', border: '1px solid #cbd5e1' }}
                disabled={!isMyTurn}
                onClick={() => setPickA(a)}
              >
                {a > 0 ? `+${a}` : a}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {['+', '−'].map((op) => (
              <button
                key={op}
                type="button"
                className={`op24-btn ${pickOp === op ? 'selected' : ''}`}
                style={{ width: '46px', height: '42px', fontSize: '1.2rem' }}
                disabled={!isMyTurn}
                onClick={() => setPickOp(op)}
              >
                {op}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>Set B:</span>
            {POOL_B.map((b) => (
              <button
                key={b}
                type="button"
                className={`game-pill ${pickB === b ? 'active' : ''}`}
                style={pickB === b ? { background: '#ec4899', color: 'white' } : { background: 'white', border: '1px solid #cbd5e1' }}
                disabled={!isMyTurn}
                onClick={() => setPickB(b)}
              >
                {b > 0 ? `+${b}` : b}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-primary mt-2"
            disabled={!isMyTurn || previewResult === null}
            onClick={handleClaim}
          >
            {previewResult !== null
              ? `Tanda Petak (${previewResult > 0 ? `+${previewResult}` : previewResult})`
              : 'Pilih Set A, Operasi & Set B'}
          </button>
        </div>

        {isOnlineActive && room.status === 'finished' && (
          <div className={`game-feedback ${onlineState.winner === myRole ? 'success' : onlineState.winner === 'draw' ? 'info' : 'error'}`}>
            <span>
              {onlineState.winner === 'draw'
                ? 'Seri! Semua petak telah penuh.'
                : onlineState.winner === myRole
                ? `🎉 Tahniah ${currentChild?.name}! Anda berjaya sambung 3 sebaris! (+${onlineReward ?? 15} mata 🌟)`
                : `🏆 ${onlineState.winner === 'host' ? room.hostName : room.guestName} berjaya sambung 3 sebaris!`}
            </span>
            <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={handleOnlineRematch}>
              Main Pusingan Baharu →
            </button>
          </div>
        )}

        {!isOnlineActive && status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {(winInfo || status.type === 'info') && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => resetGame(aiLevel)}>
                Main Pusingan Baharu →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
