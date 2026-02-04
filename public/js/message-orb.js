// A glowing orb that travels along a curved arc between two agents,
// leaving a fading trail of particles behind it.

const TRAIL_LEN = 14;

export class MessageOrb {
  /**
   * @param {number} fromX
   * @param {number} fromY
   * @param {number} toX
   * @param {number} toY
   * @param {"delegate"|"report"} kind
   * @param {function} [onArrive] callback when orb reaches destination
   */
  constructor(fromX, fromY, toX, toY, kind = "delegate", onArrive) {
    this.fromX = fromX;
    this.fromY = fromY;
    this.toX = toX;
    this.toY = toY;
    this.kind = kind;
    this.onArrive = onArrive;

    // Travel progress 0→1
    this.t = 0;
    this.speed = 1.1; // full trip in ~0.9s
    this.done = false;

    // Current position (updated each frame)
    this.x = fromX;
    this.y = fromY;

    // For engine depth sorting — stay above agents
    Object.defineProperty(this, "y", {
      get: () => this._curY,
      set: (v) => { this._curY = v; },
    });
    this._curY = fromY;

    // Trail history
    this.trail = [];

    // Colors
    if (kind === "delegate") {
      this.coreColor = "#a29bfe";   // soft purple
      this.glowColor = "#6c5ce7";
      this.trailColor = [108, 92, 231];
    } else {
      this.coreColor = "#55efc4";   // mint green
      this.glowColor = "#00b894";
      this.trailColor = [0, 230, 118];
    }
  }

  // Quadratic bezier with a lateral bulge for a nice arc
  _bezier(t) {
    const mx = (this.fromX + this.toX) / 2;
    const my = (this.fromY + this.toY) / 2;
    // Offset the control point sideways for a curve
    const dx = this.toX - this.fromX;
    const perpX = mx + (this.kind === "delegate" ? -1 : 1) * Math.abs(dx) * 0.25;
    const perpY = my - 30; // slight upward arc

    const u = 1 - t;
    const x = u * u * this.fromX + 2 * u * t * perpX + t * t * this.toX;
    const y = u * u * this.fromY + 2 * u * t * perpY + t * t * this.toY;
    return { x, y };
  }

  update(dt) {
    if (this.done) return;

    this.t += dt * this.speed;

    if (this.t >= 1) {
      this.t = 1;
      this.done = true;
      if (this.onArrive) this.onArrive();
    }

    const pos = this._bezier(this.t);
    this.x = pos.x;
    this._curY = pos.y;

    // Push into trail
    this.trail.push({ x: pos.x, y: pos.y, alpha: 1 });
    if (this.trail.length > TRAIL_LEN) {
      this.trail.shift();
    }

    // Fade trail
    for (let i = 0; i < this.trail.length; i++) {
      this.trail[i].alpha = (i + 1) / this.trail.length;
    }
  }

  render(ctx) {
    if (this.trail.length === 0) return;

    ctx.save();

    // Draw trail
    const [r, g, b] = this.trailColor;
    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i];
      const size = 2 + (i / this.trail.length) * 3;
      ctx.globalAlpha = p.alpha * 0.5;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw connecting line through trail
    if (this.trail.length > 1) {
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = this.glowColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i++) {
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
      }
      ctx.stroke();
    }

    if (!this.done) {
      // Outer glow
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = this.glowColor;
      ctx.beginPath();
      ctx.arc(this.x, this._curY, 10, 0, Math.PI * 2);
      ctx.fill();

      // Core orb
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.coreColor;
      ctx.shadowColor = this.glowColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(this.x, this._curY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Inner bright spot
      ctx.fillStyle = "#fff";
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(this.x, this._curY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
