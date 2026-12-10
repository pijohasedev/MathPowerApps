export const GAME_WIN_CREDIT = 2;
export const REPLAY_GAME_CREDIT = GAME_WIN_CREDIT;

/**
 * Normalizes a child's `dailyGames` record for `todayDate`,
 * resetting counts and daily game scores when the date changes.
 */
export const normalizeDailyGames = (dailyGames, todayDate) => {
  if (dailyGames && dailyGames.date === todayDate) {
    return {
      date: todayDate,
      counts: { ...(dailyGames.counts || {}) },
      pointsToday: Number(dailyGames.pointsToday) || 0,
      pointsByGame: { ...(dailyGames.pointsByGame || {}) },
      kpiNotified: Boolean(dailyGames.kpiNotified),
    };
  }
  return {
    date: todayDate,
    counts: {},
    pointsToday: 0,
    pointsByGame: {},
    kpiNotified: false,
  };
};

/**
 * Returns the fixed credit (2 points) whenever a game is won/completed.
 */
export const computeGameReward = (fullPoints) => {
  const raw = Math.max(0, Number(fullPoints) || 0);
  if (raw <= 0) return 0;
  return GAME_WIN_CREDIT;
};
