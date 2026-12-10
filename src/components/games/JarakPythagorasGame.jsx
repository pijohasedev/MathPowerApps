import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, CheckCircle, Sparkles, Eye } from 'lucide-react';

// Guaranteed integer Pythagorean triples fitting nicely on a [-7..7] or [-8..8] grid
const TRIPLES = [
  { a: 3, b: 4, c: 5 },
  { a: 6, b: 8, c: 10 },
  { a: 5, b: 12, c: 13 },
  { a: 8, b: 6, c: 10 },
  { a: 4, b: 3, c: 5 },
  { a: 12, b: 5, c: 13 },
];

function generateDistancePuzzle() {
  const t = TRIPLES[Math.floor(Math.random() * TRIPLES.length)];
  // Place A and B inside [-7..7] so B - A = (±a, ±b)
  const dirX = Math.random() < 0.5 ? 1 : -1;
  const dirY = Math.random() < 0.5 ? 1 : -1;

  const minX = dirX > 0 ? -7 : -7 + t.a;
  const maxX = dirX > 0 ? 7 - t.a : 7;
  const minY = dirY > 0 ? -7 : -7 + t.b;
  const maxY = dirY > 0 ? 7 - t.b : 7;

  const x1 = Math.floor(Math.random() * (maxX - minX + 1)) + minX;
  const y1 = Math.floor(Math.random() * (maxY - minY + 1)) + minY;
  const x2 = x1 + dirX * t.a;
  const y2 = y1 + dirY * t.b;

  return {
    A: { x: x1, y: y1 },
    B: { x: x2, y: y2 },
    dx: t.a,
    dy: t.b,
    hyp: t.c,
  };
}

