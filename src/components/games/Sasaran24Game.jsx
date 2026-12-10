import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, RotateCcw, Undo2, Lightbulb, RefreshCw, Timer, Sparkles, CheckCircle } from 'lucide-react';
import { SignedFrac } from './FractionView';

const OPS = ['+', '−', '×', '÷'];

// Exact rational arithmetic to avoid floating point errors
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

function addFrac(a, b) {
  return makeFrac(a.num * b.den + b.num * a.den, a.den * b.den);
}
function subFrac(a, b) {
  return makeFrac(a.num * b.den - b.num * a.den, a.den * b.den);
}
function mulFrac(a, b) {
  return makeFrac(a.num * b.num, a.den * b.den);
}
function divFrac(a, b) {
  if (b.num === 0) return null;
  return makeFrac(a.num * b.den, a.den * b.num);
}

function applyOpFrac(a, b, op) {
  if (op === '+') return addFrac(a, b);
  if (op === '−') return subFrac(a, b);
  if (op === '×') return mulFrac(a, b);
  if (op === '÷') return divFrac(a, b);
  return null;
}

function applyOpInt(a, b, op) {
  if (op === '+') return a + b;
  if (op === '−') return a - b;
  if (op === '×') return a * b;
  if (op === '÷') {
    if (b === 0 || a % b !== 0) return null;
    return a / b;
  }
  return null;
}

function formatFrac(f) {
  if (!f) return '?';
  if (f.den === 1) return `${f.num}`;
  return `${f.num}/${f.den}`;
}

function isEqualTarget(f, target) {
  return f && f.den === 1 && f.num === target;
}

// Solver: integerOnly ensures clean integer steps (Sederhana), otherwise full rational (Susah)
function solveTarget(items, target, integerOnly = false) {
  if (items.length === 1) {
    return isEqualTarget(items[0].val, target) ? items[0].expr : null;
  }

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const rest = items.filter((_, idx) => idx !== i && idx !== j);

      const candidates = [
        { val: addFrac(a.val, b.val), expr: `(${a.expr} + ${b.expr})` },
        { val: mulFrac(a.val, b.val), expr: `(${a.expr} × ${b.expr})` },
        { val: subFrac(a.val, b.val), expr: `(${a.expr} − ${b.expr})` },
        { val: subFrac(b.val, a.val), expr: `(${b.expr} − ${a.expr})` },
      ];
      if (b.val.num !== 0) {
        candidates.push({ val: divFrac(a.val, b.val), expr: `(${a.expr} ÷ ${b.expr})` });
      }
      if (a.val.num !== 0) {
        candidates.push({ val: divFrac(b.val, a.val), expr: `(${b.expr} ÷ ${a.expr})` });
      }

      for (const cand of candidates) {
        if (!cand.val) continue;
        if (integerOnly && cand.val.den !== 1) continue;
        const sol = solveTarget([...rest, cand], target, integerOnly);
        if (sol) return sol;
      }
    }
  }
  return null;
}

function evalBracketPattern(nums, ops, pattern) {
  const [a, b, c, d] = nums;
  const [op1, op2, op3] = ops;
  if (pattern === 'seq') {
    const r1 = applyOpFrac(makeFrac(a), makeFrac(b), op1);
    if (!r1) return null;
    const r2 = applyOpFrac(r1, makeFrac(c), op2);
    if (!r2) return null;
    return applyOpFrac(r2, makeFrac(d), op3);
  }
  // 'pair': (a op1 b) op2 (c op3 d)
  const left = applyOpFrac(makeFrac(a), makeFrac(b), op1);
  const right = applyOpFrac(makeFrac(c), makeFrac(d), op3);
  if (!left || !right) return null;
  return applyOpFrac(left, right, op2);
}

function fmtEasyNum(n) {
  return n < 0 ? `(${n})` : `${n}`;
}

function formatBracketExpr(nums, ops, pattern) {
  const [a, b, c, d] = nums.map(fmtEasyNum);
  const [op1, op2, op3] = ops;
  if (pattern === 'seq') {
    return `((${a} ${op1} ${b}) ${op2} ${c}) ${op3} ${d}`;
  }
  return `(${a} ${op1} ${b}) ${op2} (${c} ${op3} ${d})`;
}

