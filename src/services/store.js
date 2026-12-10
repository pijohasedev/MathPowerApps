import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, getDoc, query, orderBy, setDoc, runTransaction } from "firebase/firestore"; 
import { db, app } from "./firebase";
import { getFunctions, httpsCallable } from "firebase/functions";
import {
  FIRST_PLAY_GAME_CREDIT,
  REPLAY_GAME_CREDIT,
  normalizeDailyGames as normalizeDailyGamesForDate,
  computeGameReward,
} from "../utils/dailyGameScoring";

export { FIRST_PLAY_GAME_CREDIT, REPLAY_GAME_CREDIT, computeGameReward };

// --- QUESTIONS ---
export const getQuestions = async () => {
  try {
    const q = query(collection(db, "questions"));
    const querySnapshot = await getDocs(q);
    const questions = [];
    querySnapshot.forEach((doc) => {
      questions.push({ id: doc.id, ...doc.data() });
    });
    return questions;
  } catch (error) {
    console.error("Error getting questions: ", error);
    return [];
  }
};

export const addQuestion = async (question) => {
  try {
    const tahapCode = question.tahun ? question.tahun.replace(/[^A-Z0-9]/ig, '').substring(0, 2).toUpperCase() : 'XX';
    const topikCode = question.topik ? question.topik.substring(0, 3).toUpperCase() : 'XXX';
    const suffix = Math.floor(Math.random() * 10000).toString(16).toUpperCase().padStart(4, '0');
    const kodSoalan = `${tahapCode}-${topikCode}-${suffix}`;
    
    const questionWithCode = { ...question, kodSoalan };
    const docRef = await addDoc(collection(db, "questions"), questionWithCode);
    return { id: docRef.id, ...questionWithCode };
  } catch (error) {
    console.error("Error adding question: ", error);
    throw error;
  }
};

export const updateQuestion = async (id, updatedQuestion) => {
  try {
    const docRef = doc(db, "questions", id);
    await updateDoc(docRef, updatedQuestion);
    return { id, ...updatedQuestion };
  } catch (error) {
    console.error("Error updating question: ", error);
    throw error;
  }
};

export const deleteQuestion = async (id) => {
  try {
    const docRef = doc(db, "questions", id);
    await deleteDoc(docRef);
    return id;
  } catch (error) {
    console.error("Error deleting question: ", error);
    throw error;
  }
};

// --- PROFILES ---
export const getProfiles = async () => {
  try {
    const q = query(collection(db, "profiles"));
    const querySnapshot = await getDocs(q);
    const profiles = [];
    querySnapshot.forEach((doc) => {
      profiles.push({ id: doc.id, ...doc.data() });
    });
    return profiles;
  } catch (error) {
    console.error("Error getting profiles: ", error);
    return [];
  }
};

export const addProfile = async (profile) => {
  try {
    const newProfile = { pin: '0000', ...profile, points: 0, answeredQuestions: [] };
    const docRef = await addDoc(collection(db, "profiles"), newProfile);
    return { id: docRef.id, ...newProfile };
  } catch (error) {
    console.error("Error adding profile: ", error);
    throw error;
  }
};

export const updateProfile = async (id, updatedData) => {
  try {
    const profileRef = doc(db, "profiles", id);
    await updateDoc(profileRef, updatedData);
    return true;
  } catch (error) {
    console.error("Error updating profile: ", error);
    throw error;
  }
};

export const deleteProfile = async (id) => {
  try {
    const profileRef = doc(db, "profiles", id);
    await deleteDoc(profileRef);
    return true;
  } catch (error) {
    console.error("Error deleting profile: ", error);
    throw error;
  }
};

export const updatePoints = async (childId, pointsToAdd, questionId = null) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    const profileSnap = await getDoc(profileRef);
    
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      const currentPoints = data.points || 0;
      const newPoints = currentPoints + pointsToAdd;
      
      const updateData = { points: newPoints };
      let updatedAnsweredQuestions = data.answeredQuestions || [];
      
      if (questionId && !updatedAnsweredQuestions.includes(questionId)) {
        updatedAnsweredQuestions = [...updatedAnsweredQuestions, questionId];
        updateData.answeredQuestions = updatedAnsweredQuestions;
      }
      
      await updateDoc(profileRef, updateData);
      return { newPoints, answeredQuestions: updatedAnsweredQuestions };
    }
    return { newPoints: 0, answeredQuestions: [] };
  } catch (error) {
    console.error("Error updating points: ", error);
    return { newPoints: 0, answeredQuestions: [] };
  }
};

export const getLocalDateString = (date = new Date()) => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kuala_Lumpur',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
};