export default function JarakPythagorasGame({ onBack, onWin }) {
  const [mode, setMode] = useState('visual'); // 'visual' | 'cabaran'
  const [puzzle, setPuzzle] = useState(() => generateDistancePuzzle());
  const [ansA, setAnsA] = useState('');
  const [ansB, setAnsB] = useState('');
  const [ansC, setAnsC] = useState('');
  const [showTriangle, setShowTriangle] = useState(true);
  const [usedHint, setUsedHint] = useState(false);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((nextMode = mode) => {
    setPuzzle(generateDistancePuzzle());
    setAnsA('');
    setAnsB('');
    setAnsC('');
    setShowTriangle(nextMode === 'visual');
    setUsedHint(false);
    setStatus(null);
    setHasWon(false);
  }, [mode]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    startNew(nextMode);
  };

  const handleCheck = (e) => {
    e.preventDefault();
    if (hasWon) return;

    if (ansA === '' || ansB === '' || ansC === '') {
      setStatus({ type: 'error', msg: 'Sila isi nilai jarak mengufuk (a), mencancang (b), dan jarak terus (c).' });
      return;
    }

    const uA = Number(ansA);
    const uB = Number(ansB);
    const uC = Number(ansC);

    if (uA !== puzzle.dx) {
      setStatus({
        type: 'error',
        msg: `Jarak mengufuk a = |x₂ − x₁| = |${puzzle.B.x} − (${puzzle.A.x})| bukan ${uA}. Cuba kira semula!`,
      });
      return;
    }
    if (uB !== puzzle.dy) {
      setStatus({
        type: 'error',
        msg: `Jarak mencancang b = |y₂ − y₁| = |${puzzle.B.y} − (${puzzle.A.y})| bukan ${uB}. Cuba kira semula!`,
      });
      return;
    }
    if (uC !== puzzle.hyp) {
      setStatus({
        type: 'error',
        msg: `Gunakan Teorem Pythagoras: c² = ${puzzle.dx}² + ${puzzle.dy}² = ${puzzle.dx ** 2 + puzzle.dy ** 2}. Apakah punca kuasa duanya?`,
      });
      return;
    }

    setHasWon(true);
    setShowTriangle(true);
    setSolvedCount((cnt) => cnt + 1);
    const base = mode === 'cabaran' ? 14 : 10;
    const fullReward = usedHint ? Math.floor(base / 2) : base;
    const reward = onWin?.(fullReward, 'Laluan Terpendek Pythagoras') ?? fullReward;
    setStatus({
      type: 'success',
      msg: `Tepat sekali! ${puzzle.dx}² + ${puzzle.dy}² = ${puzzle.hyp}², maka jarak terpendek AB = ${puzzle.hyp} unit! (+${reward} mata 🌟)`,
    });
  };

  // Grid [-8..8] mapped onto 360x360
  const toSvgX = (x) => 180 + x * 19;
  const toSvgY = (y) => 180 - y * 19;
  const corner = { x: puzzle.B.x, y: puzzle.A.y };

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">📐 Laluan Terpendek Koordinat</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Bentuk segi tiga bersudut tegak antara titik A dan B, kemudian kira jarak terpendek menggunakan Teorem Pythagoras!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'visual' ? 'active' : ''}`} onClick={() => handleModeChange('visual')}>
            Visual Segi Tiga
          </button>
          <button type="button" className={`game-pill ${mode === 'cabaran' ? 'active' : ''}`} onClick={() => handleModeChange('cabaran')}>
            Cabaran Koordinat
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Selesai: {solvedCount}
            </span>
            <span className="game-badge game-badge-pink">
              A({puzzle.A.x}, {puzzle.A.y})  →  B({puzzle.B.x}, {puzzle.B.y})
            </span>
          </div>

          <div className="flex gap-2">
            {!showTriangle && (
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }}
                onClick={() => {
                  setShowTriangle(true);
                  setUsedHint(true);
                }}
              >
                <Eye size={14} /> Tunjuk Segi Tiga (50% mata)
              </button>
            )}
            <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
              <RefreshCw size={15} /> Soalan Baharu
            </button>
          </div>
        </div>

        <div className="cartesian-wrap">
          <svg viewBox="0 0 360 360" className="cartesian-svg">
            {Array.from({ length: 17 }, (_, i) => i - 8).map((v) => (
              <g key={v}>
                <line x1={toSvgX(v)} y1="28" x2={toSvgX(v)} y2="332" stroke={v === 0 ? '#475569' : '#e2e8f0'} strokeWidth={v === 0 ? '2' : '1'} />
                <line x1="28" y1={toSvgY(v)} x2="332" y2={toSvgY(v)} stroke={v === 0 ? '#475569' : '#e2e8f0'} strokeWidth={v === 0 ? '2' : '1'} />
                {v !== 0 && v % 2 === 0 && (
                  <>
                    <text x={toSvgX(v)} y={toSvgY(0) + 11} textAnchor="middle" fontSize="8.5" fill="#64748b" fontWeight="700">{v}</text>
                    <text x={toSvgX(0) - 7} y={toSvgY(v) + 3} textAnchor="end" fontSize="8.5" fill="#64748b" fontWeight="700">{v}</text>
                  </>
                )}
              </g>
            ))}

            {/* Right triangle helper legs */}
            {showTriangle && (
              <>
                <line
                  x1={toSvgX(puzzle.A.x)}
                  y1={toSvgY(puzzle.A.y)}
                  x2={toSvgX(corner.x)}
                  y2={toSvgY(corner.y)}
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
                <line
                  x1={toSvgX(corner.x)}
                  y1={toSvgY(corner.y)}
                  x2={toSvgX(puzzle.B.x)}
                  y2={toSvgY(puzzle.B.y)}
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
                <circle cx={toSvgX(corner.x)} cy={toSvgY(corner.y)} r="4" fill="#64748b" />
              </>
            )}

            {/* Direct shortest line AB */}
            <line
              x1={toSvgX(puzzle.A.x)}
              y1={toSvgY(puzzle.A.y)}
              x2={toSvgX(puzzle.B.x)}
              y2={toSvgY(puzzle.B.y)}
              stroke="#6366f1"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Points A & B */}
            <circle cx={toSvgX(puzzle.A.x)} cy={toSvgY(puzzle.A.y)} r="6.5" fill="#6366f1" stroke="white" strokeWidth="2" />
            <text x={toSvgX(puzzle.A.x) + 8} y={toSvgY(puzzle.A.y) - 7} fontSize="10.5" fontWeight="800" fill="#3730a3">
              A({puzzle.A.x},{puzzle.A.y})
            </text>

            <circle cx={toSvgX(puzzle.B.x)} cy={toSvgY(puzzle.B.y)} r="6.5" fill="#ec4899" stroke="white" strokeWidth="2" />
            <text x={toSvgX(puzzle.B.x) + 8} y={toSvgY(puzzle.B.y) - 7} fontSize="10.5" fontWeight="800" fill="#be185d">
              B({puzzle.B.x},{puzzle.B.y})
            </text>
          </svg>
        </div>

        <form onSubmit={handleCheck} className="flex flex-col gap-4">
          <div className="algebra-inputs-grid">
            <div className="algebra-shape-card" style={{ background: '#ecfdf5', borderColor: '#a7f3d0' }}>
              <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#065f46' }}>Jarak Mengufuk (a = |Δx|)</span>
              <input
                type="number"
                className="input-field"
                style={{ width: '74px', padding: '0.4rem', textAlign: 'center', fontWeight: 800 }}
                placeholder="a"
                value={ansA}
                disabled={hasWon}
                onChange={(e) => setAnsA(e.target.value)}
              />
            </div>

            <div className="algebra-shape-card" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
              <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#92400e' }}>Jarak Mencancang (b = |Δy|)</span>
              <input
                type="number"
                className="input-field"
                style={{ width: '74px', padding: '0.4rem', textAlign: 'center', fontWeight: 800 }}
                placeholder="b"
                value={ansB}
                disabled={hasWon}
                onChange={(e) => setAnsB(e.target.value)}
              />
            </div>

            <div className="algebra-shape-card" style={{ background: '#eef2ff', borderColor: '#c7d2fe' }}>
              <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#3730a3' }}>Jarak Terus (c = √(a²+b²))</span>
              <input
                type="number"
                className="input-field"
                style={{ width: '74px', padding: '0.4rem', textAlign: 'center', fontWeight: 800 }}
                placeholder="c"
                value={ansC}
                disabled={hasWon}
                onChange={(e) => setAnsC(e.target.value)}
              />
            </div>
          </div>

          {status && (
            <div className={`game-feedback ${status.type}`}>
              <span>{status.msg}</span>
              {status.type === 'success' && (
                <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
                  Soalan Seterusnya →
                </button>
              )}
            </div>
          )}

          {!hasWon && (
            <div className="flex justify-center">
              <button type="submit" className="btn btn-primary">
                <CheckCircle size={18} /> Semak Jarak Pythagoras
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
