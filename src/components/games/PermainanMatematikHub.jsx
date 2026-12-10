import { useState, useRef, useEffect, useCallback } from 'react';
import { Gamepad2, ChevronRight, Sparkles, CheckCircle, Clock, Target } from 'lucide-react';
import '../../games.css';
import { FIRST_PLAY_GAME_CREDIT, REPLAY_GAME_CREDIT, computeGameReward } from '../../services/store';
import { CATEGORY_TABS, GAME_CARDS } from './gameCatalog';
import Sasaran24Game from './Sasaran24Game';
import PenimbangAlgebraGame from './PenimbangAlgebraGame';
import KenKenGame from './KenKenGame';
import HanoiGame from './HanoiGame';
import NimGame from './NimGame';
import BelonIntegerGame from './BelonIntegerGame';
import SegiEmpatAjaibGame from './SegiEmpatAjaibGame';
import ConnectThreeGame from './ConnectThreeGame';
import ArithmagonGame from './ArithmagonGame';
import MesinSongsangGame from './MesinSongsangGame';
import LaluanLaserGame from './LaluanLaserGame';
import PemburuKoordinatGame from './PemburuKoordinatGame';
import SquareItGame from './SquareItGame';
import JarakPythagorasGame from './JarakPythagorasGame';
import RantaiPythagorasGame from './RantaiPythagorasGame';
import AkasPythagorasGame from './AkasPythagorasGame';
import PemburuTripelGame from './PemburuTripelGame';
import ImbanganPersamaanGame from './ImbanganPersamaanGame';

