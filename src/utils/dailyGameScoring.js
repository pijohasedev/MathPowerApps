export const FIRST_PLAY_GAME_CREDIT = 10;
export const REPLAY_GAME_CREDIT = 2;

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
 * Returns FIRST_PLAY_GAME_CREDIT (10) on the first win of the day for a game,
 * or REPLAY_GAME_CREDIT (2) on replays within the same day.
 */
export const computeGameReward = (fullPoints, isReplay = false) => {
  const raw = Math.max(0, Number(fullPoints) || 0);
  if (raw <= 0) return 0;
  return isReplay ? REPLAY_GAME_CREDIT : FIRST_PLAY_GAME_CREDIT;
};
