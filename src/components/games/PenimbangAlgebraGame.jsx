import { useState } from 'react';
import { ArrowLeft, CheckCircle, Eye, RefreshCw, Sparkles, Scale } from 'lucide-react';

const SHAPES = {
  x: { name: 'Bulatan (x)', symbol: 'circle', color: '#6366f1', bg: '#eef2ff' },
  y: { name: 'Segi Tiga (y)', symbol: 'triangle', color: '#ec4899', bg: '#fdf2f8' },
  z: { name: 'Segi Empat (z)', symbol: 'square', color: '#10b981', bg: '#ecfdf5' },
};

function ShapeSvg({ type, size = 26 }) {
  const meta = SHAPES[type];
  if (!meta) return null;
  if (meta.symbol === 'circle') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-label={meta.name}>
        <circle cx="16" cy="16" r="13" fill={meta.color} stroke="#ffffff" strokeWidth="2" />
      </svg>
    );
  }
  if (meta.symbol === 'triangle') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-label={meta.name}>
        <polygon points="16,3 29,28 3,28" fill={meta.color} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label={meta.name}>
      <rect x="4" y="4" width="24" height="24" rx="5" fill={meta.color} stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
}

const CURATED_PUZZLES = [
  {
    id: 'lvl-1',
    title: 'Tahap 1: Pengenalan Keseimbangan',
    level: 'Asas (T1)',
    vars: ['x'],
    answer: { x: 4 },
    beams: [
      { left: ['x', 'x', 3], right: [11] },
    ],
    equationHint: '2x + 3 = 11',
  },
  {
    id: 'lvl-2',
    title: 'Tahap 2: Pemboleh Ubah di Kedua-dua Belah',
    level: 'Asas (T1)',
    vars: ['x'],
    answer: { x: 7 },
    beams: [
      { left: ['x', 'x', 'x'], right: ['x', 14] },
    ],
    equationHint: '3x = x + 14',
  },
  {
    id: 'lvl-3',
    title: 'Tahap 3: Dua Penimbang (Ganti Nilai)',
    level: 'Sederhana (T1/T2)',
    vars: ['x', 'y'],
    answer: { x: 5, y: 8 },
    beams: [
      { left: ['x', 'x'], right: [10] },
      { left: ['x', 'y'], right: [13] },
    ],
    equationHint: '2x = 10  dan  x + y = 13',
  },
  {
    id: 'lvl-4',
    title: 'Tahap 4: Sistem Serentak Mudah',
    level: 'Sederhana (T2)',
    vars: ['x', 'y'],
    answer: { x: 6, y: 4 },
    beams: [
      { left: ['x', 'y'], right: [10] },
      { left: ['x', 'x'], right: ['y', 8] },
    ],
    equationHint: 'x + y = 10  dan  2x = y + 8',
  },
  {
    id: 'lvl-5',
    title: 'Tahap 5: Cabaran Tiga Pemboleh Ubah',
    level: 'Cabaran (T2)',
    vars: ['x', 'y', 'z'],
    answer: { x: 3, y: 5, z: 9 },
    beams: [
      { left: ['x', 'x', 'x'], right: [9] },
      { left: ['x', 'y'], right: [8] },
      { left: ['y', 'z'], right: ['x', 11] },
    ],
    equationHint: '3x = 9,  x + y = 8,  y + z = x + 11',
  },
];

function formatSideExpr(items) {
  const counts = { x: 0, y: 0, z: 0 };
  let constant = 0;
  items.forEach((it) => {
    if (typeof it === 'number') constant += it;
    else counts[it] = (counts[it] || 0) + 1;
  });
  const parts = [];
  ['x', 'y', 'z'].forEach((v) => {
    if (counts[v] === 1) parts.push(v);
    else if (counts[v] > 1) parts.push(`${counts[v]}${v}`);
  });
  if (constant > 0) parts.push(`${constant}`);
  return parts.join(' + ') || '0';
}

