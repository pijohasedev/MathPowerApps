import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, Undo2, RotateCcw, Lightbulb, Sparkles, Scale } from 'lucide-react';
import { StackedFrac } from './FractionView';

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

function makeFrac(num, den = 1) {
  if (den === 0) return null;
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

function addF(a, b) {
  return makeFrac(a.num * b.den + b.num * a.den, a.den * b.den);
}
function subF(a, b) {
  return makeFrac(a.num * b.den - b.num * a.den, a.den * b.den);
}
function mulF(a, b) {
  return makeFrac(a.num * b.num, a.den * b.den);
}
function divF(a, b) {
  if (b.num === 0) return null;
  return makeFrac(a.num * b.den, a.den * b.num);
}

function isZero(f) {
  return f.num === 0;
}
function isOne(f) {
  return f.num === 1 && f.den === 1;
}

function fmtSide(xCoef, constTerm) {
  const parts = [];
  if (!isZero(xCoef)) {
    if (xCoef.den === 1) {
      if (xCoef.num === 1) parts.push('x');
      else if (xCoef.num === -1) parts.push('−x');
      else parts.push(`${xCoef.num}x`);
    } else if (xCoef.num === 1) {
      parts.push(`x/${xCoef.den}`);
    } else if (xCoef.num === -1) {
      parts.push(`−x/${xCoef.den}`);
    } else {
      parts.push(`(${xCoef.num}/${xCoef.den})x`);
    }
  }

  if (!isZero(constTerm)) {
    const valStr = constTerm.den === 1 ? `${Math.abs(constTerm.num)}` : `${Math.abs(constTerm.num)}/${constTerm.den}`;
    if (parts.length === 0) {
      parts.push(constTerm.num < 0 ? `−${valStr}` : valStr);
    } else {
      parts.push(constTerm.num < 0 ? `− ${valStr}` : `+ ${valStr}`);
    }
  }

  return parts.join(' ') || '0';
}

function SideExpr({ xCoef, constTerm }) {
  const hasX = !isZero(xCoef);
  const hasC = !isZero(constTerm);
  if (!hasX && !hasC) return <span>0</span>;

  const renderX = () => {
    if (!hasX) return null;
    if (xCoef.den === 1) {
      if (xCoef.num === 1) return <span>x</span>;
      if (xCoef.num === -1) return <span>−x</span>;
      return <span>{xCoef.num}x</span>;
    }
    const prefix = xCoef.num < 0 ? '−' : '';
    const absN = Math.abs(xCoef.num);
    if (absN === 1) {
      return <StackedFrac prefix={prefix} num="x" den={xCoef.den} />;
    }
    return <StackedFrac prefix={prefix} num={absN} den={xCoef.den} suffix="x" />;
  };

  const renderConst = () => {
    if (!hasC) return null;
    const opStr = !hasX ? (constTerm.num < 0 ? '−' : '') : constTerm.num < 0 ? '−' : '+';
    const absN = Math.abs(constTerm.num);
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: hasX ? '0.28em' : '0' }}>
        {hasX && <span>&nbsp;</span>}
        {opStr && <span>{opStr}</span>}
        {constTerm.den === 1 ? (
          <span>{absN}</span>
        ) : (
          <StackedFrac num={absN} den={constTerm.den} />
        )}
      </span>
    );
  };

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
      {renderX()}
      {renderConst()}
    </span>
  );
}

