import {
  AfterViewInit, Component, ElementRef, HostListener, Inject, NgZone, OnDestroy, OnInit, PLATFORM_ID, ViewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  EDUCATION, EXPERIENCE, LANGUAGES, PLANETS, PROFILE, PROJECTS, Planet, SKILLS, SectionId, WORLD_H, WORLD_W,
} from './portfolio-data';

// ---- Tuning (px and seconds; movement is frame-rate independent) ----
const SPRITE = 300;
const FLOOR_Y = 1760;
const MAX_X = WORLD_W - SPRITE;
const RUN_SPEED = 680;
const FLY_SPEED = 760;
const GRAVITY = 2400;
const MAX_FALL = 1150;
const ACCEL = 14;
const CAMERA_FOLLOW = 9;
const MAP_W = 210;
// Hand position in the last 'see info' frame when facing right (sprite px), and hologram geometry (screen px)
const HAND_X_RIGHT = 195;
const HAND_Y = 150;
const HOLO_INSET = 26;   // hand sits this far in from the card's near edge
const HOLO_GAP = 46;     // beam length between hand and card

type Anim = 'idle' | 'walk' | 'fly' | 'flame' | 'fall' | 'greet' | 'info' | 'infoOut';
// All astronaut frames live in ONE atlas (assets/Astronaut.png, 13 columns of 300px frames, 3900x3000).
// Switching animation only moves background-position, so the sprite can never flash blank while a
// different sheet downloads/decodes, and the image stays within mobile GPU texture limits.
const ATLAS = 'assets/Astronaut.png';
const ATLAS_COLS = 13;
interface Seq { start: number; frames: number; dur: number; loop?: boolean; reverse?: boolean }
const SEQS: Record<Anim, Seq> = {
  idle: { start: 0, frames: 1, dur: 1 },
  walk: { start: 1, frames: 45, dur: 0.45, loop: true },
  fly: { start: 46, frames: 10, dur: 0.18 },
  flame: { start: 56, frames: 16, dur: 0.2, loop: true },
  fall: { start: 72, frames: 16, dur: 0.2, loop: true },
  greet: { start: 88, frames: 30, dur: 1 },
  info: { start: 118, frames: 10, dur: 0.22 },                   // raises the hand and holds it
  infoOut: { start: 118, frames: 10, dur: 0.22, reverse: true }, // lowers it again
};

export interface Moon {
  label: string;
  img?: string;      // logo inside a white disc
  icon?: string;     // emoji fallback
  text?: string;     // short text fallback (e.g. company initials)
  style: string;     // orbit offset + stagger, as CSS custom properties
}

const MOON_TEXTURE: Record<Planet['id'], string> = {
  experience: 'ExperienceKid.png',
  education: 'EducationKid.png',
  skills: 'SkillsKid.png',
  projects: 'ProjectKid.png',
};

function orbitRadius(p: Planet): number {
  return p.size / 2 + 82;
}

function buildMoons(): Record<Planet['id'], Moon[]> {
  const raw: Record<Planet['id'], Omit<Moon, 'style'>[]> = {
    experience: EXPERIENCE.map((e) => ({ label: e.short, img: e.logo || undefined, text: e.logo ? undefined : e.company })),
    projects: PROJECTS.map((p) => ({ label: p.name, img: p.image || undefined, icon: p.image ? undefined : p.icon })),
    skills: SKILLS.map((s) => ({ label: s.group, icon: s.icon })),
    education: [
      ...EDUCATION.map((e) => ({ label: e.logo.replace('.png', ''), img: e.logo })),
      { label: 'Languages', icon: '🗣️' },
    ],
  };
  const out = {} as Record<Planet['id'], Moon[]>;
  for (const p of PLANETS) {
    const list = raw[p.id];
    const r = orbitRadius(p);
    out[p.id] = list.map((m, i) => {
      const a = -Math.PI / 2 + (i / list.length) * Math.PI * 2;
      const dx = Math.round(Math.cos(a) * r);
      const dy = Math.round(Math.sin(a) * r);
      return { ...m, style: `--dx:${dx}px;--dy:${dy}px;--d:${(i * 0.06).toFixed(2)}s;--tex:url(assets/${MOON_TEXTURE[p.id]})` };
    });
  }
  return out;
}

