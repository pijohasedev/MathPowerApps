import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, Sparkles, Rocket, Lightbulb } from 'lucide-react';
import { SignedFrac } from './FractionView';

const M_OPTIONS_EASY = [
  { label: '-3', num: -3, den: 1 },
  { label: '-2', num: -2, den: 1 },
  { label: '-1', num: -1, den: 1 },
  { label: '0', num: 0, den: 1 },
  { label: '1', num: 1, den: 1 },
  { label: '2', num: 2, den: 1 },
  { label: '3', num: 3, den: 1 },
];

const M_OPTIONS_HARD = [
  { label: '-3', num: -3, den: 1 },
  { label: '-2', num: -2, den: 1 },
  { label: '-3/2', num: -3, den: 2 },
  { label: '-1', num: -1, den: 1 },
  { label: '-1/2', num: -1, den: 2 },
  { label: '0', num: 0, den: 1 },
  { label: '1/2', num: 1, den: 2 },
  { label: '1', num: 1, den: 1 },
  { label: '3/2', num: 3, den: 2 },
  { label: '2', num: 2, den: 1 },
  { label: '3', num: 3, den: 1 },
];

function generateLaserMission(mode) {
  const pool = mode === 'senang' ? M_OPTIONS_EASY : M_OPTIONS_HARD;
  for (let attempt = 0; attempt < 80; attempt++) {
    const mOpt = pool[Math.floor(Math.random() * pool.length)];
    const c = Math.floor(Math.random() * 9) - 4; // -4..4

    // Find integer grid points (x, y) in [-5..5] lying on y = (num/den)*x + c
    const validPts = [];
    for (let x = -5; x <= 5; x++) {
      if ((mOpt.num * x) % mOpt.den !== 0) continue;
      const y = (mOpt.num * x) / mOpt.den + c;
      if (y >= -5 && y <= 5) {
        validPts.push({ x, y });
      }
    }

    if (validPts.length >= 3) {
      const p1 = validPts[0];
      const p2 = validPts[validPts.length - 1];
      return { mOpt, c, targets: [p1, p2] };
    }
  }
  return {
    mOpt: { label: '1', num: 1, den: 1 },
    c: 1,
    targets: [{ x: -3, y: -2 }, { x: 3, y: 4 }],
  };
}

function formatLineEquation(mLabel, c) {
  if (mLabel === '0') {
    return `y = ${c}`;
  }
  let rhs = mLabel === '1' ? 'x' : mLabel === '-1' ? '−x' : `${mLabel}x`;
  if (c > 0) rhs += ` + ${c}`;
  else if (c < 0) rhs += ` − ${Math.abs(c)}`;
  return `y = ${rhs}`;
}

function LineEquationView({ mOpt, c }) {
  if (mOpt.num === 0) {
    return <span>y = {c}</span>;
  }
  const renderSlope = () => {
    if (mOpt.den === 1) {
      if (mOpt.num === 1) return <span>x</span>;
      if (mOpt.num === -1) return <span>−x</span>;
      return <span>{mOpt.num}x</span>;
    }
    return <SignedFrac num={mOpt.num} den={mOpt.den} suffix="x" />;
  };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center' }}>
      <span>y =&nbsp;</span>
      {renderSlope()}
      {c > 0 && <span>&nbsp;+ {c}</span>}
      {c < 0 && <span>&nbsp;− {Math.abs(c)}</span>}
    </span>
  );
}

