/**
 * MusicDB - Main Application Logic
 */
(function () {
  const app = document.getElementById('app');
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const searchDropdown = document.getElementById('search-dropdown');
  const ratingModal = document.getElementById('rating-modal');
  const toast = document.getElementById('toast');

  let searchTimeout = null;
  let currentRatingContext = null;

  // ===================== ROUTES =====================

  Router.addRoute(/^\/$/, () => renderHome());
  Router.addRoute(/^\/search$/, () => {
    const q = new URLSearchParams(window.location.search).get('q');
    renderSearchResults(q);
  });
  Router.addRoute(/^\/album\/(.+)$/, (match) => renderAlbumDetail(match[1]));
  Router.addRoute(/^\/track\/(.+)$/, (match) => renderTrackDetail(match[1]));
  Router.addRoute(/^\/artist\/(.+)$/, (match) => renderArtistDetail(match[1]));
  Router.addRoute(/^\/top-rated$/, () => renderTopRated());
  Router.addRoute(/^\/my-ratings$/, () => renderMyRatings());

  Router.init();

  // ===================== SEARCH =====================

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    const q = searchInput.value.trim();
    if (q.length < 2) {
      searchDropdown.classList.add('hidden');
      return;
    }
    searchTimeout = setTimeout(() => liveSearch(q), 300);
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (q) {
        searchDropdown.classList.add('hidden');
        Router.navigate(`/search?q=${encodeURIComponent(q)}`);
      }
    }
  });

  searchBtn.addEventListener('click', () => {
    const q = searchInput.value.trim();
    if (q) {
      searchDropdown.classList.add('hidden');
      Router.navigate(`/search?q=${encodeURIComponent(q)}`);
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-search')) {
      searchDropdown.classList.add('hidden');
    }
  });

  async function liveSearch(query) {
    try {
      const data = await SpotifyAPI.search(query, 'track,album,artist', 5);
      if (!data) return;

      let html = '';

      if (data.artists?.items?.length) {
        html += '<div class="dropdown-section">Kuenstler</div>';
        data.artists.items.forEach((a) => {
          const img = SpotifyAPI.getImage(a.images, 'small');
          html += `
            <div class="dropdown-item" data-link href="/artist/${a.id}">
              <img src="${img}" alt="${esc(a.name)}" style="border-radius:50%">
              <div class="dropdown-item-info">
                <div class="dropdown-item-title">${esc(a.name)}</div>
                <div class="dropdown-item-sub">Kuenstler</div>
              </div>
            </div>`;
        });
      }

      if (data.albums?.items?.length) {
        html += '<div class="dropdown-section">Alben</div>';
        data.albums.items.forEach((a) => {
          const img = SpotifyAPI.getImage(a.images, 'small');
          html += `
            <div class="dropdown-item" data-link href="/album/${a.id}">
              <img src="${img}" alt="${esc(a.name)}">
              <div class="dropdown-item-info">
                <div class="dropdown-item-title">${esc(a.name)}</div>
                <div class="dropdown-item-sub">${esc(a.artists.map((x) => x.name).join(', '))}</div>
              </div>
            </div>`;
        });
      }

      if (data.tracks?.items?.length) {
        html += '<div class="dropdown-section">Songs</div>';
        data.tracks.items.forEach((t) => {
          const img = SpotifyAPI.getImage(t.album?.images, 'small');
          html += `
            <div class="dropdown-item" data-link href="/track/${t.id}">
              <img src="${img}" alt="${esc(t.name)}">
              <div class="dropdown-item-info">
                <div class="dropdown-item-title">${esc(t.name)}</div>
                <div class="dropdown-item-sub">${esc(t.artists.map((x) => x.name).join(', '))}</div>
              </div>
            </div>`;
        });
      }

      if (!html) {
        html = '<div class="dropdown-item"><div class="dropdown-item-info"><div class="dropdown-item-title">Keine Ergebnisse</div></div></div>';
      }

      searchDropdown.innerHTML = html;
      searchDropdown.classList.remove('hidden');
    } catch (err) {
      console.error('Search error:', err);
    }
  }

  // ===================== HOME PAGE =====================

  async function renderHome() {
    app.innerHTML = `
      <div class="hero">
        <h1>Bewerte deine <span>Musik</span></h1>
        <p>Entdecke Songs, Alben und Kuenstler. Bewerte sie auf einer Skala von 1 bis 10.</p>
      </div>
      <div class="section-header">
        <h2><span class="accent-bar"></span> Neue Veroeffentlichungen</h2>
      </div>
      <div class="loading"><div class="spinner"></div>Lade neue Releases...</div>
    `;

    try {
      const data = await SpotifyAPI.getNewReleases(20);
      const albums = data.albums?.items || [];

      let grid = '<div class="card-grid">';
      albums.forEach((album) => {
        grid += renderMusicCard(album.id, 'album', album.name, album.artists.map((a) => a.name).join(', '), SpotifyAPI.getImage(album.images), album.album_type);
      });
      grid += '</div>';

      // Replace loading with content
      const loadingEl = app.querySelector('.loading');
      if (loadingEl) loadingEl.outerHTML = grid;

      // Show user's recent ratings
      const recentRatings = RatingsManager.getAllRatings().slice(0, 6);
      if (recentRatings.length > 0) {
        let recentHtml = `
          <div class="section-header">
            <h2><span class="accent-bar"></span> Deine letzten Bewertungen</h2>
            <a href="/my-ratings" data-link>Alle ansehen</a>
          </div>
          <div class="card-grid">`;
        recentRatings.forEach((r) => {
          recentHtml += renderMusicCard(r.id, r.type, r.title, r.artist, r.cover, r.type, r.score);
        });
        recentHtml += '</div>';
        app.insertAdjacentHTML('beforeend', recentHtml);
      }
    } catch (err) {
      const loadingEl = app.querySelector('.loading');
      if (loadingEl) {
        loadingEl.innerHTML = `<div class="empty-state"><h3>Fehler beim Laden</h3><p>${esc(err.message)}</p></div>`;
      }
    }
  }

  // ===================== SEARCH RESULTS PAGE =====================

  async function renderSearchResults(query) {
    if (!query) {
      app.innerHTML = '<div class="empty-state"><h3>Suchbegriff eingeben</h3></div>';
      return;
    }

    searchInput.value = query;
    app.innerHTML = `
      <div class="section-header">
        <h2><span class="accent-bar"></span> Ergebnisse fuer "${esc(query)}"</h2>
      </div>
      <div class="loading"><div class="spinner"></div>Suche...</div>
    `;

    try {
      const data = await SpotifyAPI.search(query, 'track,album,artist', 20);
      let html = '';

      // Artists
      if (data.artists?.items?.length) {
        html += `<div class="section-header"><h2><span class="accent-bar"></span> Kuenstler</h2></div><div class="card-grid">`;
        data.artists.items.slice(0, 8).forEach((a) => {
          html += `
            <div class="music-card" data-link href="/artist/${a.id}">
              <div class="music-card-cover">
                <img src="${SpotifyAPI.getImage(a.images)}" alt="${esc(a.name)}" style="border-radius:50%">
              </div>
              <div class="music-card-body">
                <div class="music-card-title">${esc(a.name)}</div>
                <div class="music-card-artist">Kuenstler</div>
              </div>
            </div>`;
        });
        html += '</div>';
      }

      // Albums
      if (data.albums?.items?.length) {
        html += `<div class="section-header"><h2><span class="accent-bar"></span> Alben</h2></div><div class="card-grid">`;
        data.albums.items.forEach((a) => {
          html += renderMusicCard(a.id, 'album', a.name, a.artists.map((x) => x.name).join(', '), SpotifyAPI.getImage(a.images), a.album_type);
        });
        html += '</div>';
      }

      // Tracks
      if (data.tracks?.items?.length) {
        html += `<div class="section-header"><h2><span class="accent-bar"></span> Songs</h2></div><div class="card-grid">`;
        data.tracks.items.forEach((t) => {
          html += renderMusicCard(t.id, 'track', t.name, t.artists.map((x) => x.name).join(', '), SpotifyAPI.getImage(t.album?.images), 'track');
        });
        html += '</div>';
      }

      if (!html) {
        html = '<div class="empty-state"><div class="emoji">&#128269;</div><h3>Keine Ergebnisse</h3><p>Versuche einen anderen Suchbegriff.</p></div>';
      }

      app.querySelector('.loading').outerHTML = html;
    } catch (err) {
      app.querySelector('.loading').innerHTML = `<div class="empty-state"><h3>Fehler</h3><p>${esc(err.message)}</p></div>`;
    }
  }

  // ===================== ALBUM DETAIL PAGE =====================

  async function renderAlbumDetail(id) {
    app.innerHTML = '<div class="loading"><div class="spinner"></div>Lade Album...</div>';

    try {
      const album = await SpotifyAPI.getAlbum(id);
      const rating = RatingsManager.getRating(id);
      const artistNames = album.artists.map((a) => `<a href="/artist/${a.id}" data-link>${esc(a.name)}</a>`).join(', ');
      const coverUrl = SpotifyAPI.getImage(album.images, 'large');
      const releaseYear = album.release_date ? album.release_date.substring(0, 4) : '';
      const totalDuration = album.tracks?.items?.reduce((acc, t) => acc + t.duration_ms, 0) || 0;
      const albumTypeLabel = album.album_type === 'single' ? 'Single' : album.album_type === 'compilation' ? 'Compilation' : 'Album';

      let html = `
        <div class="detail-header">
          <div class="detail-cover">
            <img src="${coverUrl}" alt="${esc(album.name)}">
          </div>
          <div class="detail-info">
            <span class="detail-type">${albumTypeLabel}</span>
            <h1 class="detail-title">${esc(album.name)}</h1>
            <p class="detail-artist">${artistNames}</p>
            <div class="detail-meta">
              <span class="detail-meta-item"><strong>${releaseYear}</strong></span>
              <span class="detail-meta-item"><strong>${album.total_tracks}</strong> Songs</span>
              <span class="detail-meta-item"><strong>${SpotifyAPI.formatDuration(totalDuration)}</strong></span>
              ${album.label ? `<span class="detail-meta-item">${esc(album.label)}</span>` : ''}
            </div>
            <div class="detail-rating-box">
              <div class="detail-avg-rating">
                <div class="big-number">${rating ? rating.score : '-'}</div>
                <div class="out-of">/ 10</div>
              </div>
              <div class="detail-your-rating">
                <span class="label">${rating ? 'Deine Bewertung' : 'Noch nicht bewertet'}</span>
                <button class="btn ${rating ? 'btn-outline' : 'btn-primary'}" onclick="window.openRatingModal('${id}', 'album', '${escAttr(album.name)}', '${escAttr(album.artists.map((a) => a.name).join(', '))}', '${escAttr(coverUrl)}')">
                  ${rating ? '&#9733; ' + rating.score + '/10 - Aendern' : '&#9733; Jetzt bewerten'}
                </button>
              </div>
            </div>
            ${rating && rating.review ? `<p style="color:var(--text-secondary);font-size:0.9rem;margin-top:0.5rem"><em>"${esc(rating.review)}"</em></p>` : ''}
          </div>
        </div>

        <div class="section-header">
          <h2><span class="accent-bar"></span> Tracklist</h2>
        </div>
        <div class="track-list">`;

      (album.tracks?.items || []).forEach((track, idx) => {
        const trackRating = RatingsManager.getRating(track.id);
        const trackArtists = track.artists.map((a) => a.name).join(', ');
        const trackCover = coverUrl;
        html += `
          <div class="track-item">
            <span class="track-number">${idx + 1}</span>
            <div class="track-info">
              <div class="track-name" data-link href="/track/${track.id}">${esc(track.name)}</div>
              <div class="track-artists">${esc(trackArtists)}</div>
            </div>
            <span class="track-duration">${SpotifyAPI.formatDuration(track.duration_ms)}</span>
            <div class="track-rating-display">
              ${trackRating ? `<span class="star-icon">&#9733;</span> ${trackRating.score}` : ''}
            </div>
            <button class="track-rate-btn" onclick="window.openRatingModal('${track.id}', 'track', '${escAttr(track.name)}', '${escAttr(trackArtists)}', '${escAttr(trackCover)}')">
              ${trackRating ? 'Aendern' : 'Bewerten'}
            </button>
          </div>`;
      });

      html += '</div>';

      if (album.copyrights?.length) {
        html += `<p style="margin-top:2rem;font-size:0.75rem;color:var(--text-muted)">${esc(album.copyrights[0].text)}</p>`;
      }

      app.innerHTML = html;
    } catch (err) {
      app.innerHTML = `<div class="empty-state"><h3>Fehler beim Laden</h3><p>${esc(err.message)}</p></div>`;
    }
  }

  // ===================== TRACK DETAIL PAGE =====================

  async function renderTrackDetail(id) {
    app.innerHTML = '<div class="loading"><div class="spinner"></div>Lade Song...</div>';

    try {
      const track = await SpotifyAPI.getTrack(id);
      const rating = RatingsManager.getRating(id);
      const artistNames = track.artists.map((a) => `<a href="/artist/${a.id}" data-link>${esc(a.name)}</a>`).join(', ');
      const coverUrl = SpotifyAPI.getImage(track.album?.images, 'large');

      let html = `
        <div class="detail-header">
          <div class="detail-cover">
            <img src="${coverUrl}" alt="${esc(track.name)}">
          </div>
          <div class="detail-info">
            <span class="detail-type">Song</span>
            <h1 class="detail-title">${esc(track.name)}</h1>
            <p class="detail-artist">${artistNames}</p>
            <div class="detail-meta">
              <span class="detail-meta-item">Album: <strong><a href="/album/${track.album?.id}" data-link style="color:var(--accent)">${esc(track.album?.name)}</a></strong></span>
              <span class="detail-meta-item">Dauer: <strong>${SpotifyAPI.formatDuration(track.duration_ms)}</strong></span>
              <span class="detail-meta-item">Track <strong>${track.track_number}</strong> von <strong>${track.album?.total_tracks}</strong></span>
              ${track.explicit ? '<span class="detail-meta-item"><strong style="color:var(--danger)">Explicit</strong></span>' : ''}
            </div>
            <div class="detail-rating-box">
              <div class="detail-avg-rating">
                <div class="big-number">${rating ? rating.score : '-'}</div>
                <div class="out-of">/ 10</div>
              </div>
              <div class="detail-your-rating">
                <span class="label">${rating ? 'Deine Bewertung' : 'Noch nicht bewertet'}</span>
                <button class="btn ${rating ? 'btn-outline' : 'btn-primary'}" onclick="window.openRatingModal('${id}', 'track', '${escAttr(track.name)}', '${escAttr(track.artists.map((a) => a.name).join(', '))}', '${escAttr(coverUrl)}')">
                  ${rating ? '&#9733; ' + rating.score + '/10 - Aendern' : '&#9733; Jetzt bewerten'}
                </button>
              </div>
            </div>
            ${rating && rating.review ? `<p style="color:var(--text-secondary);font-size:0.9rem;margin-top:0.5rem"><em>"${esc(rating.review)}"</em></p>` : ''}
            ${track.preview_url ? `
              <div style="margin-top:1rem">
                <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:0.5rem">Vorhoeren:</p>
                <audio controls src="${track.preview_url}" style="width:100%;max-width:400px"></audio>
              </div>` : ''}
          </div>
        </div>`;

      app.innerHTML = html;
    } catch (err) {
      app.innerHTML = `<div class="empty-state"><h3>Fehler beim Laden</h3><p>${esc(err.message)}</p></div>`;
    }
  }

  // ===================== ARTIST DETAIL PAGE =====================

  async function renderArtistDetail(id) {
    app.innerHTML = '<div class="loading"><div class="spinner"></div>Lade Kuenstler...</div>';

    try {
      const [artist, topTracksData, albumsData] = await Promise.all([
        SpotifyAPI.getArtist(id),
        SpotifyAPI.getArtistTopTracks(id),
        SpotifyAPI.getArtistAlbums(id, 50),
      ]);

      const coverUrl = SpotifyAPI.getImage(artist.images, 'large');
      const genres = artist.genres?.slice(0, 5).join(', ') || 'Unbekannt';
      const followers = artist.followers?.total ? artist.followers.total.toLocaleString('de-DE') : '0';

      let html = `
        <div class="detail-header">
          <div class="detail-cover">
            <img src="${coverUrl}" alt="${esc(artist.name)}" style="border-radius:50%">
          </div>
          <div class="detail-info">
            <span class="detail-type">Kuenstler</span>
            <h1 class="detail-title">${esc(artist.name)}</h1>
            <div class="detail-meta">
              <span class="detail-meta-item"><strong>${followers}</strong> Follower</span>
              <span class="detail-meta-item">Genres: <strong>${esc(genres)}</strong></span>
              <span class="detail-meta-item">Popularitaet: <strong>${artist.popularity}/100</strong></span>
            </div>
          </div>
        </div>`;

      // Top Tracks
      const topTracks = topTracksData.tracks || [];
      if (topTracks.length) {
        html += `
          <div class="section-header">
            <h2><span class="accent-bar"></span> Top Songs</h2>
          </div>
          <div class="track-list">`;
        topTracks.slice(0, 10).forEach((track, idx) => {
          const trackRating = RatingsManager.getRating(track.id);
          const trackCover = SpotifyAPI.getImage(track.album?.images, 'small');
          const trackArtists = track.artists.map((a) => a.name).join(', ');
          html += `
            <div class="track-item">
              <span class="track-number">${idx + 1}</span>
              <img src="${trackCover}" alt="" style="width:40px;height:40px;border-radius:4px;object-fit:cover;flex-shrink:0">
              <div class="track-info">
                <div class="track-name" data-link href="/track/${track.id}">${esc(track.name)}</div>
                <div class="track-artists">${esc(track.album?.name || '')}</div>
              </div>
              <span class="track-duration">${SpotifyAPI.formatDuration(track.duration_ms)}</span>
              <div class="track-rating-display">
                ${trackRating ? `<span class="star-icon">&#9733;</span> ${trackRating.score}` : ''}
              </div>
              <button class="track-rate-btn" onclick="window.openRatingModal('${track.id}', 'track', '${escAttr(track.name)}', '${escAttr(trackArtists)}', '${escAttr(trackCover)}')">
                ${trackRating ? 'Aendern' : 'Bewerten'}
              </button>
            </div>`;
        });
        html += '</div>';
      }

      // Albums
      const albums = albumsData.items || [];
      if (albums.length) {
        html += `
          <div class="section-header">
            <h2><span class="accent-bar"></span> Diskografie</h2>
          </div>
          <div class="card-grid">`;
        albums.forEach((a) => {
          html += renderMusicCard(a.id, 'album', a.name, a.release_date?.substring(0, 4) || '', SpotifyAPI.getImage(a.images), a.album_type);
        });
        html += '</div>';
      }

      app.innerHTML = html;
    } catch (err) {
      app.innerHTML = `<div class="empty-state"><h3>Fehler beim Laden</h3><p>${esc(err.message)}</p></div>`;
    }
  }

  // ===================== TOP RATED PAGE =====================

  function renderTopRated() {
    const ratings = RatingsManager.getAllRatings();
    if (ratings.length === 0) {
      app.innerHTML = `
        <div class="section-header"><h2><span class="accent-bar"></span> Top Bewertet</h2></div>
        <div class="empty-state">
          <div class="emoji">&#127911;</div>
          <h3>Noch keine Bewertungen</h3>
          <p>Suche nach Musik und bewerte Songs und Alben!</p>
        </div>`;
      return;
    }

    let currentFilter = 'all';

    function render() {
      const filtered = currentFilter === 'all'
        ? RatingsManager.getTopRated(null, 100)
        : RatingsManager.getTopRated(currentFilter, 100);

      let html = `
        <div class="section-header"><h2><span class="accent-bar"></span> Top Bewertet</h2></div>
        <div class="top-rated-tabs">
          <button class="tab-btn ${currentFilter === 'all' ? 'active' : ''}" data-filter="all">Alle</button>
          <button class="tab-btn ${currentFilter === 'track' ? 'active' : ''}" data-filter="track">Songs</button>
          <button class="tab-btn ${currentFilter === 'album' ? 'active' : ''}" data-filter="album">Alben</button>
        </div>
        <div class="ratings-list">`;

      filtered.forEach((r, idx) => {
        html += `
          <div class="rating-item" data-link href="/${r.type}/${r.id}">
            <span style="font-size:1.1rem;font-weight:700;color:var(--text-muted);width:2rem;text-align:center;flex-shrink:0">${idx + 1}</span>
            <img class="rating-item-cover" src="${r.cover || '/assets/placeholder.svg'}" alt="">
            <div class="rating-item-info">
              <div class="rating-item-title">${esc(r.title)}</div>
              <div class="rating-item-artist">${esc(r.artist)} &middot; ${r.type === 'album' ? 'Album' : 'Song'}</div>
              ${r.review ? `<div class="rating-item-review">"${esc(r.review)}"</div>` : ''}
            </div>
            <div class="rating-item-score"><span class="star-icon">&#9733;</span> ${r.score}</div>
          </div>`;
      });

      html += '</div>';
      app.innerHTML = html;

      // Attach tab listeners
      app.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentFilter = btn.dataset.filter;
          render();
        });
      });
    }

    render();
  }

  // ===================== MY RATINGS PAGE =====================

  function renderMyRatings() {
    const ratings = RatingsManager.getAllRatings();

    if (ratings.length === 0) {
      app.innerHTML = `
        <div class="section-header"><h2><span class="accent-bar"></span> Meine Bewertungen</h2></div>
        <div class="empty-state">
          <div class="emoji">&#128196;</div>
          <h3>Noch keine Bewertungen</h3>
          <p>Suche nach Musik und fange an zu bewerten!</p>
        </div>`;
      return;
    }

    let html = `
      <div class="section-header">
        <h2><span class="accent-bar"></span> Meine Bewertungen (${ratings.length})</h2>
      </div>
      <div class="ratings-list">`;

    ratings.forEach((r) => {
      html += `
        <div class="rating-item" data-link href="/${r.type}/${r.id}">
          <img class="rating-item-cover" src="${r.cover || '/assets/placeholder.svg'}" alt="">
          <div class="rating-item-info">
            <div class="rating-item-title">${esc(r.title)}</div>
            <div class="rating-item-artist">${esc(r.artist)} &middot; ${r.type === 'album' ? 'Album' : 'Song'}</div>
            ${r.review ? `<div class="rating-item-review">"${esc(r.review)}"</div>` : ''}
          </div>
          <div class="rating-item-score"><span class="star-icon">&#9733;</span> ${r.score}</div>
        </div>`;
    });

    html += '</div>';
    app.innerHTML = html;
  }

  // ===================== RATING MODAL =====================

  window.openRatingModal = function (id, type, title, artist, cover) {
    currentRatingContext = { id, type, title, artist, cover };
    const existing = RatingsManager.getRating(id);

    document.getElementById('modal-cover').src = cover || '/assets/placeholder.svg';
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-artist').textContent = artist;
    document.getElementById('rating-review').value = existing?.review || '';

    const deleteBtn = document.getElementById('rating-delete');
    if (existing) {
      deleteBtn.classList.remove('hidden');
      setStars(existing.score);
    } else {
      deleteBtn.classList.add('hidden');
      setStars(0);
    }

    ratingModal.classList.remove('hidden');
  };

  function closeModal() {
    ratingModal.classList.add('hidden');
    currentRatingContext = null;
    setStars(0);
  }

  ratingModal.querySelector('.modal-overlay').addEventListener('click', closeModal);
  ratingModal.querySelector('.modal-close').addEventListener('click', closeModal);

  // Star rating interaction
  const stars = ratingModal.querySelectorAll('.star-rating .star');
  let selectedRating = 0;

  stars.forEach((star) => {
    star.addEventListener('mouseenter', () => {
      const val = parseInt(star.dataset.value);
      highlightStars(val);
    });

    star.addEventListener('mouseleave', () => {
      highlightStars(selectedRating);
    });

    star.addEventListener('click', () => {
      selectedRating = parseInt(star.dataset.value);
      setStars(selectedRating);
    });
  });

  function highlightStars(count) {
    stars.forEach((s) => {
      const val = parseInt(s.dataset.value);
      s.classList.toggle('hovered', val <= count);
    });
  }

  function setStars(count) {
    selectedRating = count;
    stars.forEach((s) => {
      const val = parseInt(s.dataset.value);
      s.classList.toggle('active', val <= count);
      s.classList.remove('hovered');
    });
    document.getElementById('rating-value').textContent = count > 0 ? `${count} / 10` : '- / 10';
  }

  // Submit rating
  document.getElementById('rating-submit').addEventListener('click', () => {
    if (!currentRatingContext || selectedRating === 0) {
      showToast('Bitte waehle eine Bewertung (1-10)');
      return;
    }

    const review = document.getElementById('rating-review').value.trim();
    RatingsManager.rate(
      currentRatingContext.id,
      currentRatingContext.type,
      selectedRating,
      review,
      {
        title: currentRatingContext.title,
        artist: currentRatingContext.artist,
        cover: currentRatingContext.cover,
      }
    );

    showToast(`Bewertung gespeichert: ${selectedRating}/10`);
    closeModal();

    // Re-render current page to reflect rating
    Router.navigate(window.location.pathname + window.location.search, false);
  });

  // Delete rating
  document.getElementById('rating-delete').addEventListener('click', () => {
    if (!currentRatingContext) return;
    RatingsManager.removeRating(currentRatingContext.id);
    showToast('Bewertung geloescht');
    closeModal();
    Router.navigate(window.location.pathname + window.location.search, false);
  });

  // ===================== HELPERS =====================

  function renderMusicCard(id, type, title, artist, imageUrl, subtype, score) {
    const rating = score || RatingsManager.getAverageRating(id);
    const typeLabel = subtype === 'single' ? 'Single' : subtype === 'album' ? 'Album' : subtype === 'compilation' ? 'Compilation' : type === 'track' ? 'Song' : 'Album';
    const href = type === 'album' ? `/album/${id}` : `/track/${id}`;

    return `
      <div class="music-card" data-link href="${href}">
        <div class="music-card-cover">
          <img src="${imageUrl || '/assets/placeholder.svg'}" alt="${esc(title)}" loading="lazy">
          ${rating ? `<div class="music-card-rating"><span class="star">&#9733;</span> ${rating}</div>` : ''}
          <div class="music-card-type">${typeLabel}</div>
        </div>
        <div class="music-card-body">
          <div class="music-card-title">${esc(title)}</div>
          <div class="music-card-artist">${esc(artist)}</div>
        </div>
      </div>`;
  }

  function esc(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function escAttr(str) {
    if (!str) return '';
    return str.replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/\\/g, '\\\\');
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
  }
})();
