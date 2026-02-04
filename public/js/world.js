export class World {
  constructor() {
    this.y = 0; // For depth sorting
  }

  update() {}

  render(ctx, w, h) {
    // Dark gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#0a0a12");
    grad.addColorStop(1, "#0f0f1a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.025)";
    ctx.lineWidth = 1;
    const gridSize = 40;

    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Title
    ctx.save();
    ctx.font = "bold 28px 'JetBrains Mono', monospace";
    ctx.fillStyle = "rgba(108, 92, 231, 0.12)";
    ctx.textAlign = "center";
    ctx.fillText("CREW", w / 2, 44);
    ctx.restore();

    // Divider line between orchestrator and worker zones
    const divY = h * 0.38;
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = "rgba(108, 92, 231, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, divY);
    ctx.lineTo(w - 40, divY);
    ctx.stroke();
    ctx.restore();

    // Zone labels
    ctx.save();
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.fillStyle = "rgba(108, 92, 231, 0.25)";
    ctx.textAlign = "left";
    ctx.fillText("ORCHESTRATOR", 16, divY - 10);
    ctx.fillText("WORKERS", 16, divY + 18);
    ctx.restore();
  }
}
