/**
 * Ratings Manager - handles all rating operations via localStorage
 */
const RatingsManager = (() => {
  const STORAGE_KEY = 'musicdb_ratings';

  function getAll() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  }

  function saveAll(ratings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
  }

  /**
   * Save a rating
   * @param {string} id - Spotify ID
   * @param {string} type - 'track' or 'album'
   * @param {number} score - 1-10
   * @param {string} review - optional review text
   * @param {object} meta - { title, artist, cover }
   */
  function rate(id, type, score, review, meta) {
    const ratings = getAll();
    ratings[id] = {
      id,
      type,
      score: Math.min(10, Math.max(1, Math.round(score))),
      review: review || '',
      title: meta.title || '',
      artist: meta.artist || '',
      cover: meta.cover || '',
      ratedAt: new Date().toISOString(),
    };
    saveAll(ratings);
    return ratings[id];
  }

  function getRating(id) {
    const ratings = getAll();
    return ratings[id] || null;
  }

  function removeRating(id) {
    const ratings = getAll();
    delete ratings[id];
    saveAll(ratings);
  }

  function getAllRatings() {
    const ratings = getAll();
    return Object.values(ratings).sort(
      (a, b) => new Date(b.ratedAt) - new Date(a.ratedAt)
    );
  }

  function getTopRated(type = null, limit = 50) {
    let list = getAllRatings();
    if (type) {
      list = list.filter((r) => r.type === type);
    }
    return list.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  function getAverageRating(id) {
    const rating = getRating(id);
    return rating ? rating.score : null;
  }

  function getRatingCount() {
    return Object.keys(getAll()).length;
  }

  return {
    rate,
    getRating,
    removeRating,
    getAllRatings,
    getTopRated,
    getAverageRating,
    getRatingCount,
  };
})();
