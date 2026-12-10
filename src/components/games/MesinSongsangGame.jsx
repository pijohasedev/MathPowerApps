import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, CheckCircle, Sparkles, ArrowRight } from 'lucide-react';

function inverseOp(op) {
  if (op === '+') return '−';
  if (op === '−') return '+';
  if (op === '×') return '÷';
  if (op === '÷') return '×';
  return op;
}

function applyStep(val, op, num) {
  if (op === '+') return val + num;
  if (op === '−') return val - num;
  if (op === '×') return val * num;
  if (op === '÷') return val / num;
  return val;
}

function generateMachine(stepCount) {
  const x = Math.floor(Math.random() * 13) - 4; // -4..8
  let current = x;
  const steps = [];

  for (let i = 0; i < stepCount; i++) {
    const useMul = i === 0 && Math.random() < 0.7;
    if (useMul) {
      const k = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
      current = current * k;
      steps.push({ op: '×', val: k });
    } else if (Math.random() < 0.25 && current % 2 === 0 && current !== 0) {
      current = current / 2;
      steps.push({ op: '÷', val: 2 });
    } else {
      const op = Math.random() < 0.5 ? '+' : '−';
      const k = Math.floor(Math.random() * 9) + 1;
      current = applyStep(current, op, k);
      steps.push({ op, val: k });
    }
  }

  return { x, steps, output: current };
}

export default function MesinSongsangGame({ onBack, onWin }) {
  const [stepCount, setStepCount] = useState(2);
  const [machine, setMachine] = useState(() => generateMachine(2));
  const [userInvOps, setUserInvOps] = useState(() => Array(2).fill(''));
  const [userIntermediates, setUserIntermediates] = useState(() => Array(2).fill(''));
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const startNew = useCallback((cnt) => {
    setMachine(generateMachine(cnt));
    setUserInvOps(Array(cnt).fill(''));
    setUserIntermediates(Array(cnt).fill(''));
    setStatus(null);
    setHasWon(false);
  }, []);

  const handleCountChange = (cnt) => {
    setStepCount(cnt);
    startNew(cnt);
  };

  const reversedSteps = [...machine.steps].reverse();

  const handleCheck = (e) => {
    e.preventDefault();
    if (hasWon) return;

    for (let i = 0; i < reversedSteps.length; i++) {
      if (!userInvOps[i] || userIntermediates[i] === '') {
        setStatus({ type: 'error', msg: 'Sila lengkapkan semua operasi songsang dan nilai hasil dari kanan ke kiri.' });
        return;
      }
    }

    let running = machine.output;
    for (let i = 0; i < reversedSteps.length; i++) {
      const fwd = reversedSteps[i];
      const expectedInv = inverseOp(fwd.op);
      if (userInvOps[i] !== expectedInv) {
        setStatus({
          type: 'error',
          msg: `Langkah songsang #${i + 1}: Lawan bagi "${fwd.op} ${fwd.val}" bukan "${userInvOps[i]} ${fwd.val}".`,
        });
        return;
      }
      running = applyStep(running, expectedInv, fwd.val);
      if (Number(userIntermediates[i]) !== running) {
        setStatus({
          type: 'error',
          msg: `Pengiraan langkah songsang #${i + 1} kurang tepat. Semak semula hasil pengiraan anda!`,
        });
        return;
      }
    }

    setHasWon(true);
    setSolvedCount((c) => c + 1);
    const fullReward = stepCount === 3 ? 12 : 8;
    const reward = onWin?.(fullReward, 'Mesin Fungsi Songsang') ?? fullReward;
    setStatus({
      type: 'success',
      msg: `Tepat! Nilai x = ${machine.x}. Anda berjaya menguasai kerja songsang persamaan linear! (+${reward} mata 🌟)`,
    });
  };

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">⚙️ Mesin Fungsi Songsang</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Bina laluan songsang dari Output (kanan ke kiri) dengan menukar operasi untuk mencari nilai asal x!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${stepCount === 2 ? 'active' : ''}`} onClick={() => handleCountChange(2)}>
            2 Langkah
          </button>
          <button type="button" className={`game-pill ${stepCount === 3 ? 'active' : ''}`} onClick={() => handleCountChange(3)}>
            3 Langkah
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="game-badge game-badge-indigo">
            <Sparkles size={14} /> Selesai: {solvedCount}
          </span>
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(stepCount)}>
            <RefreshCw size={15} /> Mesin Baharu
          </button>
        </div>

        {/* Forward Machine */}
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
            Aliran Hadapan (Mencari Output):
          </div>
          <div className="fn-pipeline">
            <div className="fn-node" style={{ background: '#fdf2f8', borderColor: '#f9a8d4', color: '#be185d' }}>x = ?</div>
            {machine.steps.map((s, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <ArrowRight size={18} className="text-muted" />
                <div className="fn-node op">{s.op} {s.val}</div>
              </div>
            ))}
            <ArrowRight size={18} className="text-muted" />
            <div className="fn-node out">Output: {machine.output}</div>
          </div>
        </div>

        {/* Reverse Machine Form */}
        <form onSubmit={handleCheck} className="flex flex-col gap-4">
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            Kerja Songsang (Mula dari Output {machine.output} → Cari x):
          </div>

          <div className="fn-pipeline" style={{ background: '#eef2ff', borderColor: '#c7d2fe' }}>
            <div className="fn-node out">{machine.output}</div>
            {reversedSteps.map((fwd, idx) => (
              <div key={idx} className="flex items-center gap-2" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                <ArrowRight size={18} className="text-primary" />
                <div className="flex items-center gap-1" style={{ background: 'white', padding: '0.45rem 0.65rem', borderRadius: '0.8rem', border: '1.5px solid #a5b4fc' }}>
                  <select
                    className="input-field"
                    style={{ width: '64px', padding: '0.3rem', fontWeight: 800 }}
                    value={userInvOps[idx]}
                    disabled={hasWon}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUserInvOps((prev) => prev.map((it, i) => (i === idx ? val : it)));
                      setStatus(null);
                    }}
                  >
                    <option value="">?</option>
                    <option value="+">+</option>
                    <option value="−">−</option>
                    <option value="×">×</option>
                    <option value="÷">÷</option>
                  </select>
                  <span style={{ fontWeight: 800, color: '#4338ca' }}>{fwd.val}</span>
                </div>
                <ArrowRight size={18} className="text-primary" />
                <input
                  type="number"
                  className="input-field"
                  style={{ width: '78px', padding: '0.45rem', textAlign: 'center', fontWeight: 800 }}
                  placeholder={idx === reversedSteps.length - 1 ? 'x = ?' : 'hasil'}
                  value={userIntermediates[idx]}
                  disabled={hasWon}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUserIntermediates((prev) => prev.map((it, i) => (i === idx ? val : it)));
                    setStatus(null);
                  }}
                />
              </div>
            ))}
          </div>

          {status && (
            <div className={`game-feedback ${status.type}`}>
              <span>{status.msg}</span>
              {status.type === 'success' && (
                <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(stepCount)}>
                  Mesin Seterusnya →
                </button>
              )}
            </div>
          )}

          {!hasWon && (
            <div className="flex justify-center">
              <button type="submit" className="btn btn-primary">
                <CheckCircle size={18} /> Semak Laluan Songsang
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