const EASY_FALLBACKS_POS = [
  { nums: [10, 6, 3, 2], pattern: 'seq', ops: ['−', '×', '×'] },
  { nums: [8, 2, 3, 3], pattern: 'pair', ops: ['÷', '×', '+'] },
  { nums: [5, 3, 4, 2], pattern: 'pair', ops: ['+', '×', '−'] },
  { nums: [9, 3, 4, 2], pattern: 'seq', ops: ['÷', '+', '×'] },
];

const EASY_FALLBACKS_NEG = [
  { nums: [4, -2, 3, 6], pattern: 'seq', ops: ['−', '×', '+'] },
  { nums: [8, -4, 3, 5], pattern: 'pair', ops: ['÷', '×', '+'] },
  { nums: [10, -2, 6, 4], pattern: 'pair', ops: ['+', '×', '−'] },
  { nums: [3, -5, 4, -8], pattern: 'pair', ops: ['−', '×', '÷'] },
];

function generateEasyPuzzle(includeNegatives = true) {
  const posPool = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const negPool = [-9, -8, -6, -5, -4, -3, -2];

  for (let attempt = 0; attempt < 100; attempt++) {
    const nums = Array.from({ length: 4 }, () => posPool[Math.floor(Math.random() * posPool.length)]);
    if (includeNegatives) {
      const negCount = Math.random() < 0.55 ? 1 : 2;
      const positions = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, negCount);
      positions.forEach((pos) => {
        nums[pos] = negPool[Math.floor(Math.random() * negPool.length)];
      });
    }

    const pattern = Math.random() < 0.5 ? 'seq' : 'pair';

    const matches = [];
    for (const op1 of OPS) {
      for (const op2 of OPS) {
        for (const op3 of OPS) {
          if (op1 === op2 && op2 === op3) continue; // elak terlalu mudah seperti + + +
          const [a, b, c, d] = nums;
          let finalVal;

          if (pattern === 'seq') {
            if (op1 === '÷' && Math.abs(b) === 1) continue;
            const r1 = applyOpInt(a, b, op1);
            if (r1 === null || r1 < -48 || r1 > 72) continue;
            if (op2 === '÷' && Math.abs(c) === 1) continue;
            const r2 = applyOpInt(r1, c, op2);
            if (r2 === null || r2 < -48 || r2 > 72) continue;
            if (op3 === '÷' && Math.abs(d) === 1) continue;
            finalVal = applyOpInt(r2, d, op3);
          } else {
            if (op1 === '÷' && Math.abs(b) === 1) continue;
            if (op3 === '÷' && Math.abs(d) === 1) continue;
            const left = applyOpInt(a, b, op1);
            const right = applyOpInt(c, d, op3);
            if (left === null || right === null || left < -48 || right < -48 || left > 48 || right > 48) continue;
            if (op2 === '÷' && Math.abs(right) === 1) continue;
            finalVal = applyOpInt(left, right, op2);
          }

          if (finalVal === 24) {
            matches.push([op1, op2, op3]);
          }
        }
      }
    }

    if (matches.length > 0) {
      const chosen = matches[Math.floor(Math.random() * matches.length)];
      return {
        nums,
        pattern,
        target: 24,
        solution: formatBracketExpr(nums, chosen, pattern),
      };
    }
  }

  const fbPool = includeNegatives ? EASY_FALLBACKS_NEG : EASY_FALLBACKS_POS;
  const fb = fbPool[Math.floor(Math.random() * fbPool.length)];
  return {
    nums: fb.nums,
    pattern: fb.pattern,
    target: 24,
    solution: formatBracketExpr(fb.nums, fb.ops, fb.pattern),
  };
}

const CURATED_MEDIUM_24 = [
  [4, 8, 8, 10],
  [2, 3, 4, 6],
  [2, 5, 7, 8],
  [3, 4, 7, 9],
  [5, 6, 6, 8],
  [3, 6, 6, 8],
  [2, 4, 8, 9],
  [1, 4, 5, 6],
];

