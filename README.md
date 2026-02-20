# MusicDB - Rate Your Music

A music rating platform inspired by IMDB, but exclusively for music. Search for songs, albums, and artists using the Spotify API, then rate them on a scale of 1 to 10 stars.

## Features

- **Search**: Find songs, albums, and artists via the Spotify API
- **Album Details**: View tracklists, release info, and cover art
- **Track Details**: View song details with audio preview
- **Artist Pages**: Browse discography and top tracks
- **Rating System**: Rate any song or album from 1 to 10 stars
- **Reviews**: Add optional text reviews to your ratings
- **My Ratings**: View all your ratings in one place
- **Top Rated**: See your highest-rated music sorted by score
- **New Releases**: Discover new albums on the home page
- **Dark Theme**: IMDB-inspired dark UI design

## Tech Stack

- **Backend**: Node.js + Express (Spotify API proxy with Client Credentials flow)
- **Frontend**: Vanilla HTML/CSS/JavaScript (SPA with client-side routing)
- **Storage**: localStorage for ratings (no database required)
- **API**: Spotify Web API for music data, cover art, and metadata

## Setup

### 1. Get Spotify API Credentials

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Create a new application
3. Copy your Client ID and Client Secret

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and add your Spotify credentials:

```
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
```

### 3. Install & Run

```bash
npm install
npm start
```

The app will be available at `http://localhost:3000`.

## Project Structure

```
todoapp/
├── server.js              # Express server + Spotify API proxy
├── .env.example           # Environment variables template
├── package.json
└── public/
    ├── index.html         # Main SPA shell
    ├── css/
    │   └── style.css      # IMDB-inspired dark theme
    ├── js/
    │   ├── app.js         # Main app logic + page renderers
    │   ├── spotify.js     # Spotify API client
    │   ├── ratings.js     # Rating management (localStorage)
    │   └── router.js      # Client-side SPA router
    └── assets/
        └── placeholder.svg
```

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/search?q=...&type=...` | Search Spotify |
| `GET /api/albums/:id` | Get album details |
| `GET /api/tracks/:id` | Get track details |
| `GET /api/artists/:id` | Get artist details |
| `GET /api/artists/:id/albums` | Get artist discography |
| `GET /api/artists/:id/top-tracks` | Get artist top tracks |
| `GET /api/new-releases` | Get new album releases |
