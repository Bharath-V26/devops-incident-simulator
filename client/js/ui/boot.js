/* ════════════════════════════════════════════════
   OPSBREAKER — BOOT SEQUENCE
   Animated startup screen
   ════════════════════════════════════════════════ */

'use strict';

const Boot = {
  bootMessages: [
    '[ FIRMWARE INIT ]',
    '[ BIOS 5.2.1 ]',
    '[ LOADING KERNEL... ]',
    'Linux version 5.15.0-112-generic (root@build)',
    'KERNEL panic - not syncing... just kidding 😄',
    '[ INITIALIZING SYSTEMD ]',
    '[ MOUNTING FILESYSTEMS ]',
    '[ STARTING SERVICES ]',
    '[  OK  ] Started SSH service',
    '[  OK  ] Started Docker daemon',
    '[  OK  ] Started Container runtime',
    '[  OK  ] Started application services',
    '[  OK  ] System ready',
    '[ LOADING OPSBREAKER v2.0.0 ]',
    '...',
    'Welcome, Engineer.',
  ],

  currentMessage: 0,
  messageDelay: 80,
  autoSkipped: false,

  init() {
    this.startBoot();
  },

  startBoot() {
    const screen = document.getElementById('screen-boot');
    const output = document.getElementById('boot-terminal-output');
    const progress = document.getElementById('boot-progress-fill');

    if (!output) return;

    // Listen for skip
    document.addEventListener('keydown', (e) => {
      if (!this.autoSkipped && screen.classList.contains('active')) {
        this.skip();
      }
    });

    // Animate boot messages
    const interval = setInterval(() => {
      if (this.currentMessage < this.bootMessages.length) {
        const msg = this.bootMessages[this.currentMessage];
        const line = document.createElement('div');
        line.textContent = msg;
        line.className = 't-line';
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;

        const pct = ((this.currentMessage + 1) / this.bootMessages.length) * 100;
        progress.style.width = pct + '%';

        this.currentMessage++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          if (!this.autoSkipped) this.skip();
        }, 1500);
      }
    }, this.messageDelay);
  },

  skip() {
    if (this.autoSkipped) return;
    this.autoSkipped = true;

    const screen = document.getElementById('screen-boot');
    screen.classList.remove('active');

    // Enter the landing/home flow (animated). Landing handles routing from here.
    if (typeof Landing !== 'undefined') {
      Landing.showHome();
    } else {
      document.getElementById('screen-home')?.classList.add('active');
    }
    HUD.updateMenu();
  },
};

// Start boot on page load
window.addEventListener('DOMContentLoaded', () => {
  Boot.init();
});