function generatePuzzle(mode, easyIncludeNeg = true) {
  if (mode === 'senang') {
    return generateEasyPuzzle(easyIncludeNeg);
  }

  if (mode === 'sederhana') {
    for (let attempt = 0; attempt < 60; attempt++) {
      const nums = Array.from({ length: 4 }, () => Math.floor(Math.random() * 9) + 1);
      const items = nums.map((n) => ({ val: makeFrac(n), expr: `${n}` }));
      const solution = solveTarget(items, 24, true); // integer-only guarantee
      if (solution) {
        return { nums, target: 24, solution };
      }
    }
    const fallback = CURATED_MEDIUM_24[Math.floor(Math.random() * CURATED_MEDIUM_24.length)];
    const solution = solveTarget(fallback.map((n) => ({ val: makeFrac(n), expr: `${n}` })), 24, true);
    return { nums: fallback, target: 24, solution };
  }

  // Countdown (60s) or Integer (+/-)
  const allowNegatives = mode === 'integer';
  for (let attempt = 0; attempt < 60; attempt++) {
    const nums = Array.from({ length: 4 }, () => {
      if (allowNegatives) {
        const pool = [-9, -8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        return pool[Math.floor(Math.random() * pool.length)];
      }
      const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 25];
      return pool[Math.floor(Math.random() * pool.length)];
    });
    const target = allowNegatives
      ? Math.floor(Math.random() * 35) - 10
      : Math.floor(Math.random() * 45) + 15;

    if (nums.includes(target)) continue;
    const solution = solveTarget(
      nums.map((n) => ({ val: makeFrac(n), expr: n < 0 ? `(${n})` : `${n}` })),
      target,
      false
    );
    if (solution) {
      return { nums, target, solution };
    }
  }

  return {
    nums: allowNegatives ? [-4, 6, 3, -2] : [3, 5, 8, 12],
    target: allowNegatives ? 12 : 31,
    solution: allowNegatives ? '((6 − (−4)) + (−2)) + 4' : '((12 − 5) × 3) + 10',
  };
}

