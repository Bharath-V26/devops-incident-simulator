/* ════════════════════════════════════════════════
   OPSBREAKER — LANDING FLOW
   Home (animated) → Choice (login vs guest) → Guest quiz → result.
   ════════════════════════════════════════════════ */

'use strict';

const Landing = {
  _fx: null,
  quiz: [],
  idx: 0,
  score: 0,
  answered: false,

  init() {
    // Home
    document.getElementById('btn-home-start')?.addEventListener('click', () => {
      if (typeof Api !== 'undefined' && Api.isLoggedIn() && typeof goToDashboard === 'function') {
        goToDashboard();
      } else {
        this.showChoice();
      }
    });
    document.getElementById('btn-home-about')?.addEventListener('click', () => Modals.show('modal-about'));
    document.getElementById('about-close')?.addEventListener('click', () => Modals.hide('modal-about'));

    // Choice
    document.getElementById('btn-choice-back')?.addEventListener('click', () => this.showHome());
    const login = document.getElementById('choice-login');
    const guest = document.getElementById('choice-guest');
    login?.addEventListener('click', () => AuthUI.open());
    login?.addEventListener('keydown', (e) => { if (e.key === 'Enter') AuthUI.open(); });
    guest?.addEventListener('click', () => this.startGuestQuiz());
    guest?.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.startGuestQuiz(); });

    // Guest quiz
    document.getElementById('btn-gq-exit')?.addEventListener('click', () => this.showHome());
    document.getElementById('btn-gq-restart')?.addEventListener('click', () => this.startGuestQuiz());
    document.getElementById('gq-exit')?.addEventListener('click', () => {
      Modals.hide('modal-guest-result');
      this.showHome();
    });
    document.getElementById('gq-try-again')?.addEventListener('click', () => {
      Modals.hide('modal-guest-result');
      this.startGuestQuiz();
    });
    document.getElementById('gq-create-account')?.addEventListener('click', () => {
      Modals.hide('modal-guest-result');
      AuthUI.open('register');
    });
  },

  /* ── Home ── */
  showHome() {
    showScreen('screen-home');
    this._startFx();
  },

  showChoice() {
    this._stopFx();
    showScreen('screen-choice');
  },

  /* ── Animated network background ── */
  _startFx() {
    const canvas = document.getElementById('home-fx');
    if (!canvas || this._fx) return;
    const ctx = canvas.getContext('2d');
    let w, h, nodes, raf;

    const resize = () => {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
    };
    const rand = (a, b) => a + Math.random() * (b - a);
    const build = () => {
      const count = Math.max(28, Math.floor((w * h) / 26000));
      nodes = Array.from({ length: count }, () => ({
        x: rand(0, w), y: rand(0, h), vx: rand(-0.25, 0.25), vy: rand(-0.25, 0.25),
      }));
    };

    resize();
    build();

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      // links
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130) {
            const alpha = (1 - dist / 130) * 0.35;
            ctx.strokeStyle = `rgba(0,255,136,${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      // nodes
      for (const n of nodes) {
        ctx.fillStyle = 'rgba(0,255,136,0.8)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    const onResize = () => { resize(); build(); };
    window.addEventListener('resize', onResize);
    draw();
    this._fx = { stop: () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); } };
  },

  _stopFx() {
    if (this._fx) { this._fx.stop(); this._fx = null; }
  },

  /* ── Guest quiz ── */
  startGuestQuiz() {
    this._stopFx();
    this.quiz = typeof pickGuestQuiz === 'function' ? pickGuestQuiz(10) : [];
    this.idx = 0;
    this.score = 0;
    this.answered = false;
    showScreen('screen-guest-quiz');
    this.renderQuestion();
  },

  _updateProgress() {
    const total = this.quiz.length;
    document.getElementById('gq-progress').textContent = `${this.idx + 1} / ${total}`;
    const fill = document.getElementById('gq-bar-fill');
    if (fill) fill.style.width = `${(this.idx / total) * 100}%`;
  },

  renderQuestion() {
    const q = this.quiz[this.idx];
    const body = document.getElementById('gq-body');
    if (!q || !body) return;
    this.answered = false;
    this._updateProgress();

    const isLast = this.idx === this.quiz.length - 1;
    body.innerHTML = `
      <div class="gq-card">
        <div class="gq-domain"><span class="gq-domain-ic">${q.icon}</span>${q.domain}</div>
        <div class="gq-question">${q.q}</div>
        <div class="gq-options" id="gq-options">
          ${q.options.map((opt, i) => `<button class="gq-option" data-i="${i}">${opt}</button>`).join('')}
        </div>
        <div class="gq-explain" id="gq-explain"></div>
        <div class="gq-actions">
          <button class="menu-btn primary gq-next" id="gq-next" disabled>${isLast ? 'SUBMIT ▶' : 'NEXT →'}</button>
        </div>
      </div>`;

    body.querySelectorAll('.gq-option').forEach((btn) => {
      btn.addEventListener('click', () => this.answer(parseInt(btn.dataset.i, 10)));
    });
    document.getElementById('gq-next')?.addEventListener('click', () => this.next());
    document.querySelector('#screen-guest-quiz .gq-scroll')?.scrollTo?.(0, 0);
  },

  answer(choice) {
    if (this.answered) return;
    this.answered = true;
    const q = this.quiz[this.idx];
    const correct = choice === q.answer;
    if (correct) this.score++;

    const opts = document.querySelectorAll('.gq-option');
    opts.forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.answer) {
        btn.classList.add('correct');
        btn.insertAdjacentHTML('beforeend', '<span class="gq-badge ok">✓ Correct answer</span>');
      } else if (i === choice) {
        btn.classList.add('wrong');
        btn.insertAdjacentHTML('beforeend', '<span class="gq-badge no">✗ Your answer</span>');
      }
    });

    const explain = document.getElementById('gq-explain');
    if (explain) {
      explain.innerHTML =
        `<div class="gq-verdict ${correct ? 'ok' : 'no'}">${correct ? '✓ Correct' : '✗ Not quite'}</div>` +
        `<div class="gq-explain-text">${q.explanation}</div>`;
      explain.classList.add('show');
    }
    const next = document.getElementById('gq-next');
    if (next) next.disabled = false;
  },

  next() {
    if (this.idx < this.quiz.length - 1) {
      this.idx++;
      this.renderQuestion();
    } else {
      this.showResult();
    }
  },

  showResult() {
    const total = this.quiz.length || 10;
    const score = this.score;
    const pct = Math.round((score / total) * 100);

    document.getElementById('gq-score-num').textContent = score;
    document.getElementById('gq-score-pct').textContent = `${pct}%`;
    document.getElementById('gq-quote').textContent = randomMotivationalQuote();

    const emoji = pct >= 80 ? '🏆' : pct >= 50 ? '🎉' : '💪';
    const title = pct >= 80 ? 'INCIDENT COMMANDER!' : pct >= 50 ? 'SOLID START!' : 'ROOM TO GROW';
    document.getElementById('gq-result-emoji').textContent = emoji;
    document.getElementById('gq-result-title').textContent = title;

    this._confetti();
    Modals.show('modal-guest-result');
  },

  _confetti() {
    const host = document.getElementById('gq-burst');
    if (!host) return;
    const colors = ['#00ff88', '#00d46e', '#ffb300', '#eeffee', '#00a855'];
    host.innerHTML = '';
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('span');
      p.className = 'confetti';
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.animationDelay = `${Math.random() * 0.5}s`;
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      host.appendChild(p);
    }
    setTimeout(() => { host.innerHTML = ''; }, 2600);
  },
};

window.addEventListener('DOMContentLoaded', () => Landing.init());
if (typeof window !== 'undefined') window.Landing = Landing;
