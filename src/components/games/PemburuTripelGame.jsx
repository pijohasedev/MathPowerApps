import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, CheckCircle, Lightbulb, Sparkles } from 'lucide-react';

const BASE_TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [7, 24, 25],
];

const EXTRA_TRIPLES = [
  [9, 12, 15],
  [12, 16, 20],
  [15, 20, 25],
  [10, 24, 26],
  [20, 21, 29],
];

function isPythagoreanTriple(a, b, c) {
  const [s1, s2, hyp] = [a, b, c].sort((x, y) => x - y);
  return s1 * s1 + s2 * s2 === hyp * hyp;
}

function generateBoard(mode) {
  const pool = mode === 'cabaran' ? [...BASE_TRIPLES, ...EXTRA_TRIPLES] : BASE_TRIPLES;
  const targetTriple = pool[Math.floor(Math.random() * pool.length)];
  const totalCards = mode === 'cabaran' ? 8 : 6;
  const chosen = [...targetTriple];

  const maxVal = mode === 'cabaran' ? 30 : 25;
  while (chosen.length < totalCards) {
    const cand = Math.floor(Math.random() * (maxVal - 2)) + 2;
    if (!chosen.includes(cand)) {
      chosen.push(cand);
    }
  }

  chosen.sort(() => Math.random() - 0.5);
  return { cards: chosen, hintNum: targetTriple[0] };
}