export default function PermainanMatematikHub({
  onRewardPoints,
  currentChild,
  onlineProfiles = [],
  activeOnlineRoom = null,
  onClearOnlineRoom,
  dailyGameCounts = {},
  dailyGamePointsToday = 0,
  dailyGamePointsByGame = {},
  gameKpiTarget = 5,
}) {
  const [activeGame, setActiveGame] = useState(null);
  const [activeCategory, setActiveCategory] = useState('semua');

  const currentGame = activeOnlineRoom ? activeOnlineRoom.gameType : activeGame;

  const dailyCountsRef = useRef(dailyGameCounts);
  const currentGameRef = useRef(currentGame);
  const onRewardPointsRef = useRef(onRewardPoints);

  useEffect(() => {
    dailyCountsRef.current = dailyGameCounts;
  }, [dailyGameCounts]);

  useEffect(() => {
    currentGameRef.current = currentGame;
  }, [currentGame]);

  useEffect(() => {
    onRewardPointsRef.current = onRewardPoints;
  }, [onRewardPoints]);

  const handleWin = useCallback((points, gameLabel) => {
    const gameId = currentGameRef.current;
    const prevCount = gameId ? (dailyCountsRef.current[gameId] || 0) : 0;
    const isReplay = Boolean(gameId && prevCount > 0);
    const awarded = computeGameReward(points, isReplay);

    if (gameId) {
      dailyCountsRef.current = { ...dailyCountsRef.current, [gameId]: prevCount + 1 };
    }
    onRewardPointsRef.current?.(points, gameLabel, gameId);
    return awarded;
  }, []);

  const handleExitGame = () => {
    setActiveGame(null);
    onClearOnlineRoom?.();
  };

  const renderActiveGame = () => {
    if (currentGame === 'sasaran24') return <Sasaran24Game onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'penimbang') return <PenimbangAlgebraGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'kenken') return <KenKenGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'hanoi') return <HanoiGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'nim') {
      return (
        <NimGame
          key={activeOnlineRoom?.roomId || 'nim-solo'}
          onBack={handleExitGame}
          onWin={handleWin}
          currentChild={currentChild}
          onlineProfiles={onlineProfiles}
          activeRoomId={activeOnlineRoom?.gameType === 'nim' ? activeOnlineRoom.roomId : null}
          onLeaveRoomCleanup={onClearOnlineRoom}
        />
      );
    }
    if (currentGame === 'belon') return <BelonIntegerGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'ajaib') return <SegiEmpatAjaibGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'connect3') {
      return (
        <ConnectThreeGame
          key={activeOnlineRoom?.roomId || 'connect3-solo'}
          onBack={handleExitGame}
          onWin={handleWin}
          currentChild={currentChild}
          onlineProfiles={onlineProfiles}
          activeRoomId={activeOnlineRoom?.gameType === 'connect3' ? activeOnlineRoom.roomId : null}
          onLeaveRoomCleanup={onClearOnlineRoom}
        />
      );
    }
    if (currentGame === 'arithmagon') return <ArithmagonGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'songsang') return <MesinSongsangGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'laser') return <LaluanLaserGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'harta') return <PemburuKoordinatGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'squareit') {
      return (
        <SquareItGame
          key={activeOnlineRoom?.roomId || 'squareit-solo'}
          onBack={handleExitGame}
          onWin={handleWin}
          currentChild={currentChild}
          onlineProfiles={onlineProfiles}
          activeRoomId={activeOnlineRoom?.gameType === 'squareit' ? activeOnlineRoom.roomId : null}
          onLeaveRoomCleanup={onClearOnlineRoom}
        />
      );
    }
    if (currentGame === 'jarak') return <JarakPythagorasGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'rantai') return <RantaiPythagorasGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'akas') return <AkasPythagorasGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'tripel') return <PemburuTripelGame onBack={handleExitGame} onWin={handleWin} />;
    if (currentGame === 'imbangan') return <ImbanganPersamaanGame onBack={handleExitGame} onWin={handleWin} />;
    return null;
  };

  if (currentGame) {
    const playCount = dailyGameCounts[currentGame] || 0;
    const isReplayMode = playCount > 0;
    const gameScoreToday = dailyGamePointsByGame[currentGame] || 0;
    return (
      <div className="flex flex-col gap-3">
        <div
          className="flex justify-between items-center"
          style={{
            background: isReplayMode ? '#fffbeb' : '#eef2ff',
            border: `1.5px solid ${isReplayMode ? '#fcd34d' : '#c7d2fe'}`,
            borderRadius: '0.85rem',
            padding: '0.6rem 1rem',
            fontSize: '0.82rem',
            fontWeight: 700,
            color: isReplayMode ? '#92400e' : '#3730a3',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <span>
            {isReplayMode
              ? `🔄 Mod Ulangan Hari Ini (${playCount}× selesai) — Ulangan mendapat +${REPLAY_GAME_CREDIT} mata`
              : `🎁 Kredit Penuh Hari Ini Tersedia — Kali pertama mendapat +${FIRST_PLAY_GAME_CREDIT} mata, ulangan +${REPLAY_GAME_CREDIT} mata`}
          </span>
          <span style={{ opacity: 0.9 }}>
            Skor Game Ini Hari Ini: +{gameScoreToday} 🌟 | Jumlah Hari Ini: +{dailyGamePointsToday} 🌟 (Reset harian)
          </span>
        </div>
        {renderActiveGame()}
      </div>
    );
  }

  const playedDistinct = GAME_CARDS.filter((c) => (dailyGameCounts[c.id] || 0) > 0).length;
  const unplayedCount = GAME_CARDS.length - playedDistinct;
  const kpiMet = playedDistinct >= gameKpiTarget;
  const kpiPct = Math.min(100, Math.round((playedDistinct / Math.max(1, gameKpiTarget)) * 100));

  const visibleCards =
    activeCategory === 'semua'
      ? GAME_CARDS
      : activeCategory === 'belum'
      ? GAME_CARDS.filter((c) => !(dailyGameCounts[c.id] > 0))
      : GAME_CARDS.filter((c) => c.categories.includes(activeCategory));

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-4" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 className="text-primary flex items-center gap-2" style={{ marginBottom: '0.25rem' }}>
            <Gamepad2 size={28} /> Permainan Minda Matematik
          </h2>
          <p className="text-muted" style={{ margin: 0 }}>
            18 permainan interaktif meliputi Pemikiran Kritis serta 4 topik teras Matematik Menengah (Integer, Algebra, Kecerunan & Pythagoras). Kali pertama setiap hari mendapat +{FIRST_PLAY_GAME_CREDIT} mata bagi setiap permainan; ulangan hari yang sama mendapat +{REPLAY_GAME_CREDIT} mata (reset setiap hari).
          </p>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {onlineProfiles.length > 0 && (
            <span className="game-badge game-badge-indigo" style={{ fontSize: '0.85rem', padding: '0.45rem 0.9rem' }}>
              🟢 Sedang On: {onlineProfiles.map((p) => p.name).join(', ')}
            </span>
          )}
          <span className="game-badge game-badge-emerald" style={{ fontSize: '0.88rem', padding: '0.45rem 0.9rem' }}>
            <Sparkles size={15} /> Markah Hari Ini: +{dailyGamePointsToday} 🌟
          </span>
        </div>
      </div>

      {/* Daily Game KPI Progress Banner */}
      <div
        className="mb-4"
        style={{
          background: kpiMet ? '#ecfdf5' : '#f8fafc',
          border: `1.5px solid ${kpiMet ? '#6ee7b7' : '#e0e7ff'}`,
          borderRadius: '1rem',
          padding: '0.9rem 1.15rem',
        }}
      >
        <div className="flex justify-between items-center mb-2" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          <span style={{ fontWeight: 800, fontSize: '0.92rem', color: kpiMet ? '#065f46' : '#3730a3', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Target size={17} /> KPI Permainan Hari Ini: {playedDistinct} / {gameKpiTarget} permainan berbeza
          </span>
          <span className={`game-badge ${kpiMet ? 'game-badge-emerald' : 'game-badge-amber'}`}>
            {kpiMet ? '🎉 KPI Harian Tercapai!' : `⏳ Lagi ${gameKpiTarget - playedDistinct} permainan untuk capai KPI`}
          </span>
        </div>
        <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${kpiPct}%`,
              height: '100%',
              background: kpiMet ? '#10b981' : 'linear-gradient(90deg, #6366f1, #ec4899)',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {/* Topic Filter Pills */}
      <div className="mb-4">
        <div className="game-pill-group">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`game-pill ${activeCategory === tab.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(tab.id)}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            className={`game-pill ${activeCategory === 'belum' ? 'active' : ''}`}
            onClick={() => setActiveCategory('belum')}
          >
            ⏳ Belum Main ({unplayedCount})
          </button>
        </div>
      </div>

      <div className="games-grid">
        {visibleCards.map((card) => {
          const playCount = dailyGameCounts[card.id] || 0;
          const isPlayedToday = playCount > 0;
          const gamePtsToday = dailyGamePointsByGame[card.id] || 0;
          return (
            <button
              key={card.id}
              type="button"
              className="game-hub-card"
              style={isPlayedToday ? { borderColor: '#a7f3d0', background: 'linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%)' } : undefined}
              onClick={() => setActiveGame(card.id)}
            >
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '2rem', lineHeight: 1 }}>{card.emoji}</span>
                  <div className="flex items-center gap-1" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <span className={`game-badge ${isPlayedToday ? 'game-badge-emerald' : 'game-badge-amber'}`}>
                      {isPlayedToday ? (
                        <><CheckCircle size={12} /> {playCount}x Hari Ini</>
                      ) : (
                        <><Clock size={12} /> Belum</>
                      )}
                    </span>
                    <span className={`game-badge ${card.badgeClass}`}>{card.badge}</span>
                  </div>
                </div>
                <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.12rem', color: 'var(--text-main)' }}>
                  {card.title}
                </h3>
                <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0, lineHeight: 1.45 }}>
                  {card.desc}
                </p>
              </div>

              <div className="flex justify-between items-center" style={{ paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9', width: '100%' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: isPlayedToday ? '#d97706' : 'var(--primary-color)' }}>
                  {isPlayedToday
                    ? `Ulangan: +${REPLAY_GAME_CREDIT} mata${gamePtsToday > 0 ? ` (+${gamePtsToday} 🌟 hari ini)` : ''}`
                    : `Kali Pertama: ${card.reward}`}
                </span>
                <span className="flex items-center gap-1" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--secondary-color)' }}>
                  Main <ChevronRight size={16} />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
