import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, RotateCcw, Sparkles, Flame, Anchor } from 'lucide-react';

const MIN_ALT = -12;
const MAX_ALT = 12;

function generateBalloonMission() {
  const start = Math.floor(Math.random() * 13) - 6; // -6 to +6
  let target = Math.floor(Math.random() * 17) - 8; // -8 to +8
  while (Math.abs(target - start) < 3) {
    target = Math.floor(Math.random() * 17) - 8;
  }
  const stepsPool = [1, 2, 3, 5];
  return { start, target, stepsPool };
}

export default function BelonIntegerGame({ onBack, onWin }) {
  const [mission, setMission] = useState(() => generateBalloonMission());
  const [altitude, setAltitude] = useState(mission.start);
  const [selectedVal, setSelectedVal] = useState(3);
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback(() => {
    const m = generateBalloonMission();
    setMission(m);
    setAltitude(m.start);
    setLogs([]);
    setStatus(null);
    setHasWon(false);
  }, []);

  const resetCurrent = () => {
    setAltitude(mission.start);
    setLogs([]);
    setStatus(null);
    setHasWon(false);
  };

  const applyAction = (actionType) => {
    if (hasWon) return;
    const n = selectedVal;
    let delta = 0;
    let expr = '';
    let desc = '';

    if (actionType === 'addHeat') {
      delta = n;
      expr = `${altitude} + (+${n}) = ${altitude + delta}`;
      desc = `🔥 Tambah Udara Panas (+${n})`;
    } else if (actionType === 'removeHeat') {
      delta = -n;
      expr = `${altitude} − (+${n}) = ${altitude + delta}`;
      desc = `💨 Lepas Udara Panas (+${n})`;
    } else if (actionType === 'addSand') {
      delta = -n;
      expr = `${altitude} + (−${n}) = ${altitude + delta}`;
      desc = `🪨 Tambah Beg Pasir (−${n})`;
    } else if (actionType === 'removeSand') {
      delta = n;
      expr = `${altitude} − (−${n}) = ${altitude + delta}`;
      desc = `🎈 Buang Beg Pasir (−${n}) → Naik!`;
    }

    const nextAlt = altitude + delta;
    if (nextAlt < MIN_ALT || nextAlt > MAX_ALT) {
      setStatus({
        type: 'error',
        msg: `Aras ${nextAlt} di luar julat (${MIN_ALT} hingga +${MAX_ALT}). Pilih nilai lebih kecil atau arah bertentangan!`,
      });
      return;
    }

    setAltitude(nextAlt);
    setLogs((prev) => [`${desc}  |  ${expr}`, ...prev]);
    setStatus(null);

    if (nextAlt === mission.target) {
      setHasWon(true);
      setSolvedCount((c) => c + 1);
      const fullReward = logs.length <= 2 ? 10 : 7;
      const reward = onWin?.(fullReward, 'Belon Udara Panas') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Tepat! Belon mendarat di aras ${mission.target > 0 ? `+${mission.target}` : mission.target} dalam ${logs.length + 1} langkah! (+${reward} mata 🌟)`,
      });
    }
  };

  const toPercent = (alt) => ((alt - MIN_ALT) / (MAX_ALT - MIN_ALT)) * 84 + 8;

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🎈 Misi Belon Udara Panas</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Kawal belon menggunakan Udara Panas (+) dan Beg Pasir (−). Membuang beg pasir (−(−x)) membuat belon naik!
            </p>
          </div>
        </div>

        <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={startNew}>
          <RefreshCw size={15} /> Misi Baharu
        </button>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="game-badge game-badge-indigo">
            <Sparkles size={14} /> Misi Selesai: {solvedCount}
          </span>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <span className="game-badge game-badge-amber">
              Aras Semasa: {altitude > 0 ? `+${altitude}` : altitude}
            </span>
            <span className="game-badge game-badge-emerald">
              Sasaran: {mission.target > 0 ? `+${mission.target}` : mission.target}
            </span>
          </div>
        </div>

        <div className="balloon-layout">
          {/* Altitude Shaft */}
          <div className="balloon-shaft">
            <div className="balloon-target-line" style={{ bottom: `${toPercent(mission.target)}%` }}>
              🎯 Sasaran ({mission.target > 0 ? `+${mission.target}` : mission.target})
            </div>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: `${toPercent(0)}%`,
                borderTop: '1px solid #cbd5e1',
                fontSize: '0.68rem',
                color: '#64748b',
                paddingLeft: '0.35rem',
              }}
            >
              0 (Aras Laut)
            </div>
            <div className="balloon-marker" style={{ bottom: `${toPercent(altitude)}%` }}>
              <span style={{ fontSize: '2.1rem', lineHeight: 1 }}>🎈</span>
              <span
                style={{
                  background: 'white',
                  border: '1.5px solid #6366f1',
                  borderRadius: '999px',
                  padding: '0.1rem 0.45rem',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#4f46e5',
                }}
              >
                {altitude > 0 ? `+${altitude}` : altitude}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-3">
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                1. Pilih Saiz Perubahan:
              </div>
              <div className="game-pill-group">
                {mission.stepsPool.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`game-pill ${selectedVal === v ? 'active' : ''}`}
                    onClick={() => setSelectedVal(v)}
                  >
                    {v} unit
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
                2. Pilih Tindakan (Perhatikan Tanda + dan −):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.6rem' }}>
                <button type="button" className="btn btn-primary" style={{ borderRadius: '0.85rem', padding: '0.7rem' }} disabled={hasWon} onClick={() => applyAction('addHeat')}>
                  <Flame size={16} /> Tambah Udara (+{selectedVal})
                </button>
                <button type="button" className="btn btn-secondary" style={{ borderRadius: '0.85rem', padding: '0.7rem' }} disabled={hasWon} onClick={() => applyAction('removeSand')}>
                  🎈 Buang Beg Pasir (−(−{selectedVal}))
                </button>
                <button type="button" className="btn btn-outline" style={{ borderRadius: '0.85rem', padding: '0.7rem' }} disabled={hasWon} onClick={() => applyAction('addSand')}>
                  <Anchor size={16} /> Tambah Beg Pasir (+(−{selectedVal}))
                </button>
                <button type="button" className="btn btn-outline" style={{ borderRadius: '0.85rem', padding: '0.7rem' }} disabled={hasWon} onClick={() => applyAction('removeHeat')}>
                  💨 Lepas Udara (−(+{selectedVal}))
                </button>
              </div>
            </div>

            {logs.length > 0 && (
              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.75rem', fontSize: '0.82rem', color: '#475569', maxHeight: '115px', overflowY: 'auto' }}>
                {logs.map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {status.type === 'success' && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={startNew}>
                Misi Seterusnya →
              </button>
            )}
          </div>
        )}

        <div className="flex justify-center">
          <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={resetCurrent}>
            <RotateCcw size={15} /> Mula Semula Misi Ini
          </button>
        </div>
      </div>
    </div>
  );
}
