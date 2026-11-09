import { STRIKER_DECALS, type CoinKind, type StrikerDecal } from "./carrom-rules";
export interface CarromBody { x: number; y: number; k: CoinKind; r: number; striker?: boolean }
export function drawCarrom(canvas: HTMLCanvasElement, bodies: CarromBody[], aim: { x: number; y: number } | null, decal: StrikerDecal, skin: string) {
  const g = canvas.getContext("2d");
  if (!g) return;
  const cs = getComputedStyle(canvas);
  const v = (key: string) => cs.getPropertyValue(key).trim();
  g.setTransform(canvas.width / 360, 0, 0, canvas.height / 360, 0, 0);
  g.clearRect(0, 0, 360, 360);
  const frame = g.createLinearGradient(0, 0, 360, 360);
  frame.addColorStop(0, v("--carrom-rail-light")); frame.addColorStop(0.5, v("--carrom-rail")); frame.addColorStop(1, v("--carrom-rail-dark"));
  g.fillStyle = frame; g.fillRect(0, 0, 360, 360);
  g.strokeStyle = v("--glass-highlight"); g.lineWidth = 1;
  g.strokeRect(4, 4, 352, 352); g.strokeRect(15, 15, 330, 330);
  const surface = g.createLinearGradient(18, 18, 342, 342);
  surface.addColorStop(0, v("--carrom-surface-light")); surface.addColorStop(1, v("--carrom-surface"));
  g.fillStyle = surface; g.fillRect(18, 18, 324, 324);
  // Fine deterministic grain keeps the dominant surface tactile and offline.
  g.strokeStyle = v("--carrom-mark"); g.globalAlpha = 0.075; g.lineWidth = 0.5;
  for (let i = 20; i < 342; i += 3) {
    g.beginPath(); g.moveTo(18, i); g.bezierCurveTo(110, i - 2, 230, i + 2, 342, i); g.stroke();
  }
  g.globalAlpha = 1; g.strokeStyle = v("--carrom-mark"); g.lineWidth = 1.2;
  for (const y of [62, 298]) {
    g.strokeRect(70, y - 12, 220, 24);
    for (const x of [70, 290]) { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.stroke(); }
  }
  for (const x of [62, 298]) g.strokeRect(x - 12, 70, 24, 220);
  for (const radius of [12, 46, 52]) { g.beginPath(); g.arc(180, 180, radius, 0, Math.PI * 2); g.stroke(); }
  g.save(); g.translate(180, 180);
  for (let i = 0; i < 12; i++) {
    g.rotate(Math.PI / 6); g.beginPath();
    if (skin === "futuristic") { g.moveTo(0, 55); g.lineTo(0, 80); g.lineTo(12, 80); g.lineTo(12, 96); }
    else if (skin === "desert" || skin === "glass") { g.moveTo(0, 15); g.lineTo(10, 30); g.lineTo(0, 44); g.lineTo(-10, 30); g.closePath(); }
    else { g.moveTo(0, 16); g.bezierCurveTo(24, 30, 18, 48, 0, 45); g.bezierCurveTo(-18, 48, -24, 30, 0, 16); }
    g.stroke();
  }
  g.restore();
  for (const [x, y] of [[29, 29], [331, 29], [29, 331], [331, 331]]) {
    g.shadowColor = v("--carrom-mark"); g.shadowBlur = skin === "futuristic" ? 8 : 0;
    g.fillStyle = v("--carrom-pocket"); g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0; g.strokeStyle = v("--carrom-mark"); g.lineWidth = 1.8; g.stroke();
  }
  for (const b of bodies) {
    g.save();
    g.shadowColor = v("--glass-shadow-color"); g.shadowBlur = 4; g.shadowOffsetY = 3;
    const grad = g.createRadialGradient(b.x - b.r / 3, b.y - b.r / 3, 0, b.x, b.y, b.r);
    if (b.striker) { grad.addColorStop(0, v("--carrom-striker-light")); grad.addColorStop(1, v("--carrom-striker")); }
    else if (b.k === "q") { grad.addColorStop(0, v("--carrom-queen-light")); grad.addColorStop(1, v("--carrom-queen")); }
    else { grad.addColorStop(0, v(b.k === "w" ? "--coin-clear-light" : "--coin-smoke-light")); grad.addColorStop(1, v(b.k === "w" ? "--coin-clear" : "--coin-smoke")); }
    g.fillStyle = grad; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = v(b.k === "b" && !b.striker ? "--coin-smoke-edge" : "--coin-clear-edge"); g.lineWidth = 1.3; g.stroke();
    g.globalAlpha = 0.6; g.beginPath(); g.arc(b.x, b.y, b.r * 0.7, Math.PI * 1.1, Math.PI * 1.85); g.stroke(); g.globalAlpha = 1;
    if (b.striker) {
      g.fillStyle = v("--carrom-decal"); g.font = "bold 15px serif"; g.textAlign = "center"; g.textBaseline = "middle";
      if (decal === "dragon") {
        g.lineWidth = 2; g.strokeStyle = v("--carrom-decal");
        g.beginPath(); g.moveTo(b.x - 6, b.y + 5); g.bezierCurveTo(b.x + 10, b.y + 6, b.x - 9, b.y - 5, b.x + 6, b.y - 5); g.lineTo(b.x + 3, b.y - 8); g.stroke();
      } else g.fillText(STRIKER_DECALS.find((d) => d.id === decal)?.symbol ?? "★", b.x, b.y + 1);
    }
    g.restore();
  }
  const striker = bodies.find((b) => b.striker);
  if (aim && striker) {
    const dx = striker.x - aim.x, dy = striker.y - aim.y;
    g.strokeStyle = v("--carrom-mark"); g.lineWidth = 2; g.setLineDash([4, 4]);
    g.beginPath(); g.moveTo(striker.x, striker.y); g.lineTo(striker.x + dx * 1.5, striker.y + dy * 1.5); g.stroke(); g.setLineDash([]);
    g.strokeStyle = v("--carrom-striker"); g.lineWidth = 3;
    g.beginPath(); g.arc(striker.x, striker.y, 18, 0, Math.PI * 2 * Math.min(1, Math.hypot(dx, dy) / 130)); g.stroke();
  }
}