function generateRandomPuzzle() {
  const isTwoVar = Math.random() > 0.45;
  if (!isTwoVar) {
    const x = Math.floor(Math.random() * 10) + 2;
    const leftCount = Math.floor(Math.random() * 2) + 2; // 2 or 3
    const rightCount = Math.random() > 0.5 ? 1 : 0;
    const leftConst = rightCount === 0 ? Math.floor(Math.random() * 9) + 1 : 0;
    const rightConst = leftCount * x + leftConst - rightCount * x;

    const left = Array.from({ length: leftCount }, () => 'x');
    if (leftConst > 0) left.push(leftConst);
    const right = Array.from({ length: rightCount }, () => 'x');
    right.push(rightConst);

    return {
      id: `rand-${Date.now()}`,
      title: 'Teka-teki Rawak (1 Pemboleh Ubah)',
      level: 'Rawak (T1)',
      vars: ['x'],
      answer: { x },
      beams: [{ left, right }],
      equationHint: `${formatSideExpr(left)} = ${formatSideExpr(right)}`,
    };
  }

  const x = Math.floor(Math.random() * 8) + 2;
  const y = Math.floor(Math.random() * 8) + 2;
  const c1 = x + y;
  const coefX = 2;
  const c2 = coefX * x - y;

  const beam1 = { left: ['x', 'y'], right: [c1] };
  const beam2 =
    c2 >= 0
      ? { left: ['x', 'x'], right: c2 === 0 ? ['y'] : ['y', c2] }
      : { left: ['x', 'x', Math.abs(c2)], right: ['y'] };

  return {
    id: `rand2-${Date.now()}`,
    title: 'Teka-teki Rawak (2 Pemboleh Ubah)',
    level: 'Rawak (T2)',
    vars: ['x', 'y'],
    answer: { x, y },
    beams: [beam1, beam2],
    equationHint: `${formatSideExpr(beam1.left)} = ${formatSideExpr(beam1.right)}  dan  ${formatSideExpr(beam2.left)} = ${formatSideExpr(beam2.right)}`,
  };
}

function evalSide(items, guesses) {
  let sum = 0;
  let complete = true;
  for (const item of items) {
    if (typeof item === 'number') {
      sum += item;
    } else {
      const val = Number(guesses[item]);
      if (guesses[item] === '' || guesses[item] === undefined || Number.isNaN(val)) {
        complete = false;
      } else {
        sum += val;
      }
    }
  }
  return { sum, complete };
}