function generateEquation(mode) {
  if (mode === 'asas') {
    const a = [2, 3, 4, 5, 6][Math.floor(Math.random() * 5)];
    const xAns = Math.floor(Math.random() * 9) + 1; // 1..9
    const isMinus = Math.random() < 0.55;
    const bAbs = Math.floor(Math.random() * 9) + 1; // 1..9
    const b = isMinus ? -bAbs : bAbs;
    const c = a * xAns + b;

    const eq = {
      lx: makeFrac(a),
      lc: makeFrac(b),
      rx: makeFrac(0),
      rc: makeFrac(c),
    };
    const oppStep = isMinus ? `+ ${bAbs}` : `− ${bAbs}`;
    return {
      initial: eq,
      xAns,
      hint: `Langkah 1: Hapuskan "${b < 0 ? `− ${bAbs}` : `+ ${bAbs}`}" dengan melakukan "${oppStep}" di Kiri & Kanan. Langkah 2: Bahagi kedua-dua belah dengan ${a} (÷ ${a}).`,
    };
  }

  // Cabaran: pecahan (x/k + b = c) atau pemboleh ubah di kedua-dua belah (ax + b = cx + d)
  if (Math.random() < 0.45) {
    const k = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
    const xAns = k * (Math.floor(Math.random() * 5) + 1);
    const bAbs = Math.floor(Math.random() * 7) + 1;
    const b = Math.random() < 0.5 ? -bAbs : bAbs;
    const c = xAns / k + b;

    const eq = {
      lx: makeFrac(1, k),
      lc: makeFrac(b),
      rx: makeFrac(0),
      rc: makeFrac(c),
    };
    const oppStep = b < 0 ? `+ ${bAbs}` : `− ${bAbs}`;
    return {
      initial: eq,
      xAns,
      hint: `Langkah 1: Hapuskan pemalar dahulu ("${oppStep}" di Kiri & Kanan). Langkah 2: Kerana x dibahagi ${k}, darab kedua-dua belah dengan ${k} (× ${k}).`,
    };
  }

  const rxVal = Math.floor(Math.random() * 3) + 1; // 1..3
  const diffA = Math.floor(Math.random() * 3) + 2; // 2..4
  const lxVal = rxVal + diffA;
  const xAns = Math.floor(Math.random() * 7) + 1;
  const bAbs = Math.floor(Math.random() * 7) + 1;
  const b = Math.random() < 0.5 ? -bAbs : bAbs;
  const d = lxVal * xAns + b - rxVal * xAns;

  const eq = {
    lx: makeFrac(lxVal),
    lc: makeFrac(b),
    rx: makeFrac(rxVal),
    rc: makeFrac(d),
  };
  const oppConst = b < 0 ? `+ ${bAbs}` : `− ${bAbs}`;
  return {
    initial: eq,
    xAns,
    hint: `1) Hapuskan pemalar kiri ("${oppConst}"). 2) Hapuskan ${rxVal}x di kanan ("− ${rxVal}x"). 3) Bahagi kedua-dua belah dengan ${diffA}.`,
  };
}

function isSolvedEquation(eq) {
  return isOne(eq.lx) && isZero(eq.lc) && isZero(eq.rx) && eq.rc.den === 1;
}

