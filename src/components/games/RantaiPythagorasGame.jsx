import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, CheckCircle, Lightbulb, Sparkles } from 'lucide-react';

// Curated 2-triangle and 3-triangle connected Pythagorean chains (all clean integers)
const CHAINS_2 = [
  {
    steps: [
      { leg1: 3, leg2: 4, hyp: 5, ask: 'hyp', label1: '3', label2: '4', labelHyp: 'x' },
      { leg1: 5, leg2: 12, hyp: 13, ask: 'hyp', label1: 'x', label2: '12', labelHyp: 'y' },
    ],
    answers: [5, 13],
    hint: 'Segi tiga 1: x = √(3² + 4²) = √25 = 5. Kemudian guna x = 5 dalam segi tiga 2: y = √(5² + 12²).',
  },
  {
    steps: [
      { leg1: 6, leg2: 8, hyp: 10, ask: 'hyp', label1: '6', label2: '8', labelHyp: 'x' },
      { leg1: 10, leg2: 24, hyp: 26, ask: 'hyp', label1: 'x', label2: '24', labelHyp: 'y' },
    ],
    answers: [10, 26],
    hint: 'Segi tiga 1: x = √(6² + 8²) = √100 = 10. Kemudian y = √(10² + 24²).',
  },
  {
    steps: [
      { leg1: 9, leg2: 12, hyp: 15, ask: 'hyp', label1: '9', label2: '12', labelHyp: 'x' },
      { leg1: 15, leg2: 8, hyp: 17, ask: 'hyp', label1: 'x', label2: '8', labelHyp: 'y' },
    ],
    answers: [15, 17],
    hint: 'Segi tiga 1: x = √(9² + 12²) = √225 = 15. Kemudian y = √(15² + 8²).',
  },
  {
    steps: [
      { leg1: 12, leg2: 16, hyp: 20, ask: 'hyp', label1: '12', label2: '16', labelHyp: 'x' },
      { leg1: 20, leg2: 21, hyp: 29, ask: 'hyp', label1: 'x', label2: '21', labelHyp: 'y' },
    ],
    answers: [20, 29],
    hint: 'Segi tiga 1: x = √(12² + 16²) = √400 = 20. Kemudian y = √(20² + 21²).',
  },
  {
    // Cari sisi pendek pada langkah kedua (c² - a²)
    steps: [
      { leg1: 3, leg2: 4, hyp: 5, ask: 'hyp', label1: '3', label2: '4', labelHyp: 'x' },
      { leg1: 5, leg2: 12, hyp: 13, ask: 'leg2', label1: 'x', label2: 'y', labelHyp: '13' },
    ],
    answers: [5, 12],
    hint: 'Segi tiga 1: x = √(3² + 4²) = 5. Segi tiga 2 diberi hipotenus 13, jadi tolak: y = √(13² − 5²).',
  },
];

const CHAINS_3 = [
  {
    steps: [
      { leg1: 9, leg2: 12, hyp: 15, ask: 'hyp', label1: '9', label2: '12', labelHyp: 'x' },
      { leg1: 15, leg2: 20, hyp: 25, ask: 'hyp', label1: 'x', label2: '20', labelHyp: 'y' },
      { leg1: 7, leg2: 24, hyp: 25, ask: 'leg2', label1: '7', label2: 'z', labelHyp: 'y' },
    ],
    answers: [15, 25, 24],
    hint: 'x = √(9²+12²) = 15 → y = √(15²+20²) = 25 → z = √(25²−7²).',
  },
  {
    steps: [
      { leg1: 3, leg2: 4, hyp: 5, ask: 'hyp', label1: '3', label2: '4', labelHyp: 'x' },
      { leg1: 5, leg2: 12, hyp: 13, ask: 'leg2', label1: 'x', label2: 'y', labelHyp: '13' },
      { leg1: 12, leg2: 16, hyp: 20, ask: 'hyp', label1: 'y', label2: '16', labelHyp: 'z' },
    ],
    answers: [5, 12, 20],
    hint: 'x = √(3²+4²) = 5 → y = √(13²−5²) = 12 → z = √(12²+16²).',
  },
  {
    steps: [
      { leg1: 6, leg2: 8, hyp: 10, ask: 'hyp', label1: '6', label2: '8', labelHyp: 'x' },
      { leg1: 10, leg2: 24, hyp: 26, ask: 'leg2', label1: 'x', label2: 'y', labelHyp: '26' },
      { leg1: 24, leg2: 7, hyp: 25, ask: 'hyp', label1: 'y', label2: '7', labelHyp: 'z' },
    ],
    answers: [10, 24, 25],
    hint: 'x = √(6²+8²) = 10 → y = √(26²−10²) = 24 → z = √(24²+7²).',
  },
  {
    steps: [
      { leg1: 8, leg2: 15, hyp: 17, ask: 'leg2', label1: '8', label2: 'x', labelHyp: '17' },
      { leg1: 15, leg2: 20, hyp: 25, ask: 'hyp', label1: 'x', label2: '20', labelHyp: 'y' },
      { leg1: 7, leg2: 24, hyp: 25, ask: 'leg2', label1: '7', label2: 'z', labelHyp: 'y' },
    ],
    answers: [15, 25, 24],
    hint: 'x = √(17²−8²) = 15 → y = √(15²+20²) = 25 → z = √(25²−7²).',
  },
];