export const completeSifir = async (childId, sifirNumber, pointsToReward) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    const profileSnap = await getDoc(profileRef);
    
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      const currentPoints = data.points || 0;
      const newPoints = currentPoints + pointsToReward;
      
      const todayDate = getLocalDateString();
      let dailySifir = data.dailySifir || {};
      
      if (dailySifir.date !== todayDate) {
        dailySifir = { date: todayDate, completed: [] };
      }
      
      if (!dailySifir.completed.includes(sifirNumber)) {
        dailySifir.completed.push(sifirNumber);
      }
      
      await updateDoc(profileRef, { 
        points: newPoints,
        dailySifir: dailySifir
      });
      
      return { newPoints, dailySifir };
    }
    return null;
  } catch (error) {
    console.error("Error completing sifir: ", error);
    return null;
  }
};

export const completeLatihanAsas = async (childId, score, totalQuestions, pointsToReward) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    const profileSnap = await getDoc(profileRef);
    
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      const currentPoints = data.points || 0;
      const newPoints = currentPoints + pointsToReward;
      
      const todayDate = getLocalDateString();
      const dailyLatihanAsas = {
        date: todayDate,
        completed: true,
        score: score,
        total: totalQuestions,
        pointsEarned: pointsToReward,
        timestamp: new Date().toISOString()
      };
      
      await updateDoc(profileRef, { 
        points: newPoints,
        dailyLatihanAsas: dailyLatihanAsas
      });
      
      return { newPoints, dailyLatihanAsas };
    }
    return null;
  } catch (error) {
    console.error("Error completing latihan asas: ", error);
    return null;
  }
};

export const getGameKpiSettings = async () => {
  try {
    const docRef = doc(db, "settings", "games");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      const rawTarget = Number(data.dailyTarget);
      const dailyTarget = Number.isFinite(rawTarget) ? Math.max(1, Math.min(18, Math.round(rawTarget))) : 5;
      return { dailyTarget };
    }
    return { dailyTarget: 5 };
  } catch (error) {
    console.error("Error getting game KPI settings: ", error);
    return { dailyTarget: 5 };
  }
};

export const updateGameKpiSettings = async (dailyTarget) => {
  try {
    const clamped = Math.max(1, Math.min(18, Math.round(Number(dailyTarget) || 5)));
    await setDoc(doc(db, "settings", "games"), { dailyTarget: clamped }, { merge: true });
    return clamped;
  } catch (error) {
    console.error("Error updating game KPI settings: ", error);
    return null;
  }
};

export const normalizeDailyGames = (dailyGames, todayDate = getLocalDateString()) =>
  normalizeDailyGamesForDate(dailyGames, todayDate);

export const recordGamePlay = async (childId, gameId, pointsToReward) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    const result = await runTransaction(db, async (transaction) => {
      const profileSnap = await transaction.get(profileRef);
      if (!profileSnap.exists()) return null;

      const data = profileSnap.data();
      const currentPoints = data.points || 0;
      const todayDate = getLocalDateString();
      const dailyGames = normalizeDailyGames(data.dailyGames, todayDate);

      const prevCount = gameId ? (dailyGames.counts[gameId] || 0) : 0;
      const isReplay = Boolean(gameId && prevCount > 0);
      const awardedPoints = computeGameReward(pointsToReward, isReplay);
      const newPoints = currentPoints + awardedPoints;

      const nextCounts = { ...dailyGames.counts };
      const nextPointsByGame = { ...dailyGames.pointsByGame };
      if (gameId) {
        nextCounts[gameId] = prevCount + 1;
        nextPointsByGame[gameId] = (nextPointsByGame[gameId] || 0) + awardedPoints;
      }

      const updatedDailyGames = {
        date: todayDate,
        counts: nextCounts,
        pointsToday: dailyGames.pointsToday + awardedPoints,
        pointsByGame: nextPointsByGame,
        kpiNotified: dailyGames.kpiNotified,
      };

      transaction.update(profileRef, {
        points: newPoints,
        dailyGames: updatedDailyGames,
      });

      return { newPoints, awardedPoints, isReplay, dailyGames: updatedDailyGames };
    });

    return result;
  } catch (error) {
    console.error("Error recording game play: ", error);
    return null;
  }
};

export const markGameKpiNotified = async (childId) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) return;
    const data = profileSnap.data();
    const todayDate = getLocalDateString();
    const dailyGames = { ...normalizeDailyGames(data.dailyGames, todayDate), kpiNotified: true };
    await updateDoc(profileRef, { dailyGames });
  } catch (error) {
    console.error("Error marking game KPI notified: ", error);
  }
};