export default function ImbanganPersamaanGame({ onBack, onWin }) {
  const [mode, setMode] = useState('asas'); // 'asas' | 'cabaran'
  const [puzzle, setPuzzle] = useState(() => generateEquation('asas'));
  const [eq, setEq] = useState(puzzle.initial);
  const [history, setHistory] = useState([]);
  const [stepsLog, setStepsLog] = useState([]);
  const [op, setOp] = useState('+');
  const [valInput, setValInput] = useState('');
  const [termType, setTermType] = useState('num'); // 'num' | 'x'
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((nextMode = mode) => {
    const p = generateEquation(nextMode);
    setPuzzle(p);
    setEq(p.initial);
    setHistory([]);
    setStepsLog([]);
    setOp('+');
    setValInput('');
    setTermType('num');
    setShowHint(false);
    setUsedHint(false);
    setStatus(null);
    setHasWon(false);
  }, [mode]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    startNew(nextMode);
  };

  const handleReset = () => {
    setEq(puzzle.initial);
    setHistory([]);
    setStepsLog([]);
    setStatus(null);
    setHasWon(false);
  };

  const handleUndo = () => {
    if (history.length === 0 || hasWon) return;
    setEq(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setStepsLog((s) => s.slice(0, -1));
    setStatus(null);
  };

  const handleApplyBalance = (e) => {
    e.preventDefault();
    if (hasWon) return;

    const k = Number(valInput);
    if (!valInput || Number.isNaN(k) || k <= 0) {
      setStatus({ type: 'error', msg: 'Sila masukkan nombor positif (cth. 1, 2, 3...) untuk diseimbangkan.' });
      return;
    }

    if ((op === '×' || op === '÷') && termType === 'x') {
      setStatus({ type: 'error', msg: 'Untuk darab atau bahagi, pilih "Nombor" sahaja (bukan sebutan x).' });
      return;
    }

    const kFrac = makeFrac(k);
    let nextEq;
    let actionLabel;

    if (op === '+' || op === '−') {
      const fn = op === '+' ? addF : subF;
      if (termType === 'x') {
        nextEq = {
          lx: fn(eq.lx, kFrac),
          lc: eq.lc,
          rx: fn(eq.rx, kFrac),
          rc: eq.rc,
        };
        actionLabel = `${op} ${k === 1 ? 'x' : `${k}x`}`;
      } else {
        nextEq = {
          lx: eq.lx,
          lc: fn(eq.lc, kFrac),
          rx: eq.rx,
          rc: fn(eq.rc, kFrac),
        };
        actionLabel = `${op} ${k}`;
      }
    } else if (op === '×') {
      nextEq = {
        lx: mulF(eq.lx, kFrac),
        lc: mulF(eq.lc, kFrac),
        rx: mulF(eq.rx, kFrac),
        rc: mulF(eq.rc, kFrac),
      };
      actionLabel = `× ${k}`;
    } else {
      // ÷ k
      nextEq = {
        lx: divF(eq.lx, kFrac),
        lc: divF(eq.lc, kFrac),
        rx: divF(eq.rx, kFrac),
        rc: divF(eq.rc, kFrac),
      };
      actionLabel = `÷ ${k}`;
    }

    const leftBefore = fmtSide(eq.lx, eq.lc);
    const rightBefore = fmtSide(eq.rx, eq.rc);
    const leftAfter = fmtSide(nextEq.lx, nextEq.lc);
    const rightAfter = fmtSide(nextEq.rx, nextEq.rc);

    setHistory((h) => [...h, eq]);
    setEq(nextEq);
    setStepsLog((prev) => [
      ...prev,
      {
        action: actionLabel,
        beforeEq: eq,
        afterEq: nextEq,
        before: `${leftBefore} = ${rightBefore}`,
        after: `${leftAfter} = ${rightAfter}`,
      },
    ]);
    setValInput('');

    if (isSolvedEquation(nextEq)) {
      setHasWon(true);
      setSolvedCount((c) => c + 1);
      const base = mode === 'cabaran' ? 14 : 10;
      const fullReward = usedHint ? Math.floor(base / 2) : base;
      const reward = onWin?.(fullReward, 'Imbangan Persamaan Linear') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Mantap! Persamaan seimbang hingga dapat x = ${nextEq.rc.num} dalam ${stepsLog.length + 1} langkah! (+${reward} mata 🌟)`,
      });
    } else {
      setStatus({
        type: 'info',
        msg: `Kiri & Kanan dikenakan "${actionLabel}" → ${leftAfter} = ${rightAfter}. Teruskan hingga tinggal x sahaja!`,
      });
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
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">⚖️ Imbangan Persamaan Linear</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Gunakan operasi songsang pada <strong>kedua-dua belah (Kiri & Kanan)</strong> secara serentak supaya persamaan kekal seimbang hingga tinggal <strong>x</strong>!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'asas' ? 'active' : ''}`} onClick={() => handleModeChange('asas')}>
            Asas (2 Langkah)
          </button>
          <button type="button" className={`game-pill ${mode === 'cabaran' ? 'active' : ''}`} onClick={() => handleModeChange('cabaran')}>
            Cabaran (Pecahan / 2-Belah)
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex gap-2">
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Selesai: {solvedCount}
            </span>
            <span className="game-badge game-badge-amber">
              Langkah: {stepsLog.length}
            </span>
          </div>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
            <RefreshCw size={15} /> Soalan Baharu
          </button>
        </div>

        {/* Visual Balanced Scale Display */}
        <div
          style={{
            background: hasWon ? '#ecfdf5' : '#f8fafc',
            border: `2px solid ${hasWon ? '#6ee7b7' : '#e0e7ff'}`,
            borderRadius: '1.15rem',
            padding: '1.25rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.65rem',
          }}
        >
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Persamaan Semasa (Sentiasa Seimbang)
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap', width: '100%' }}>
            <div
              style={{
                minWidth: '130px',
                padding: '0.85rem 1.25rem',
                borderRadius: '0.9rem',
                background: 'white',
                border: '2.5px solid #6366f1',
                textAlign: 'center',
                fontSize: '1.55rem',
                fontWeight: 800,
                color: '#3730a3',
                boxShadow: '0 4px 10px rgba(99,102,241,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SideExpr xCoef={eq.lx} constTerm={eq.lc} />
            </div>

            <span style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--secondary-color)' }}>=</span>

            <div
              style={{
                minWidth: '130px',
                padding: '0.85rem 1.25rem',
                borderRadius: '0.9rem',
                background: 'white',
                border: '2.5px solid #ec4899',
                textAlign: 'center',
                fontSize: '1.55rem',
                fontWeight: 800,
                color: '#be185d',
                boxShadow: '0 4px 10px rgba(236,72,153,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SideExpr xCoef={eq.rx} constTerm={eq.rc} />
            </div>
          </div>

          {/* Fulcrum / Balance Bar */}
          <div style={{ width: '75%', maxWidth: '380px', display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '0.25rem' }}>
            <div style={{ width: '100%', height: '6px', background: hasWon ? '#10b981' : '#64748b', borderRadius: '999px' }} />
            <div style={{ width: 0, height: 0, borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderBottom: `18px solid ${hasWon ? '#10b981' : '#64748b'}` }} />
          </div>
        </div>

        {/* Balance Operation Controls */}
        {!hasWon && (
          <form onSubmit={handleApplyBalance} className="flex flex-col gap-3 items-center" style={{ background: '#f8fafc', padding: '1rem', borderRadius: '1rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Pilih tindakan untuk dikenakan pada <strong>Kiri DAN Kanan</strong>:
            </div>

            <div className="op24-row">
              {['+', '−', '×', '÷'].map((sym) => (
                <button
                  key={sym}
                  type="button"
                  className={`op24-btn ${op === sym ? 'selected' : ''}`}
                  style={{ width: '50px', height: '48px' }}
                  onClick={() => {
                    setOp(sym);
                    if (sym === '×' || sym === '÷') setTermType('num');
                    setStatus(null);
                  }}
                >
                  {sym}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              {mode === 'cabaran' && (op === '+' || op === '−') && (
                <div className="game-pill-group">
                  <button type="button" className={`game-pill ${termType === 'num' ? 'active' : ''}`} onClick={() => setTermType('num')}>
                    Nombor
                  </button>
                  <button type="button" className={`game-pill ${termType === 'x' ? 'active' : ''}`} onClick={() => setTermType('x')}>
                    Sebutan x
                  </button>
                </div>
              )}

              <input
                type="number"
                min="1"
                max="50"
                className="input-field"
                style={{ width: '105px', padding: '0.5rem', textAlign: 'center', fontWeight: 800, fontSize: '1.1rem' }}
                placeholder="Nilai..."
                value={valInput}
                onChange={(e) => {
                  setValInput(e.target.value);
                  setStatus(null);
                }}
              />
              {termType === 'x' && <span style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--primary-color)' }}>x</span>}

              <button type="submit" className="btn btn-primary">
                <Scale size={17} /> Seimbangkan!
              </button>
            </div>
          </form>
        )}

        {stepsLog.length > 0 && (
          <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '0.75rem', fontSize: '0.84rem', color: '#475569' }}>
            <strong>Jejak Imbangan:</strong>
            {stepsLog.map((st, idx) => (
              <div key={idx} style={{ marginTop: '0.3rem', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem' }}>
                <span>Langkah {idx + 1} (<strong>{st.action}</strong> kedua-dua belah):</span>
                <SideExpr xCoef={st.beforeEq.lx} constTerm={st.beforeEq.lc} />
                <span>=</span>
                <SideExpr xCoef={st.beforeEq.rx} constTerm={st.beforeEq.rc} />
                <span>⇒</span>
                <strong>
                  <SideExpr xCoef={st.afterEq.lx} constTerm={st.afterEq.lc} /> = <SideExpr xCoef={st.afterEq.rx} constTerm={st.afterEq.rc} />
                </strong>
              </div>
            ))}
          </div>
        )}

        {showHint && (
          <div className="game-feedback info">
            <span>💡 {puzzle.hint}</span>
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
          <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={handleUndo} disabled={history.length === 0 || hasWon}>
            <Undo2 size={15} /> Undur Langkah
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={handleReset} disabled={history.length === 0 || hasWon}>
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
            <Lightbulb size={15} /> {showHint ? 'Tutup Petunjuk' : 'Petunjuk (50% mata)'}
          </button>
        </div>
      </div>
    </div>
  );
}
