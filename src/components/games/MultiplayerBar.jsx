import { Cpu, Users, Globe, Send, XCircle, LogOut } from 'lucide-react';

export default function MultiplayerBar({
  opponentMode,
  onSelectOpponentMode,
  onlineProfiles = [],
  room,
  currentChild,
  onInviteProfile,
  onLeaveRoom,
}) {
  const isInRoom = room && (room.status === 'active' || room.status === 'finished');
  const isPending = room && room.status === 'pending';

  return (
    <div
      style={{
        background: '#f8fafc',
        border: '1.5px solid #e2e8f0',
        borderRadius: '1rem',
        padding: '0.85rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
        <div className="game-pill-group">
          <button
            type="button"
            className={`game-pill ${opponentMode === 'ai' ? 'active' : ''}`}
            disabled={isInRoom || isPending}
            onClick={() => onSelectOpponentMode('ai')}
          >
            <Cpu size={14} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} />
            Lawan AI
          </button>
          <button
            type="button"
            className={`game-pill ${opponentMode === 'local' ? 'active' : ''}`}
            disabled={isInRoom || isPending}
            onClick={() => onSelectOpponentMode('local')}
          >
            <Users size={14} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} />
            2 Pemain (1 Peranti)
          </button>
          <button
            type="button"
            className={`game-pill ${opponentMode === 'online' ? 'active' : ''}`}
            onClick={() => onSelectOpponentMode('online')}
          >
            <Globe size={14} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} />
            Lawan Online ({onlineProfiles.length})
          </button>
        </div>

        {(isInRoom || isPending) && (
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem', borderColor: '#fca5a5', color: '#dc2626' }}
            onClick={onLeaveRoom}
          >
            <LogOut size={14} /> {isPending ? 'Batal Jemputan' : 'Keluar Bilik'}
          </button>
        )}
      </div>

      {/* Online Lobby / Room Status */}
      {opponentMode === 'online' && !room && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {onlineProfiles.length === 0 ? (
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              ⚪ Tiada profil lain sedang <strong>on</strong> buat masa ini. Minta adik/abang log masuk profil mereka di peranti lain, atau pilih <strong>2 Pemain (1 Peranti)</strong>.
            </div>
          ) : (
            <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#059669' }}>
                🟢 Profil Sedang On:
              </span>
              {onlineProfiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem', borderRadius: '9999px' }}
                  onClick={() => onInviteProfile(p)}
                >
                  <Send size={13} /> Jemput {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isPending && (
        <div className="game-feedback info" style={{ padding: '0.65rem 1rem', fontSize: '0.86rem' }}>
          <span>⏳ Menunggu <strong>{room.guestName}</strong> menerima jemputan anda...</span>
        </div>
      )}

      {room && room.status === 'declined' && (
        <div className="game-feedback error" style={{ padding: '0.65rem 1rem', fontSize: '0.86rem' }}>
          <span><XCircle size={15} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} /> <strong>{room.guestName}</strong> menolak jemputan tersebut.</span>
          <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem' }} onClick={onLeaveRoom}>
            Tutup
          </button>
        </div>
      )}

      {room && room.status === 'cancelled' && (
        <div className="game-feedback error" style={{ padding: '0.65rem 1rem', fontSize: '0.86rem' }}>
          <span>🚪 Lawan telah meninggalkan bilik permainan.</span>
          <button type="button" className="btn btn-outline" style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem' }} onClick={onLeaveRoom}>
            Kembali
          </button>
        </div>
      )}

      {isInRoom && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 700 }}>
          <span>
            🌐 Perlawanan Langsung:{' '}
            <span style={{ color: '#4f46e5' }}>{room.hostName} {room.hostId === currentChild?.id ? '(Anda)' : ''}</span>
            {' '}vs{' '}
            <span style={{ color: '#db2777' }}>{room.guestName} {room.guestId === currentChild?.id ? '(Anda)' : ''}</span>
          </span>
          <span className="game-badge game-badge-emerald">Hadiah Pemenang: +10 🌟 (Ulangan +2)</span>
        </div>
      )}
    </div>
  );
}