export const resetQuestionForProfiles = async (questionId) => {
  try {
    const q = query(collection(db, "profiles"));
    const querySnapshot = await getDocs(q);
    
    const updatePromises = [];
    querySnapshot.forEach((document) => {
      const data = document.data();
      if (data.answeredQuestions && data.answeredQuestions.includes(questionId)) {
        const updatedAnsweredQuestions = data.answeredQuestions.filter(id => id !== questionId);
        const profileRef = doc(db, "profiles", document.id);
        updatePromises.push(updateDoc(profileRef, { answeredQuestions: updatedAnsweredQuestions }));
      }
    });
    
    await Promise.all(updatePromises);
    return true;
  } catch (error) {
    console.error("Error resetting question for profiles: ", error);
    throw error;
  }
};

export const deductPoints = async (childId, pointsToDeduct) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    const profileSnap = await getDoc(profileRef);
    
    if (profileSnap.exists()) {
      const currentPoints = profileSnap.data().points || 0;
      if (currentPoints >= pointsToDeduct) {
        const newPoints = currentPoints - pointsToDeduct;
        await updateDoc(profileRef, { points: newPoints });
        return newPoints;
      }
    }
    return -1;
  } catch (error) {
    console.error("Error deducting points: ", error);
    return -1;
  }
};

// --- REDEMPTIONS ---
export const getRedemptions = async () => {
  try {
    const q = query(collection(db, "redemptions"), orderBy("timestamp", "desc"));
    const querySnapshot = await getDocs(q);
    const redemptions = [];
    querySnapshot.forEach((doc) => {
      redemptions.push({ id: doc.id, ...doc.data() });
    });
    return redemptions;
  } catch (error) {
    console.error("Error getting redemptions: ", error);
    // If index is missing, it will throw an error, fallback to without order
    if (error.message && error.message.includes("index")) {
      const fallbackQ = query(collection(db, "redemptions"));
      const fallbackSnap = await getDocs(fallbackQ);
      const r = [];
      fallbackSnap.forEach(d => r.push({id: d.id, ...d.data()}));
      return r.sort((a,b) => b.timestamp.localeCompare(a.timestamp));
    }
    return [];
  }
};

export const addRedemption = async (childId, childName, redemptionInfo) => {
  try {
    const newRedemption = { 
      ...redemptionInfo, 
      childId,
      childName,
      timestamp: new Date().toISOString(),
      displayTime: new Date().toLocaleString()
    };
    const docRef = await addDoc(collection(db, "redemptions"), newRedemption);
    return { id: docRef.id, ...newRedemption };
  } catch (error) {
    console.error("Error adding redemption: ", error);
    throw error;
  }
};

// --- REWARDS ---
export const getRewards = async () => {
  try {
    const q = query(collection(db, "rewards"));
    const querySnapshot = await getDocs(q);
    const rewards = [];
    querySnapshot.forEach((doc) => {
      rewards.push({ id: doc.id, ...doc.data() });
    });
    return rewards;
  } catch (error) {
    console.error("Error getting rewards: ", error);
    return [];
  }
};

export const addReward = async (reward) => {
  try {
    const docRef = await addDoc(collection(db, "rewards"), reward);
    return { id: docRef.id, ...reward };
  } catch (error) {
    console.error("Error adding reward: ", error);
    throw error;
  }
};

export const updateReward = async (id, updatedReward) => {
  try {
    const docRef = doc(db, "rewards", id);
    await updateDoc(docRef, updatedReward);
    return { id, ...updatedReward };
  } catch (error) {
    console.error("Error updating reward: ", error);
    throw error;
  }
};

export const deleteReward = async (id) => {
  try {
    const docRef = doc(db, "rewards", id);
    await deleteDoc(docRef);
    return true;
  } catch (error) {
    console.error("Error deleting reward: ", error);
    throw error;
  }
};

// --- SESSION TRACKING ---
export const updateLastLogin = async (childId) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    await updateDoc(profileRef, { 
      lastLogin: new Date().toISOString(),
      displayLastLogin: new Date().toLocaleString()
    });
  } catch (error) {
    console.error("Error updating last login: ", error);
  }
};

export const updateSessionTime = async (childId, sessionStartISO) => {
  try {
    const profileRef = doc(db, "profiles", childId);
    const profileSnap = await getDoc(profileRef);
    
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      let sessions = data.usageSessions || [];
      
      const sessionIndex = sessions.findIndex(s => s.start === sessionStartISO);
      
      if (sessionIndex >= 0) {
        sessions[sessionIndex].minutes = (sessions[sessionIndex].minutes || 0) + 1;
      } else {
        sessions.push({ start: sessionStartISO, minutes: 1 });
      }
      
      await updateDoc(profileRef, { usageSessions: sessions });
    }
  } catch (error) {
    console.error("Error updating session time: ", error);
  }
};

