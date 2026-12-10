import { useState, useCallback } from 'react';
import { ArrowLeft, RotateCcw, Sparkles, Trophy } from 'lucide-react';

const DISK_COLORS = [
  '#6366f1', // 1 - Indigo
  '#ec4899', // 2 - Pink
  '#10b981', // 3 - Emerald
  '#f59e0b', // 4 - Amber
  '#8b5cf6', // 5 - Purple
];

const PEG_NAMES = ['Tiang A (Mula)', 'Tiang B', 'Tiang C (Sasaran)'];

export default function HanoiGame({ onBack, onWin }) {
  const [numDisks, setNumDisks] = useState(3);
  const [pegs, setPegs] = useState([[3, 2, 1], [], []]);
  const [selectedPeg, setSelectedPeg] = useState(null);
  const [moves, setMoves] = useState(0);
  const [status, setStatus] = useState(null);
  const [hasWon, setHasWon] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);

  const minMoves = Math.pow(2, numDisks) - 1;

  const resetGame = useCallback((count) => {
    const initial = Array.from({ length: count }, (_, i) => count - i);
    setPegs([initial, [], []]);
    setSelectedPeg(null);
    setMoves(0);
    setStatus(null);
    setHasWon(false);
  }, []);

  const handleDiskCountChange = (count) => {
    setNumDisks(count);
    resetGame(count);
  };

  const handlePegClick = (pegIdx) => {
    if (hasWon) return;

    if (selectedPeg === null) {
      if (pegs[pegIdx].length === 0) return;
      setSelectedPeg(pegIdx);
      setStatus(null);
      return;
    }

    if (selectedPeg === pegIdx) {
      setSelectedPeg(null);
      return;
    }

    const sourceStack = pegs[selectedPeg];
    const targetStack = pegs[pegIdx];
    const diskToMove = sourceStack[sourceStack.length - 1];
    const topTarget = targetStack[targetStack.length - 1];

    if (topTarget !== undefined && diskToMove > topTarget) {
      setStatus({
        type: 'error',
        msg: 'Peraturan: Cakera besar tidak boleh diletakkan di atas cakera kecil!',
      });
      setSelectedPeg(null);
      return;
    }

    const nextPegs = pegs.map((stack, idx) => {
      if (idx === selectedPeg) return stack.slice(0, -1);
      if (idx === pegIdx) return [...stack, diskToMove];
      return stack;
    });

    const nextMoves = moves + 1;
    setPegs(nextPegs);
    setMoves(nextMoves);
    setSelectedPeg(null);
    setStatus(null);

    if (nextPegs[2].length === numDisks) {
      setHasWon(true);
      setSolvedCount((c) => c + 1);
      const isOptimum = nextMoves === minMoves;
      const baseReward = numDisks === 3 ? 8 : numDisks === 4 ? 12 : 18;
      const fullReward = isOptimum ? baseReward + 5 : baseReward;
      const reward = onWin?.(fullReward, `Menara Hanoi (${numDisks} Cakera)`) ?? fullReward;
      setStatus({
        type: 'success',
        msg: isOptimum
          ? `Luar biasa! Anda selesaikan dalam tepat ${nextMoves} langkah minimum (2^${numDisks} − 1)! (+${reward} mata 🌟)`
          : `Syabas! Menara berjaya dipindahkan dalam ${nextMoves} langkah (optimum: ${minMoves}). (+${reward} mata 🌟)`,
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
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🗼 Menara Hanoi</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              Pindahkan semua cakera ke Tiang C satu demi satu tanpa menindih cakera kecil dengan yang besar.
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          {[3, 4, 5].map((cnt) => (
            <button
              key={cnt}
              type="button"
              className={`game-pill ${numDisks === cnt ? 'active' : ''}`}
              onClick={() => handleDiskCountChange(cnt)}
            >
              {cnt} Cakera
            </button>
          ))}
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Selesai: {solvedCount}
            </span>
            <span className="game-badge game-badge-amber">
              Langkah: {moves}
            </span>
            <span className="game-badge game-badge-emerald">
              <Trophy size={14} /> Minimum (2ⁿ − 1): {minMoves}
            </span>
          </div>

          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => resetGame(numDisks)}>
            <RotateCcw size={15} /> Mula Semula
          </button>
        </div>

        <div className="hanoi-stage">
          {pegs.map((stack, pegIdx) => (
            <button
              key={pegIdx}
              type="button"
              className={`hanoi-peg-btn ${selectedPeg === pegIdx ? 'selected' : ''}`}
              onClick={() => handlePegClick(pegIdx)}
            >
              <div className="hanoi-pole" />
              <div className="hanoi-stack">
                {stack.map((diskSize, idx) => {
                  const isTop = idx === stack.length - 1;
                  const isFloating = selectedPeg === pegIdx && isTop;
                  const widthPct = 28 + diskSize * 13;
                  return (
                    <div
                      key={diskSize}
                      className={`hanoi-disk ${isFloating ? 'floating' : ''}`}
                      style={{
                        width: `${widthPct}%`,
                        background: DISK_COLORS[(diskSize - 1) % DISK_COLORS.length],
                      }}
                    >
                      {diskSize}
                    </div>
                  );
                })}
              </div>
              <div className="hanoi-base" />
              <span style={{ marginTop: '0.5rem', fontSize: '0.78rem', fontWeight: 700, color: pegIdx === 2 ? 'var(--primary-color)' : 'var(--text-muted)' }}>
                {PEG_NAMES[pegIdx]}
              </span>
            </button>
          ))}
        </div>

        <p className="text-center text-muted" style={{ fontSize: '0.85rem', margin: 0 }}>
          {selectedPeg === null
            ? 'Klik tiang yang mempunyai cakera untuk mengangkat cakera teratas.'
            : `Cakera teratas dari ${PEG_NAMES[selectedPeg]} dipilih. Klik tiang destinasi.`}
        </p>

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {status.type === 'success' && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => resetGame(numDisks)}>
                Main Semula →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
