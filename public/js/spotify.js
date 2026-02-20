/**
 * Spotify API Client - communicates with our backend proxy
 */
const SpotifyAPI = (() => {
  async function fetchJSON(url) {
    const response = await fetch(url);
    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || 'API error');
    }
    return response.json();
  }

  async function search(query, type = 'track,album,artist', limit = 20) {
    if (!query || !query.trim()) return null;
    return fetchJSON(
      `/api/search?q=${encodeURIComponent(query)}&type=${encodeURIComponent(type)}&limit=${limit}`
    );
  }

  async function getAlbum(id) {
    return fetchJSON(`/api/albums/${id}`);
  }

  async function getTrack(id) {
    return fetchJSON(`/api/tracks/${id}`);
  }

  async function getArtist(id) {
    return fetchJSON(`/api/artists/${id}`);
  }

  async function getArtistAlbums(id, limit = 50) {
    return fetchJSON(`/api/artists/${id}/albums?limit=${limit}`);
  }

  async function getArtistTopTracks(id) {
    return fetchJSON(`/api/artists/${id}/top-tracks`);
  }

  async function getNewReleases(limit = 20) {
    return fetchJSON(`/api/new-releases?limit=${limit}`);
  }

  async function getFeaturedPlaylists(limit = 20) {
    return fetchJSON(`/api/featured-playlists?limit=${limit}`);
  }

  // Helper: get best image from Spotify images array
  function getImage(images, size = 'medium') {
    if (!images || images.length === 0) return '/assets/placeholder.svg';
    if (size === 'large') return images[0]?.url;
    if (size === 'small') return images[images.length - 1]?.url;
    return images[1]?.url || images[0]?.url;
  }

  // Helper: format duration ms to mm:ss
  function formatDuration(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  return {
    search,
    getAlbum,
    getTrack,
    getArtist,
    getArtistAlbums,
    getArtistTopTracks,
    getNewReleases,
    getFeaturedPlaylists,
    getImage,
    formatDuration,
  };
})();