// --- AUTH / PIN SETTINGS ---
export const getParentPin = async () => {
  try {
    const docRef = doc(db, "settings", "parentAuth");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data().pin || "1234";
    }
    return "1234";
  } catch (error) {
    console.error("Error getting parent pin: ", error);
    return "1234";
  }
};

export const updateParentPin = async (newPin) => {
  try {
    const docRef = doc(db, "settings", "parentAuth");
    await setDoc(docRef, { pin: newPin }, { merge: true });
    return true;
  } catch (error) {
    console.error("Error updating parent pin: ", error);
    return false;
  }
};

// --- TELEGRAM NOTIFICATIONS ---
export const getTelegramSettings = async () => {
  try {
    const docRef = doc(db, "settings", "telegram");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        token: data.token || '',
        chatId: data.chatId || '',
        notifyRedeem: data.notifyRedeem !== false,
        notifySifirAll: data.notifySifirAll !== false,
        notifyLatihanAsas: data.notifyLatihanAsas !== false,
        notifyGameKpi: data.notifyGameKpi !== false,
      };
    }
    return { token: '', chatId: '', notifyRedeem: true, notifySifirAll: true, notifyLatihanAsas: true, notifyGameKpi: true };
  } catch (error) {
    console.error("Error getting Telegram settings: ", error);
    return { token: '', chatId: '', notifyRedeem: true, notifySifirAll: true, notifyLatihanAsas: true, notifyGameKpi: true };
  }
};

export const updateTelegramSettings = async (token, chatId, preferences = {}) => {
  try {
    const docRef = doc(db, "settings", "telegram");
    const payload = {
      token,
      chatId,
      ...(preferences.notifyRedeem !== undefined ? { notifyRedeem: preferences.notifyRedeem } : {}),
      ...(preferences.notifySifirAll !== undefined ? { notifySifirAll: preferences.notifySifirAll } : {}),
      ...(preferences.notifyLatihanAsas !== undefined ? { notifyLatihanAsas: preferences.notifyLatihanAsas } : {}),
      ...(preferences.notifyGameKpi !== undefined ? { notifyGameKpi: preferences.notifyGameKpi } : {}),
    };
    await setDoc(docRef, payload, { merge: true });
    return true;
  } catch (error) {
    console.error("Error updating Telegram settings: ", error);
    return false;
  }
};

const escapeMarkdown = (text) => {
  if (!text) return '';
  return String(text).replace(/[_*`[\]]/g, '');
};

export const sendTelegramNotification = async (message, preloadedSettings = null) => {
  try {
    const settings = preloadedSettings || await getTelegramSettings();
    if (!settings || !settings.token || !settings.chatId) {
      console.log("Telegram not configured, skipping notification.");
      return false;
    }

    const url = `https://api.telegram.org/bot${settings.token}/sendMessage`;
    const payload = JSON.stringify({
      chat_id: settings.chatId,
      text: message,
      parse_mode: 'Markdown'
    });

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: payload,
          keepalive: true,
        });

        if (response.ok) {
          return true;
        }
        const errText = await response.text().catch(() => '');
        console.error(`Failed to send Telegram message (cubaan ${attempt + 1})`, response.status, errText);
        if (response.status >= 400 && response.status < 500) {
          return false;
        }
      } catch (err) {
        console.error(`Error sending Telegram notification (cubaan ${attempt + 1}):`, err);
      }

      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
    }
    return false;
  } catch (error) {
    console.error("Error sending Telegram notification: ", error);
    return false;
  }
};

export const notifyTelegramAllSifirCompleted = async (childName, totalPoints) => {
  try {
    const settings = await getTelegramSettings();
    if (settings.notifySifirAll === false) {
      console.log("Sifir notification disabled in settings.");
      return false;
    }

    const name = escapeMarkdown(childName);
    const now = new Date();
    const dateStr = now.toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' });

    const message = `👑 *SEMUA SIFIR 2 - 12 SELESAI!* 👑\n\n` +
      `🎉 *Tahniah Luar Biasa!*\n` +
      `Anak anda, *${name}*, telah berjaya menamatkan SEMUA Cabaran Sifir (Sifir 2 hingga 12) untuk hari ini!\n\n` +
      `👤 *Anak:* ${name}\n` +
      `🔢 *Pencapaian:* Selesai Sifir 2 - 12 (11 Sifir)\n` +
      `⭐ *Jumlah Mata Sifir Hari Ini:* +22 mata\n` +
      `🏆 *Jumlah Mata Terkini:* ${totalPoints} mata\n` +
      `📅 *Tarikh & Masa:* ${dateStr}, ${timeStr}\n\n` +
      `Tahniah atas usaha gigih anak anda! Jangan lupa berikan pujian istimewa kepada mereka hari ini! 🌟👏`;

    return await sendTelegramNotification(message, settings);
  } catch (error) {
    console.error("Error sending All Sifir Telegram notification:", error);
    return false;
  }
};

