/* ════════════════════════════════════════════════
   OPSBREAKER — TERMINAL EMULATOR
   Simulates a bash shell with command validation
   ════════════════════════════════════════════════ */

'use strict';

const Terminal = {
  cwd: '/home/ops',
  history: [],
  historyIndex: -1,
  output: [],
  maxLines: 200,

  // Command definitions
  commands: {},

  init(commandDefs) {
    this.commands = commandDefs;
    this.clear();
  },

  execute(input) {
    const trimmed = input.trim();
    if (!trimmed) return null;

    this.history.unshift(trimmed);
    this.historyIndex = -1;

    // Parse command
    const [cmd, ...args] = trimmed.split(/\s+/);
    const lowerCmd = cmd.toLowerCase();

    // Log the command (CSS adds the $ prompt via ::before)
    this.print(trimmed, 't-cmd');

    // Built-in commands
    if (lowerCmd === 'clear') {
      this.output = [];
      return { success: true, type: 'clear' };
    }

    if (lowerCmd === 'exit' || lowerCmd === 'quit') {
      return { success: true, type: 'exit' };
    }

    // Check if command exists
    const cmdDef = this.commands[lowerCmd];
    if (!cmdDef) {
      this.print(`bash: ${cmd}: command not found`, 't-error');
      return { success: false, recognized: false };
    }

    // Execute command (may be custom or use fake filesystem)
    let output = '';
    let isCorrect = false;

    try {
      if (cmdDef.handler) {
        // Custom handler
        const result = cmdDef.handler(args, this.cwd, trimmed);
        output = result.output || '';
        isCorrect = result.correct !== false;
      } else if (cmdDef.type === 'filesystem') {
        // Filesystem-based (ls, cat, etc)
        output = this.handleFilesystem(lowerCmd, args, trimmed);
        isCorrect = true;
      } else {
        output = cmdDef.output || '(no output)';
        isCorrect = true;
      }
    } catch (e) {
      output = `Error: ${e.message}`;
      isCorrect = false;
    }

    if (output) this.print(output, isCorrect ? 't-output' : 't-error');

    return {
      success: isCorrect,
      recognized: true,
      command: cmd,
      output,
    };
  },

  handleFilesystem(cmd, args, fullInput) {
    if (cmd === 'ls') {
      const path = args[0] || this.cwd;
      const resolved = FS.resolve(this.cwd, path);
      const children = FS.ls(resolved);
      if (!children) return `ls: cannot access '${path}': No such file or directory`;
      const node = FS.get(resolved);
      if (node && node.type === 'file') return path;
      return children.join('  ');
    }

    if (cmd === 'cd') {
      if (args.length === 0) {
        this.cwd = '/home/ops';
        return '';
      }
      const path = args[0];
      const resolved = FS.resolve(this.cwd, path);
      const node = FS.get(resolved);
      if (!node) return `cd: ${path}: No such file or directory`;
      if (node.type !== 'dir') return `cd: ${path}: Not a directory`;
      this.cwd = resolved;
      return '';
    }

    if (cmd === 'pwd') {
      return this.cwd;
    }

    if (cmd === 'cat') {
      if (args.length === 0) return `cat: missing operand`;
      const path = args[0];
      const resolved = FS.resolve(this.cwd, path);
      return FS.cat(resolved);
    }

    if (cmd === 'du') {
      // Simplified du
      if (fullInput.includes('-sh')) {
        if (args[0]) {
          const path = FS.resolve(this.cwd, args[0]);
          return `120G\t${path}`;
        }
        return '500G\t/data';
      }
      return 'Use du -sh <path>';
    }

    if (cmd === 'find') {
      return 'Would search filesystem...';
    }

    return '(command executed)';
  },

  print(text, cls = 't-output') {
    this.output.push({ text, cls });
    if (this.output.length > this.maxLines) this.output.shift();
  },

  clear() {
    this.output = [];
  },

  getHistory(dir) {
    if (dir === 'prev') this.historyIndex++;
    if (dir === 'next') this.historyIndex--;
    this.historyIndex = Math.max(-1, Math.min(this.historyIndex, this.history.length - 1));
    return this.history[this.historyIndex] || '';
  },

  getOutput() {
    return this.output;
  },
};