export default function PemburuTripelGame({ onBack, onWin }) {
  const [mode, setMode] = useState('asas'); // 'asas' | 'cabaran'
  const [puzzle, setPuzzle] = useState(() => generateBoard('asas'));
  const [selectedIndices, setSelectedIndices] = useState([]);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((nextMode = mode) => {
    setPuzzle(generateBoard(nextMode));
    setSelectedIndices([]);
    setShowHint(false);
    setUsedHint(false);
    setStatus(null);
    setHasWon(false);
  }, [mode]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    startNew(nextMode);
  };

  const toggleCard = (idx) => {
    if (hasWon) return;
    setStatus(null);
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 3) return [...prev.slice(1), idx];
      return [...prev, idx];
    });
  };

  const handleCheck = () => {
    if (hasWon) return;
    if (selectedIndices.length !== 3) {
      setStatus({ type: 'error', msg: 'Sila pilih tepat 3 kad nombor dahulu!' });
      return;
    }

    const nums = selectedIndices.map((i) => puzzle.cards[i]);
    const [a, b, c] = [...nums].sort((x, y) => x - y);

    if (isPythagoreanTriple(a, b, c)) {
      setHasWon(true);
      setSolvedCount((cnt) => cnt + 1);
      const base = mode === 'cabaran' ? 12 : 8;
      const fullReward = usedHint ? Math.floor(base / 2) : base;
      const reward = onWin?.(fullReward, 'Pemburu Tripel Pythagoras') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Tepat sekali! ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c} = ${c}²! (+${reward} mata 🌟)`,
      });
    } else {
      setStatus({
        type: 'error',
        msg: `Bukan tripel Pythagoras: ${a}² + ${b}² = ${a * a + b * b}, manakala ${c}² = ${c * c}. Cuba gabungan 3 kad lain!`,
      });
    }
  };

  const selectedSorted = selectedIndices
    .map((i) => puzzle.cards[i])
    .sort((x, y) => x - y);
  const sideA = selectedSorted[0] ?? null;
  const sideB = selectedSorted[1] ?? null;
  const sideC = selectedSorted[2] ?? null;

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🃏 Pemburu Tripel Pythagoras</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Pilih 3 kad nombor yang memenuhi rumus a² + b² = c² (segi tiga bersudut tegak)!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'asas' ? 'active' : ''}`} onClick={() => handleModeChange('asas')}>
            Asas (6 Kad)
          </button>
          <button type="button" className={`game-pill ${mode === 'cabaran' ? 'active' : ''}`} onClick={() => handleModeChange('cabaran')}>
            Cabaran (8 Kad)
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex gap-2">
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Tripel Ditemui: {solvedCount}
            </span>
            <span className="game-badge game-badge-pink">
              Dipilih: {selectedIndices.length} / 3 kad
            </span>
          </div>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
            <RefreshCw size={15} /> Kad Baharu
          </button>
        </div>

        <div className="tripel-layout">
          <div className="card24-grid" style={{ gridTemplateColumns: `repeat(${mode === 'cabaran' ? 4 : 3}, minmax(64px, 98px))` }}>
            {puzzle.cards.map((num, idx) => {
              const isSel = selectedIndices.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`card24-tile ${isSel ? 'selected' : ''}`}
                  disabled={hasWon}
                  onClick={() => toggleCard(idx)}
                >
                  <span>{num}</span>
                </button>
              );
            })}
          </div>

          {/* Rajah Segi Tiga Bersudut Tegak Langsung */}
          <div
            style={{
              background: hasWon ? '#ecfdf5' : '#f8fafc',
              border: `2px solid ${hasWon ? '#6ee7b7' : '#e2e8f0'}`,
              borderRadius: '1rem',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <svg viewBox="0 0 250 190" style={{ width: '100%', maxWidth: '245px', height: 'auto' }}>
              <polygon
                points="55,28 55,146 210,146"
                fill={hasWon ? 'rgba(16, 185, 129, 0.14)' : 'rgba(99, 102, 241, 0.10)'}
                stroke={hasWon ? '#10b981' : '#6366f1'}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Tanda sudut tegak */}
              <polyline
                points="55,132 69,132 69,146"
                fill="none"
                stroke={hasWon ? '#10b981' : '#6366f1'}
                strokeWidth="2.2"
              />

              {/* Label a (tegak) */}
              <rect x="6" y="72" width="44" height="28" rx="8" fill={sideA !== null ? '#eef2ff' : 'white'} stroke={sideA !== null ? '#6366f1' : '#cbd5e1'} strokeWidth="1.8" />
              <text x="28" y="91" textAnchor="middle" fontSize="13" fontWeight="800" fill={sideA !== null ? '#4338ca' : '#64748b'}>
                a={sideA ?? '?'}
              </text>

              {/* Label b (tapak) */}
              <rect x="104" y="154" width="54" height="28" rx="8" fill={sideB !== null ? '#eef2ff' : 'white'} stroke={sideB !== null ? '#6366f1' : '#cbd5e1'} strokeWidth="1.8" />
              <text x="131" y="173" textAnchor="middle" fontSize="13" fontWeight="800" fill={sideB !== null ? '#4338ca' : '#64748b'}>
                b={sideB ?? '?'}
              </text>

              {/* Label c (hipotenus) */}
              <rect x="136" y="62" width="58" height="28" rx="8" fill={sideC !== null ? '#fdf2f8' : 'white'} stroke={sideC !== null ? '#ec4899' : '#cbd5e1'} strokeWidth="1.8" />
              <text x="165" y="81" textAnchor="middle" fontSize="13" fontWeight="800" fill={sideC !== null ? '#be185d' : '#64748b'}>
                c={sideC ?? '?'}
              </text>
            </svg>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>
              {sideA !== null ? `${sideA}²` : 'a²'} + {sideB !== null ? `${sideB}²` : 'b²'} = {sideC !== null ? `${sideC}²` : 'c²'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              Nilai paling besar sentiasa masuk ke hipotenus (c)
            </div>
          </div>
        </div>

        {showHint && (
          <div className="game-feedback info">
            <span>💡 <strong>Petunjuk:</strong> Salah satu kad dalam tripel Pythagoras di papan ini ialah nombor <strong>{puzzle.hintNum}</strong>.</span>
          </div>
        )}

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {status.type === 'success' && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
                Pusingan Seterusnya →
              </button>
            )}
          </div>
        )}

        <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
          {!hasWon && (
            <button type="button" className="btn btn-primary" onClick={handleCheck} disabled={selectedIndices.length !== 3}>
              <CheckCircle size={18} /> Semak 3 Kad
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
      </div>
    </div>
  );
}