function BalanceBeamView({ beam, index, guesses }) {
  const leftEval = evalSide(beam.left, guesses);
  const rightEval = evalSide(beam.right, guesses);
  const bothReady = leftEval.complete && rightEval.complete;
  const diff = rightEval.sum - leftEval.sum;
  const angle = bothReady ? Math.max(-14, Math.min(14, diff * 2.2)) : 0;
  const balanced = bothReady && diff === 0;

  const renderTray = (items) => (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.35rem',
        justifyContent: 'center',
        alignItems: 'center',
        minWidth: '110px',
        minHeight: '48px',
        padding: '0.5rem 0.65rem',
        background: 'white',
        border: `2px solid ${balanced ? '#10b981' : '#cbd5e1'}`,
        borderRadius: '0.85rem',
        boxShadow: '0 4px 10px rgba(15, 23, 42, 0.06)',
      }}
    >
      {items.map((item, i) =>
        typeof item === 'number' ? (
          <span
            key={i}
            style={{
              minWidth: '30px',
              height: '30px',
              padding: '0 0.45rem',
              borderRadius: '0.5rem',
              background: '#f1f5f9',
              border: '1.5px solid #94a3b8',
              fontWeight: 800,
              fontSize: '0.95rem',
              color: '#1e293b',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {item}
          </span>
        ) : (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center' }}>
            <ShapeSvg type={item} size={28} />
          </span>
        )
      )}
    </div>
  );

  return (
    <div
      style={{
        background: balanced ? '#ecfdf5' : '#f8fafc',
        border: `1.5px solid ${balanced ? '#6ee7b7' : '#e2e8f0'}`,
        borderRadius: '1rem',
        padding: '1rem 1.25rem',
      }}
    >
      <div className="flex justify-between items-center mb-2" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
        <span>Penimbang #{index + 1}</span>
        <span>
          {!bothReady
            ? 'Masukkan nilai di bawah untuk uji keseimbangan'
            : balanced
            ? `✅ Seimbang (${leftEval.sum} = ${rightEval.sum})`
            : `⚖️ Kiri: ${leftEval.sum}  |  Kanan: ${rightEval.sum}`}
        </span>
      </div>

      {/* Hanging Beam */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0.5rem 0' }}>
        <div style={{ width: '4px', height: '16px', background: '#64748b' }} />
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            transform: `rotate(${angle}deg)`,
            transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div style={{ width: '82%', height: '6px', background: balanced ? '#10b981' : '#475569', borderRadius: '999px' }} />
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
              <div style={{ width: '2px', height: '14px', background: '#94a3b8' }} />
              {renderTray(beam.left)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
              <div style={{ width: '2px', height: '14px', background: '#94a3b8' }} />
              {renderTray(beam.right)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PenimbangAlgebraGame({ onBack, onWin }) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [puzzle, setPuzzle] = useState(CURATED_PUZZLES[0]);
  const [guesses, setGuesses] = useState({});
  const [showEquation, setShowEquation] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [status, setStatus] = useState(null);
  const [hasWonRound, setHasWonRound] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const loadPuzzle = (nextPuzzle, idx = levelIdx) => {
    setLevelIdx(idx);
    setPuzzle(nextPuzzle);
    setGuesses({});
    setShowEquation(false);
    setUsedHint(false);
    setStatus(null);
    setHasWonRound(false);
  };

  const handleCheck = (e) => {
    e.preventDefault();
    if (hasWonRound) return;

    for (const v of puzzle.vars) {
      if (guesses[v] === '' || guesses[v] === undefined) {
        setStatus({ type: 'error', msg: `Sila isi nilai bagi semua bentuk (${puzzle.vars.join(', ')}).` });
        return;
      }
    }

    const allBalanced = puzzle.beams.every((beam) => {
      const l = evalSide(beam.left, guesses);
      const r = evalSide(beam.right, guesses);
      return l.complete && r.complete && l.sum === r.sum;
    });

    if (allBalanced) {
      setHasWonRound(true);
      setSolvedCount((c) => c + 1);
      const base = puzzle.vars.length >= 3 ? 15 : puzzle.vars.length === 2 ? 12 : 10;
      const fullReward = usedHint ? Math.floor(base / 2) : base;
      const reward = onWin?.(fullReward, 'Penimbang Algebra') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Hebat! Semua penimbang seimbang sempurna! (+${reward} mata 🌟)`,
      });
    } else {
      setStatus({
        type: 'error',
        msg: 'Penimbang masih berat sebelah. Perhatikan gerak palang dan cuba laraskan nilai!',
      });
    }
  };

  const handleNext = () => {
    const nextIdx = (levelIdx + 1) % CURATED_PUZZLES.length;
    if (levelIdx + 1 < CURATED_PUZZLES.length) {
      loadPuzzle(CURATED_PUZZLES[nextIdx], nextIdx);
    } else {
      loadPuzzle(generateRandomPuzzle(), levelIdx);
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
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">⚖️ Penimbang Algebra (SolveMe Mini)</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Cari nilai berat setiap bentuk supaya semua palang penimbang seimbang.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
          <span className="game-badge game-badge-emerald">
            <Sparkles size={14} /> Selesai: {solvedCount}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
            onClick={() => loadPuzzle(generateRandomPuzzle(), levelIdx)}
          >
            <RefreshCw size={15} /> Jana Rawak
          </button>
        </div>
      </div>

      {/* Level Selector Pills */}
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div className="game-pill-group">
          {CURATED_PUZZLES.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              className={`game-pill ${puzzle.id === p.id ? 'active' : ''}`}
              onClick={() => loadPuzzle(p, idx)}
            >
              Tahap {idx + 1}
            </button>
          ))}
        </div>
        <span className="game-badge game-badge-pink">{puzzle.level}</span>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{puzzle.title}</h3>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.35rem 0.85rem', fontSize: '0.82rem' }}
            onClick={() => {
              setShowEquation((s) => {
                const next = !s;
                if (next) setUsedHint(true);
                return next;
              });
            }}
          >
            <Eye size={14} /> {showEquation ? 'Sembunyi Persamaan' : 'Lihat Persamaan (50% mata)'}
          </button>
        </div>

        {showEquation && (
          <div className="game-feedback info">
            <span><Scale size={16} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} /> Persamaan setara: <strong>{puzzle.equationHint}</strong></span>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {puzzle.beams.map((beam, idx) => (
            <BalanceBeamView key={idx} beam={beam} index={idx} guesses={guesses} />
          ))}
        </div>

        <form onSubmit={handleCheck} className="flex flex-col gap-4">
          <div className="algebra-inputs-grid">
            {puzzle.vars.map((v) => (
              <div key={v} className="algebra-shape-card" style={{ background: SHAPES[v].bg }}>
                <div className="flex items-center gap-2">
                  <ShapeSvg type={v} size={28} />
                  <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>{SHAPES[v].name}</span>
                </div>
                <input
                  type="number"
                  className="input-field"
                  style={{ width: '76px', padding: '0.45rem 0.6rem', textAlign: 'center', fontWeight: 800 }}
                  placeholder="?"
                  value={guesses[v] ?? ''}
                  disabled={hasWonRound}
                  onChange={(e) => setGuesses((prev) => ({ ...prev, [v]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          {status && (
            <div className={`game-feedback ${status.type}`}>
              <span>{status.msg}</span>
              {status.type === 'success' && (
                <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={handleNext}>
                  Cabaran Seterusnya →
                </button>
              )}
            </div>
          )}

          {!hasWonRound && (
            <div className="flex justify-center">
              <button type="submit" className="btn btn-primary">
                <CheckCircle size={18} /> Semak Keseimbangan
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