function pickChain(mode, prevIdx = -1) {
  const pool = mode === '3step' ? CHAINS_3 : CHAINS_2;
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === prevIdx) {
    idx = (idx + 1) % pool.length;
  }
  return { chain: pool[idx], idx };
}

export default function RantaiPythagorasGame({ onBack, onWin }) {
  const [mode, setMode] = useState('2step'); // '2step' | '3step'
  const [chainState, setChainState] = useState(() => pickChain('2step'));
  const [inputs, setInputs] = useState(() => Array(2).fill(''));
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((nextMode = mode, prevIdx = chainState.idx) => {
    const picked = pickChain(nextMode, prevIdx);
    setChainState(picked);
    setInputs(Array(picked.chain.steps.length).fill(''));
    setShowHint(false);
    setUsedHint(false);
    setStatus(null);
    setHasWon(false);
  }, [mode, chainState.idx]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    startNew(nextMode, -1);
  };

  const handleCheck = (e) => {
    e.preventDefault();
    if (hasWon) return;

    const varNames = ['x', 'y', 'z'];
    for (let i = 0; i < chainState.chain.answers.length; i++) {
      if (inputs[i] === '') {
        setStatus({ type: 'error', msg: `Sila isi semua nilai (${varNames.slice(0, chainState.chain.answers.length).join(', ')}).` });
        return;
      }
      if (Number(inputs[i]) !== chainState.chain.answers[i]) {
        setStatus({
          type: 'error',
          msg: `Nilai ${varNames[i]} pada Segi Tiga #${i + 1} belum tepat. Semak semula rumus a² + b² = c²!`,
        });
        return;
      }
    }

    setHasWon(true);
    setSolvedCount((c) => c + 1);
    const base = mode === '3step' ? 16 : 10;
    const fullReward = usedHint ? Math.floor(base / 2) : base;
    const reward = onWin?.(fullReward, 'Rantai Jambatan Pythagoras') ?? fullReward;
    setStatus({
      type: 'success',
      msg: `Tahniah! Semua jambatan segi tiga bersambung tepat! (+${reward} mata 🌟)`,
    });
  };

  const steps = chainState.chain.steps;
  const varNames = ['x', 'y', 'z'];
  const svgW = steps.length === 3 ? 440 : 320;

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🌉 Rantai Jambatan Pythagoras</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Selesaikan panjang sisi segi tiga pertama (x), kemudian sambungkan nilai itu untuk membuka segi tiga seterusnya!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === '2step' ? 'active' : ''}`} onClick={() => handleModeChange('2step')}>
            2 Segi Tiga
          </button>
          <button type="button" className={`game-pill ${mode === '3step' ? 'active' : ''}`} onClick={() => handleModeChange('3step')}>
            3 Segi Tiga (Cabaran)
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="game-badge game-badge-indigo">
            <Sparkles size={14} /> Jambatan Selesai: {solvedCount}
          </span>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
            <RefreshCw size={15} /> Jambatan Baharu
          </button>
        </div>

        {/* Visual Chain of Right Triangles */}
        <div style={{ display: 'flex', justifyContent: 'center', overflowX: 'auto' }}>
          <svg viewBox={`0 0 ${svgW} 195`} style={{ width: '100%', maxWidth: `${svgW}px`, height: 'auto', background: '#f8fafc', borderRadius: '1rem', border: '1.5px solid #e2e8f0' }}>
            {steps.map((st, idx) => {
              const x0 = 26 + idx * 134;
              const yBase = 152;
              const w = 96;
              const h = 88;
              const fillColors = ['rgba(99,102,241,0.12)', 'rgba(236,72,153,0.12)', 'rgba(16,185,129,0.12)'];
              const strokeColors = ['#6366f1', '#ec4899', '#10b981'];
              const col = strokeColors[idx % 3];

              return (
                <g key={idx}>
                  {/* Right triangle polygon */}
                  <polygon
                    points={`${x0},${yBase} ${x0 + w},${yBase} ${x0},${yBase - h}`}
                    fill={fillColors[idx % 3]}
                    stroke={col}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  {/* Right-angle marker */}
                  <polyline
                    points={`${x0},${yBase - 12} ${x0 + 12},${yBase - 12} ${x0 + 12},${yBase}`}
                    fill="none"
                    stroke={col}
                    strokeWidth="2"
                  />
                  {/* Title */}
                  <text x={x0 + 36} y="32" textAnchor="middle" fontSize="11" fontWeight="800" fill="#475569">
                    Segi Tiga #{idx + 1}
                  </text>
                  {/* Vertical leg (label1) */}
                  <text x={x0 - 8} y={yBase - h / 2 + 4} textAnchor="end" fontSize="13" fontWeight="800" fill={st.label1.match(/[xyz]/) ? '#db2777' : '#1e293b'}>
                    {st.label1}
                  </text>
                  {/* Horizontal leg (label2) */}
                  <text x={x0 + w / 2} y={yBase + 18} textAnchor="middle" fontSize="13" fontWeight="800" fill={st.label2.match(/[xyz]/) ? '#db2777' : '#1e293b'}>
                    {st.label2}
                  </text>
                  {/* Hypotenuse (labelHyp) */}
                  <text x={x0 + w / 2 + 16} y={yBase - h / 2 - 4} textAnchor="start" fontSize="13.5" fontWeight="800" fill={st.labelHyp.match(/[xyz]/) ? '#4f46e5' : '#1e293b'}>
                    {st.labelHyp}
                  </text>
                  {/* Connector arrow */}
                  {idx < steps.length - 1 && (
                    <text x={x0 + w + 17} y={yBase - 36} textAnchor="middle" fontSize="16" fontWeight="800" fill="#94a3b8">
                      →
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <form onSubmit={handleCheck} className="flex flex-col gap-4">
          <div className="algebra-inputs-grid">
            {steps.map((_, idx) => (
              <div key={idx} className="algebra-shape-card">
                <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--primary-color)' }}>
                  Segi Tiga #{idx + 1} ({varNames[idx]})
                </span>
                <input
                  type="number"
                  className="input-field"
                  style={{ width: '78px', padding: '0.45rem', textAlign: 'center', fontWeight: 800 }}
                  placeholder={`${varNames[idx]} = ?`}
                  value={inputs[idx]}
                  disabled={hasWon}
                  onChange={(e) => {
                    const val = e.target.value;
                    setInputs((prev) => prev.map((it, i) => (i === idx ? val : it)));
                    setStatus(null);
                  }}
                />
              </div>
            ))}
          </div>

          {showHint && (
            <div className="game-feedback info">
              <span>💡 {chainState.chain.hint}</span>
            </div>
          )}

          {status && (
            <div className={`game-feedback ${status.type}`}>
              <span>{status.msg}</span>
              {status.type === 'success' && (
                <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
                  Jambatan Seterusnya →
                </button>
              )}
            </div>
          )}

          <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
            {!hasWon && (
              <button type="submit" className="btn btn-primary">
                <CheckCircle size={18} /> Semak Jambatan
              </button>
            )}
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
              <Lightbulb size={15} /> {showHint ? 'Tutup Petunjuk' : 'Petunjuk (50% mata)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
