/**
 * Simple client-side router for SPA navigation
 */
const Router = (() => {
  const routes = [];

  function addRoute(pattern, handler) {
    routes.push({ pattern, handler });
  }

  function navigate(path, pushState = true) {
    if (pushState) {
      history.pushState(null, '', path);
    }
    resolve(path);
  }

  function resolve(path) {
    const url = new URL(path, window.location.origin);
    const pathname = url.pathname;

    for (const route of routes) {
      const match = pathname.match(route.pattern);
      if (match) {
        route.handler(match);
        return;
      }
    }

    // 404 fallback
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="empty-state">
        <div class="emoji">&#128566;</div>
        <h3>Seite nicht gefunden</h3>
        <p>Die angeforderte Seite existiert nicht.</p>
      </div>
    `;
  }

  function init() {
    // Handle browser back/forward
    window.addEventListener('popstate', () => {
      resolve(window.location.pathname);
    });

    // Handle link clicks
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-link]');
      if (link) {
        e.preventDefault();
        const href = link.getAttribute('href');
        if (href) navigate(href);
      }
    });

    // Initial route
    resolve(window.location.pathname);
  }

  return { addRoute, navigate, init };
})();
