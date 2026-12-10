import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, RotateCcw, Lightbulb, Sparkles, Eraser } from 'lucide-react';

// Base Lo Shu centered at 0: values -4..+4, magic sum = 0
const BASE_MAGIC = [
  [-3, 4, -1],
  [2, 0, -2],
  [1, -4, 3],
];

function transformSquare(base, offset) {
  let sq = base.map((r) => [...r]);
  const rotations = Math.floor(Math.random() * 4);
  for (let i = 0; i < rotations; i++) {
    sq = [
      [sq[2][0], sq[1][0], sq[0][0]],
      [sq[2][1], sq[1][1], sq[0][1]],
      [sq[2][2], sq[1][2], sq[0][2]],
    ];
  }
  if (Math.random() < 0.5) {
    sq = sq.map((r) => [...r].reverse());
  }
  return sq.map((r) => r.map((v) => v + offset));
}

function generateMagicPuzzle(offsetMode) {
  const offset = offsetMode === 'zero' ? 0 : [-2, -1, 1, 2][Math.floor(Math.random() * 4)];
  const solution = transformSquare(BASE_MAGIC, offset);
  const magicSum = offset * 3;

  // Reveal 3 strategic clues (not all in one line)
  const cluePositions = [
    [0, 1],
    [1, 1],
    [2, 0],
  ];
  const fixedMask = Array.from({ length: 3 }, (_, r) =>
    Array.from({ length: 3 }, (__, c) =>
      cluePositions.some(([cr, cc]) => cr === r && cc === c)
    )
  );

  const initialGrid = solution.map((row, r) =>
    row.map((val, c) => (fixedMask[r][c] ? val : null))
  );

  const bank = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (!fixedMask[r][c]) bank.push(solution[r][c]);
    }
  }
  bank.sort((a, b) => a - b);

  return { solution, fixedMask, initialGrid, magicSum, bank };
}

