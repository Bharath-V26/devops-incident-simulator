/* ════════════════════════════════════════════════
   OPSBREAKER — AUTH UI
   Login/register modal + the menu account chip.
   Guest play is always allowed; this only adds cross-device sync.
   ════════════════════════════════════════════════ */

'use strict';

const AuthUI = {
  mode: 'login', // 'login' | 'register'
  _googleInited: false,

  init() {
    const form = document.getElementById('auth-form');
    const cancel = document.getElementById('auth-cancel');
    const account = document.getElementById('menu-account');

    document.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.addEventListener('click', () => this.setMode(tab.dataset.authtab));
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit();
    });

    cancel?.addEventListener('click', () => Modals.hide('modal-auth'));

    account?.addEventListener('click', (e) => {
      const action = e.target?.dataset?.account;
      if (action === 'login') this.open();
      else if (action === 'logout') this.doLogout();
    });

    // Try to restore a session, then reflect state in the menu.
    this.restore();
  },

  async restore() {
    try {
      const user = await Api.restore();
      if (user) {
        const res = await Sync.onLogin();
        if (res && res.error) console.warn('sync on restore failed', res.error.message);
        HUD.updateMenu();
      }
    } catch (e) {
      console.warn('session restore failed', e && e.message);
    }
    this.renderMenu();
  },

  setMode(mode) {
    this.mode = mode === 'register' ? 'register' : 'login';
    document.querySelectorAll('.auth-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.authtab === this.mode);
    });
    const isReg = this.mode === 'register';
    document.getElementById('auth-field-name').style.display = isReg ? '' : 'none';
    document.getElementById('auth-submit').textContent = isReg ? 'CREATE ACCOUNT' : 'LOG IN';
    document.getElementById('auth-password').setAttribute(
      'autocomplete',
      isReg ? 'new-password' : 'current-password',
    );
    this.showError('');
  },

  open(mode) {
    this.setMode(mode === 'register' ? 'register' : 'login');
    this.showError('');
    Modals.show('modal-auth');
    this.initGoogle();
    setTimeout(() => document.getElementById('auth-email')?.focus(), 50);
  },

  /* ── Google Identity Services (renders only if a Client ID is configured) ── */
  initGoogle() {
    const holder = document.getElementById('google-btn');
    const fallback = document.getElementById('btn-google-fallback');
    const clientId = (typeof window !== 'undefined' && window.OPSBREAKER_GOOGLE_CLIENT_ID) || '';

    if (!clientId) {
      // Not configured yet — show a disabled "coming soon" button.
      if (holder) holder.style.display = 'none';
      if (fallback) {
        fallback.style.display = '';
        fallback.disabled = true;
        if (!fallback.querySelector('.soon-tag')) {
          const tag = document.createElement('span');
          tag.className = 'soon-tag';
          tag.textContent = 'coming soon';
          fallback.appendChild(tag);
        }
      }
      return;
    }
    if (fallback) fallback.style.display = 'none';
    if (holder) holder.style.display = '';
    if (this._googleInited) return;

    const setup = () => {
      if (!(window.google && google.accounts && google.accounts.id)) return;
      google.accounts.id.initialize({
        client_id: clientId,
        callback: (resp) => this.onGoogleCredential(resp),
      });
      google.accounts.id.renderButton(holder, {
        theme: 'filled_black',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        width: 280,
      });
      this._googleInited = true;
    };

    if (window.google && google.accounts) {
      setup();
    } else {
      // Lazy-load the GIS library (external; requires network).
      let s = document.getElementById('gis-script');
      if (!s) {
        s = document.createElement('script');
        s.id = 'gis-script';
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.onload = setup;
        document.head.appendChild(s);
      } else {
        s.addEventListener('load', setup);
      }
    }
  },

  async onGoogleCredential(resp) {
    if (!resp || !resp.credential) return;
    try {
      const user = await Api.loginWithGoogle(resp.credential);
      const res = await Sync.onLogin();
      Modals.hide('modal-auth');
      HUD.updateMenu();
      this.renderMenu();
      if (typeof Toast !== 'undefined') {
        Toast.show(
          res && res.imported
            ? `Welcome, ${user.displayName}! Local progress imported.`
            : `Welcome, ${user.displayName}!`,
          'xp',
        );
      }
      if (typeof goToDashboard === 'function') goToDashboard();
    } catch (err) {
      this.showError(this._friendlyError(err));
    }
  },

  showError(msg) {
    const el = document.getElementById('auth-error');
    if (el) el.textContent = msg || '';
  },

  _friendlyError(err) {
    const code = (err && err.message) || '';
    const map = {
      email_taken: 'That email is already registered — try logging in.',
      username_taken: 'That display name is taken — please pick another.',
      invalid_credentials: 'Wrong email or password.',
      too_many_requests: 'Too many attempts. Wait a minute and try again.',
      email: 'Please enter a valid email address.',
    };
    return map[code] || 'Something went wrong. Please try again.';
  },

  async submit() {
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    const name = document.getElementById('auth-name').value.trim();
    const submitBtn = document.getElementById('auth-submit');

    if (!email || !password) return this.showError('Email and password are required.');
    if (this.mode === 'register') {
      if (name.length < 2) return this.showError('Display name must be at least 2 characters.');
      if (password.length < 8) return this.showError('Password must be at least 8 characters.');
    }

    submitBtn.disabled = true;
    this.showError('');
    try {
      const user =
        this.mode === 'register'
          ? await Api.register(email, password, name)
          : await Api.login(email, password);

      const res = await Sync.onLogin();
      Modals.hide('modal-auth');
      HUD.updateMenu();
      this.renderMenu();
      if (typeof Toast !== 'undefined') {
        Toast.show(
          res && res.imported
            ? `Welcome, ${user.displayName}! Local progress imported.`
            : `Welcome back, ${user.displayName}!`,
          'xp',
        );
      }
      // Enter the dashboard (or refresh the level view if we're already there).
      if (typeof LevelDashboard !== 'undefined' && document.getElementById('screen-levels')?.classList.contains('active')) {
        LevelDashboard.render(window._lastCategory || 'linux-basics');
      } else if (typeof goToDashboard === 'function') {
        goToDashboard();
      }
    } catch (err) {
      this.showError(this._friendlyError(err));
    } finally {
      submitBtn.disabled = false;
    }
  },

  async doLogout() {
    await Api.logout();
    // Wipe the previous user's progress from memory + cache so nothing leaks
    // to the next person on this device.
    if (typeof GameState.clearForLogout === 'function') GameState.clearForLogout();
    if (typeof AchievementSystem !== 'undefined') AchievementSystem.unlocked = new Set();
    HUD.updateMenu();
    this.renderMenu();
    if (typeof Toast !== 'undefined') Toast.show('Signed out.', 'info');
    // Return to the home screen (signed-out users shouldn't see the dashboard).
    if (typeof Landing !== 'undefined') Landing.showHome();
  },

  /* Render the account chip in the menu header. */
  renderMenu() {
    const el = document.getElementById('menu-account');
    if (!el) return;
    if (Api.isLoggedIn() && Api.user) {
      el.innerHTML = `<span class="account-name">☁️ ${Api.user.displayName}</span>` +
        `<button class="account-btn" data-account="logout">Sign out</button>`;
    } else {
      el.innerHTML = `<span class="account-guest">Playing as guest</span>` +
        `<button class="account-btn primary" data-account="login">Sign in / Sign up</button>`;
    }
  },
};

window.addEventListener('DOMContentLoaded', () => AuthUI.init());
if (typeof window !== 'undefined') window.AuthUI = AuthUI;
