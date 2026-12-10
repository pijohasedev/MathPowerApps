import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, Lightbulb, Sparkles } from 'lucide-react';

const RIGHT_TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [7, 24, 25],
  [9, 12, 15],
  [12, 16, 20],
];

const ACUTE_TRIPLES = [
  [4, 5, 6],
  [5, 6, 7],
  [6, 7, 8],
  [7, 8, 9],
  [5, 7, 8],
  [8, 9, 10],
];

const OBTUSE_TRIPLES = [
  [3, 4, 6],
  [4, 5, 7],
  [5, 7, 9],
  [6, 8, 11],
  [5, 8, 10],
  [4, 7, 9],
];

function shuffle(arr) {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function generateCase(mode) {
  const roll = Math.random();
  let kind;
  let triple;

  if (mode === 'asas') {
    if (roll < 0.5) {
      kind = 'tegak';
      triple = RIGHT_TRIPLES[Math.floor(Math.random() * RIGHT_TRIPLES.length)];
    } else {
      kind = 'bukan';
      const nonRight = [...ACUTE_TRIPLES, ...OBTUSE_TRIPLES];
      triple = nonRight[Math.floor(Math.random() * nonRight.length)];
    }
  } else {
    if (roll < 0.36) {
      kind = 'tegak';
      triple = RIGHT_TRIPLES[Math.floor(Math.random() * RIGHT_TRIPLES.length)];
    } else if (roll < 0.68) {
      kind = 'tirus';
      triple = ACUTE_TRIPLES[Math.floor(Math.random() * ACUTE_TRIPLES.length)];
    } else {
      kind = 'cakah';
      triple = OBTUSE_TRIPLES[Math.floor(Math.random() * OBTUSE_TRIPLES.length)];
    }
  }

  const [a, b, c] = [...triple].sort((x, y) => x - y);
  const displayed = shuffle([a, b, c]);
  return {
    sides: displayed,
    sorted: { a, b, c },
    kind,
    sumSq: a * a + b * b,
    hypSq: c * c,
  };
}

export default function AkasPythagorasGame({ onBack, onWin }) {
  const [mode, setMode] = useState('asas'); // 'asas' | 'lanjutan'
  const [puzzle, setPuzzle] = useState(() => generateCase('asas'));
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [status, setStatus] = useState(null);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((nextMode = mode) => {
    setPuzzle(generateCase(nextMode));
    setShowHint(false);
    setUsedHint(false);
    setAnswered(false);
    setStatus(null);
  }, [mode]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    startNew(nextMode);
  };

  const handlePick = (choice) => {
    if (answered) return;
    setAnswered(true);

    const { a, b, c } = puzzle.sorted;
    const sumSq = puzzle.sumSq;
    const hypSq = puzzle.hypSq;
    const cmp = sumSq === hypSq ? '=' : sumSq > hypSq ? '>' : '<';
    const explanation = `${a}² + ${b}² = ${sumSq} ${cmp} ${hypSq} = ${c}²`;

    const isCorrect =
      mode === 'asas'
        ? (choice === 'tegak' && puzzle.kind === 'tegak') || (choice === 'bukan' && puzzle.kind !== 'tegak')
        : choice === puzzle.kind;

    if (isCorrect) {
      setSolvedCount((cnt) => cnt + 1);
      const base = mode === 'lanjutan' ? 10 : 6;
      const fullReward = usedHint ? Math.floor(base / 2) : base;
      const reward = onWin?.(fullReward, 'Penguji Akas Pythagoras') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Betul! ${explanation}. (+${reward} mata 🌟)`,
      });
    } else {
      const actualLabel =
        puzzle.kind === 'tegak'
          ? 'Bersudut Tegak'
          : puzzle.kind === 'tirus'
          ? 'Sudut Tirus (bukan tegak)'
          : 'Sudut Cakah (bukan tegak)';
      setStatus({
        type: 'error',
        msg: `Kurang tepat! Kerana ${explanation}, ia ialah ${actualLabel}.`,
      });
    }
  };

  const { a, b, c } = puzzle.sorted;

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">📏 Penguji Segi Tiga Tegak (Akas)</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Kenal pasti sisi terpanjang (c), bandingkan luas petak a² + b² dengan c², dan tentukan jenis segi tiga!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'asas' ? 'active' : ''}`} onClick={() => handleModeChange('asas')}>
            Asas (Tegak / Bukan)
          </button>
          <button type="button" className={`game-pill ${mode === 'lanjutan' ? 'active' : ''}`} onClick={() => handleModeChange('lanjutan')}>
            Lanjutan (Tegak / Tirus / Cakah)
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="game-badge game-badge-indigo">
            <Sparkles size={14} /> Betul: {solvedCount}
          </span>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
            <RefreshCw size={15} /> Soalan Baharu
          </button>
        </div>

        {/* 3 Side Lengths Cards */}
        <div className="flex justify-center gap-4" style={{ flexWrap: 'wrap' }}>
          {puzzle.sides.map((side, idx) => (
            <div
              key={idx}
              style={{
                minWidth: '90px',
                padding: '0.85rem 1.25rem',
                borderRadius: '1rem',
                background: 'linear-gradient(160deg, #ffffff 0%, #eef2ff 100%)',
                border: '2px solid #c7d2fe',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>SISI {idx + 1}</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary-color)' }}>{side} cm</div>
            </div>
          ))}
        </div>

        {/* Visual Area Squares Comparison */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg viewBox="0 0 360 175" style={{ width: '100%', maxWidth: '370px', height: 'auto', background: '#f8fafc', borderRadius: '1rem', border: '1.5px solid #e2e8f0' }}>
            {/* Square a² */}
            <rect x="26" y="42" width="66" height="66" rx="8" fill="#eef2ff" stroke="#6366f1" strokeWidth="2.5" />
            <text x="59" y="72" textAnchor="middle" fontSize="13" fontWeight="800" fill="#3730a3">a² = {answered ? puzzle.sumSq - b * b : '?'}</text>
            <text x="59" y="90" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748b">sisi pendek</text>

            <text x="108" y="81" textAnchor="middle" fontSize="20" fontWeight="800" fill="#475569">+</text>

            {/* Square b² */}
            <rect x="124" y="42" width="66" height="66" rx="8" fill="#fdf2f8" stroke="#ec4899" strokeWidth="2.5" />
            <text x="157" y="72" textAnchor="middle" fontSize="13" fontWeight="800" fill="#be185d">b² = {answered ? b * b : '?'}</text>
            <text x="157" y="90" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748b">sisi pendek</text>

            <text x="214" y="81" textAnchor="middle" fontSize="18" fontWeight="800" fill="#475569">
              {answered ? (puzzle.sumSq === puzzle.hypSq ? '=' : puzzle.sumSq > puzzle.hypSq ? '>' : '<') : 'vs'}
            </text>

            {/* Square c² */}
            <rect x="238" y="34" width="84" height="84" rx="10" fill="#ecfdf5" stroke="#10b981" strokeWidth="2.5" />
            <text x="280" y="72" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#047857">c² = {answered ? puzzle.hypSq : '?'}</text>
            <text x="280" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748b">sisi terpanjang</text>

            <text x="180" y="150" textAnchor="middle" fontSize="12" fontWeight="700" fill="#475569">
              {answered
                ? `${a}² + ${b}² = ${puzzle.sumSq}  |  ${c}² = ${puzzle.hypSq}`
                : 'Pilih sisi terpanjang sebagai c, lalu bandingkan a² + b² dengan c²!'}
            </text>
          </svg>
        </div>

        {/* Choice Buttons */}
        <div className="flex justify-center gap-3" style={{ flexWrap: 'wrap' }}>
          {mode === 'asas' ? (
            <>
              <button type="button" className="btn btn-primary" disabled={answered} onClick={() => handlePick('tegak')}>
                📐 Ya, Segi Tiga Bersudut Tegak
              </button>
              <button type="button" className="btn btn-secondary" disabled={answered} onClick={() => handlePick('bukan')}>
                ✖️ Bukan Bersudut Tegak
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-primary" disabled={answered} onClick={() => handlePick('tegak')}>
                📐 Sudut Tegak (a² + b² = c²)
              </button>
              <button type="button" className="btn btn-outline" disabled={answered} onClick={() => handlePick('tirus')}>
                🔺 Sudut Tirus (a² + b² &gt; c²)
              </button>
              <button type="button" className="btn btn-secondary" disabled={answered} onClick={() => handlePick('cakah')}>
                📐 Sudut Cakah (a² + b² &lt; c²)
              </button>
            </>
          )}
        </div>

        {showHint && (
          <div className="game-feedback info">
            <span>💡 <strong>Petunjuk:</strong> Sisi terpanjang ialah <strong>c = {c}</strong>. Kira {a}² + {b}² (= {a * a} + {b * b}) dan bandingkan dengan {c}² (= {c * c})!</span>
          </div>
        )}

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
              Soalan Seterusnya →
            </button>
          </div>
        )}

        {!answered && (
          <div className="flex justify-center">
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
        )}
      </div>
    </div>
  );
}
