import { useState } from 'react';
import { Gamepad2, ChevronRight, Sparkles } from 'lucide-react';
import '../../games.css';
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

const CATEGORY_TABS = [
  { id: 'semua', label: 'Semua (18)' },
  { id: 'nombor', label: '1. Nombor Nisbah' },
  { id: 'algebra', label: '2. Algebra & Linear' },
  { id: 'koordinat', label: '3. Kecerunan & Koordinat' },
  { id: 'pythagoras', label: '4. Teorem Pythagoras' },
  { id: 'kritis', label: 'Logik & Strategi' },
];

const GAME_CARDS = [
  {
    id: 'belon',
    emoji: '🎈',
    title: 'Misi Belon Udara Panas',
    badge: '1. Nombor Nisbah',
    badgeClass: 'game-badge-indigo',
    categories: ['nombor'],
    desc: 'Tambah udara panas (+) atau buang beg pasir (−(−x)) untuk mendarat tepat di aras sasaran tanpa silap tanda.',
    reward: '+7 hingga +10 🌟',
  },
  {
    id: 'ajaib',
    emoji: '🧮',
    title: 'Segi Empat Ajaib Integer',
    badge: '1. Nombor Nisbah',
    badgeClass: 'game-badge-indigo',
    categories: ['nombor', 'kritis'],
    desc: 'Lengkapkan grid 3×3 menggunakan integer positif & negatif supaya setiap baris, lajur, dan pepenjuru berjumlah sama.',
    reward: '+5 hingga +10 🌟',
  },
  {
    id: 'connect3',
    emoji: '⭕',
    title: 'First Connect Three (+/−)',
    badge: '1. Nombor Nisbah',
    badgeClass: 'game-badge-indigo',
    categories: ['nombor', 'kritis'],
    desc: 'Pilih pasangan integer bertanda + / − untuk menanda hasil di papan grid (Lawan AI, 2 Pemain, atau Profil Online!).',
    reward: '+8 hingga +15 🌟',
  },
  {
    id: 'sasaran24',
    emoji: '🎯',
    title: 'Sasaran 24 & Countdown',
    badge: 'Operasi & Integer',
    badgeClass: 'game-badge-indigo',
    categories: ['nombor', 'kritis'],
    desc: 'Bermula dengan Tahap Senang (pilih operasi sahaja, termasuk integer negatif), Sederhana, hingga Countdown 60s.',
    reward: '+6 hingga +14 🌟',
  },
  {
    id: 'penimbang',
    emoji: '⚖️',
    title: 'Penimbang Algebra (SolveMe)',
    badge: '2. Algebra & Linear',
    badgeClass: 'game-badge-pink',
    categories: ['algebra', 'kritis'],
    desc: 'Cari nilai berat setiap bentuk geometri supaya semua palang penimbang seimbang secara visual.',
    reward: '+10 hingga +15 🌟',
  },
  {
    id: 'arithmagon',
    emoji: '🔺',
    title: 'Arithmagon Algebra',
    badge: '2. Algebra & Linear',
    badgeClass: 'game-badge-pink',
    categories: ['algebra', 'kritis'],
    desc: 'Deduksi ungkapan algebra (atau nilai integer) pada bucu segi tiga berdasarkan hasil tambah setiap sisi.',
    reward: '+10 hingga +14 🌟',
  },
  {
    id: 'songsang',
    emoji: '⚙️',
    title: 'Mesin Fungsi Songsang',
    badge: '2. Algebra & Linear',
    badgeClass: 'game-badge-pink',
    categories: ['algebra'],
    desc: 'Bina laluan songsang dari kanan ke kiri (tukar +↔−, ×↔÷) untuk menyelesaikan persamaan linear langkah demi langkah.',
    reward: '+8 hingga +12 🌟',
  },
  {
    id: 'imbangan',
    emoji: '⚖️',
    title: 'Imbangan Persamaan Linear',
    badge: '2. Algebra & Linear',
    badgeClass: 'game-badge-pink',
    categories: ['algebra', 'kritis'],
    desc: 'Seimbangkan Kiri dan Kanan persamaan (cth. 2x − 3 = 5) dengan mengenakan + / − / × / ÷ pada kedua-dua belah hingga tinggal x!',
    reward: '+10 hingga +14 🌟',
  },
  {
    id: 'laser',
    emoji: '🚀',
    title: 'Laluan Laser (y = mx + c)',
    badge: '3. Kecerunan & Koordinat',
    badgeClass: 'game-badge-emerald',
    categories: ['koordinat', 'algebra'],
    desc: 'Laraskan kecerunan (m) dan pintasan-y (c) pada Satah Cartes supaya garis lurus menembusi kedua-dua sasaran.',
    reward: '+10 hingga +14 🌟',
  },
  {
    id: 'harta',
    emoji: '🗺️',
    title: 'Pemburu Harta Karun',
    badge: '3. Kecerunan & Koordinat',
    badgeClass: 'game-badge-emerald',
    categories: ['koordinat', 'kritis'],
    desc: 'Cari koordinat tersembunyi (x, y) dalam 10 cubaan menggunakan petunjuk arah atau bulatan radar d². Lebih pantas, lebih banyak mata!',
    reward: '+3 hingga +18 🌟',
  },
  {
    id: 'rantai',
    emoji: '🌉',
    title: 'Rantai Jambatan Pythagoras',
    badge: '4. Teorem Pythagoras',
    badgeClass: 'game-badge-amber',
    categories: ['pythagoras', 'kritis'],
    desc: 'Selesaikan hipotenus segi tiga pertama untuk menyambung dan membuka jambatan segi tiga seterusnya menggunakan tripel bulat.',
    reward: '+10 hingga +16 🌟',
  },
  {
    id: 'akas',
    emoji: '📏',
    title: 'Penguji Segi Tiga Tegak (Akas)',
    badge: '4. Teorem Pythagoras',
    badgeClass: 'game-badge-amber',
    categories: ['pythagoras'],
    desc: 'Bandingkan luas petak a² + b² dengan c² untuk mengelas sama ada 3 sisi membentuk sudut tegak, tirus, atau cakah.',
    reward: '+6 hingga +10 🌟',
  },
  {
    id: 'tripel',
    emoji: '🃏',
    title: 'Pemburu Tripel Pythagoras',
    badge: '4. Teorem Pythagoras',
    badgeClass: 'game-badge-amber',
    categories: ['pythagoras', 'kritis'],
    desc: 'Cari dan pilih 3 kad nombor yang memenuhi rumus a² + b² = c² daripada longgokan kad rawak.',
    reward: '+8 hingga +12 🌟',
  },
  {
    id: 'squareit',
    emoji: '🔷',
    title: 'Square It (Segi Empat Condong)',
    badge: '4. Teorem Pythagoras',
    badgeClass: 'game-badge-amber',
    categories: ['pythagoras', 'koordinat', 'kritis'],
    desc: 'Bina segi empat sama condong menggunakan Δx, Δy & Teorem Pythagoras (Lawan AI, 2 Pemain, atau Profil Online!).',
    reward: '+12 hingga +18 🌟',
  },
  {
    id: 'jarak',
    emoji: '📐',
    title: 'Laluan Terpendek Koordinat',
    badge: '4. Teorem Pythagoras',
    badgeClass: 'game-badge-amber',
    categories: ['pythagoras', 'koordinat'],
    desc: 'Bina segi tiga bersudut tegak antara dua koordinat A dan B untuk mengira jarak terpendek (c = √(a² + b²)).',
    reward: '+10 hingga +14 🌟',
  },
  {
    id: 'kenken',
    emoji: '🧩',
    title: 'KenKen Mini (4×4 & 5×5)',
    badge: 'Logik & Deduksi',
    badgeClass: 'game-badge-purple',
    categories: ['kritis'],
    desc: 'Isi grid nombor tanpa ulangan baris/lajur sambil menepati sasaran operasi bagi setiap blok bersempadan tebal.',
    reward: '+12 hingga +18 🌟',
  },
  {
    id: 'hanoi',
    emoji: '🗼',
    title: 'Menara Hanoi',
    badge: 'Pola & Algoritma',
    badgeClass: 'game-badge-purple',
    categories: ['kritis'],
    desc: 'Pindahkan susunan cakera ke Tiang C dalam langkah minimum (2ⁿ − 1) tanpa menindih cakera kecil.',
    reward: '+8 hingga +23 🌟',
  },
  {
    id: 'nim',
    emoji: '🪨',
    title: 'Strategi Nim',
    badge: 'Strategi Menang',
    badgeClass: 'game-badge-purple',
    categories: ['kritis'],
    desc: 'Ambil 1, 2, atau 3 batu setiap giliran dan temui rahsia gandaan 4 (Lawan AI, 2 Pemain, atau Profil Online!).',
    reward: '+8 hingga +15 🌟',
  },
];