export default function SegiEmpatAjaibGame({ onBack, onWin }) {
  const [offsetMode, setOffsetMode] = useState('zero'); // 'zero' | 'shifted'
  const [puzzle, setPuzzle] = useState(() => generateMagicPuzzle('zero'));
  const [grid, setGrid] = useState(() => puzzle.initialGrid.map((r) => [...r]));
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((mode) => {
    const p = generateMagicPuzzle(mode);
    setPuzzle(p);
    setGrid(p.initialGrid.map((r) => [...r]));
    setSelected(null);
    setStatus(null);
    setHasWon(false);
    setUsedHint(false);
  }, []);

  const handleModeChange = (mode) => {
    setOffsetMode(mode);
    startNew(mode);
  };

  const checkSolved = (nextGrid, currPuzzle, hintFlag) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (nextGrid[r][c] === null) return;
      }
    }

    const target = currPuzzle.magicSum;
    for (let i = 0; i < 3; i++) {
      const rowSum = nextGrid[i][0] + nextGrid[i][1] + nextGrid[i][2];
      const colSum = nextGrid[0][i] + nextGrid[1][i] + nextGrid[2][i];
      if (rowSum !== target || colSum !== target) {
        setStatus({
          type: 'error',
          msg: `Belum seimbang! Semua baris, lajur, dan pepenjuru mesti berjumlah ${target}.`,
        });
        return;
      }
    }
    const diag1 = nextGrid[0][0] + nextGrid[1][1] + nextGrid[2][2];
    const diag2 = nextGrid[0][2] + nextGrid[1][1] + nextGrid[2][0];
    if (diag1 !== target || diag2 !== target) {
      setStatus({
        type: 'error',
        msg: `Baris dan lajur betul, tetapi pepenjuru belum berjumlah ${target}!`,
      });
      return;
    }

    setHasWon(true);
    setSolvedCount((c) => c + 1);
    const fullReward = hintFlag ? 5 : 10;
    const reward = onWin?.(fullReward, 'Segi Empat Ajaib Integer') ?? fullReward;
    setStatus({
      type: 'success',
      msg: `Cemerlang! Semua baris, lajur & pepenjuru berjumlah ${target}! (+${reward} mata 🌟)`,
    });
  };

  const usedNumbers = new Set();
  grid.forEach((row, r) =>
    row.forEach((val, c) => {
      if (!puzzle.fixedMask[r][c] && val !== null) usedNumbers.add(val);
    })
  );

  const placeNumber = (num) => {
    if (hasWon || !selected) return;
    const [sr, sc] = selected;
    if (puzzle.fixedMask[sr][sc]) return;

    const nextGrid = grid.map((row, r) =>
      row.map((val, c) => {
        if (r === sr && c === sc) return num;
        if (num !== null && !puzzle.fixedMask[r][c] && val === num) return null;
        return val;
      })
    );
    setGrid(nextGrid);
    setStatus(null);
    checkSolved(nextGrid, puzzle, usedHint);
  };

  const handleHint = () => {
    if (hasWon) return;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (!puzzle.fixedMask[r][c] && grid[r][c] !== puzzle.solution[r][c]) {
          setUsedHint(true);
          const nextGrid = grid.map((row, rr) =>
            row.map((val, cc) => (rr === r && cc === c ? puzzle.solution[r][c] : val))
          );
          setGrid(nextGrid);
          setSelected([r, c]);
          checkSolved(nextGrid, puzzle, true);
          return;
        }
      }
    }
  };

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🧮 Segi Empat Ajaib Integer</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Lengkapkan grid 3×3 supaya jumlah setiap baris, lajur, dan pepenjuru sama dengan Jumlah Ajaib.
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${offsetMode === 'zero' ? 'active' : ''}`} onClick={() => handleModeChange('zero')}>
            Jumlah = 0 (−4 hingga +4)
          </button>
          <button type="button" className={`game-pill ${offsetMode === 'shifted' ? 'active' : ''}`} onClick={() => handleModeChange('shifted')}>
            Sasaran Rawak
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex gap-2">
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Selesai: {solvedCount}
            </span>
            <span className="game-badge game-badge-emerald">
              Jumlah Ajaib = {puzzle.magicSum > 0 ? `+${puzzle.magicSum}` : puzzle.magicSum}
            </span>
          </div>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(offsetMode)}>
            <RefreshCw size={15} /> Soalan Baharu
          </button>
        </div>

        <div className="magic3-grid">
          {grid.map((row, r) =>
            row.map((val, c) => {
              const isFixed = puzzle.fixedMask[r][c];
              const isSel = selected && selected[0] === r && selected[1] === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={`magic3-cell ${isFixed ? 'fixed' : isSel ? 'selected' : ''}`}
                  disabled={isFixed || hasWon}
                  onClick={() => setSelected([r, c])}
                >
                  {val === null ? '?' : val > 0 ? `+${val}` : val}
                </button>
              );
            })
          )}
        </div>

        <div className="kenken-numpad">
          {puzzle.bank.map((num) => {
            const isUsed = usedNumbers.has(num);
            return (
              <button
                key={num}
                type="button"
                className="kenken-num-btn"
                disabled={hasWon || !selected}
                style={isUsed ? { opacity: 0.45 } : undefined}
                onClick={() => placeNumber(num)}
              >
                {num > 0 ? `+${num}` : num}
              </button>
            );
          })}
          <button
            type="button"
            className="kenken-num-btn"
            disabled={hasWon || !selected}
            onClick={() => placeNumber(null)}
            title="Padam petak"
          >
            <Eraser size={18} />
          </button>
        </div>

        <p className="text-center text-muted" style={{ fontSize: '0.85rem', margin: 0 }}>
          {!selected ? 'Klik satu petak kosong (?) dahulu, kemudian pilih integer di bawah.' : 'Pilih integer daripada bank nombor untuk diisikan ke petak dipilih.'}
        </p>

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {status.type === 'success' && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(offsetMode)}>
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
              setGrid(puzzle.initialGrid.map((r) => [...r]));
              setStatus(null);
              setHasWon(false);
            }}
          >
            <RotateCcw size={15} /> Kosongkan
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={handleHint} disabled={hasWon}>
            <Lightbulb size={15} /> Petunjuk 1 Petak
          </button>
        </div>
      </div>
    </div>
  );
}