export const notifyTelegramLatihanAsasCompleted = async (childName, score, totalQuestions, pointsEarned, totalPoints) => {
  try {
    const settings = await getTelegramSettings();
    if (settings.notifyLatihanAsas === false) {
      console.log("Latihan Asas notification disabled in settings.");
      return false;
    }

    const name = escapeMarkdown(childName);
    const percentage = Math.round((score / totalQuestions) * 100);
    const now = new Date();
    const dateStr = now.toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' });

    const message = `🎯 *LATIHAN ASAS MATEMATIK SELESAI!* 🎯\n\n` +
      `Anak anda telah menyelesaikan ${totalQuestions} soalan Latihan Asas Matematik Harian!\n\n` +
      `👤 *Anak:* ${name}\n` +
      `📊 *Skor:* ${score} / ${totalQuestions} (${percentage}%)\n` +
      `⭐ *Mata Diperoleh:* +${pointsEarned} mata\n` +
      `🏆 *Jumlah Mata Terkini:* ${totalPoints} mata\n` +
      `📅 *Tarikh & Masa:* ${dateStr}, ${timeStr}\n\n` +
      `Hebat! Konsistensi adalah kunci kejayaan. 🚀`;

    return await sendTelegramNotification(message, settings);
  } catch (error) {
    console.error("Error sending Latihan Asas Telegram notification:", error);
    return false;
  }
};

export const notifyTelegramRedemption = async (childName, rewardTime, cost) => {
  try {
    const settings = await getTelegramSettings();
    if (settings.notifyRedeem === false) {
      return false;
    }

    const name = escapeMarkdown(childName);
    const message = `🎉 *Tahniah!*\n\nAnak anda, *${name}* baru sahaja menebus hadiah:\n🎁 *${escapeMarkdown(rewardTime)}*\n💰 Menggunakan *${cost} mata*.\n\nSila tunaikan permintaan mereka! 😉`;
    return await sendTelegramNotification(message, settings);
  } catch (error) {
    console.error("Error sending redemption Telegram notification:", error);
    return false;
  }
};

export const notifyTelegramGameKpiCompleted = async (childName, completedCount, dailyTarget, totalPoints) => {
  try {
    const settings = await getTelegramSettings();
    if (settings.notifyGameKpi === false) {
      return false;
    }

    const name = escapeMarkdown(childName);
    const now = new Date();
    const dateStr = now.toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' });

    const message = `🎮 *KPI PERMAINAN HARIAN TERCAPAI!* 🎮\n\n` +
      `Tahniah! Anak anda, *${name}*, telah mencapai sasaran permainan minda matematik hari ini!\n\n` +
      `👤 *Anak:* ${name}\n` +
      `✅ *Pencapaian:* ${completedCount} / ${dailyTarget} permainan berbeza\n` +
      `🏆 *Jumlah Mata Terkini:* ${totalPoints} mata\n` +
      `📅 *Tarikh & Masa:* ${dateStr}, ${timeStr}\n\n` +
      `Teruskan usaha mengasah minda kritis setiap hari! 🌟`;

    return await sendTelegramNotification(message, settings);
  } catch (error) {
    console.error("Error sending Game KPI Telegram notification:", error);
    return false;
  }
};

// --- PERFORMANCE TRACKING ---
export const logAnswer = async (childId, questionId, kodSoalan, topik, isCorrect, attempts, timeTaken, isStuck, extraData = {}) => {
  try {
    const logData = {
      childId,
      questionId,
      kodSoalan: kodSoalan || 'Tiada Kod',
      topik: topik || 'Tiada Topik',
      isCorrect,
      attempts,
      timeTaken,
      isStuck,
      ...extraData,
      timestamp: new Date().toISOString()
    };
    await addDoc(collection(db, "performanceLogs"), logData);
    return true;
  } catch (error) {
    console.error("Error logging answer: ", error);
    return false;
  }
};

export const getPerformanceReport = async (childId) => {
  try {
    const q = query(collection(db, "performanceLogs"));
    const querySnapshot = await getDocs(q);
    const logs = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.childId === childId) {
        logs.push({ id: doc.id, ...data });
      }
    });
    return logs;
  } catch (error) {
    console.error("Error getting performance report: ", error);
    return [];
  }
};

