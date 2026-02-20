require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

let spotifyToken = null;
let tokenExpiry = 0;

async function getSpotifyToken() {
  if (spotifyToken && Date.now() < tokenExpiry) {
    return spotifyToken;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Spotify credentials not configured. Copy .env.example to .env and add your credentials.');
  }

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64'),
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error('Failed to authenticate with Spotify');
  }

  const data = await response.json();
  spotifyToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
  return spotifyToken;
}

async function spotifyRequest(endpoint) {
  const token = await getSpotifyToken();
  const response = await fetch(`https://api.spotify.com/v1${endpoint}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `Spotify API error: ${response.status}`);
  }

  return response.json();
}

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API: Search
app.get('/api/search', async (req, res) => {
  try {
    const { q, type = 'track,album,artist', limit = 20, offset = 0 } = req.query;
    if (!q) return res.status(400).json({ error: 'Query parameter "q" is required' });

    const data = await spotifyRequest(
      `/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}&limit=${limit}&offset=${offset}`
    );
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: Get Album
app.get('/api/albums/:id', async (req, res) => {
  try {
    const data = await spotifyRequest(`/albums/${req.params.id}`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: Get Track
app.get('/api/tracks/:id', async (req, res) => {
  try {
    const data = await spotifyRequest(`/tracks/${req.params.id}`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: Get Artist
app.get('/api/artists/:id', async (req, res) => {
  try {
    const data = await spotifyRequest(`/artists/${req.params.id}`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: Get Artist Albums
app.get('/api/artists/:id/albums', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const data = await spotifyRequest(
      `/artists/${req.params.id}/albums?include_groups=album,single&limit=${limit}&offset=${offset}`
    );
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: Get Artist Top Tracks
app.get('/api/artists/:id/top-tracks', async (req, res) => {
  try {
    const data = await spotifyRequest(`/artists/${req.params.id}/top-tracks?market=DE`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: New Releases
app.get('/api/new-releases', async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    const data = await spotifyRequest(`/browse/new-releases?limit=${limit}&offset=${offset}`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API: Featured Playlists (for discovery)
app.get('/api/featured-playlists', async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const data = await spotifyRequest(`/browse/featured-playlists?limit=${limit}&country=DE`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`MusicDB server running on http://localhost:${PORT}`);
});