export default function LaluanLaserGame({ onBack, onWin }) {
  const [mode, setMode] = useState('senang'); // 'senang' | 'cabaran'
  const [mission, setMission] = useState(() => generateLaserMission('senang'));
  const [mIdx, setMIdx] = useState(4); // index of '1' in easy
  const [cVal, setCVal] = useState(0);
  const [firedLine, setFiredLine] = useState(null);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const mOptions = mode === 'senang' ? M_OPTIONS_EASY : M_OPTIONS_HARD;
  const currentM = mOptions[mIdx] || mOptions[0];

  const startNew = useCallback((nextMode) => {
    const m = generateLaserMission(nextMode);
    setMission(m);
    const opts = nextMode === 'senang' ? M_OPTIONS_EASY : M_OPTIONS_HARD;
    const zeroIdx = opts.findIndex((o) => o.num === 0);
    setMIdx(zeroIdx !== -1 ? zeroIdx : 0);
    setCVal(0);
    setFiredLine(null);
    setStatus(null);
    setHasWon(false);
    setShowHint(false);
    setUsedHint(false);
  }, []);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    startNew(nextMode);
  };

  const handleFire = () => {
    if (hasWon) return;
    setFiredLine({ m: currentM, c: cVal });

    const hitsAll = mission.targets.every(
      (pt) => pt.y * currentM.den === currentM.num * pt.x + cVal * currentM.den
    );

    if (hitsAll) {
      setHasWon(true);
      setSolvedCount((cnt) => cnt + 1);
      const base = mode === 'cabaran' ? 14 : 10;
      const fullReward = usedHint ? Math.floor(base / 2) : base;
      const reward = onWin?.(fullReward, 'Laluan Laser (y = mx + c)') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Tepat mengenai sasaran! Persamaan ${formatLineEquation(currentM.label, cVal)} menghubungkan kedua-dua titik! (+${reward} mata 🌟)`,
      });
    } else {
      setStatus({
        type: 'error',
        msg: `Laser ${formatLineEquation(currentM.label, cVal)} tersasar! Laraskan kecerunan (m) atau pintasan-y (c) dan cuba lagi.`,
      });
    }
  };

  // SVG coord mapping: grid [-6..6] mapped to [20..340]
  const toSvgX = (x) => 180 + x * 26;
  const toSvgY = (y) => 180 - y * 26;

  const renderLineCoords = (m, c) => {
    const x1 = -6.2;
    const x2 = 6.2;
    const y1 = (m.num / m.den) * x1 + c;
    const y2 = (m.num / m.den) * x2 + c;
    return {
      x1: toSvgX(x1),
      y1: toSvgY(y1),
      x2: toSvgX(x2),
      y2: toSvgY(y2),
    };
  };

  const [t1, t2] = mission.targets;
  const dx = t2.x - t1.x;
  const dy = t2.y - t1.y;

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🚀 Laluan Laser (y = mx + c)</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Laraskan kecerunan <strong>m</strong> dan pintasan-y <strong>c</strong> supaya garis lurus menembusi kedua-dua sasaran!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'senang' ? 'active' : ''}`} onClick={() => handleModeChange('senang')}>
            Kecerunan Bulat
          </button>
          <button type="button" className={`game-pill ${mode === 'cabaran' ? 'active' : ''}`} onClick={() => handleModeChange('cabaran')}>
            Cabaran Pecahan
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
              Sasaran: A({t1.x}, {t1.y}) & B({t2.x}, {t2.y})
            </span>
          </div>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
            <RefreshCw size={15} /> Misi Baharu
          </button>
        </div>

        {/* Cartesian Plane SVG */}
        <div className="cartesian-wrap">
          <svg viewBox="0 0 360 360" className="cartesian-svg">
            <defs>
              <clipPath id="gridClip">
                <rect x="20" y="20" width="320" height="320" />
              </clipPath>
            </defs>

            {/* Grid lines */}
            {Array.from({ length: 13 }, (_, i) => i - 6).map((v) => (
              <g key={v}>
                <line x1={toSvgX(v)} y1="20" x2={toSvgX(v)} y2="340" stroke={v === 0 ? '#475569' : '#e2e8f0'} strokeWidth={v === 0 ? '2' : '1'} />
                <line x1="20" y1={toSvgY(v)} x2="340" y2={toSvgY(v)} stroke={v === 0 ? '#475569' : '#e2e8f0'} strokeWidth={v === 0 ? '2' : '1'} />
                {v !== 0 && v % 2 === 0 && (
                  <>
                    <text x={toSvgX(v)} y={toSvgY(0) + 13} textAnchor="middle" fontSize="9.5" fill="#64748b" fontWeight="700">{v}</text>
                    <text x={toSvgX(0) - 10} y={toSvgY(v) + 3} textAnchor="end" fontSize="9.5" fill="#64748b" fontWeight="700">{v}</text>
                  </>
                )}
              </g>
            ))}

            {/* Fired Line */}
            {firedLine && (() => {
              const lc = renderLineCoords(firedLine.m, firedLine.c);
              return (
                <line
                  x1={lc.x1}
                  y1={lc.y1}
                  x2={lc.x2}
                  y2={lc.y2}
                  stroke={hasWon ? '#10b981' : '#ec4899'}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  clipPath="url(#gridClip)"
                />
              );
            })()}

            {/* Target Points */}
            {mission.targets.map((pt, idx) => (
              <g key={idx}>
                <circle cx={toSvgX(pt.x)} cy={toSvgY(pt.y)} r="9" fill="#eef2ff" stroke="#6366f1" strokeWidth="2.5" />
                <circle cx={toSvgX(pt.x)} cy={toSvgY(pt.y)} r="4" fill="#6366f1" />
                <text
                  x={toSvgX(pt.x) + 11}
                  y={toSvgY(pt.y) - 8}
                  fontSize="10.5"
                  fontWeight="800"
                  fill="#3730a3"
                >
                  {idx === 0 ? 'A' : 'B'}({pt.x},{pt.y})
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Equation Controls */}
        <div className="flex flex-col gap-3" style={{ background: '#f8fafc', padding: '1rem', borderRadius: '1rem' }}>
          <div className="text-center" style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
            <span>Persamaan Anda:</span>
            <LineEquationView mOpt={currentM} c={cVal} />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <label style={{ fontWeight: 700, fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>Kecerunan (m):</span>
                <span className="text-primary"><SignedFrac num={currentM.num} den={currentM.den} /></span>
              </label>
            </div>
            <input
              type="range"
              className="laser-slider"
              min="0"
              max={mOptions.length - 1}
              step="1"
              value={mIdx}
              disabled={hasWon}
              onChange={(e) => {
                setMIdx(Number(e.target.value));
                setStatus(null);
              }}
            />
            <div className="laser-scale-row">
              {mOptions.map((opt, idx) => (
                <button
                  key={opt.label}
                  type="button"
                  className={`laser-scale-btn ${mIdx === idx ? 'active' : ''}`}
                  style={{ left: `${(idx / (mOptions.length - 1)) * 100}%` }}
                  disabled={hasWon}
                  onClick={() => {
                    setMIdx(idx);
                    setStatus(null);
                  }}
                >
                  <span style={{ fontSize: '0.55rem', opacity: 0.6 }}>|</span>
                  <SignedFrac num={opt.num} den={opt.den} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>Pintasan-y (c): <span className="text-secondary">{cVal}</span></label>
            </div>
            <input
              type="range"
              className="laser-slider secondary"
              min="-5"
              max="5"
              step="1"
              value={cVal}
              disabled={hasWon}
              onChange={(e) => {
                setCVal(Number(e.target.value));
                setStatus(null);
              }}
            />
            <div className="laser-scale-row">
              {Array.from({ length: 11 }, (_, i) => i - 5).map((v, idx) => (
                <button
                  key={v}
                  type="button"
                  className={`laser-scale-btn secondary ${cVal === v ? 'active' : ''}`}
                  style={{ left: `${(idx / 10) * 100}%` }}
                  disabled={hasWon}
                  onClick={() => {
                    setCVal(v);
                    setStatus(null);
                  }}
                >
                  <span style={{ fontSize: '0.55rem', opacity: 0.6 }}>|</span>
                  <span>{v}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
            {!hasWon && (
              <button type="button" className="btn btn-primary" onClick={handleFire}>
                <Rocket size={17} /> Lancar Laluan!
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
              <Lightbulb size={15} /> {showHint ? 'Tutup Petunjuk' : 'Petunjuk Kiraan m (50% mata)'}
            </button>
          </div>
        </div>

        {showHint && (
          <div className="game-feedback info">
            <span style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.25rem' }}>
              💡 <strong>Petua:</strong> Kecerunan m = (y₂ − y₁) ÷ (x₂ − x₁) = ({t2.y} − ({t1.y})) ÷ ({t2.x} − ({t1.x})) = {dy} ÷ {dx} =&nbsp;
              <strong><SignedFrac num={mission.mOpt.num} den={mission.mOpt.den} /></strong>. Kemudian gantikan titik ke dalam y = mx + c untuk cari c!
            </span>
          </div>
        )}

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {status.type === 'success' && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
                Misi Seterusnya →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