// --- AI SETTINGS ---
export const getAiSettings = async () => {
  try {
    const docRef = doc(db, "settings", "ai");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        apiKey: data.apiKey || '',
        provider: data.provider || (data.apiKey?.startsWith('sk-or-') ? 'openrouter' : data.apiKey?.startsWith('AIzaSy') ? 'google' : 'tokenharbor'),
        model: data.model || '',
        customBaseUrl: data.customBaseUrl || ''
      };
    }
    return { apiKey: '', provider: 'tokenharbor', model: 'mimo-v2.5', customBaseUrl: '' };
  } catch (error) {
    console.error("Error getting AI settings: ", error);
    return { apiKey: '', provider: 'tokenharbor', model: 'mimo-v2.5', customBaseUrl: '' };
  }
};

export const updateAiSettings = async (settingsOrApiKey, provider, model, customBaseUrl) => {
  try {
    const docRef = doc(db, "settings", "ai");
    let payload = {};
    if (typeof settingsOrApiKey === 'object' && settingsOrApiKey !== null) {
      payload = {
        apiKey: (settingsOrApiKey.apiKey || '').trim(),
        provider: settingsOrApiKey.provider || 'tokenharbor',
        model: (settingsOrApiKey.model || '').trim(),
        customBaseUrl: (settingsOrApiKey.customBaseUrl || '').trim()
      };
    } else {
      payload = {
        apiKey: (settingsOrApiKey || '').trim(),
        provider: provider || 'tokenharbor',
        model: (model || '').trim(),
        customBaseUrl: (customBaseUrl || '').trim()
      };
    }
    await setDoc(docRef, payload, { merge: true });
    return true;
  } catch (error) {
    console.error("Error updating AI settings: ", error);
    return false;
  }
};

// Fungsi pembantu mengekstrak JSON dari output AI secara kalis ralat
export const parseAiJsonResponse = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return null;

  // 1. Buang tag pemikiran (contoh: <think>...</think> dari model DeepSeek)
  let clean = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  // 2. Buang blok format markdown ```json dan ```
  clean = clean.replace(/```json/gi, '').replace(/```/g, '').trim();

  // 3. Ekstrak tepat dari kurungan pembuka objek '{' pertama hingga '}' terakhir
  const firstBrace = clean.indexOf('{');
  const lastBrace = clean.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    clean = clean.substring(firstBrace, lastBrace + 1);
  }

  try {
    const parsed = JSON.parse(clean);
    return {
      isCorrect: Boolean(parsed.isCorrect),
      score: typeof parsed.score === 'number' ? parsed.score : (parsed.isCorrect ? 10 : 0),
      feedback: parsed.feedback || (parsed.isCorrect ? "Jawapan tepat dan jalan kerja jelas." : "Jawapan kurang tepat. Cuba teliti semula soalan.")
    };
  } catch (err) {
    console.error("Gagal mengurai respons JSON AI:", err, "Teks mentah:", rawText);
    return null;
  }
};

const PROVIDER_URLS = {
  tokenharbor: "https://tokenharbor.ai/v1/chat/completions",
  opencode: "https://opencode.ai/zen/go/v1/chat/completions"
};

const normalizeChatCompletionsUrl = (baseUrl) => {
  if (!baseUrl || !baseUrl.trim()) {
    throw new Error("Custom Base URL diperlukan untuk pembekal Kustom.");
  }
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(cleanBase)) {
    throw new Error("Custom Base URL mesti bermula dengan http:// atau https://.");
  }
  return cleanBase.endsWith("/chat/completions") ? cleanBase : `${cleanBase}/chat/completions`;
};

const isLocalUrl = (url) => {
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0" || hostname === "::1" || hostname === "[::1]";
  } catch {
    return false;
  }
};

const extractHttpErrorMessage = async (response, fallbackLabel) => {
  const rawText = await response.text().catch(() => "");
  let errorMsg;
  try {
    const parsed = JSON.parse(rawText);
    errorMsg = parsed?.error?.message || parsed?.message || "";
  } catch {
    errorMsg = rawText.trim().slice(0, 200);
  }
  return `${fallbackLabel} (${response.status}): ${errorMsg || response.statusText || 'Ralat tidak diketahui'}`;
};

const callChatCompletionsEndpoint = async ({ url, targetUrl, apiKey, model, prompt, label }) => {
  const headers = { "Content-Type": "application/json" };
  if (targetUrl) {
    // Dev proxy expects targetUrl, apiKey, model, messages inside body
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        targetUrl,
        apiKey,
        model: (model || "").trim(),
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1
      })
    });
    if (!response.ok) {
      throw new Error(await extractHttpErrorMessage(response, label));
    }
    return response.json();
  }

  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  const body = {
    messages: [{ role: "user", content: prompt }],
    temperature: 0.1
  };
  if (model && model.trim()) {
    body.model = model.trim();
  }
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    throw new Error(await extractHttpErrorMessage(response, label));
  }
  return response.json();
};

