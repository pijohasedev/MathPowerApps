import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, CheckCircle, Lightbulb, Sparkles } from 'lucide-react';

function fmtLinear(a, b) {
  const parts = [];
  if (a !== 0) {
    parts.push(a === 1 ? 'x' : a === -1 ? '−x' : `${a}x`);
  }
  if (b !== 0) {
    if (parts.length === 0) parts.push(`${b}`);
    else parts.push(b > 0 ? `+ ${b}` : `− ${Math.abs(b)}`);
  }
  return parts.join(' ') || '0';
}

function generateArithmagon(mode) {
  if (mode === 'nombor') {
    const A = Math.floor(Math.random() * 14) - 4; // -4..9
    const B = Math.floor(Math.random() * 14) - 4;
    const C = Math.floor(Math.random() * 14) - 4;
    const totalSides = A + B + B + C + A + C;
    const sumABC = A + B + C;
    const ab = `${A + B}`;
    const bc = `${B + C}`;
    const ac = `${A + C}`;
    return {
      mode,
      vertices: [
        { a: 0, b: A },
        { a: 0, b: B },
        { a: 0, b: C },
      ],
      edges: { ab, bc, ac },
      hintSteps: [
        `1️⃣ Tambah semua 3 sisi: (${ab}) + (${bc}) + (${ac}) = ${totalSides}. Ini bersamaan 2 × (A + B + C).`,
        `2️⃣ Bahagi 2 untuk dapat jumlah bucu: A + B + C = ${totalSides} ÷ 2 = ${sumABC}.`,
        `3️⃣ Tolak sisi yang bertentangan untuk cari setiap bucu:`,
        `   • Bucu A = (A + B + C) − Sisi Bawah (B + C) = ${sumABC} − (${bc})`,
        `   • Bucu B = (A + B + C) − Sisi Kanan (A + C) = ${sumABC} − (${ac})`,
        `   • Bucu C = (A + B + C) − Sisi Kiri (A + B) = ${sumABC} − (${ab})`,
      ],
    };
  }

  // Algebra mode: each vertex is a_i * x + b_i
  const randA = () => Math.floor(Math.random() * 4) + 1; // 1..4
  const randB = () => Math.floor(Math.random() * 11) - 5; // -5..5
  const A = { a: randA(), b: randB() };
  const B = { a: randA(), b: randB() };
  const C = { a: randA(), b: randB() };

  const ab = fmtLinear(A.a + B.a, A.b + B.b);
  const bc = fmtLinear(B.a + C.a, B.b + C.b);
  const ac = fmtLinear(A.a + C.a, A.b + C.b);
  const totalExpr = fmtLinear(2 * (A.a + B.a + C.a), 2 * (A.b + B.b + C.b));
  const sumABCExpr = fmtLinear(A.a + B.a + C.a, A.b + B.b + C.b);

  return {
    mode,
    vertices: [A, B, C],
    edges: { ab, bc, ac },
    hintSteps: [
      `1️⃣ Tambah semua 3 sisi: (${ab}) + (${bc}) + (${ac}) = ${totalExpr}.`,
      `2️⃣ Bahagi 2 untuk dapat jumlah bucu: A + B + C = ${sumABCExpr}.`,
      `3️⃣ Tolak sisi bertentangan untuk cari setiap bucu:`,
      `   • Bucu A = (${sumABCExpr}) − (${bc})`,
      `   • Bucu B = (${sumABCExpr}) − (${ac})`,
      `   • Bucu C = (${sumABCExpr}) − (${ab})`,
    ],
  };
}

