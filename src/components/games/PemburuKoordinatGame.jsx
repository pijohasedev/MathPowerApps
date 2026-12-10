import { useState, useCallback } from 'react';
import { ArrowLeft, RefreshCw, Sparkles, Compass, HelpCircle } from 'lucide-react';

const MAX_TRIES = 10;
const REWARDS_SENANG = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3];
const REWARDS_CABARAN = [18, 16, 15, 13, 12, 10, 8, 6, 5, 4];

function generateTreasure(prev = null) {
  let tx = Math.floor(Math.random() * 11) - 5; // -5..5
  let ty = Math.floor(Math.random() * 11) - 5;
  while (prev && tx === prev.x && ty === prev.y) {
    tx = Math.floor(Math.random() * 11) - 5;
    ty = Math.floor(Math.random() * 11) - 5;
  }
  return { x: tx, y: ty };
}

function describeDirection(gx, gy, tx, ty) {
  const horiz = tx > gx ? 'Kanan (+x)' : tx < gx ? 'Kiri (−x)' : 'Lajur x Tepat!';
  const vert = ty > gy ? 'Atas (+y)' : ty < gy ? 'Bawah (−y)' : 'Baris y Tepat!';
  return `${horiz}, ${vert}`;
}

export default function PemburuKoordinatGame({ onBack, onWin }) {
  const [mode, setMode] = useState('senang'); // 'senang' | 'cabaran'
  const [treasure, setTreasure] = useState(() => generateTreasure());
  const [guesses, setGuesses] = useState([]);
  const [hoverCoord, setHoverCoord] = useState(null);
  const [found, setFound] = useState(false);
  const [outOfTries, setOutOfTries] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [status, setStatus] = useState(null);
  const [wins, setWins] = useState(0);

  const startNew = useCallback((nextMode = mode, curr = treasure) => {
    setTreasure(generateTreasure(curr));
    setGuesses([]);
    setHoverCoord(null);
    setFound(false);
    setOutOfTries(false);
    setStatus(null);
    setMode(nextMode);
  }, [mode, treasure]);

  const isRoundEnded = found || outOfTries;
  const triesLeft = MAX_TRIES - guesses.length;
  const rewardTable = mode === 'cabaran' ? REWARDS_CABARAN : REWARDS_SENANG;
  const nextReward = triesLeft > 0 ? rewardTable[guesses.length] : 0;

  const toSvgX = (x) => 180 + x * 28;
  const toSvgY = (y) => 180 - y * 28;

  const handleGridClick = (gx, gy) => {
    if (isRoundEnded) return;
    if (guesses.some((g) => g.x === gx && g.y === gy)) return;

    const dx = treasure.x - gx;
    const dy = treasure.y - gy;
    const d2 = dx * dx + dy * dy;
    const manhattan = Math.abs(dx) + Math.abs(dy);
    const dir = describeDirection(gx, gy, treasure.x, treasure.y);

    const newGuess = { x: gx, y: gy, d2, manhattan, dir, tryNum: guesses.length + 1 };
    const nextGuesses = [newGuess, ...guesses];
    setGuesses(nextGuesses);

    if (gx === treasure.x && gy === treasure.y) {
      setFound(true);
      setWins((w) => w + 1);
      const fullReward = rewardTable[nextGuesses.length - 1];
      const reward = onWin?.(fullReward, 'Pemburu Harta Karun') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Jumpa! Harta karun di (${treasure.x}, ${treasure.y}) ditemui pada cubaan ke-${nextGuesses.length}/${MAX_TRIES}! (+${reward} mata 🌟)`,
      });
    } else if (nextGuesses.length >= MAX_TRIES) {
      setOutOfTries(true);
      setStatus({
        type: 'error',
        msg: `Cubaan tamat (${MAX_TRIES}/${MAX_TRIES})! Harta karun tersembunyi di koordinat (${treasure.x}, ${treasure.y}). Cuba pusingan baharu!`,
      });
    } else {
      const rem = MAX_TRIES - nextGuesses.length;
      setStatus({
        type: 'info',
        msg:
          mode === 'senang'
            ? `Cubaan ${nextGuesses.length}/${MAX_TRIES} di (${gx}, ${gy}): Arah ${dir} • Jarak ${manhattan} langkah (Baki ${rem} cubaan)`
            : `Cubaan ${nextGuesses.length}/${MAX_TRIES} di (${gx}, ${gy}): Harta karun berada di atas bulatan radar d² = ${d2} (Baki ${rem} cubaan)`,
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
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🗺️ Pemburu Harta Karun</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Anda ada <strong>{MAX_TRIES} cubaan</strong> untuk mencari koordinat harta karun (x, y). Lebih cepat jumpa, lebih tinggi mata!
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'senang' ? 'active' : ''}`} onClick={() => startNew('senang')}>
            Senang (Arah + Langkah)
          </button>
          <button type="button" className={`game-pill ${mode === 'cabaran' ? 'active' : ''}`} onClick={() => startNew('cabaran')}>
            Cabaran (Radar d²)
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Dijumpai: {wins}
            </span>
            <span className={`game-badge ${triesLeft <= 2 ? 'game-badge-pink' : 'game-badge-amber'}`}>
              <Compass size={14} /> Baki Cubaan: {triesLeft} / {MAX_TRIES}
            </span>
            {!isRoundEnded && (
              <span className="game-badge game-badge-emerald">
                Ganjaran Cubaan Ini: +{nextReward} 🌟
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <button type="button" className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }} onClick={() => setShowGuide((s) => !s)}>
              <HelpCircle size={14} /> {showGuide ? 'Tutup Panduan' : 'Cara Main'}
            </button>
            <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
              <RefreshCw size={15} /> Pusingan Baharu
            </button>
          </div>
        </div>

        {showGuide && (
          <div className="game-feedback info" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.25rem', fontSize: '0.84rem' }}>
            <strong>🧭 Cara Bermain ({MAX_TRIES} Cubaan):</strong>
            <div>1. Klik mana-mana titik persilangan pada Satah Cartes untuk mengimbas koordinat <strong>(x, y)</strong> — titik tengah ialah <strong>(0, 0)</strong>.</div>
            <div>
              2. {mode === 'senang'
                ? 'Setiap imbasan memberi arah (Kanan/Kiri & Atas/Bawah) serta bilangan langkah grid ke harta karun. Contoh: jika "Lajur x Tepat!", koordinat x sudah betul!'
                : 'Setiap imbasan melukis bulatan radar (jejari² = d² = Δx² + Δy²). Harta karun terletak di titik persilangan bulatan-bulatan radar tersebut!'}
            </div>
            <div>
              3. Kadar mata berkurang setiap cubaan: <strong>{rewardTable.join(' → ')} 🌟</strong>.
            </div>
          </div>
        )}

        <div className="flex justify-center gap-4" style={{ flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>
          <span className="flex items-center gap-1">
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} /> Sangat Dekat (d² ≤ 4)
          </span>
          <span className="flex items-center gap-1">
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ec4899', display: 'inline-block' }} /> Sederhana (d² ≤ 13)
          </span>
          <span className="flex items-center gap-1">
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#6366f1', display: 'inline-block' }} /> Jauh (d² &gt; 13)
          </span>
        </div>

        <div className="text-center" style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--primary-color)', minHeight: '22px' }}>
          {hoverCoord && !isRoundEnded
            ? `Klik untuk imbas koordinat: (${hoverCoord.x}, ${hoverCoord.y})`
            : !isRoundEnded
            ? 'Gerakkan kursor/jari pada titik grid untuk lihat koordinat (x, y)'
            : ''}
        </div>

        <div className="cartesian-wrap">
          <svg viewBox="0 0 360 360" className="cartesian-svg" onMouseLeave={() => setHoverCoord(null)}>
            <defs>
              <clipPath id="treasureClip">
                <rect x="20" y="20" width="320" height="320" />
              </clipPath>
            </defs>

            {/* Axes & Grid [-5..5] */}
            {Array.from({ length: 11 }, (_, i) => i - 5).map((v) => (
              <g key={v}>
                <line x1={toSvgX(v)} y1="28" x2={toSvgX(v)} y2="332" stroke={v === 0 ? '#475569' : '#e2e8f0'} strokeWidth={v === 0 ? '2' : '1'} />
                <line x1="28" y1={toSvgY(v)} x2="332" y2={toSvgY(v)} stroke={v === 0 ? '#475569' : '#e2e8f0'} strokeWidth={v === 0 ? '2' : '1'} />
                {v !== 0 && (
                  <>
                    <text x={toSvgX(v)} y={toSvgY(0) + 12} textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="700">{v}</text>
                    <text x={toSvgX(0) - 9} y={toSvgY(v) + 3} textAnchor="end" fontSize="9" fill="#64748b" fontWeight="700">{v}</text>
                  </>
                )}
              </g>
            ))}

            {/* Axis Labels */}
            <text x="346" y={toSvgY(0) + 4} fontSize="11" fontWeight="800" fill="#475569">x</text>
            <text x={toSvgX(0) + 6} y="20" fontSize="11" fontWeight="800" fill="#475569">y</text>

            {/* Radar circles in Cabaran mode (or latest guess) */}
            {mode === 'cabaran' &&
              guesses.map((g, idx) => (
                <circle
                  key={`radar-${idx}`}
                  cx={toSvgX(g.x)}
                  cy={toSvgY(g.y)}
                  r={Math.sqrt(g.d2) * 28}
                  fill="none"
                  stroke={idx === 0 ? '#6366f1' : '#a5b4fc'}
                  strokeWidth={idx === 0 ? '2' : '1.4'}
                  strokeDasharray="5 4"
                  clipPath="url(#treasureClip)"
                />
              ))}

            {/* Clickable Lattice Points */}
            {Array.from({ length: 11 }, (_, xi) => xi - 5).map((gx) =>
              Array.from({ length: 11 }, (__, yi) => yi - 5).map((gy) => {
                const g = guesses.find((item) => item.x === gx && item.y === gy);
                const isTreasure = isRoundEnded && gx === treasure.x && gy === treasure.y;
                const isHovered = !isRoundEnded && hoverCoord && hoverCoord.x === gx && hoverCoord.y === gy;
                return (
                  <g
                    key={`${gx},${gy}`}
                    style={{ cursor: isRoundEnded ? 'default' : 'pointer' }}
                    onMouseEnter={() => !isRoundEnded && setHoverCoord({ x: gx, y: gy })}
                    onClick={() => handleGridClick(gx, gy)}
                  >
                    <circle cx={toSvgX(gx)} cy={toSvgY(gy)} r="11" fill="transparent" />
                    {isTreasure ? (
                      <>
                        <circle cx={toSvgX(gx)} cy={toSvgY(gy)} r="12" fill="#ecfdf5" stroke="#10b981" strokeWidth="2.5" />
                        <text x={toSvgX(gx)} y={toSvgY(gy) + 6} textAnchor="middle" fontSize="17">💎</text>
                      </>
                    ) : g ? (
                      <>
                        <circle
                          cx={toSvgX(gx)}
                          cy={toSvgY(gy)}
                          r="7"
                          fill={g.d2 <= 4 ? '#f59e0b' : g.d2 <= 13 ? '#ec4899' : '#6366f1'}
                          stroke="white"
                          strokeWidth="1.5"
                        />
                        <text x={toSvgX(gx)} y={toSvgY(gy) + 3} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="white">
                          {g.tryNum}
                        </text>
                      </>
                    ) : (
                      <circle
                        cx={toSvgX(gx)}
                        cy={toSvgY(gy)}
                        r={isHovered ? 5.5 : 2.8}
                        fill={isHovered ? '#6366f1' : '#cbd5e1'}
                      />
                    )}
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {isRoundEnded && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => startNew(mode)}>
                Cari Harta Baharu →
              </button>
            )}
          </div>
        )}

        {guesses.length > 0 && (
          <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '0.75rem', fontSize: '0.82rem', color: '#475569', maxHeight: '120px', overflowY: 'auto' }}>
            {guesses.map((g) => (
              <div key={g.tryNum}>
                <strong>#{g.tryNum}</strong> 📍 ({g.x}, {g.y}) → {mode === 'senang' ? `${g.dir} • ${g.manhattan} langkah grid` : `d² = ${g.d2} (bulatan radar)`}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