const callViaCloudFunction = async ({ prompt, apiKey, provider, model, customBaseUrl }) => {
  const functions = getFunctions(app);
  const payload = { prompt, apiKey, provider, model, baseUrl: customBaseUrl };
  const isNotFound = (err) =>
    err?.code === "not-found" ||
    err?.code === "functions/not-found" ||
    err?.message?.toLowerCase().includes("not found");

  for (const fnName of ["proxyAi", "proxyTokenHarbor", "proxyOpenCodeGo"]) {
    try {
      const fn = httpsCallable(functions, fnName);
      const result = await fn(payload);
      return result.data;
    } catch (err) {
      if (!isNotFound(err) || fnName === "proxyOpenCodeGo") {
        throw err;
      }
    }
  }
};

export const evaluateWithGemini = async (question, studentAnswer, answerKey, apiKeyOrSettings, options = {}) => {
  const { throwOnError = false } = options;

  try {
    let apiKey = '';
    let provider = '';
    let model = '';
    let customBaseUrl = '';

    if (typeof apiKeyOrSettings === 'object' && apiKeyOrSettings !== null) {
      apiKey = apiKeyOrSettings.apiKey || '';
      provider = apiKeyOrSettings.provider || '';
      model = apiKeyOrSettings.model || '';
      customBaseUrl = apiKeyOrSettings.customBaseUrl || '';
    } else if (typeof apiKeyOrSettings === 'string') {
      apiKey = apiKeyOrSettings;
    }

    const cleanApiKey = (apiKey || '').trim();
    if (!cleanApiKey && provider !== 'custom') {
      if (throwOnError) {
        throw new Error("Kunci API (API Key) diperlukan.");
      }
      return null;
    }

    // Auto-detect provider jika tidak dinyatakan
    if (!provider) {
      if (cleanApiKey.startsWith("sk-or-")) {
        provider = "openrouter";
      } else if (cleanApiKey.startsWith("AIzaSy")) {
        provider = "google";
      } else {
        provider = "tokenharbor";
      }
    }

    const prompt = `Anda adalah seorang guru matematik yang menyemak jawapan subjektif pelajar.
Soalan: ${question}
Skema Jawapan: ${answerKey}
Jawapan Pelajar: ${studentAnswer}

Bandingkan jawapan pelajar dengan skema. Fokus kepada pemahaman konsep dan jalan kerja, bukan sekadar format. Jika maknanya sama, anggap ia betul.
SANGAT PENTING: Sila abaikan ketiadaan unit mata wang seperti 'RM' atau simbol unit lain, dan abaikan jarak (spaces). Jika nilai angka jawapan pelajar sama dengan nilai angka skema jawapan, anda wajib menetapkan isCorrect kepada true dan memberi markah penuh.

AMARAN: Jika jawapan pelajar SALAH (isCorrect: false), JANGAN BONGKARKAN jawapan akhir yang betul atau tunjukkan jalan pengiraan sebenar di dalam 'feedback'. Sebaliknya, berikan kata-kata semangat dan petunjuk (hint) ringkas sahaja di mana kesilapan mereka supaya mereka boleh mencuba lagi.

Sila berikan maklum balas ringkas dalam bahasa Melayu dan nilai sama ada ia betul (isCorrect: true/false) dan markah (score: 0-10).
Sila balas HANYA dalam format JSON yang sah seperti ini (tiada teks lain):
{
  "isCorrect": true,
  "score": 10,
  "feedback": "Jawapan tepat dan jalan kerja jelas."
}`;

    let rawText = "";

    if (provider === "google") {
      // Panggilan terus ke Google Gemini
      const geminiModel = model || "gemini-1.5-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${cleanApiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
        })
      });

      if (!response.ok) {
        throw new Error(await extractHttpErrorMessage(response, "Google API Error"));
      }

      const data = await response.json();
      rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    } else if (provider === "openrouter") {
      // Panggilan terus ke OpenRouter
      const routerModel = model || "google/gemini-1.5-flash";
      const data = await callChatCompletionsEndpoint({
        url: "https://openrouter.ai/api/v1/chat/completions",
        apiKey: cleanApiKey,
        model: routerModel,
        prompt,
        label: "OpenRouter Error"
      });
      rawText = data?.choices?.[0]?.message?.content || "";

    } else if (provider === "custom") {
      const targetUrl = normalizeChatCompletionsUrl(customBaseUrl);
      let data;

      if (import.meta.env.DEV) {
        // Di localhost dev, guna proksi Vite untuk atasi CORS & menyokong endpoint tempatan
        data = await callChatCompletionsEndpoint({
          url: "/__ai-proxy",
          targetUrl,
          apiKey: cleanApiKey,
          model,
          prompt,
          label: "Custom Endpoint Error"
        });
      } else {
        try {
          // Di produksi, cuba panggilan terus terlebih dahulu (untuk endpoint yang menyokong CORS)
          data = await callChatCompletionsEndpoint({
            url: targetUrl,
            apiKey: cleanApiKey,
            model,
            prompt,
            label: "Custom Endpoint Error"
          });
        } catch (directErr) {
          // Jika panggilan terus disekat rangkaian/CORS dan URL bukan tempatan, cuba Cloud Function proxyAi
          const isNetworkOrCors = directErr instanceof TypeError;
          if (isNetworkOrCors && !isLocalUrl(targetUrl) && cleanApiKey) {
            try {
              data = await callViaCloudFunction({ prompt, apiKey: cleanApiKey, provider, model, customBaseUrl });
            } catch (proxyErr) {
              throw new Error(`Panggilan terus disekat CORS/rangkaian (${directErr.message}) dan Cloud Function gagal (${proxyErr.message}).`, { cause: proxyErr });
            }
          } else {
            throw directErr;
          }
        }
      }

      rawText = data?.choices?.[0]?.message?.content || "";

    } else {
      // Token Harbor atau OpenCode Go: cuba Cloud Function, dan di localhost dev sandarkan ke proksi Vite jika belum dideploy
      let data;
      try {
        data = await callViaCloudFunction({ prompt, apiKey: cleanApiKey, provider, model, customBaseUrl });
      } catch (cloudErr) {
        const fallbackTarget = PROVIDER_URLS[provider] || PROVIDER_URLS.tokenharbor;
        if (import.meta.env.DEV && fallbackTarget) {
          data = await callChatCompletionsEndpoint({
            url: "/__ai-proxy",
            targetUrl: fallbackTarget,
            apiKey: cleanApiKey,
            model,
            prompt,
            label: `${provider} Error`
          });
        } else {
          throw cloudErr;
        }
      }

      rawText = data?.choices?.[0]?.message?.content || "";
    }

    const parsed = parseAiJsonResponse(rawText);
    if (!parsed && throwOnError) {
      const preview = rawText ? rawText.trim().slice(0, 140) : "(kosong)";
      throw new Error(`Respons AI bukan format JSON yang sah. Output diterima: ${preview}`);
    }
    return parsed;
  } catch (error) {
    console.error("Error evaluating with AI:", error);
    if (throwOnError) {
      throw error;
    }
    if (error.code === 'functions/not-found') {
      return { isCorrect: false, score: 0, feedback: "Fungsi Cloud Function 'proxyAi' belum dideploy ke Firebase. Sila jalankan 'firebase deploy --only functions'." };
    }
    if (error.message && error.message.includes("429")) {
      return { isCorrect: false, score: 0, feedback: "Sistem AI sedang sibuk atau mencapai had kuota (Rate Limit). Sila tunggu sebentar sebelum mencuba lagi." };
    }
    if (error.message && (error.message.includes("403") || error.message.includes("401") || error.message.includes("400"))) {
      return { isCorrect: false, score: 0, feedback: "Kunci API (API Key) AI tidak sah, tamat tempoh, atau model tidak disokong." };
    }
    return null;
  }
};

