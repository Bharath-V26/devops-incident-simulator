/* ════════════════════════════════════════════════
   OPSBREAKER — NETWORK MAP VISUALIZATION
   Canvas-based network topology diagram
   ════════════════════════════════════════════════ */

'use strict';

const NetworkMap = {
  canvas: null,
  ctx: null,
  nodes: [],
  links: [],
  animationFrame: null,

  init(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return false;
    this.ctx = this.canvas.getContext('2d');
    return true;
  },

  draw(networkState) {
    if (!this.ctx || !this.canvas) return;

    this.nodes = networkState.nodes || [];
    this.links = networkState.links || [];

    const w = this.canvas.width;
    const h = this.canvas.height;

    // Clear
    this.ctx.fillStyle = '#0d0f17';
    this.ctx.fillRect(0, 0, w, h);

    // Draw links first (so they appear behind nodes)
    this.drawLinks(w, h);

    // Draw nodes
    this.drawNodes(w, h);

    // Title
    this.ctx.font = '11px JetBrains Mono';
    this.ctx.fillStyle = '#3a5440';
    this.ctx.fillText('Network Topology', 12, h - 8);
  },

  drawLinks(w, h) {
    this.ctx.strokeStyle = '#1e2d20';
    this.ctx.lineWidth = 1;

    for (const [fromId, toId] of this.links) {
      const from = this.nodes.find(n => n.id === fromId);
      const to = this.nodes.find(n => n.id === toId);
      if (!from || !to) continue;

      const x1 = from.x * w;
      const y1 = from.y * h;
      const x2 = to.x * w;
      const y2 = to.y * h;

      this.ctx.beginPath();
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();

      // Arrow
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const arrowSize = 8;
      this.ctx.fillStyle = '#1e2d20';
      this.ctx.beginPath();
      this.ctx.moveTo(x2, y2);
      this.ctx.lineTo(x2 - arrowSize * Math.cos(angle - Math.PI / 6), y2 - arrowSize * Math.sin(angle - Math.PI / 6));
      this.ctx.lineTo(x2 - arrowSize * Math.cos(angle + Math.PI / 6), y2 - arrowSize * Math.sin(angle + Math.PI / 6));
      this.ctx.closePath();
      this.ctx.fill();
    }
  },

  drawNodes(w, h) {
    for (const node of this.nodes) {
      const x = node.x * w;
      const y = node.y * h;
      const radius = 24;

      // Status color
      let bgColor = '#0d0f17';
      let borderColor = '#00d46e';
      if (node.status === 'err') {
        bgColor = '#330011';
        borderColor = '#ff2244';
      } else if (node.status === 'warn') {
        bgColor = '#1a1000';
        borderColor = '#ffb300';
      }

      // Circle
      this.ctx.fillStyle = bgColor;
      this.ctx.strokeStyle = borderColor;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(x, y, radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      // Icon
      this.ctx.font = 'bold 16px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillStyle = '#fff';
      this.ctx.fillText(node.icon || '●', x, y - 2);

      // Label
      this.ctx.font = '10px JetBrains Mono';
      this.ctx.fillStyle = '#d4f5e0';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(node.label || '', x, y + radius + 12);

      // Status indicator
      let statusText = '';
      if (node.status === 'ok') statusText = '✓';
      else if (node.status === 'err') statusText = '✗';
      else if (node.status === 'warn') statusText = '!';

      this.ctx.font = '9px JetBrains Mono';
      this.ctx.fillStyle = borderColor;
      this.ctx.fillText(statusText, x + radius + 4, y - radius - 4);
    }
  },

  updateNodeStatus(nodeId, newStatus) {
    const node = this.nodes.find(n => n.id === nodeId);
    if (node) {
      node.status = newStatus;
      if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
      this.animationFrame = requestAnimationFrame(() => this.redraw());
    }
  },

  redraw() {
    this.draw({ nodes: this.nodes, links: this.links });
  },
};
