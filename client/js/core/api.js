/* ════════════════════════════════════════════════
   OPSBREAKER — API CLIENT
   Token storage + fetch wrapper with auto-refresh.
   Access token lives in memory; refresh token in localStorage.
   ════════════════════════════════════════════════ */

'use strict';

const Api = {
  // Same-origin '/api' when served behind nginx; override via window.OPSBREAKER_API_BASE.
  base:
    (typeof window !== 'undefined' && window.OPSBREAKER_API_BASE) ||
    (location.protocol === 'file:' ? 'http://localhost:3000/api' : '/api'),

  _accessToken: null,
  _refreshKey: 'opsbreaker-refresh',
  user: null,
  _refreshInFlight: null,

  isLoggedIn() {
    return !!this._accessToken || !!this._getRefresh();
  },

  _getRefresh() {
    try { return localStorage.getItem(this._refreshKey); } catch { return null; }
  },

  _setSession(data) {
    // { accessToken, refreshToken, user? }
    if (data.accessToken) this._accessToken = data.accessToken;
    if (data.refreshToken) {
      try { localStorage.setItem(this._refreshKey, data.refreshToken); } catch {}
    }
    if (data.user) this.user = data.user;
  },

  _clearSession() {
    this._accessToken = null;
    this.user = null;
    try { localStorage.removeItem(this._refreshKey); } catch {}
  },

  /* ── Low-level request with one automatic refresh-and-retry on 401 ── */
  async request(path, { method = 'GET', body, auth = false, _retry = false } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && this._accessToken) headers['Authorization'] = `Bearer ${this._accessToken}`;

    const res = await fetch(this.base + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (res.status === 401 && auth && !_retry && this._getRefresh()) {
      const ok = await this._refreshTokens();
      if (ok) return this.request(path, { method, body, auth, _retry: true });
    }

    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const err = new Error((data && data.error) || `http_${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  },

  async _refreshTokens() {
    const refreshToken = this._getRefresh();
    if (!refreshToken) return false;
    // Collapse concurrent refreshes into one in-flight request.
    if (!this._refreshInFlight) {
      this._refreshInFlight = (async () => {
        try {
          const data = await this.request('/auth/refresh', {
            method: 'POST',
            body: { refreshToken },
          });
          this._setSession(data);
          return true;
        } catch {
          this._clearSession();
          return false;
        } finally {
          this._refreshInFlight = null;
        }
      })();
    }
    return this._refreshInFlight;
  },

  /* ── Auth ── */
  async register(email, password, displayName) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: { email, password, displayName },
    });
    this._setSession(data);
    return data.user;
  },

  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    this._setSession(data);
    return data.user;
  },

  async loginWithGoogle(idToken) {
    const data = await this.request('/auth/google', {
      method: 'POST',
      body: { idToken },
    });
    this._setSession(data);
    return data.user;
  },

  async logout() {
    const refreshToken = this._getRefresh();
    if (refreshToken) {
      try { await this.request('/auth/logout', { method: 'POST', body: { refreshToken } }); } catch {}
    }
    this._clearSession();
  },

  /* Restore a session on page load using the stored refresh token. */
  async restore() {
    if (!this._getRefresh()) return null;
    const ok = await this._refreshTokens();
    if (!ok) return null;
    try {
      const { user } = await this.request('/me', { auth: true });
      this.user = user;
      return user;
    } catch {
      return null;
    }
  },

  /* ── Progress ── */
  getProgress() {
    return this.request('/progress', { auth: true });
  },

  putProgress(payload) {
    return this.request('/progress', { method: 'PUT', auth: true, body: payload });
  },

  completeLevel(incidentId, score) {
    return this.request('/progress/level', {
      method: 'POST',
      auth: true,
      body: { incidentId, score },
    });
  },

  unlockAchievement(achievementId) {
    return this.request('/progress/achievement', {
      method: 'POST',
      auth: true,
      body: { achievementId },
    });
  },

  leaderboard(limit = 20) {
    return this.request(`/leaderboard?scope=global&limit=${limit}`);
  },
};

if (typeof window !== 'undefined') window.Api = Api;
