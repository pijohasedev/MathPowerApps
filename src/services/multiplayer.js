import { db } from './firebase';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';

const ONLINE_TTL_MS = 120000; // 2 minit tetingkap aktif
const INVITE_TTL_MS = 180000; // 3 minit tempoh jemputan sah

export async function setChildPresence(childId, isOnline) {
  if (!childId) return;
  try {
    await updateDoc(doc(db, 'profiles', childId), {
      isOnline: Boolean(isOnline),
      lastActiveAt: Date.now(),
    });
  } catch (error) {
    console.error('Gagal mengemas kini status kehadiran:', error);
  }
}

export function subscribeOnlineProfiles(currentChildId, callback) {
  const q = query(collection(db, 'profiles'));
  let latestDocs = [];

  const emitFiltered = () => {
    const now = Date.now();
    const active = latestDocs.filter(
      (p) =>
        p.id !== currentChildId &&
        p.isOnline === true &&
        typeof p.lastActiveAt === 'number' &&
        now - p.lastActiveAt < ONLINE_TTL_MS
    );
    callback(active);
  };

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      latestDocs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      emitFiltered();
    },
    (error) => {
      console.error('Ralat mendengar profil online:', error);
    }
  );

  // Semak semula setiap 20s supaya profil yang sudah tutup pelayar luput secara automatik
  const interval = setInterval(emitFiltered, 20000);

  return () => {
    unsubscribe();
    clearInterval(interval);
  };
}

export async function createGameInvite({ gameType, hostChild, guestChild, initialState }) {
  const now = Date.now();
  const docRef = await addDoc(collection(db, 'gameRooms'), {
    gameType,
    hostId: hostChild.id,
    hostName: hostChild.name,
    guestId: guestChild.id,
    guestName: guestChild.name,
    status: 'pending',
    roundNumber: 1,
    state: initialState,
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export function subscribeIncomingInvites(childId, callback) {
  if (!childId) return () => {};
  const q = query(
    collection(db, 'gameRooms'),
    where('guestId', '==', childId),
    where('status', '==', 'pending')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const invites = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((inv) => now - (inv.createdAt || 0) < INVITE_TTL_MS)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(invites);
    },
    (error) => {
      console.error('Ralat mendengar jemputan permainan:', error);
    }
  );
}

export function subscribeGameRoom(roomId, callback) {
  if (!roomId) return () => {};
  return onSnapshot(
    doc(db, 'gameRooms', roomId),
    (snap) => {
      if (snap.exists()) {
        callback({ id: snap.id, ...snap.data() });
      } else {
        callback(null);
      }
    },
    (error) => {
      console.error('Ralat mendengar bilik permainan:', error);
    }
  );
}

export async function respondToInvite(roomId, accept) {
  if (!roomId) return;
  await updateDoc(doc(db, 'gameRooms', roomId), {
    status: accept ? 'active' : 'declined',
    updatedAt: Date.now(),
  });
}

export async function updateGameRoom(roomId, patch) {
  if (!roomId) return;
  await updateDoc(doc(db, 'gameRooms', roomId), {
    ...patch,
    updatedAt: Date.now(),
  });
}

export async function closeGameRoom(roomId, status = 'cancelled') {
  if (!roomId) return;
  try {
    await updateDoc(doc(db, 'gameRooms', roomId), {
      status,
      updatedAt: Date.now(),
    });
  } catch (error) {
    console.error('Ralat menutup bilik permainan:', error);
  }
}
