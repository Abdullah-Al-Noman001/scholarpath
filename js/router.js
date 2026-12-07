/**
 * router.js - tiny hash router with role guards.
 */
import { getCurrentUser } from './auth.js';
import { getHashPath } from './ui.js';

const routes = [];
let notFoundHandler = null;

export function addRoute(path, handler, meta = {}) {
  routes.push({ path, handler, meta });
}

export function setNotFound(handler) {
  notFoundHandler = handler;
}

function matchRoute(path) {
  // exact match first
  const exact = routes.find(r => r.path === path);
  if (exact) return { route: exact, params: {} };
  // support /guides/:slug and /university/:id and /listing/:id
  for (const r of routes) {
    const routeParts = r.path.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);
    if (routeParts.length !== pathParts.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < routeParts.length; i++) {
      if (routeParts[i].startsWith(':')) params[routeParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
      else if (routeParts[i] !== pathParts[i]) { ok = false; break; }
    }
    if (ok) return { route: r, params };
  }
  return null;
}

export function startRouter(render) {
  async function handle() {
    const path = getHashPath() || '/';
    const match = matchRoute(path);
    if (!match) {
      if (notFoundHandler) return render(() => notFoundHandler({ path, params: {} }));
      return render(() => { document.title = 'Page not found \u2014 ScholarPath'; return '<div class="container section"><h1>Page not found</h1><p class="muted">The page you asked for does not exist.</p><p><a class="btn btn-primary" href="#/">Go home</a></p></div>'; });
    }
    const { route, params } = match;
    const user = getCurrentUser();
    if (route.meta.auth && !user) {
      try { sessionStorage.setItem('sp_redirect', location.hash); } catch { /* optional */ }
      location.hash = '#/login';
      return;
    }
    if (route.meta.role && (!user || user.role !== route.meta.role)) {
      location.hash = user ? '#/dashboard' : '#/login';
      return;
    }
    if (route.meta.guestOnly && user) {
      location.hash = user.role === 'admin' ? '#/admin' : '#/dashboard';
      return;
    }
    return render(() => route.handler({ path, params, user }));
  }
  window.addEventListener('hashchange', handle);
  handle();
  return { handle };
}

export function getRedirectAfterLogin() {
  try {
    const r = sessionStorage.getItem('sp_redirect');
    sessionStorage.removeItem('sp_redirect');
    return r || null;
  } catch { return null; }
}