export default function Sasaran24Game({ onBack, onWin }) {
  const cardIdRef = useRef(1);
  const buildCardsFromNums = (nums) =>
    nums.map((n) => {
      const id = `c-${cardIdRef.current++}`;
      return {
        id,
        val: makeFrac(n),
        expr: n < 0 ? `(${n})` : `${n}`,
      };
    });

  const [mode, setMode] = useState('senang'); // 'senang' | 'sederhana' | 'countdown' | 'integer'
  const [easyIncludeNeg, setEasyIncludeNeg] = useState(true);
  const [puzzle, setPuzzle] = useState(() => generatePuzzle('senang', true));
  const [cards, setCards] = useState(() =>
    puzzle.nums.map((n, idx) => ({
      id: `init-${idx}`,
      val: makeFrac(n),
      expr: n < 0 ? `(${n})` : `${n}`,
    }))
  );
  // Easy mode states
  const [easyOps, setEasyOps] = useState([null, null, null]);
  const [activeSlot, setActiveSlot] = useState(0);

  // Card merge mode states
  const [history, setHistory] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [selectedOp, setSelectedOp] = useState(null);

  const [status, setStatus] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [hasWonRound, setHasWonRound] = useState(false);

  const initRound = useCallback((nextMode, nextEasyNeg = easyIncludeNeg) => {
    const p = generatePuzzle(nextMode, nextEasyNeg);
    setPuzzle(p);
    setCards(buildCardsFromNums(p.nums));
    setEasyOps([null, null, null]);
    setActiveSlot(0);
    setHistory([]);
    setSelectedCardId(null);
    setSelectedOp(null);
    setStatus(null);
    setShowHint(false);
    setUsedHint(false);
    setHasWonRound(false);
    if (nextMode === 'countdown') {
      setTimeLeft(60);
      setTimerRunning(true);
    } else {
      setTimerRunning(false);
    }
  }, [easyIncludeNeg]);

  useEffect(() => {
    if (mode !== 'countdown' || !timerRunning || hasWonRound || timeLeft <= 0) return;
    const t = setTimeout(() => {
      setTimeLeft((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          setStatus({ type: 'error', msg: 'Masa tamat! Cuba pusingan baharu atau tekan Petunjuk untuk lihat jawapan.' });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [mode, timerRunning, timeLeft, hasWonRound]);

  const handleModeChange = (newMode) => {
    setMode(newMode);
    initRound(newMode);
  };

  const handleEasyNegToggle = (includeNeg) => {
    setEasyIncludeNeg(includeNeg);
    initRound('senang', includeNeg);
  };

  const handleReset = () => {
    if (mode === 'senang') {
      setEasyOps([null, null, null]);
      setActiveSlot(0);
      setStatus(null);
      setHasWonRound(false);
      return;
    }
    setCards(buildCardsFromNums(puzzle.nums));
    setHistory([]);
    setSelectedCardId(null);
    setSelectedOp(null);
    setStatus(null);
    setHasWonRound(false);
  };

  const handleEasyPickOp = (op) => {
    if (hasWonRound) return;
    const nextOps = [...easyOps];
    nextOps[activeSlot] = op;
    setEasyOps(nextOps);
    setStatus(null);

    const nextEmpty = nextOps.findIndex((x, idx) => idx > activeSlot && x === null);
    if (nextEmpty !== -1) {
      setActiveSlot(nextEmpty);
    } else {
      const anyEmpty = nextOps.findIndex((x) => x === null);
      if (anyEmpty !== -1) setActiveSlot(anyEmpty);
    }
  };

  const handleEasyCheck = () => {
    if (hasWonRound) return;
    if (easyOps.some((o) => o === null)) {
      setStatus({ type: 'error', msg: 'Sila isi ketiga-tiga tempat kosong operasi (+, −, ×, ÷) dahulu.' });
      return;
    }

    const res = evalBracketPattern(puzzle.nums, easyOps, puzzle.pattern);
    const exprText = formatBracketExpr(puzzle.nums, easyOps, puzzle.pattern);
    if (!res) {
      setStatus({ type: 'error', msg: `Operasi "${exprText}" melibatkan pembahagian dengan 0! Cuba tukar operasi.` });
      return;
    }

    if (isEqualTarget(res, puzzle.target)) {
      setHasWonRound(true);
      setSolvedCount((c) => c + 1);
      const fullReward = usedHint ? 3 : 6;
      const reward = onWin?.(fullReward, 'Sasaran 24 (Senang)') ?? fullReward;
      setStatus({
        type: 'success',
        msg: `Tepat sekali! ${exprText} = ${puzzle.target}. (+${reward} mata 🌟)`,
      });
    } else {
      setStatus({
        type: 'error',
        msg: `Hasil "${exprText}" ialah ${formatFrac(res)}, bukan ${puzzle.target}. Cuba laraskan operasi!`,
      });
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || hasWonRound) return;
    const prev = history[history.length - 1];
    setCards(prev);
    setHistory((h) => h.slice(0, -1));
    setSelectedCardId(null);
    setSelectedOp(null);
    setStatus(null);
  };

  const handleCardClick = (card) => {
    if (hasWonRound) return;
    if (mode === 'countdown' && timeLeft <= 0) return;

    if (!selectedCardId) {
      setSelectedCardId(card.id);
      setStatus(null);
      return;
    }

    if (selectedCardId === card.id) {
      setSelectedCardId(null);
      setSelectedOp(null);
      return;
    }

    if (!selectedOp) {
      setSelectedCardId(card.id);
      return;
    }

    const firstCard = cards.find((c) => c.id === selectedCardId);
    if (!firstCard) return;

    const resultVal = applyOpFrac(firstCard.val, card.val, selectedOp);
    if (!resultVal) {
      setStatus({ type: 'error', msg: 'Tidak boleh bahagi dengan 0!' });
      setSelectedCardId(null);
      setSelectedOp(null);
      return;
    }

    const mergedCard = {
      id: `merged-${cardIdRef.current++}`,
      val: resultVal,
      expr: `(${firstCard.expr} ${selectedOp} ${card.expr})`,
    };

    const nextCards = [
      ...cards.filter((c) => c.id !== firstCard.id && c.id !== card.id),
      mergedCard,
    ];

    setHistory((h) => [...h, cards]);
    setCards(nextCards);
    setSelectedCardId(null);
    setSelectedOp(null);

    if (nextCards.length === 1) {
      if (isEqualTarget(mergedCard.val, puzzle.target)) {
        setHasWonRound(true);
        setTimerRunning(false);
        setSolvedCount((c) => c + 1);
        const baseReward = mode === 'sederhana' ? 10 : 14;
        const fullReward = usedHint ? Math.floor(baseReward / 2) : baseReward;
        const reward =
          onWin?.(fullReward, mode === 'sederhana' ? 'Sasaran 24 (Sederhana)' : 'Countdown / Integer') ??
          fullReward;
        setStatus({
          type: 'success',
          msg: `Tepat sekali! ${mergedCard.expr} = ${puzzle.target}. (+${reward} mata 🌟)`,
        });
      } else {
        setStatus({
          type: 'error',
          msg: `Hasil akhir ialah ${formatFrac(mergedCard.val)}, bukan ${puzzle.target}. Tekan "Undur Langkah" atau "Set Semula".`,
        });
      }
    }
  };

  const stepLog = cards.filter((c) => c.id.startsWith('merged-'));
  const renderEasyNum = (n) => (
    <span
      className="easy24-num"
      style={
        n < 0
          ? { background: '#fdf2f8', borderColor: '#f9a8d4', color: '#be185d' }
          : undefined
      }
    >
      {fmtEasyNum(n)}
    </span>
  );
  const renderSlotBtn = (slotIdx) => (
    <button
      type="button"
      className={`easy24-slot ${activeSlot === slotIdx ? 'active' : easyOps[slotIdx] ? 'filled' : ''}`}
      disabled={hasWonRound}
      onClick={() => setActiveSlot(slotIdx)}
    >
      {easyOps[slotIdx] || '?'}
    </button>
  );

  return (
    <div className="game-shell animate-fade-in">
      <div className="game-topbar">
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem' }} onClick={onBack}>
            <ArrowLeft size={16} /> Menu Permainan
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }} className="text-primary">🎯 Sasaran 24 & Countdown</h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0 }}>
              {mode === 'senang'
                ? 'Tahap Senang: Susunan nombor & kurungan sudah tetap — pilih 3 operasi sahaja!'
                : mode === 'sederhana'
                ? 'Tahap Sederhana: Gabungkan semua 4 kad (boleh diselesaikan dengan nombor bulat).'
                : 'Tahap Susah: Uji kepantasan Countdown 60s atau operasi integer positif & negatif.'}
            </p>
          </div>
        </div>

        <div className="game-pill-group">
          <button type="button" className={`game-pill ${mode === 'senang' ? 'active' : ''}`} onClick={() => handleModeChange('senang')}>
            Senang
          </button>
          <button type="button" className={`game-pill ${mode === 'sederhana' ? 'active' : ''}`} onClick={() => handleModeChange('sederhana')}>
            Sederhana
          </button>
          <button type="button" className={`game-pill ${mode === 'countdown' ? 'active' : ''}`} onClick={() => handleModeChange('countdown')}>
            Countdown (60s)
          </button>
          <button type="button" className={`game-pill ${mode === 'integer' ? 'active' : ''}`} onClick={() => handleModeChange('integer')}>
            Integer (+/−)
          </button>
        </div>
      </div>

      <div className="game-panel flex flex-col gap-4">
        <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="flex items-center gap-2">
            <span className="game-badge game-badge-indigo">
              <Sparkles size={14} /> Selesai: {solvedCount}
            </span>
            {mode === 'countdown' && (
              <span className={`game-badge ${timeLeft <= 15 ? 'game-badge-pink' : 'game-badge-amber'}`}>
                <Timer size={14} /> Masa: {timeLeft}s
              </span>
            )}
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Nombor Sasaran
            </div>
            <div style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--secondary-color)', lineHeight: 1.1 }}>
              {puzzle.target}
            </div>
          </div>

          <button type="button" className="btn btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => initRound(mode)}>
            <RefreshCw size={15} /> Soalan Baharu
          </button>
        </div>

        {mode === 'senang' ? (
          <>
            <div className="flex justify-center">
              <div className="game-pill-group">
                <button
                  type="button"
                  className={`game-pill ${easyIncludeNeg ? 'active' : ''}`}
                  onClick={() => handleEasyNegToggle(true)}
                >
                  Campur Integer Negatif (+ / −)
                </button>
                <button
                  type="button"
                  className={`game-pill ${!easyIncludeNeg ? 'active' : ''}`}
                  onClick={() => handleEasyNegToggle(false)}
                >
                  Positif Sahaja
                </button>
              </div>
            </div>

            <div className="easy24-expr">
              {puzzle.pattern === 'seq' ? (
                <>
                  <span className="easy24-paren">((</span>
                  {renderEasyNum(puzzle.nums[0])}
                  {renderSlotBtn(0)}
                  {renderEasyNum(puzzle.nums[1])}
                  <span className="easy24-paren">)</span>
                  {renderSlotBtn(1)}
                  {renderEasyNum(puzzle.nums[2])}
                  <span className="easy24-paren">)</span>
                  {renderSlotBtn(2)}
                  {renderEasyNum(puzzle.nums[3])}
                </>
              ) : (
                <>
                  <span className="easy24-paren">(</span>
                  {renderEasyNum(puzzle.nums[0])}
                  {renderSlotBtn(0)}
                  {renderEasyNum(puzzle.nums[1])}
                  <span className="easy24-paren">)</span>
                  {renderSlotBtn(1)}
                  <span className="easy24-paren">(</span>
                  {renderEasyNum(puzzle.nums[2])}
                  {renderSlotBtn(2)}
                  {renderEasyNum(puzzle.nums[3])}
                  <span className="easy24-paren">)</span>
                </>
              )}
              <span className="easy24-eq">= {puzzle.target}</span>
            </div>

            <div className="op24-row">
              {OPS.map((op) => (
                <button
                  key={op}
                  type="button"
                  className={`op24-btn ${easyOps[activeSlot] === op ? 'selected' : ''}`}
                  disabled={hasWonRound}
                  onClick={() => handleEasyPickOp(op)}
                >
                  {op}
                </button>
              ))}
            </div>

            <p className="text-center text-muted" style={{ fontSize: '0.85rem', margin: 0 }}>
              Klik kotak <strong>?</strong> (atau terus pilih simbol operasi di atas) untuk lengkapkan ungkapan, kemudian tekan <strong>Semak Jawapan</strong>.
            </p>

            {!hasWonRound && (
              <div className="flex justify-center">
                <button type="button" className="btn btn-primary" onClick={handleEasyCheck}>
                  <CheckCircle size={18} /> Semak Jawapan
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            {/* 4 Kad Nombor */}
            <div className="card24-grid" style={{ marginTop: '0.5rem' }}>
              {cards.map((card) => {
                const isSelected = selectedCardId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`card24-tile ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleCardClick(card)}
                    disabled={hasWonRound || (mode === 'countdown' && timeLeft <= 0)}
                  >
                    <SignedFrac num={card.val.num} den={card.val.den} />
                    {card.val.den !== 1 && (
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>pecahan</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Pengendali Operasi */}
            <div className="op24-row">
              {OPS.map((op) => (
                <button
                  key={op}
                  type="button"
                  className={`op24-btn ${selectedOp === op ? 'selected' : ''}`}
                  disabled={!selectedCardId || hasWonRound}
                  onClick={() => setSelectedOp((prev) => (prev === op ? null : op))}
                >
                  {op}
                </button>
              ))}
            </div>

            <p className="text-center text-muted" style={{ fontSize: '0.85rem', margin: 0 }}>
              {!selectedCardId
                ? 'Langkah 1: Pilih satu kad nombor dahulu.'
                : !selectedOp
                ? 'Langkah 2: Pilih simbol operasi (+, −, ×, ÷).'
                : 'Langkah 3: Pilih kad nombor kedua untuk digabungkan.'}
            </p>

            {stepLog.length > 0 && (
              <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '0.75rem', fontSize: '0.88rem', textAlign: 'center', color: '#475569' }}>
                <strong>Langkah anda:</strong> {stepLog.map((s) => `${s.expr} = ${formatFrac(s.val)}`).join('  |  ')}
              </div>
            )}
          </>
        )}

        {status && (
          <div className={`game-feedback ${status.type}`}>
            <span>{status.msg}</span>
            {status.type === 'success' && (
              <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={() => initRound(mode)}>
                Pusingan Seterusnya →
              </button>
            )}
          </div>
        )}

        {showHint && (
          <div className="game-feedback info">
            <span>💡 <strong>Satu cara penyelesaian:</strong> {puzzle.solution} = {puzzle.target}</span>
          </div>
        )}

        <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
          {mode !== 'senang' && (
            <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={handleUndo} disabled={history.length === 0 || hasWonRound}>
              <Undo2 size={15} /> Undur Langkah
            </button>
          )}
          <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={handleReset}>
            <RotateCcw size={15} /> {mode === 'senang' ? 'Kosongkan Operasi' : 'Set Semula Kad'}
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
