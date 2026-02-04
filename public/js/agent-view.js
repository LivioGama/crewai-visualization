import { SpriteGenerator } from "./sprite.js";
import { Bubble } from "./bubble.js";
import { ParticleEmitter } from "./particles.js";

let workerCount = 0;

// Regex to extract file-like paths from text
const FILE_RE = /(?:^|\s|["`'(])([a-zA-Z0-9_\-/]+\.[a-zA-Z]{1,6})(?:\s|["`'),;:]|$)/g;

export class AgentView {
  constructor(agentId, agentName, role, taskTitle) {
    this.agentId = agentId;
    this.agentName = agentName;
    this.role = role;
    this.taskTitle = taskTitle || "";
    this.workerIndex = role === "worker" ? workerCount++ : 0;

    this.x = 0;
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;

    this.state = "spawning"; // spawning | active | thinking | done
    this.spawnAlpha = 0;
    this.frameIndex = 0;
    this.frameTimer = 0;
    this.ringAngle = 0;

    this.frames = SpriteGenerator.generate(role, this.workerIndex);
    this.bubble = null;
    this.particles = new ParticleEmitter();

    // Log + file tracking
    this.logs = [];
    this.fullOutput = "";
    this.files = new Set();
    this.doneCheckScale = 0;
  }

  static resetWorkerCount() {
    workerCount = 0;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
  }

  showBubble(text, type = "speech") {
    this.bubble = new Bubble(text, type);
  }

  addLog(text) {
    this.logs.push(text);
    this.fullOutput += text;
    // Extract file references
    for (const m of text.matchAll(FILE_RE)) {
      const f = m[1];
      // Filter out common false positives
      if (!f.startsWith(".") && f.includes(".") && f.length < 60) {
        this.files.add(f);
      }
    }
  }

  hitTest(px, py) {
    return Math.abs(px - this.x) < 30 && Math.abs(py - this.y) < 30;
  }

  celebrate() {
    this.state = "done";
    this.particles.emit("celebrate", this.x, this.y);
  }

  spawnEffect() {
    this.particles.emit("spawn", this.x, this.y + 24);
  }

  update(dt) {
    // Smooth position lerp
    this.x += (this.targetX - this.x) * 4 * dt;
    this.y += (this.targetY - this.y) * 4 * dt;

    // Spawn fade-in
    if (this.state === "spawning") {
      this.spawnAlpha = Math.min(1, this.spawnAlpha + dt * 3);
      if (this.spawnAlpha >= 1) this.state = "active";
    }

    // Animation frames
    this.frameTimer += dt;
    if (this.frameTimer > 0.5) {
      this.frameTimer = 0;
      this.frameIndex = (this.frameIndex + 1) % this.frames.length;
    }

    // Spinning ring
    if (this.state === "thinking") {
      this.ringAngle += dt * 3;
    }

    // Done checkmark pop-in
    if (this.state === "done") {
      this.doneCheckScale = Math.min(1, this.doneCheckScale + dt * 4);
    }

    // Update auto bubble
    if (this.bubble) {
      this.bubble.update(dt);
      if (!this.bubble.alive) this.bubble = null;
    }

    // Update particles
    this.particles.update(dt);
  }

  render(ctx) {
    const alpha = this.state === "spawning" ? this.spawnAlpha : 1;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Draw sprite
    const frame = this.frames[this.frameIndex];
    if (frame) {
      ctx.drawImage(frame, this.x - 24, this.y - 24, 48, 48);
    }

    ctx.globalAlpha = 1;

    // Spinning ring while thinking
    if (this.state === "thinking") {
      this._drawSpinnerRing(ctx);
    }

    // Done checkmark
    if (this.state === "done" && this.doneCheckScale > 0) {
      this._drawCheckmark(ctx);
    }

    // File count badge
    if (this.files.size > 0) {
      this._drawFileBadge(ctx);
    }

    // Name tag
    ctx.font = "bold 10px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = this.role === "orchestrator" ? "#6c5ce7" : "#00e676";
    ctx.fillText(this.agentName, this.x, this.y + 36);

    // Task title
    if (this.taskTitle) {
      ctx.font = "9px 'JetBrains Mono', monospace";
      ctx.fillStyle = "rgba(224,224,232,0.5)";
      const shortTitle =
        this.taskTitle.length > 30
          ? this.taskTitle.slice(0, 28) + "..."
          : this.taskTitle;
      ctx.fillText(shortTitle, this.x, this.y + 48);
    }

    // Status label under task
    if (this.state === "thinking") {
      ctx.font = "8px 'JetBrains Mono', monospace";
      ctx.fillStyle = "#ffd740";
      ctx.fillText("working...", this.x, this.y + 58);
    } else if (this.state === "done") {
      ctx.font = "8px 'JetBrains Mono', monospace";
      ctx.fillStyle = "#00e676";
      ctx.fillText("completed", this.x, this.y + 58);
    }

    ctx.restore();

    // Bubble
    if (this.bubble) {
      this.bubble.render(ctx, this.x, this.y - 40);
    }

    // Particles
    this.particles.render(ctx);
  }

  _drawSpinnerRing(ctx) {
    const cx = this.x;
    const cy = this.y;
    const r = 30;

    ctx.save();
    ctx.lineWidth = 2;

    // Track (dim)
    ctx.strokeStyle = "rgba(108, 92, 231, 0.15)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Spinning arc
    const arcLen = Math.PI * 0.8;
    ctx.strokeStyle = "#6c5ce7";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, this.ringAngle, this.ringAngle + arcLen);
    ctx.stroke();

    // Second arc opposite side (thinner)
    ctx.strokeStyle = "rgba(108, 92, 231, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, this.ringAngle + Math.PI, this.ringAngle + Math.PI + arcLen * 0.5);
    ctx.stroke();

    ctx.restore();
  }

  _drawCheckmark(ctx) {
    const cx = this.x + 22;
    const cy = this.y - 22;
    const s = this.doneCheckScale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Circle bg
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#00e676";
    ctx.fill();

    // Checkmark
    ctx.strokeStyle = "#0a0a0f";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-1, 3);
    ctx.lineTo(4, -3);
    ctx.stroke();

    ctx.restore();
  }

  _drawFileBadge(ctx) {
    const bx = this.x - 28;
    const by = this.y - 24;

    ctx.save();
    ctx.font = "bold 8px 'JetBrains Mono', monospace";
    const label = `${this.files.size}`;
    const tw = ctx.measureText(label).width;

    // Pill bg
    ctx.fillStyle = "rgba(64, 196, 255, 0.9)";
    const pw = tw + 10;
    const ph = 14;
    ctx.beginPath();
    ctx.roundRect(bx - pw / 2, by - ph / 2, pw, ph, 7);
    ctx.fill();

    // Text
    ctx.fillStyle = "#0a0a0f";
    ctx.textAlign = "center";
    ctx.fillText(label, bx, by + 3);

    // Tiny file icon next to it
    ctx.fillStyle = "rgba(64, 196, 255, 0.9)";
    ctx.fillRect(bx + pw / 2 + 2, by - 4, 5, 7);
    ctx.fillStyle = "#0a0a0f";
    ctx.fillRect(bx + pw / 2 + 3, by - 3, 3, 1);
    ctx.fillRect(bx + pw / 2 + 3, by - 1, 3, 1);
    ctx.fillRect(bx + pw / 2 + 3, by + 1, 3, 1);

    ctx.restore();
  }
}
