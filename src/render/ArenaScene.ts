import Phaser from "phaser";
import { GRID, TICKS_PER_SECOND } from "../sim/constants";
import { stepMatch } from "../sim/simulation";
import type { Match, StepEvents } from "../sim/types";
import { paintGrid } from "./paint";

interface Ring {
  x: number;
  y: number;
  radius: number;
  max: number;
  color: number;
  life: number;
  maxLife: number;
}

export class ArenaScene extends Phaser.Scene {
  match: Match | null = null;
  running = false;
  speed = 1;
  hover: { x: number; y: number } | null = null;
  hoverColor = 0xffffff;
  onSteps: ((events: StepEvents) => void) | null = null;
  private aim: { x: number; y: number; dx: number; dy: number; color: number } | null = null;
  private shake = 0;

  private acc = 0;
  private texture: Phaser.Textures.CanvasTexture | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private imageData: ImageData | null = null;
  private image: Phaser.GameObjects.Image | null = null;
  private fx: Phaser.GameObjects.Graphics | null = null;
  private slotX = 0;
  private slotY = 0;
  private slotS = 0;
  private rings: Ring[] = [];

  constructor() {
    super("arena");
  }

  create(): void {
    const tex = this.textures.createCanvas("arena-cells", GRID, GRID);
    if (!tex) throw new Error("Não foi possível criar a textura da arena");
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.texture = tex;
    const context = tex.getContext();
    context.imageSmoothingEnabled = false;
    this.ctx = context;
    this.imageData = context.createImageData(GRID, GRID);
    this.image = this.add.image(0, 0, "arena-cells").setOrigin(0, 0);
    this.fx = this.add.graphics().setDepth(2);
    queueMicrotask(() => this.game.events.emit("arena-pronta", this));
  }

  setMatch(match: Match | null): void {
    this.match = match;
    this.acc = 0;
    this.rings = [];
    this.repaint();
  }

  setVisible(on: boolean): void {
    this.image?.setVisible(on);
    this.fx?.setVisible(on);
  }

  setSlot(x: number, y: number, size: number): void {
    this.slotX = x;
    this.slotY = y;
    this.slotS = Math.max(1, size);
    this.image?.setPosition(Math.round(x), Math.round(y));
    this.image?.setDisplaySize(Math.round(this.slotS), Math.round(this.slotS));
  }

  setHover(cell: { x: number; y: number } | null, color: number): void {
    this.hover = cell;
    this.hoverColor = color;
  }

  burst(x: number, y: number, color: number, max = 9): void {
    this.rings.push({ x, y, radius: 0.6, max, color, life: 460, maxLife: 460 });
    for (let i = 0; i < 8; i++) {
      this.rings.push({
        x: x + Math.cos(i) * 2,
        y: y + Math.sin(i) * 2,
        radius: 0.2,
        max: 3 + (i % 3),
        color,
        life: 280,
        maxLife: 280,
      });
    }
  }

  setAim(aim: { x: number; y: number; dx: number; dy: number; color: number } | null): void {
    this.aim = aim;
  }

  tremer(forca = 8): void {
    this.shake = Math.max(this.shake, forca);
  }

  repaint(): void {
    if (!this.match || !this.ctx || !this.imageData || !this.texture) return;
    paintGrid(
      this.imageData,
      this.match.grid,
      this.match.width,
      this.match.height,
      this.match.tick,
      this.match.locks,
      this.match.inset,
    );
    this.ctx.putImageData(this.imageData, 0, 0);
    this.texture.refresh();
  }

  update(_time: number, delta: number): void {
    const frame = Number.isFinite(delta) ? delta : 16;
    if (this.match && this.running && !this.match.over) {
      this.acc += Math.min(frame, 100) * this.speed;
      const stepMs = 1000 / TICKS_PER_SECOND;
      let guard = 0;
      let shrunk = false;
      let finished = false;
      let stepped = false;
      const reacoes: string[] = [];
      const eliminados: number[] = [];
      while (this.acc >= stepMs && guard < 24 && this.match && !this.match.over) {
        this.acc -= stepMs;
        const events = stepMatch(this.match);
        stepped = true;
        if (events.shrunk) shrunk = true;
        reacoes.push(...events.reacoes);
        eliminados.push(...events.eliminados);
        if (events.finished) {
          finished = true;
          break;
        }
        guard += 1;
      }
      if (stepped) this.repaint();
      if (stepped) {
        this.onSteps?.({
          shrunk,
          finished,
          reacoes: [...new Set(reacoes)],
          eliminados: eliminados as StepEvents["eliminados"],
        });
      }
    }
    this.drawFx(frame);
  }

  private drawFx(delta: number): void {
    const g = this.fx;
    if (!g) return;
    g.clear();
    const cell = this.slotS > 0 && this.match ? this.slotS / this.match.width : 0;
    if (cell <= 0) return;
    for (const ring of this.rings) {
      ring.life -= delta;
      ring.radius += (delta / ring.maxLife) * ring.max;
    }
    this.rings = this.rings.filter((ring) => ring.life > 0);
    for (const ring of this.rings) {
      const alpha = Math.max(0, ring.life / ring.maxLife);
      const px = this.slotX + (ring.x + 0.5) * cell;
      const py = this.slotY + (ring.y + 0.5) * cell;
      g.lineStyle(Math.max(2, cell * 0.35), ring.color, alpha);
      g.strokeCircle(px, py, Math.max(cell, ring.radius * cell));
    }
    if (this.aim && cell > 0) {
      const len = Math.hypot(this.aim.dx, this.aim.dy) || 1;
      const x0 = this.slotX + (this.aim.x + 0.5) * cell;
      const y0 = this.slotY + (this.aim.y + 0.5) * cell;
      const x1 = x0 + (this.aim.dx / len) * cell * 10;
      const y1 = y0 + (this.aim.dy / len) * cell * 10;
      g.lineStyle(3, this.aim.color, 0.9);
      g.lineBetween(x0, y0, x1, y1);
    }
    if (this.shake > 0.4) {
      const ox = (Math.random() - 0.5) * this.shake;
      const oy = (Math.random() - 0.5) * this.shake;
      this.image?.setPosition(Math.round(this.slotX + ox), Math.round(this.slotY + oy));
      this.shake *= 0.82;
    } else if (this.image && this.shake !== 0) {
      this.shake = 0;
      this.image.setPosition(Math.round(this.slotX), Math.round(this.slotY));
    }
    if (this.hover && this.running) {
      g.lineStyle(2, this.hoverColor, 0.95);
      const px = this.slotX + this.hover.x * cell;
      const py = this.slotY + this.hover.y * cell;
      g.strokeRect(px + 0.5, py + 0.5, Math.max(1, cell - 1), Math.max(1, cell - 1));
    }
  }
}
