import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, RefreshCw, RotateCcw, Lightbulb, Sparkles, Eraser } from 'lucide-react';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateLatinSquare(n) {
  const symbols = shuffle(Array.from({ length: n }, (_, i) => i + 1));
  const rowOrder = shuffle(Array.from({ length: n }, (_, i) => i));
  const colOrder = shuffle(Array.from({ length: n }, (_, i) => i));

  return rowOrder.map((r) => colOrder.map((c) => symbols[(r + c) % n]));
}

function evaluateCage(values, op) {
  if (values.length === 1) return values[0];
  if (op === '+') return values.reduce((a, b) => a + b, 0);
  if (op === '×') return values.reduce((a, b) => a * b, 1);
  if (op === '−' && values.length === 2) {
    return Math.abs(values[0] - values[1]);
  }
  if (op === '÷' && values.length === 2) {
    const big = Math.max(values[0], values[1]);
    const small = Math.min(values[0], values[1]);
    if (small !== 0 && big % small === 0) return big / small;
    return null;
  }
  return null;
}

function generateKenKen(n) {
  const solution = generateLatinSquare(n);
  const cageMap = Array.from({ length: n }, () => Array(n).fill(-1));
  const cages = [];

  const allCoords = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) allCoords.push([r, c]);
  }

  let cageId = 0;
  let singletonsLeft = n === 4 ? 1 : 2;

  for (const [r, c] of shuffle(allCoords)) {
    if (cageMap[r][c] !== -1) continue;

    const cells = [[r, c]];
    cageMap[r][c] = cageId;

    const wantSize =
      singletonsLeft > 0 && Math.random() < 0.25
        ? 1
        : Math.random() < 0.72
        ? 2
        : 3;

    if (wantSize === 1) {
      singletonsLeft--;
    } else {
      while (cells.length < wantSize) {
        const frontier = [];
        for (const [cr, cc] of cells) {
          const dirs = [
            [cr - 1, cc],
            [cr + 1, cc],
            [cr, cc - 1],
            [cr, cc + 1],
          ];
          for (const [nr, nc] of dirs) {
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && cageMap[nr][nc] === -1) {
              frontier.push([nr, nc]);
            }
          }
        }
        if (frontier.length === 0) break;
        const [pickR, pickC] = frontier[Math.floor(Math.random() * frontier.length)];
        cageMap[pickR][pickC] = cageId;
        cells.push([pickR, pickC]);
      }
    }

    // Sort cells top-to-bottom, left-to-right so cells[0] is the top-left clue anchor
    cells.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
    const vals = cells.map(([cr, cc]) => solution[cr][cc]);

    let op = '';
    let target = vals[0];
    if (vals.length === 2) {
      const big = Math.max(vals[0], vals[1]);
      const small = Math.min(vals[0], vals[1]);
      const ops = ['+', '−', '×'];
      if (big % small === 0 && big / small > 1) ops.push('÷');
      op = ops[Math.floor(Math.random() * ops.length)];
      target = evaluateCage(vals, op);
    } else if (vals.length >= 3) {
      op = Math.random() < 0.55 ? '+' : '×';
      target = evaluateCage(vals, op);
    }

    cages.push({
      id: cageId,
      cells,
      op,
      target,
      label: op ? `${target}${op}` : `${target}`,
    });
    cageId++;
  }

  return { size: n, solution, cageMap, cages };
}