// Uji sambungan AI dari Dashboard Ibu Bapa
export const testAiConnection = async (settings) => {
  try {
    const testQuestion = "Apakah hasil tambah 2 + 2?";
    const studentAnswer = "4";
    const answerKey = "4";
    const res = await evaluateWithGemini(testQuestion, studentAnswer, answerKey, settings, { throwOnError: true });
    if (res && res.feedback) {
      return { success: true, message: `Sambungan berjaya! Respons AI: "${res.feedback}" (Skor: ${res.score}/10)` };
    }
    return { success: false, message: "AI tidak mengembalikan maklum balas yang sah." };
  } catch (error) {
    return { success: false, message: `Ralat sambungan: ${error.message || 'Ralat tidak diketahui'}` };
  }
};

// --- MANUAL REVIEWS ---
export const getPendingReviews = async () => {
  try {
    const q = query(collection(db, "performanceLogs"));
    const querySnapshot = await getDocs(q);
    const logs = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.needsManualReview) {
        logs.push({ id: doc.id, ...data });
      }
    });
    return logs.sort((a,b) => b.timestamp.localeCompare(a.timestamp));
  } catch (error) {
    console.error("Error getting pending reviews: ", error);
    return [];
  }
};

export const updateReviewStatus = async (logId, isCorrect, scoreOverride) => {
  try {
    const docRef = doc(db, "performanceLogs", logId);
    await updateDoc(docRef, { 
      needsManualReview: false, 
      isCorrect: isCorrect,
      aiScore: scoreOverride,
      reviewedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error("Error updating review status: ", error);
    return false;
  }
};