const UP = ['w', 'z', 'arrowup', ' '];
const DOWN = ['s', 'arrowdown'];
const LEFT = ['a', 'q', 'arrowleft'];
const RIGHT = ['d', 'arrowright'];

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly profile = PROFILE;
  readonly skills = SKILLS;
  readonly experience = EXPERIENCE;
  readonly projects = PROJECTS;
  readonly education = EDUCATION;
  readonly languages = LANGUAGES;
  readonly planets = PLANETS;
  readonly worldW = WORLD_W;
  readonly worldH = WORLD_H;
  readonly mapScale = MAP_W / WORLD_W;
  readonly mapH = Math.round(WORLD_H * (MAP_W / WORLD_W));
  readonly nav: { id: SectionId; label: string }[] = [
    { id: 'about', label: 'About' },
    { id: 'experience', label: 'Experience' },
    { id: 'projects', label: 'Projects' },
    { id: 'skills', label: 'Skills' },
    { id: 'education', label: 'Education' },
  ];
  bubbles = [
    "Hi, I'm Khaled 👋",
    'Fly with W / Z / Space, move with A / D or arrows',
    'Land on a planet and press Enter to explore',
  ];

  readonly moons: Record<Planet['id'], Moon[]> = buildMoons();

  // ---- Template state (changes only on events, never per frame) ----
  classic = false;
  panel: SectionId | null = null;
  near: Planet | null = null;
  orbit: Planet | null = null;   // planet whose moons are deployed
  sel = 0;                       // selected moon index
  bubble = -1;
  soundOn = true;
  started = false;
  copied = false;
  about = false;                 // hologram 'about me' card above the hand
  aboutSide: 'r' | 'l' = 'r';    // which way the astronaut faces (card opens that way)
  touch = false;                 // coarse pointer: phone / tablet

  @ViewChild('viewport', { static: true }) viewportRef!: ElementRef<HTMLDivElement>;
  @ViewChild('world', { static: true }) worldRef!: ElementRef<HTMLDivElement>;
  @ViewChild('player', { static: true }) playerRef!: ElementRef<HTMLDivElement>;
  @ViewChild('bob', { static: true }) bobRef!: ElementRef<HTMLDivElement>;
  @ViewChild('sprite', { static: true }) spriteRef!: ElementRef<HTMLDivElement>;
  @ViewChild('mapDot', { static: true }) mapDotRef!: ElementRef<HTMLDivElement>;
  @ViewChild('mapView', { static: true }) mapViewRef!: ElementRef<HTMLDivElement>;
  @ViewChild('holoCard', { static: true }) holoCardRef!: ElementRef<HTMLDivElement>;

  // ---- Simulation state ----
  private x = 60;
  private y = FLOOR_Y;
  private vx = 0;
  private vy = 0;
  private facing = -1;
  private camX = 0;
  private camY = WORLD_H;
  private flyTime = 0;
  private greetUntil = 0;
  private infoOutUntil = 0;
  private autopilot: { planet: Planet; tx: number; ty: number } | null = null;
  private keys = new Set<string>();
  private raf = 0;
  private last = 0;
  private anim: Anim | null = null;
  private animStart = 0;
  private frameIdx = -1;
  private spriteTransform = '';
  private bobbing = false;
  private isBrowser: boolean;
  private timers: any[] = [];

  private atlasImg: HTMLImageElement | null = null;
  private sfx: Record<'walk' | 'fly' | 'land' | 'discover' | 'change', HTMLAudioElement> | null = null;

  constructor(private zone: NgZone, @Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.touch = window.matchMedia('(pointer: coarse)').matches;
    this.classic = localStorage.getItem('pf-view') === 'classic';
    if (this.touch) {
      this.bubbles = [
        "Hi, I'm Khaled 👋",
        'Use ◀ ▶ to move and ▲ to fly',
        'Fly to a planet and tap it to explore',
      ];
    }
    this.soundOn = localStorage.getItem('pf-sound') !== 'off';
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;
    this.preload();
    this.greetUntil = performance.now() + 1000;
    // Deep link: ?at=projects lands directly on a planet with its moons open
    const at = new URLSearchParams(location.search).get('at');
    const start = this.planets.find((p) => p.id === at);
    if (start) {
      this.x = start.x + start.size / 2 - SPRITE / 2;
      this.y = start.y + start.size / 2 - SPRITE / 2 - 20;
      this.greetUntil = 0;
      this.started = true;
      this.bubble = -2;
      this.near = start;
      setTimeout(() => this.openOrbit(start));
    }
    this.z = this.targetZoom();
    this.camX = this.targetCamX();
    this.camY = this.targetCamY();
    this.zone.runOutsideAngular(() => {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    });
    if (new URLSearchParams(location.search).has('about')) {
      this.bubble = -2;
      this.timers.push(setTimeout(() => this.openAbout(), 300));
    }
    if (this.bubble === -2) return;
    this.timers.push(setTimeout(() => (this.bubble = 0), 900));
    this.timers.push(setTimeout(() => (this.bubble = 1), 3200));
    this.timers.push(setTimeout(() => (this.bubble = 2), 6200));
    this.timers.push(setTimeout(() => (this.bubble = -1), 9500));
  }

  ngOnDestroy(): void {
    if (!this.isBrowser) return;
    cancelAnimationFrame(this.raf);
    this.timers.forEach(clearTimeout);
    if (this.sfx) Object.values(this.sfx).forEach((a) => a.pause());
  }

  // ---------------------------------------------------------------- input

  @HostListener('window:keydown', ['$event'])
  onKeyDown(e: KeyboardEvent): void {
    if (this.classic) return;
    const k = e.key.toLowerCase();

    if (k === 'escape') {
      if (this.panel) this.closePanel();
      else if (this.about) this.closeAbout();
      else this.closeOrbit();
      return;
    }
    if (this.panel) return; // let the panel scroll natively
    if (k === 'f' && !e.repeat) { this.toggleAbout(); return; }
    if (this.about && k === 'enter') { e.preventDefault(); this.closeAbout(); return; }

    if (this.orbit) {
      // Moons deployed: arrows browse, Enter closes, digits jump
      if ([...LEFT, ...UP].includes(k)) { e.preventDefault(); this.selectMoon(this.sel - 1); }
      else if ([...RIGHT, ...DOWN].includes(k)) { e.preventDefault(); this.selectMoon(this.sel + 1); }
      else if (k === 'enter') { e.preventDefault(); this.closeOrbit(); }
      else if (/^[1-9]$/.test(k)) this.selectMoon(+k - 1);
      return;
    }
    if (k === 'enter') {
      if (this.near) { e.preventDefault(); this.openOrbit(this.near); }
      return;
    }
    if ([...UP, ...DOWN, ...LEFT, ...RIGHT].includes(k)) {
      e.preventDefault();
      (document.activeElement as HTMLElement | null)?.blur?.();
      if (this.about) this.closeAbout(); // start moving = put the hologram away
      this.keys.add(k);
      this.autopilot = null;
      this.greetUntil = 0;
      if (!this.started) this.started = true;
    }
  }

  /** On-screen buttons feed the same key set as the keyboard. */
  press(key: string, down: boolean, e?: PointerEvent): void {
    if (down) {
      e?.preventDefault();
      (e?.target as HTMLElement | undefined)?.setPointerCapture?.(e!.pointerId);
      if (this.about) this.closeAbout();
      this.keys.add(key);
      this.autopilot = null;
      this.greetUntil = 0;
      this.started = true;
    } else {
      this.keys.delete(key);
    }
  }

  private swipeX = 0;
  swipeStart(e: TouchEvent): void { this.swipeX = e.touches[0].clientX; }
  swipeEnd(e: TouchEvent): void {
    const dx = e.changedTouches[0].clientX - this.swipeX;
    if (Math.abs(dx) > 50) this.selectMoon(this.sel + (dx < 0 ? 1 : -1));
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.key.toLowerCase());
  }

  @HostListener('window:blur')
  onBlur(): void {
    this.keys.clear();
  }

  // --------------------------------------------------------------- actions

  openPanel(id: SectionId): void {
    this.keys.clear();
    this.panel = id;
    this.bubble = -1;
    this.play('discover');
  }

  closePanel(): void {
    this.panel = null;
  }

  /** About me: the astronaut raises a hand and a hologram card springs out of it. */
  openAbout(): void {
    if (this.classic) { this.travel('about'); return; }
    this.orbit = null;
    this.panel = null;
    this.autopilot = null;
    this.keys.clear();
    this.greetUntil = 0;
    this.bubble = -1;
    this.started = true;
    this.aboutSide = this.facing === -1 ? 'r' : 'l';
    this.about = true;
    this.play('discover');
  }

  closeAbout(): void {
    if (!this.about) return;
    this.about = false;
    this.infoOutUntil = performance.now() + 260;
  }

  toggleAbout(): void {
    if (this.about) this.closeAbout();
    else this.openAbout();
  }

  openOrbit(p: Planet): void {
    this.about = false;
    this.keys.clear();
    this.vx = this.vy = 0;
    this.bubble = -1;
    if (this.orbit !== p) this.sel = 0;
    this.orbit = p;
    this.play('discover');
  }

  closeOrbit(): void {
    this.orbit = null;
  }

  selectMoon(i: number): void {
    if (!this.orbit) return;
    const n = this.moons[this.orbit.id].length;
    const next = ((i % n) + n) % n;
    if (next === this.sel) return;
    this.sel = next;
    this.play('change');
  }

  planetClick(p: Planet): void {
    if (this.orbit === p) this.closeOrbit();
    else if (this.near === p) this.openOrbit(p);
    else this.travel(p.id);
  }

  travel(id: SectionId): void {
    if (this.classic) {
      document.getElementById('sec-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (id === 'about') { this.openAbout(); return; }
    this.about = false;
    const planet = this.planets.find((p) => p.id === id)!;
    this.panel = null;
    if (this.orbit === planet) return;
    this.orbit = null;
    this.started = true;
    this.greetUntil = 0;
    this.autopilot = {
      planet,
      tx: planet.x + planet.size / 2 - SPRITE / 2,
      ty: planet.y + planet.size / 2 - SPRITE / 2 - 20,
    };
  }

  mapClick(e: MouseEvent): void {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const wx = (e.clientX - rect.left) / this.mapScale;
    const wy = (e.clientY - rect.top) / this.mapScale;
    let best = this.planets[0];
    let bestD = Infinity;
    for (const p of this.planets) {
      const d = Math.hypot(p.x + p.size / 2 - wx, p.y + p.size / 2 - wy);
      if (d < bestD) { bestD = d; best = p; }
    }
    this.travel(best.id);
  }

  setClassic(on: boolean): void {
    this.classic = on;
    this.panel = null;
    this.orbit = null;
    this.keys.clear();
    this.stopLoops();
    localStorage.setItem('pf-view', on ? 'classic' : 'game');
  }

  toggleSound(): void {
    this.soundOn = !this.soundOn;
    localStorage.setItem('pf-sound', this.soundOn ? 'on' : 'off');
    if (!this.soundOn) this.stopLoops();
  }

  copyEmail(): void {
    navigator.clipboard?.writeText(this.profile.email);
    this.copied = true;
    setTimeout(() => (this.copied = false), 1600);
  }

  // ------------------------------------------------------------ game loop

  private loop = (t: number): void => {
    const dt = Math.min((t - this.last) / 1000, 1 / 20);
    this.last = t;
    if (!this.classic) {
      this.step(dt, t);
      this.render(dt);
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  private held(list: string[]): boolean {
    for (const k of list) if (this.keys.has(k)) return true;
    return false;
  }

  private step(dt: number, now: number): void {
    const up = this.held(UP);
    const down = this.held(DOWN);
    const dir = (this.held(RIGHT) ? 1 : 0) - (this.held(LEFT) ? 1 : 0);
    let anim: Anim;
    let tilt = 0;

    if (this.autopilot) {
      const { tx, ty, planet } = this.autopilot;
      const ease = 1 - Math.exp(-dt * 5.5);
      const dx = tx - this.x;
      this.x += dx * ease;
      this.y += (ty - this.y) * ease;
      this.vx = this.vy = 0;
      if (Math.abs(dx) > 4) this.facing = dx > 0 ? -1 : 1;
      tilt = Math.abs(dx) > 40 ? 25 : 0;
      anim = 'flame';
      if (Math.hypot(tx - this.x, ty - this.y) < 6) {
        this.autopilot = null;
        this.zone.run(() => this.openOrbit(planet));
      }
    } else {
      this.vx += (dir * RUN_SPEED - this.vx) * Math.min(1, dt * ACCEL);
      if (dir) this.facing = dir > 0 ? -1 : 1;

      const hovering = !!this.near || this.about;
      if (up) this.vy += (-FLY_SPEED - this.vy) * Math.min(1, dt * ACCEL);
      else if (down) this.vy += (FLY_SPEED - this.vy) * Math.min(1, dt * ACCEL);
      else if (hovering) this.vy *= Math.max(0, 1 - dt * 7);
      else this.vy = Math.min(this.vy + GRAVITY * dt, MAX_FALL);

      this.x = Math.max(0, Math.min(MAX_X, this.x + this.vx * dt));
      this.y = Math.max(0, Math.min(FLOOR_Y, this.y + this.vy * dt));
      if (this.y >= FLOOR_Y && this.vy > 0) this.vy = 0;
      if (this.y <= 0 && this.vy < 0) this.vy = 0;
      const grounded = this.y >= FLOOR_Y;

      if (up) {
        this.flyTime += dt;
        anim = this.flyTime < 0.18 ? 'fly' : 'flame';
        tilt = dir ? 25 : 0;
      } else {
        this.flyTime = 0;
        if (now < this.greetUntil) anim = 'greet';
        else if (this.about) anim = 'info';
        else if (now < this.infoOutUntil) anim = 'infoOut';
        else if (!grounded && !hovering && this.vy > 120) anim = 'fall';
        else if (grounded && Math.abs(this.vx) > 60) anim = 'walk';
        else anim = 'idle';
      }
      this.setSounds(anim === 'walk', up, anim === 'fall');
    }

    // proximity: only touches Angular when the planet actually changes
    const cx = this.x + SPRITE / 2;
    const cy = this.y + SPRITE / 2 + 20;
    let near: Planet | null = null;
    for (const p of this.planets) {
      const r = p.size / 2;
      if (Math.hypot(p.x + r - cx, p.y + r - cy) < r * 0.8) { near = p; break; }
    }
    if (near !== this.near) this.zone.run(() => (this.near = near));

    this.applyAnim(anim, tilt, now);
  }

  private applyAnim(anim: Anim, tilt: number, now: number): void {
    const sprite = this.spriteRef.nativeElement;
    if (anim !== this.anim) {
      this.anim = anim;
      this.animStart = now;
    }
    const q = SEQS[anim];
    let f = Math.floor(((now - this.animStart) / 1000 / q.dur) * q.frames);
    f = q.loop ? f % q.frames : Math.min(q.frames - 1, f);
    if (q.reverse) f = q.frames - 1 - f;
    const idx = q.start + f;
    if (idx !== this.frameIdx) {
      this.frameIdx = idx;
      sprite.style.backgroundPosition =
        `${-(idx % ATLAS_COLS) * SPRITE}px ${-Math.floor(idx / ATLAS_COLS) * SPRITE}px`;
    }
    const tf = `scaleX(${this.facing}) rotate(${-tilt}deg)`;
    if (tf !== this.spriteTransform) {
      this.spriteTransform = tf;
      sprite.style.transform = tf;
    }
    const bob = (!!this.near && anim === 'idle') || (this.about && !!this.near);
    if (bob !== this.bobbing) {
      this.bobbing = bob;
      this.bobRef.nativeElement.classList.toggle('bobbing', bob);
    }
  }

  private viewW(): number { return this.viewportRef.nativeElement.clientWidth || window.innerWidth; }
  private viewH(): number { return this.viewportRef.nativeElement.clientHeight || window.innerHeight; }
  /** Card docks at the bottom on portrait phones/tablets, on the right otherwise (incl. landscape phones). */
  private narrow(): boolean {
    const vw = this.viewW(), vh = this.viewH();
    return vw < 900 && !(vh <= 520 && vw > vh);
  }

  private z = 1;        // current (smoothed) world zoom
  private zSet = 0;     // last value pushed to the --z CSS variable

  /** Zoom the world so it fits phones, tablets and desktops; zoom out further so an open orbit fits beside the card. */
  private targetZoom(): number {
    const vw = this.viewW(), vh = this.viewH();
    let z = Math.min(1, vh / 950, vw / (vw < vh ? 800 : 1300));
    if (this.orbit) {
      const span = this.orbit.size + 280; // ring + moons + labels, in world px
      z = this.narrow()
        ? Math.min(z, (vh * 0.54 - 120) / span, (vw - 20) / span)
        : Math.min(z, (vh - 120) / span, (vw * 0.62) / span);
    }
    return Math.max(0.3, z);
  }

  private zoom(): number { return this.z; }

  /** Screen point (px) the focus should sit at, and the world point to focus on. */
  private focus(): { fx: number; fy: number; ox: number; oy: number } {
    const vw = this.viewW(), vh = this.viewH();
    if (this.orbit) {
      const cx = this.orbit.x + this.orbit.size / 2, cy = this.orbit.y + this.orbit.size / 2;
      return this.narrow()
        ? { fx: cx, fy: cy, ox: vw / 2, oy: (110 + vh * 0.54) / 2 }   // card docked at the bottom
        : { fx: cx, fy: cy, ox: vw * 0.33, oy: vh / 2 + 42 };          // card docked on the right
    }
    return { fx: this.x + SPRITE / 2, fy: this.y + SPRITE / 2, ox: vw / 2, oy: vh / 2 };
  }

  /** Hand position on screen for a given camera, and the card's size (screen px). */
  private holoBox(camX: number, camY: number) {
    const card = this.holoCardRef.nativeElement, z = this.z;
    const handX = this.x + (this.aboutSide === 'r' ? HAND_X_RIGHT : SPRITE - HAND_X_RIGHT);
    const hx = (handX - camX) * z, hy = (this.y + HAND_Y - camY) * z;
    const left = this.aboutSide === 'r' ? hx - HOLO_INSET : hx + HOLO_INSET - card.offsetWidth;
    return { left, right: left + card.offsetWidth, top: hy - HOLO_GAP - card.offsetHeight, hy };
  }

  private targetCamX(): number {
    let cam = this.followCamX();
    if (this.about) {
      const vw = this.viewW(), b = this.holoBox(cam, 0);
      if (b.right > vw - 12) cam += (b.right - (vw - 12)) / this.z;
      else if (b.left < 12) cam -= (12 - b.left) / this.z;
    }
    return cam;
  }

  private targetCamY(): number {
    let cam = this.followCamY();
    if (this.about) {
      const top = this.narrow() ? 112 : 84, b = this.holoBox(0, cam);
      if (b.top < top) cam -= (top - b.top) / this.z;
    }
    return cam;
  }

  private followCamX(): number {
    const z = this.zoom(), vw = this.viewW() / z;
    const { fx, ox } = this.focus();
    if (this.orbit) return fx - ox / z; // open planet must sit beside the card, even past the world edge
    if (vw >= WORLD_W) return (WORLD_W - vw) / 2;
    return Math.max(0, Math.min(WORLD_W - vw, fx - ox / z));
  }

  private followCamY(): number {
    const z = this.zoom(), vh = this.viewH() / z;
    const { fy, oy } = this.focus();
    if (this.orbit && this.narrow()) return fy - oy / z;
    if (vh >= WORLD_H) return (WORLD_H - vh) / 2;
    // when moons are out, allow drifting above the world so the top moon clears the HUD
    return Math.max(this.orbit ? -120 / z : 0, Math.min(WORLD_H - vh, fy - oy / z));
  }

  private render(dt: number): void {
    const f = 1 - Math.exp(-dt * CAMERA_FOLLOW);
    this.z += (this.targetZoom() - this.z) * f;
    if (Math.abs(this.z - this.zSet) > 0.002) {
      this.zSet = this.z;
      this.worldRef.nativeElement.style.setProperty('--z', this.z.toFixed(3));
    }
    this.camX += (this.targetCamX() - this.camX) * f;
    this.camY += (this.targetCamY() - this.camY) * f;

    const z = this.zoom();
    this.worldRef.nativeElement.style.transform =
      `translate3d(${-Math.round(this.camX * z)}px, ${-Math.round(this.camY * z)}px, 0) scale(${z})`;
    this.playerRef.nativeElement.style.transform =
      `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;

    const s = this.mapScale;
    this.mapDotRef.nativeElement.style.transform =
      `translate3d(${((this.x + SPRITE / 2) * s).toFixed(1)}px, ${((this.y + SPRITE / 2) * s).toFixed(1)}px, 0)`;
    const mv = this.mapViewRef.nativeElement.style;
    mv.transform = `translate3d(${(this.camX * s).toFixed(1)}px, ${(this.camY * s).toFixed(1)}px, 0)`;
    mv.width = `${Math.min(MAP_W, (this.viewW() / z) * s)}px`;
    mv.height = `${Math.min(this.mapH, (this.viewH() / z) * s)}px`;
  }

  // ---------------------------------------------------------------- assets

  private preload(): void {
    const atlas = new Image();
    atlas.src = ATLAS;
    atlas.decode?.().catch(() => {});
    this.atlasImg = atlas; // keep a reference so the decoded image stays cached
    const mk = (src: string, rate: number, vol: number, loop: boolean) => {
      const a = new Audio('assets/' + src);
      a.preload = 'auto';
      a.loop = loop;
      a.volume = vol;
      a.playbackRate = rate;
      (a as any).preservesPitch = false;
      return a;
    };
    this.sfx = {
      walk: mk('WalkingAudio.mp3', 1.8, 0.5, true),
      fly: mk('FlyingAudio.mp3', 1.8, 0.35, true),
      land: mk('LandingAudio.mp3', 1.8, 0.3, true),
      discover: mk('Discover.mp3', 1.8, 0.4, false),
      change: mk('Change.mp3', 1, 0.25, false),
    };
  }

  private setLoop(a: HTMLAudioElement, on: boolean): void {
    if (on && this.soundOn) {
      if (a.paused) { a.playbackRate = 1.8; a.play().catch(() => {}); }
    } else if (!a.paused) {
      a.pause();
      a.currentTime = 0;
    }
  }

  private setSounds(walk: boolean, fly: boolean, land: boolean): void {
    if (!this.sfx) return;
    this.setLoop(this.sfx.walk, walk);
    this.setLoop(this.sfx.fly, fly);
    this.setLoop(this.sfx.land, land);
  }

  private stopLoops(): void {
    this.setSounds(false, false, false);
  }

  private play(name: 'discover' | 'change'): void {
    if (!this.sfx || !this.soundOn) return;
    const a = this.sfx[name];
    a.currentTime = 0;
    a.playbackRate = name === 'change' ? 1 : 1.8;
    a.play().catch(() => {});
  }
}