export default function PermainanMatematikHub({
  onRewardPoints,
  currentChild,
  onlineProfiles = [],
  activeOnlineRoom = null,
  onClearOnlineRoom,
}) {
  const [activeGame, setActiveGame] = useState(null);
  const [activeCategory, setActiveCategory] = useState('semua');
  const [sessionPoints, setSessionPoints] = useState(0);

  const handleWin = (points, gameLabel) => {
    setSessionPoints((p) => p + points);
    onRewardPoints?.(points, gameLabel);
  };

  const currentGame = activeOnlineRoom ? activeOnlineRoom.gameType : activeGame;
  const handleExitGame = () => {
    setActiveGame(null);
    onClearOnlineRoom?.();
  };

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

  const visibleCards =
    activeCategory === 'semua'
      ? GAME_CARDS
      : GAME_CARDS.filter((c) => c.categories.includes(activeCategory));

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-4" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 className="text-primary flex items-center gap-2" style={{ marginBottom: '0.25rem' }}>
            <Gamepad2 size={28} /> Permainan Minda Matematik
          </h2>
          <p className="text-muted" style={{ margin: 0 }}>
            18 permainan interaktif meliputi Pemikiran Kritis serta 4 topik teras Matematik Menengah (Integer, Algebra, Kecerunan & Pythagoras).
          </p>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {onlineProfiles.length > 0 && (
            <span className="game-badge game-badge-indigo" style={{ fontSize: '0.85rem', padding: '0.45rem 0.9rem' }}>
              🟢 Sedang On: {onlineProfiles.map((p) => p.name).join(', ')}
            </span>
          )}
          {sessionPoints > 0 && (
            <span className="game-badge game-badge-emerald" style={{ fontSize: '0.88rem', padding: '0.45rem 0.9rem' }}>
              <Sparkles size={15} /> Sesi ini: +{sessionPoints} mata 🌟
            </span>
          )}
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
        </div>
      </div>

      <div className="games-grid">
        {visibleCards.map((card) => (
          <button
            key={card.id}
            type="button"
            className="game-hub-card"
            onClick={() => setActiveGame(card.id)}
          >
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span style={{ fontSize: '2rem', lineHeight: 1 }}>{card.emoji}</span>
                <span className={`game-badge ${card.badgeClass}`}>{card.badge}</span>
              </div>
              <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.12rem', color: 'var(--text-main)' }}>
                {card.title}
              </h3>
              <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0, lineHeight: 1.45 }}>
                {card.desc}
              </p>
            </div>

            <div className="flex justify-between items-center" style={{ paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9', width: '100%' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-color)' }}>
                Ganjaran: {card.reward}
              </span>
              <span className="flex items-center gap-1" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--secondary-color)' }}>
                Main <ChevronRight size={16} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