export default function KenKenGame({ onBack, onWin }) {
  const [size, setSize] = useState(4);
  const [puzzle, setPuzzle] = useState(() => generateKenKen(4));
  const [grid, setGrid] = useState(() => Array.from({ length: 4 }, () => Array(4).fill(0)));
  const [selected, setSelected] = useState([0, 0]);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);
  const [usedHint, setUsedHint] = useState(false);

  const startNewPuzzle = useCallback((nextSize) => {
    const p = generateKenKen(nextSize);
    setPuzzle(p);
    setGrid(Array.from({ length: nextSize }, () => Array(nextSize).fill(0)));
    setSelected([0, 0]);
    setStatus(null);
    setHasWon(false);
    setUsedHint(false);
  }, []);

  const handleSizeChange = (nextSize) => {
    setSize(nextSize);
    startNewPuzzle(nextSize);
  };

  const checkWin = useCallback(
    (nextGrid, currPuzzle, hintFlag) => {
      const n = currPuzzle.size;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (nextGrid[r][c] === 0) return;
        }
      }

      // Check rows & cols uniqueness
      for (let i = 0; i < n; i++) {
        const rowSet = new Set(nextGrid[i]);
        const colSet = new Set(nextGrid.map((row) => row[i]));
        if (rowSet.size !== n || colSet.size !== n) {
          setStatus({ type: 'error', msg: 'Ada nombor berulang dalam baris atau lajur. Semak petak merah!' });
          return;
        }
      }

      // Check every cage target
      for (const cage of currPuzzle.cages) {
        const vals = cage.cells.map(([r, c]) => nextGrid[r][c]);
        const res = evaluateCage(vals, cage.op);
        if (res !== cage.target) {
          setStatus({
            type: 'error',
            msg: `Kumpulan "${cage.label}" belum menepati sasaran. Semak semula operasi dalam kumpulan tersebut!`,
          });
          return;
        }
      }

      setHasWon(true);
      setSolvedCount((c) => c + 1);
      const base = n === 5 ? 18 : 12;
      const fullReward = hintFlag ? Math.floor(base / 2) : base;
      const reward = onWin?.(fullReward, `KenKen ${n}×${n}`) ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Tahniah! Grid KenKen ${n}×${n} diselesaikan dengan sempurna! (+${reward} mata 🌟)`,
      });
    },
    [onWin]
  );

  const setCellValue = useCallback(
    (val) => {
      if (hasWon || !selected) return;
      const [sr, sc] = selected;
      setGrid((prev) => {
        const next = prev.map((row, r) => row.map((cell, c) => (r === sr && c === sc ? val : cell)));
        setStatus(null);
        checkWin(next, puzzle, usedHint);
        return next;
      });
    },
    [hasWon, selected, puzzle, usedHint, checkWin]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (hasWon) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= size) {
        setCellValue(num);
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        setCellValue(0);
      } else if (e.key === 'ArrowUp' && selected) {
        e.preventDefault();
        setSelected(([r, c]) => [Math.max(0, r - 1), c]);
      } else if (e.key === 'ArrowDown' && selected) {
        e.preventDefault();
        setSelected(([r, c]) => [Math.min(size - 1, r + 1), c]);
      } else if (e.key === 'ArrowLeft' && selected) {
        e.preventDefault();
        setSelected(([r, c]) => [r, Math.max(0, c - 1)]);
      } else if (e.key === 'ArrowRight' && selected) {
        e.preventDefault();
        setSelected(([r, c]) => [r, Math.min(size - 1, c + 1)]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasWon, size, selected, setCellValue]);

  const handleHint = () => {
    if (hasWon) return;
    // Fill selected cell if empty or wrong, otherwise first empty cell
    const empties = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== puzzle.solution[r][c]) empties.push([r, c]);
      }
    }
    if (empties.length === 0) return;

    const targetCell =
      selected && grid[selected[0]][selected[1]] !== puzzle.solution[selected[0]][selected[1]]
        ? selected
        : empties[0];

    const [hr, hc] = targetCell;
    const hintVal = puzzle.solution[hr][hc];
    setUsedHint(true);
    setSelected([hr, hc]);
    setGrid((prev) => {
      const next = prev.map((row, r) => row.map((cell, c) => (r === hr && c === hc ? hintVal : cell)));
      checkWin(next, puzzle, true);
      return next;
    });
  };

  const hasConflict = (r, c) => {
    const val = grid[r][c];
    if (val === 0) return false;
    for (let i = 0; i < size; i++) {
      if (i !== c && grid[r][i] === val) return true;
      if (i !== r && grid[i][c] === val) return true;
    }
    return false;
  };

  const clueAnchorMap = {};
  puzzle.cages.forEach((cage) => {
    const [ar, ac] = cage.cells[0];
    clueAnchorMap[`${ar}-${ac}`] = cage.label;
  });

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🧩 KenKen Mini</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Isi nombor 1 hingga {size} tanpa ulangan baris/lajur & capai sasaran setiap blok tebal.
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${size === 4 ? 'active' : ''}`} onClick={() => handleSizeChange(4)}>
            Grid 4×4
          </button>
          <button type="button" className={`game-pill ${size === 5 ? 'active' : ''}`} onClick={() => handleSizeChange(5)}>
            Grid 5×5
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="game-badge game-badge-indigo">
            <Sparkles size={14} /> Selesai: {solvedCount}
          </span>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNewPuzzle(size)}>
            <RefreshCw size={15} /> Teka-teki Baharu
          </button>
        </div>

        <div
          className="kenken-board"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((val, c) => {
              const currCage = puzzle.cageMap[r][c];
              const borderTop = r === 0 || puzzle.cageMap[r - 1][c] !== currCage ? '3px solid #1e293b' : '1px solid #cbd5e1';
              const borderBottom = r === size - 1 || puzzle.cageMap[r + 1][c] !== currCage ? '3px solid #1e293b' : '1px solid #cbd5e1';
              const borderLeft = c === 0 || puzzle.cageMap[r][c - 1] !== currCage ? '3px solid #1e293b' : '1px solid #cbd5e1';
              const borderRight = c === size - 1 || puzzle.cageMap[r][c + 1] !== currCage ? '3px solid #1e293b' : '1px solid #cbd5e1';

              const isSel = selected && selected[0] === r && selected[1] === c;
              const conflict = hasConflict(r, c);
              const clue = clueAnchorMap[`${r}-${c}`];

              return (
                <div
                  key={`${r}-${c}`}
                  className={`kenken-cell ${hasWon ? 'solved-cell' : conflict ? 'conflict' : isSel ? 'selected' : ''}`}
                  style={{ borderTop, borderBottom, borderLeft, borderRight }}
                  onClick={() => setSelected([r, c])}
                >
                  {clue && <span className="kenken-clue">{clue}</span>}
                  <span>{val !== 0 ? val : ''}</span>
                </div>
              );
            })
          )}
        </div>

        {/* Pad Nombor */}
        <div className="kenken-numpad">
          {Array.from({ length: size }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              className="kenken-num-btn"
              disabled={hasWon}
              onClick={() => setCellValue(num)}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            className="kenken-num-btn"
            disabled={hasWon}
            onClick={() => setCellValue(0)}
            title="Padam petak"
          >
            <Eraser size={18} />
          </button>
        </div>

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {status.type === 'success' && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNewPuzzle(size)}>
                Grid Seterusnya →
              </button>
            )}
          </div>
        )}

        <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            onClick={() => {
              setGrid(Array.from({ length: size }, () => Array(size).fill(0)));
              setStatus(null);
              setHasWon(false);
            }}
          >
            <RotateCcw size={15} /> Kosongkan Grid
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={handleHint} disabled={hasWon}>
            <Lightbulb size={15} /> Petunjuk 1 Petak
          </button>
        </div>
      </div>
    </div>
  );
}