export default function ArithmagonGame({ onBack, onWin }) {
  const [mode, setMode] = useState('algebra'); // 'nombor' | 'algebra'
  const [puzzle, setPuzzle] = useState(() => generateArithmagon('algebra'));
  const [inputs, setInputs] = useState([
    { a: '', b: '' },
    { a: '', b: '' },
    { a: '', b: '' },
  ]);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((nextMode) => {
    setPuzzle(generateArithmagon(nextMode));
    setInputs([
      { a: '', b: '' },
      { a: '', b: '' },
      { a: '', b: '' },
    ]);
    setShowHint(false);
    setUsedHint(false);
    setStatus(null);
    setHasWon(false);
  }, []);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    startNew(nextMode);
  };

  const updateInput = (idx, field, val) => {
    setInputs((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
    setStatus(null);
  };

  const handleCheck = (e) => {
    e.preventDefault();
    if (hasWon) return;

    for (let i = 0; i < 3; i++) {
      if (inputs[i].b === '' || (mode === 'algebra' && inputs[i].a === '')) {
        setStatus({ type: 'error', msg: 'Sila isi semua kotak nilai bagi Bucu A, B, dan C.' });
        return;
      }
    }

    const ok = puzzle.vertices.every((v, idx) => {
      const userB = Number(inputs[idx].b);
      if (mode === 'nombor') return userB === v.b;
      const userA = Number(inputs[idx].a);
      return userA === v.a && userB === v.b;
    });

    if (ok) {
      setHasWon(true);
      setSolvedCount((c) => c + 1);
      const base = mode === 'algebra' ? 14 : 10;
      const fullReward = usedHint ? Math.floor(base / 2) : base;
      const reward =
        onWin?.(fullReward, mode === 'algebra' ? 'Arithmagon Algebra' : 'Arithmagon Nombor') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Tepat sekali! Ketiga-tiga bucu segi tiga sepadan dengan jumlah setiap sisi! (+${reward} mata 🌟)`,
      });
    } else {
      setStatus({
        type: 'error',
        msg: 'Hasil tambah bucu belum sepadan dengan semua sisi. Cuba semak semula (atau klik Petunjuk).',
      });
    }
  };

  const labels = ['Bucu A', 'Bucu B', 'Bucu C'];

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🔺 Arithmagon Algebra</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Nilai pada setiap sisi segi tiga ialah hasil tambah dua bucu bersebelahan. Cari nilai Bucu A, B, dan C!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'nombor' ? 'active' : ''}`} onClick={() => handleModeChange('nombor')}>
            Integer
          </button>
          <button type="button" className={`game-pill ${mode === 'algebra' ? 'active' : ''}`} onClick={() => handleModeChange('algebra')}>
            Ungkapan Algebra
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="game-badge game-badge-indigo">
            <Sparkles size={14} /> Selesai: {solvedCount}
          </span>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
            <RefreshCw size={15} /> Soalan Baharu
          </button>
        </div>

        {/* SVG Triangle */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg viewBox="0 0 380 260" style={{ width: '100%', maxWidth: '390px', height: 'auto' }}>
            {/* Triangle edges */}
            <polygon points="190,34 62,222 318,222" fill="#f8fafc" stroke="#6366f1" strokeWidth="3.5" strokeLinejoin="round" />

            {/* Edge labels */}
            {/* AB (Left slant) */}
            <text x="92" y="102" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748b">A + B</text>
            <rect x="44" y="108" width="96" height="32" rx="10" fill="#eef2ff" stroke="#a5b4fc" strokeWidth="2" />
            <text x="92" y="129" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#3730a3">{puzzle.edges.ab}</text>

            {/* AC (Right slant) */}
            <text x="288" y="102" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748b">A + C</text>
            <rect x="240" y="108" width="96" height="32" rx="10" fill="#eef2ff" stroke="#a5b4fc" strokeWidth="2" />
            <text x="288" y="129" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#3730a3">{puzzle.edges.ac}</text>

            {/* BC (Bottom) */}
            <rect x="142" y="206" width="96" height="32" rx="10" fill="#eef2ff" stroke="#a5b4fc" strokeWidth="2" />
            <text x="190" y="227" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#3730a3">{puzzle.edges.bc}</text>
            <text x="190" y="252" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748b">B + C</text>

            {/* Vertex A (Top) */}
            <circle cx="190" cy="34" r="24" fill="#ec4899" stroke="white" strokeWidth="3" />
            <text x="190" y="39" textAnchor="middle" fontSize="14" fontWeight="800" fill="white">A</text>

            {/* Vertex B (Bottom Left) */}
            <circle cx="62" cy="222" r="24" fill="#10b981" stroke="white" strokeWidth="3" />
            <text x="62" y="227" textAnchor="middle" fontSize="14" fontWeight="800" fill="white">B</text>

            {/* Vertex C (Bottom Right) */}
            <circle cx="318" cy="222" r="24" fill="#f59e0b" stroke="white" strokeWidth="3" />
            <text x="318" y="227" textAnchor="middle" fontSize="14" fontWeight="800" fill="white">C</text>
          </svg>
        </div>

        <form onSubmit={handleCheck} className="flex flex-col gap-4">
          <div className="algebra-inputs-grid">
            {labels.map((lbl, idx) => (
              <div key={lbl} className="algebra-shape-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.45rem' }}>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--primary-color)' }}>{lbl}</span>
                <div className="flex items-center gap-1">
                  {mode === 'algebra' && (
                    <>
                      <input
                        type="number"
                        className="input-field"
                        style={{ width: '64px', padding: '0.4rem', textAlign: 'center', fontWeight: 800 }}
                        placeholder="a"
                        value={inputs[idx].a}
                        disabled={hasWon}
                        onChange={(e) => updateInput(idx, 'a', e.target.value)}
                      />
                      <span style={{ fontWeight: 800 }}>x + (</span>
                    </>
                  )}
                  <input
                    type="number"
                    className="input-field"
                    style={{ width: '68px', padding: '0.4rem', textAlign: 'center', fontWeight: 800 }}
                    placeholder={mode === 'algebra' ? 'b' : '?'}
                    value={inputs[idx].b}
                    disabled={hasWon}
                    onChange={(e) => updateInput(idx, 'b', e.target.value)}
                  />
                  {mode === 'algebra' && <span style={{ fontWeight: 800 }}>)</span>}
                </div>
              </div>
            ))}
          </div>

          {showHint && (
            <div className="game-feedback info" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.88rem' }}>
              <strong>💡 Cara Langkah demi Langkah:</strong>
              {puzzle.hintSteps.map((step, idx) => (
                <div key={idx} style={{ whiteSpace: 'pre-wrap' }}>{step}</div>
              ))}
            </div>
          )}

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

          <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
            {!hasWon && (
              <button type="submit" className="btn btn-primary">
                <CheckCircle size={18} /> Semak Jawapan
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
