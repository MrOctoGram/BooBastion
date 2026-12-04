import { HAUNTS, visitorById } from '../game/content';
import { RULES, type Game, type GameEvent } from '../game/simulation';
import { SCARE_TYPES, type HauntDef, type Reaction, type VisitDef } from '../game/types';
import type { I18n, MessageKey } from '../i18n';
import { iconSvg, SCARE_COLORS } from './icons';
import { crackCount, mirrorSvg } from './mirror';
import { FeedbackUi } from './feedbackUi';
import { deviceLabel } from './report';
import type { SoundId } from '../audio/synth';

/**
 * Bedienoberfläche als HTML über dem Spielbild.
 * Wird bei jedem Bild mit `update()` aufgefrischt, reagiert auf Klicks, Tippen und
 * Tasten und meldet Wünsche an das Spiel. Regeln: docs/ux/leitfaden.md
 */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function reactionLabel(r: Reaction): MessageKey {
  return r === 'lure'
    ? 'reaction.lure'
    : r === 2
      ? 'reaction.fear'
      : r === 0.5
        ? 'reaction.tough'
        : 'reaction.normal';
}

function reactionMark(r: Reaction): string {
  return r === 'lure' ? iconSvg('heart', '#ff7aa8', 14) : r === 2 ? '×2' : r === 0.5 ? '×½' : '×1';
}

export interface GameUiCallbacks {
  onRestart(): void;
  /** Liefert den Text des Testberichts der gerade beendeten Runde */
  getReportText(): string;
  onSpeedChange(speed: number): void;
  onPauseChange(paused: boolean): void;
  onSelectSlot(slot: number | null, range: number): void;
  /** Bedien-Klang abspielen */
  sound(id: SoundId): void;
}

/** Wie lange der Bestätigungs-Zustand bei gefährlichen Aktionen hält */
const CONFIRM_MS = 3000;

export class GameUi {
  private selectedSlot: number | null = null;
  /** Touch: erst antippen (Vorschau), dann nochmal tippen (aufstellen) */
  private armedHaunt: string | null = null;
  private speed = 1;
  private paused = false;
  private lastRender = '';
  private lastPointer: string = 'mouse';
  private restartArmedUntil = 0;
  private floatLayer = $('floats');
  /** angezeigte Schauder zählen sichtbar hoch bzw. runter */
  private shownShivers = -1;
  private shownHealth = -1;
  private lastShivers = 0;
  private lastMirror = '';
  private lastNext = '';
  private hintAllowed = true;
  private readonly feedback: FeedbackUi;

  constructor(
    private game: Game,
    private readonly i18n: I18n,
    private readonly cb: GameUiCallbacks,
  ) {
    document.addEventListener(
      'pointerdown',
      (e) => (this.lastPointer = e.pointerType || 'mouse'),
      true,
    );
    $('btn-wave').addEventListener('click', () => this.primaryAction());
    $('btn-speed').addEventListener('click', () => this.toggleSpeed());
    $('btn-visitors').addEventListener('click', () => this.showBriefing(false));
    $('btn-pause').addEventListener('click', () => this.setPaused(true));
    $('pause-resume').addEventListener('click', () => this.setPaused(false));
    $('pause-restart').addEventListener('click', () => this.restartFromPause());
    $('briefing-close').addEventListener('click', () => this.closeBriefing());
    $('sheet-close').addEventListener('click', () => this.closeSheet());
    $('end-again').addEventListener('click', () => this.cb.onRestart());
    this.feedback = new FeedbackUi(i18n, {
      sound: (id) => cb.sound(id),
      onOpenChange: () => this.syncPause(),
    });
    $('btn-feedback').addEventListener('click', () => this.openFeedback('live'));
    $('end-feedback').addEventListener('click', () => this.openFeedback('end'));
    document.addEventListener('keydown', (e) => this.onKey(e));
    // Jeder Knopf klickt hörbar (Karten haben eigene Klänge)
    document.addEventListener('click', (e) => {
      const el = e.target instanceof Element ? e.target.closest('.btn') : null;
      if (el && !el.matches(':disabled')) this.cb.sound('ui.tap');
    });
    // Wer die App verlässt (Anruf, anderer Tab), findet das Spiel pausiert wieder
    document.addEventListener('visibilitychange', () => {
      // (Feedback hält das Spiel ohnehin an, z. B. beim Wechsel zu WhatsApp)
      if (document.hidden && this.game.phase === 'wave' && !this.feedback.isOpen)
        this.setPaused(true);
    });
    $('icon-visitors').innerHTML = iconSvg('book', 'currentColor', 20);
    $('stat-house').addEventListener('click', () => this.cb.sound('ui.tap'));
    $('btn-pause').innerHTML = iconSvg('pause', 'currentColor', 22);
    $('btn-feedback').innerHTML = iconSvg('chat', 'currentColor', 22);
    i18n.onChange(() => {
      this.lastRender = '';
      this.lastMirror = '';
      this.lastNext = '';
      if (!$('briefing').hidden) this.renderBriefing();
      if (this.selectedSlot !== null) this.openSlot(this.selectedSlot);
      this.renderPause();
    });
  }

  setGame(game: Game): void {
    this.game = game;
    this.speed = 1;
    this.cb.onSpeedChange(1);
    this.closeSheet();
    this.setPaused(false);
    $('end').hidden = true;
    this.feedback.close();
    this.feedback.resetEnd();
    this.lastRender = '';
    this.shownShivers = -1;
    this.shownHealth = -1;
    this.lastMirror = '';
    this.lastNext = '';
    this.floatLayer.replaceChildren();
  }

  /** CSS-Animation neu starten, auch wenn sie gerade läuft */
  private replay(el: HTMLElement, cls: string): void {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  private banner(text: string, big = false): void {
    const el = $('banner');
    el.textContent = text;
    el.classList.toggle('big', big);
    this.replay(el, 'show');
  }

  // ---------- Hauptaktionen ----------

  private primaryAction(): void {
    if (this.game.phase !== 'build') return;
    this.closeSheet();
    this.game.startWave();
    this.lastRender = '';
  }

  private toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    this.cb.onSpeedChange(this.speed);
    this.lastRender = '';
  }

  setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    if (paused && (this.game.phase === 'won' || this.game.phase === 'lost')) return;
    this.paused = paused;
    this.restartArmedUntil = 0;
    this.renderPause();
    $('pause').hidden = !paused;
    this.cb.sound(paused ? 'ui.open' : 'ui.close');
    if (paused) $('pause-resume').focus({ preventScroll: true });
    this.syncPause();
  }

  /** Spiel steht still, solange Pause, Gästebuch oder Feedback offen ist */
  private syncPause(): void {
    this.cb.onPauseChange(this.paused || !$('briefing').hidden || this.feedback.isOpen);
  }

  // ---------- Feedback ----------

  private openFeedback(mode: 'live' | 'end'): void {
    this.closeSheet();
    if (this.paused) this.setPaused(false);
    this.feedback.open(mode, mode === 'end' ? this.cb.getReportText() : this.liveContext());
  }

  /** Wo im Spiel das Feedback entstand: Version, Nacht, Uhrzeit, Gerät */
  private liveContext(): string {
    const g = this.game;
    const t = this.i18n.t.bind(this.i18n);
    return t('feedback.liveContext', {
      version: __APP_VERSION__,
      mission: g.mission.id,
      time: g.clock(g.wave),
      wave: Math.min(g.wave + 1, g.waveCount),
      total: g.waveCount,
      phase: t(g.phase === 'wave' ? 'feedback.phaseWave' : 'feedback.phaseBuild'),
      health: g.houseHealth,
      max: g.mission.houseHealth,
      device: deviceLabel(),
    });
  }

  private renderPause(): void {
    const t = this.i18n.t.bind(this.i18n);
    $('pause-resume').textContent = t('pause.resume');
    const confirming = performance.now() < this.restartArmedUntil;
    const restart = $('pause-restart');
    restart.textContent = t(confirming ? 'pause.restartConfirm' : 'pause.restart');
    restart.classList.toggle('btn-danger', confirming);
  }

  /** Gefährliche Aktion: erster Tipp fragt nach, zweiter Tipp innerhalb von 3 s führt aus. */
  private restartFromPause(): void {
    if (performance.now() < this.restartArmedUntil) {
      this.cb.onRestart();
      return;
    }
    this.restartArmedUntil = performance.now() + CONFIRM_MS;
    this.renderPause();
    window.setTimeout(() => this.renderPause(), CONFIRM_MS + 50);
  }

  private onKey(e: KeyboardEvent): void {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = e.target instanceof HTMLButtonElement;
    const key = e.key.toLowerCase();
    if (this.feedback.isOpen) {
      // Beim Schreiben keine Spielkürzel; Escape schließt nur das Formular
      if (key === 'escape') {
        this.feedback.close();
        e.preventDefault();
      }
      return;
    }
    if (key === 'escape') {
      if (!$('sheet').hidden) this.closeSheet();
      else if (!$('briefing').hidden) this.closeBriefing();
      else if (this.paused) this.setPaused(false);
      else this.setPaused(true);
      e.preventDefault();
      return;
    }
    if (key === 'p') {
      this.setPaused(!this.paused);
      return;
    }
    // Weitere Kürzel nur, wenn kein Dialog offen ist
    if (this.paused || !$('briefing').hidden || !$('end').hidden) return;
    if (key === ' ' && !onButton) {
      e.preventDefault();
      if (this.game.phase === 'build') this.primaryAction();
      else if (this.game.phase === 'wave') this.toggleSpeed();
    } else if (key === 'f' && this.game.phase === 'wave') {
      this.toggleSpeed();
    } else if (key === 'b') {
      this.showBriefing(false);
    } else if (/^[1-9]$/.test(key) && this.selectedSlot !== null) {
      const card = document.querySelectorAll<HTMLButtonElement>('#sheet .card')[Number(key) - 1];
      if (card) this.activateCard(card.dataset.haunt!, false);
    }
  }

  /** true, solange ein Dialog offen ist (Pause, Besucherliste, Ende) */
  get modalOpen(): boolean {
    return this.paused || !$('briefing').hidden || !$('end').hidden || this.feedback.isOpen;
  }

  get sheetOpen(): boolean {
    return !$('sheet').hidden;
  }

  /** Neustart von außen (z. B. Einführung zurücksetzen) */
  onRestartRequested(): void {
    this.cb.onRestart();
  }

  /** Fußzeilen-Hinweis ausblenden, solange die Einführung führt */
  setHintAllowed(allowed: boolean): void {
    this.hintAllowed = allowed;
    this.lastRender = '';
  }

  /** Besucher-Knopf markieren: Es gibt Neues in der Liste */
  markVisitorNews(): void {
    $('btn-visitors').classList.add('has-news');
  }

  showMissionBanner(): void {
    this.banner(this.i18n.t('mission.title'));
  }

  // ---------- Besucherliste ----------

  showBriefing(intro: boolean): void {
    $('btn-visitors').classList.remove('has-news');
    this.renderBriefing();
    $('briefing-close').textContent = this.i18n.t(intro ? 'mission.go' : 'build.close');
    $('briefing').hidden = false;
    this.cb.sound('ui.open');
    $('briefing-close').focus({ preventScroll: true });
    this.cb.onPauseChange(true);
  }

  private closeBriefing(): void {
    $('briefing').hidden = true;
    this.cb.sound('ui.close');
    this.syncPause();
  }

  private sprite(visitor: string): string {
    return `${import.meta.env.BASE_URL}assets/figuren/${visitorById(visitor).sprite}.webp`;
  }

  /** Eine Besuchsgruppe als Zeile: kleine Figuren, Anlass und wer mitkommt. */
  visitLine(visit: VisitDef, time: string | null, withNote: boolean): string {
    const t = this.i18n.t.bind(this.i18n);
    const faces = visit.members
      .flatMap((m) => Array.from({ length: Math.min(m.count, 3) }, () => m.visitor))
      .slice(0, 5)
      .map((v) => `<img src="${this.sprite(v)}" alt="">`)
      .join('');
    const total = visit.members.reduce((n, m) => n + m.count, 0);
    const shown = Math.min(
      5,
      visit.members.reduce((n, m) => n + Math.min(m.count, 3), 0),
    );
    const more = total > shown ? `<span class="more">+${total - shown}</span>` : '';
    const who = visit.members
      .map((m) => `${m.count > 1 ? `${m.count}× ` : ''}${t(`visitor.${m.visitor}` as MessageKey)}`)
      .join(', ');
    const note = withNote
      ? `<small>${t(`occasion.${visit.occasion}.note` as MessageKey)}</small>`
      : '';
    return `<div class="visit-line">${time !== null ? `<span class="visit-time">${time}</span>` : ''}<span class="visit-faces">${faces}${more}</span><span class="visit-text"><strong>${t(`occasion.${visit.occasion}` as MessageKey)}</strong><small>${who}</small>${note}</span></div>`;
  }

  private renderBriefing(): void {
    const t = this.i18n.t.bind(this.i18n);
    const g = this.game;
    const head = SCARE_TYPES.map(
      (s) =>
        `<th title="${t(`scare.${s}` as MessageKey)}">${iconSvg(s, SCARE_COLORS[s], 20)}<span class="sr">${t(`scare.${s}` as MessageKey)}</span></th>`,
    ).join('');
    const rows = g
      .visitorTypesInMission()
      .map((id) => {
        const v = visitorById(id);
        const cells = SCARE_TYPES.map((s) => {
          const r = v.reactions[s];
          const cls = r === 'lure' ? 'lure' : r === 2 ? 'fear' : r === 0.5 ? 'tough' : 'normal';
          return `<td class="${cls}" title="${t(reactionLabel(r))}">${reactionMark(r)}<span class="sr">${t(reactionLabel(r))}</span></td>`;
        }).join('');
        return `<tr><th scope="row"><img src="${this.sprite(id)}" alt="" loading="lazy"><span><strong>${t(`visitor.${id}` as MessageKey)}</strong><small>${t(`visitor.${id}.note` as MessageKey)}</small></span></th>${cells}</tr>`;
      })
      .join('');
    // Gästebuch: die kommenden Stunden der Nacht, vergangene gedimmt
    const hours = g.mission.waves
      .map((hour, i) => {
        const state = i < g.wave ? 'past' : i === g.wave ? 'now' : '';
        const lines = hour.visits
          .map((v, k) => this.visitLine(v, k === 0 ? hour.time : '', i === g.wave))
          .join('');
        return `<li class="${state}">${lines}</li>`;
      })
      .join('');
    const legend = (['fear', 'tough', 'lure'] as const)
      .map(
        (k) =>
          `<span class="${k}">${reactionMark(k === 'fear' ? 2 : k === 'tough' ? 0.5 : 'lure')} ${t(`reaction.${k}`)}</span>`,
      )
      .join('');
    $('briefing-body').innerHTML = `
      <h2 id="briefing-title">${t('mission.title')}</h2>
      <p>${t('mission.intro')}</p>
      <div class="guestbook">
        <section><h3>${t('mission.schedule')}</h3><ol class="schedule">${hours}<li class="dawn"><span class="visit-time">${g.mission.dawn}</span> ${t('hud.dawn', { time: '' }).trim()}</li></ol></section>
        <section><h3>${t('mission.fears')}</h3>
          <table class="fears"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>
          <p class="legend">${legend}</p>
        </section>
      </div>`;
    $('briefing-body').querySelector('.schedule .now')?.scrollIntoView({ block: 'nearest' });
  }

  // ---------- Bauen ----------

  handleTapOnSlot(slot: number | null): void {
    if (this.game.phase === 'won' || this.game.phase === 'lost' || this.paused) return;
    if (slot === null) {
      this.closeSheet();
      return;
    }
    this.openSlot(slot);
  }

  /** Tür antippen: öffnen oder schließen. Ob es geht, entscheidet das Spiel (Weg muss offen bleiben). */
  handleTapOnDoor(door: number): void {
    if (this.game.phase === 'won' || this.game.phase === 'lost' || this.paused) return;
    this.closeSheet();
    this.game.toggleDoor(door);
  }

  private fmt(n: number): string {
    return new Intl.NumberFormat(this.i18n.locale).format(n);
  }

  /** Werte eines Spukwesens auf diesem Platz: Schrecken schon mit Raum-Faktor */
  private hauntDetail(h: HauntDef, slot: number | null): string {
    const t = this.i18n.t.bind(this.i18n);
    const power = slot === null ? 1 : this.game.fits(slot, h.id) ? RULES.roomFit : RULES.roomMisfit;
    return `${t('build.detail', {
      damage: this.fmt(Math.round(h.damage * power)),
      seconds: this.fmt(h.cooldown),
      range: this.fmt(h.range),
    })} · ${t(h.area ? 'build.area' : 'build.single')}`;
  }

  private openSlot(slot: number): void {
    const t = this.i18n.t.bind(this.i18n);
    this.selectedSlot = slot;
    this.armedHaunt = null;
    const existing = this.game.haunts[slot];
    const body = $('sheet-body');
    $('sheet-detail').textContent = '';
    if (existing) {
      const d = existing.def;
      $('sheet-title').textContent = t(`haunt.${d.id}` as MessageKey);
      body.innerHTML = `
        <div class="haunt-info">
          <span class="type" style="--c:${SCARE_COLORS[d.type]}">${iconSvg(d.type, SCARE_COLORS[d.type], 22)} ${t(`scare.${d.type}` as MessageKey)}</span>
          <span>${this.hauntDetail(d, slot)}</span>
          ${this.fitLabel(d.id, slot)}
          <button type="button" id="btn-sell" class="btn btn-danger">${t('build.sell', { value: this.game.sellValue(slot) })}</button>
        </div>`;
      $('btn-sell').addEventListener('click', () => {
        this.game.sell(slot);
        this.openSlot(slot);
      });
      this.cb.onSelectSlot(slot, d.range);
    } else {
      const room = this.game.roomOf(slot);
      $('sheet-title').textContent = room
        ? t('build.titleIn', { room: t(`room.${room.kind}` as MessageKey) })
        : t('build.title');
      // Was zum Raum passt, steht vorne
      const order = [...HAUNTS].sort(
        (a, b) => Number(this.game.fits(slot, b.id)) - Number(this.game.fits(slot, a.id)),
      );
      body.innerHTML = `<div class="cards">${order
        .map(
          (h, i) => `
        <button type="button" class="card ${this.game.fits(slot, h.id) ? 'fits' : 'misfit'}" data-haunt="${h.id}" aria-pressed="false" style="--c:${SCARE_COLORS[h.type]}">
          <kbd class="key">${i + 1}</kbd>
          <span class="card-icon">${iconSvg(h.type, SCARE_COLORS[h.type], 26)}</span>
          <span class="card-name">${t(`haunt.${h.id}` as MessageKey)}</span>
          <span class="card-meta">${t(`scare.${h.type}` as MessageKey)} · ${t(h.area ? 'build.area' : 'build.single')}</span>
          ${this.fitLabel(h.id, slot)}
          <span class="card-cost">${iconSvg('shiver', '#e8e2d6', 14)} ${h.cost} <span class="card-missing"></span></span>
        </button>`,
        )
        .join('')}</div>`;
      body.querySelectorAll<HTMLButtonElement>('.card').forEach((btn) => {
        const id = btn.dataset.haunt!;
        btn.addEventListener('click', () => this.activateCard(id, this.lastPointer !== 'mouse'));
        btn.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'mouse') this.previewHaunt(id);
        });
        btn.addEventListener('focus', () => this.previewHaunt(id));
      });
      this.cb.onSelectSlot(slot, 0);
    }
    if ($('sheet').hidden) this.cb.sound('ui.open');
    $('sheet').hidden = false;
    this.refreshAffordable();
  }

  /** Kleines Schild: passt das Spukwesen in diesen Raum? */
  private fitLabel(hauntId: string, slot: number): string {
    const t = this.i18n.t.bind(this.i18n);
    const fits = this.game.fits(slot, hauntId);
    const pct = Math.round(Math.abs((fits ? RULES.roomFit : RULES.roomMisfit) - 1) * 100);
    return fits
      ? `<span class="card-fit fits">${iconSvg('house', 'currentColor', 13)} ${t('build.fits', { pct })}</span>`
      : `<span class="card-fit misfit">${t('build.misfit', { pct })}</span>`;
  }

  private previewHaunt(id: string): void {
    if (this.selectedSlot === null) return;
    const h = HAUNTS.find((x) => x.id === id)!;
    this.cb.onSelectSlot(this.selectedSlot, h.range);
    if (!this.armedHaunt) $('sheet-detail').textContent = this.hauntDetail(h, this.selectedSlot);
  }

  /**
   * Karte gewählt. Touch: erster Tipp zeigt Reichweite und Werte, zweiter Tipp stellt auf.
   * Maus und Tastatur: sofort aufstellen (die Vorschau kam schon beim Darüberfahren).
   */
  private activateCard(id: string, twoStep: boolean): void {
    const slot = this.selectedSlot;
    if (slot === null) return;
    const h = HAUNTS.find((x) => x.id === id)!;
    const missing = h.cost - Math.floor(this.game.shivers);
    if (missing > 0) {
      this.cb.sound('ui.deny');
      $('sheet-detail').textContent = this.i18n.t('build.tooExpensive', { count: missing });
      this.cb.onSelectSlot(slot, h.range);
      return;
    }
    if (twoStep && this.armedHaunt !== id) {
      this.armedHaunt = id;
      this.cb.sound('ui.tap');
      document
        .querySelectorAll<HTMLButtonElement>('#sheet .card')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.haunt === id)));
      this.cb.onSelectSlot(slot, h.range);
      $('sheet-detail').textContent =
        `${this.hauntDetail(h, slot)} · ${this.i18n.t('build.confirm')}`;
      return;
    }
    if (this.game.build(slot, id)) this.closeSheet();
  }

  private refreshAffordable(): void {
    document.querySelectorAll<HTMLButtonElement>('#sheet .card').forEach((btn) => {
      const h = HAUNTS.find((x) => x.id === btn.dataset.haunt)!;
      const missing = h.cost - Math.floor(this.game.shivers);
      // aria-disabled statt disabled: Antippen erklärt dann, warum es nicht geht
      btn.setAttribute('aria-disabled', String(missing > 0));
      const label = btn.querySelector('.card-missing');
      if (label)
        label.textContent = missing > 0 ? this.i18n.t('build.missing', { count: missing }) : '';
    });
  }

  private closeSheet(): void {
    this.selectedSlot = null;
    this.armedHaunt = null;
    $('sheet').hidden = true;
    this.cb.onSelectSlot(null, 0);
  }

  // ---------- Schwebende Zahlen und Meldungen ----------

  handleEvents(
    events: GameEvent[],
    project: (visitorId: number) => { x: number; y: number } | null,
  ): void {
    const t = this.i18n.t.bind(this.i18n);
    for (const e of events) {
      if (e.kind === 'scare' || e.kind === 'lure') {
        const pos = project(e.visitor);
        if (!pos) continue;
        const el = document.createElement('div');
        el.className = 'float';
        if (e.kind === 'lure') {
          el.classList.add('lure');
          el.innerHTML = iconSvg('heart', '#ff7aa8', 26);
        } else {
          const cls = e.reaction === 2 ? 'big' : e.reaction === 0.5 ? 'small' : 'mid';
          el.classList.add(cls);
          el.style.color = e.reaction === 0.5 ? '#9a938a' : SCARE_COLORS[e.type];
          el.textContent = String(Math.max(1, Math.round(e.amount)));
          if (e.chain >= 2) {
            const c = document.createElement('span');
            c.className = 'chain';
            c.textContent = t('toast.chain', { mult: this.fmt(chainMult(e.chain)) });
            el.appendChild(c);
          }
        }
        el.style.left = `${pos.x + (Math.random() - 0.5) * 24}px`;
        el.style.top = `${pos.y}px`;
        this.floatLayer.appendChild(el);
        el.addEventListener('animationend', () => el.remove());
        // Bei sehr vielen Zahlen die ältesten entfernen (Leistung auf dem Handy)
        if (this.floatLayer.childElementCount > 40) this.floatLayer.firstElementChild?.remove();
      } else if (e.kind === 'door') {
        const delta = Math.round(e.delta);
        const change =
          delta === 0
            ? t('toast.doorSame')
            : `(${delta > 0 ? '+' : '−'}${this.fmt(Math.abs(delta))})`;
        this.toast(
          t(e.open ? 'toast.doorOpened' : 'toast.doorClosed', {
            steps: this.fmt(Math.round(e.length)),
            change,
          }),
        );
      } else if (e.kind === 'doorDenied') {
        if (e.reason === 'lastWay') this.toast(t('toast.doorLastWay'));
        else if (e.reason === 'night') this.toast(t('toast.doorNight'));
      } else if (e.kind === 'waveEnd') {
        this.toast(t('toast.waveDone', { bonus: e.bonus }));
      } else if (e.kind === 'waveStart') {
        if (e.wave === this.game.waveCount - 1) this.toast(t('banner.lastWave'));
      } else if (e.kind === 'knock') {
        this.banner(
          t('banner.wave', {
            time: this.game.clock(this.game.wave),
            occasion: t(`occasion.${e.occasion}` as MessageKey),
          }),
        );
      } else if (e.kind === 'flee' && e.panic) {
        const pos = project(e.visitor);
        if (pos) this.floatText(t('banner.panic'), pos, 'panic');
      } else if (e.kind === 'flee' && e.chain >= 3) {
        this.banner(t('banner.bigScare'), true);
      } else if (e.kind === 'heart') {
        this.replay($('vignette'), 'flash');
      } else if (e.kind === 'won' || e.kind === 'lost') {
        this.showEnd();
      }
    }
  }

  private floatText(text: string, pos: { x: number; y: number }, cls: string): void {
    const el = document.createElement('div');
    el.className = `float ${cls}`;
    el.textContent = text;
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y - 18}px`;
    this.floatLayer.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }

  private toast(text: string): void {
    const el = $('toast');
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  private showEnd(): void {
    const t = this.i18n.t.bind(this.i18n);
    const won = this.game.phase === 'won';
    const stars = this.game.stars();
    $('end-title').textContent = t(won ? 'end.won' : 'end.lost');
    $('end-stars').innerHTML = won
      ? [0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('')
      : '';
    // Risse = Treffer, die der Spiegel abbekommen hat
    const cracks = this.game.mission.houseHealth - this.game.houseHealth;
    const note = won ? (cracks === 0 ? t('end.flawless') : t('end.stats', { cracks })) : '';
    $('end-stats').innerHTML =
      `<span class="end-mirror">${mirrorSvg(1 - this.game.heartStrength)}</span>${
        note ? `<span>${note}</span>` : ''
      }`;
    $('end-again').textContent = t('end.again');
    $('end-feedback').innerHTML =
      `${iconSvg('chat', 'currentColor', 20)} ${t('feedback.endButton')}`;
    this.closeSheet();
    $('pause').hidden = true;
    $('end').hidden = false;
    $('end-again').focus({ preventScroll: true });
  }

  /** Bisherige Bestleistung auf dem Endbildschirm */
  showBest(stars: number, wins: number): void {
    $('end-best').textContent =
      wins > 0
        ? this.i18n.t('end.best', { stars: '★'.repeat(stars) + '☆'.repeat(3 - stars), wins })
        : '';
  }

  // ---------- Werte oben und Knöpfe unten ----------

  update(): void {
    const g = this.game;
    const target = Math.floor(g.shivers);
    if (this.shownShivers < 0) this.shownShivers = this.lastShivers = target;
    if (target > this.lastShivers) this.replay($('stat-shivers'), 'bump');
    this.lastShivers = target;
    if (this.shownShivers !== target) {
      const diff = target - this.shownShivers;
      // in wenigen Bildern hinzählen, große Sprünge schneller
      this.shownShivers += Math.sign(diff) * Math.max(1, Math.round(Math.abs(diff) * 0.25));
      if (Math.sign(target - this.shownShivers) !== Math.sign(diff)) this.shownShivers = target;
    }
    if (this.shownHealth >= 0 && g.houseHealth < this.shownHealth) {
      this.replay($('stat-house'), 'hurt');
    }
    this.shownHealth = g.houseHealth;
    const key = [
      g.phase,
      g.wave,
      this.shownShivers,
      g.houseHealth,
      Math.floor(g.energy),
      this.speed,
      this.hintAllowed,
      this.i18n.locale,
    ].join('|');
    if (key === this.lastRender) return;
    this.lastRender = key;
    const t = this.i18n.t.bind(this.i18n);
    const mirrorKey = `${crackCount(1 - g.heartStrength)}|${g.heartStrength <= 0}`;
    if (mirrorKey !== this.lastMirror) {
      this.lastMirror = mirrorKey;
      $('mirror-art').innerHTML = mirrorSvg(1 - g.heartStrength);
    }
    $('stat-house').setAttribute(
      'aria-label',
      t('hud.mirrorState', { health: g.houseHealth, max: g.mission.houseHealth }),
    );
    $('stat-shivers').innerHTML =
      `${iconSvg('shiver', '#e8e2d6', 16)} <b>${this.shownShivers}</b><span class="sr">${t('hud.shivers')}</span>`;
    $('energy-fill').style.width = `${g.energy}%`;
    this.renderNight();
    const over = g.phase === 'won' || g.phase === 'lost';
    const wave = $('btn-wave');
    wave.hidden = g.phase !== 'build';
    wave.innerHTML = `${iconSvg('door', 'currentColor', 20)} ${t('hud.startWave')} <kbd class="key">␣</kbd>`;
    this.renderNextVisit();
    const speed = $('btn-speed');
    speed.hidden = g.phase !== 'wave';
    speed.innerHTML = `${iconSvg(this.speed === 1 ? 'play' : 'fast', 'currentColor', 18)} ×${this.speed} <kbd class="key">F</kbd>`;
    speed.setAttribute('aria-label', t('hud.speed', { speed: this.speed }));
    $('btn-pause').hidden = over;
    $('btn-feedback').hidden = over;
    $('hint').hidden = g.phase !== 'build' || !this.hintAllowed;
    if (this.selectedSlot !== null) this.refreshAffordable();
  }

  /** Uhrzeit, Mond auf der Bahn der Nacht, Morgengrauen */
  private renderNight(): void {
    const g = this.game;
    const t = this.i18n.t.bind(this.i18n);
    const n = g.waveCount;
    // Bahn: Stunden als Rauten, der Mond steht auf der aktuellen Stunde (oder am Morgen)
    const pos = (i: number) => `${((i + 0.5) / (n + 0.5)) * 100}%`;
    const ticks = $('night-ticks');
    if (ticks.childElementCount !== n) {
      ticks.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${pos(i)}"></i>`).join(
        '',
      );
    }
    ticks.querySelectorAll('i').forEach((el, i) => el.classList.toggle('done', i < g.wave));
    const over = g.phase === 'won';
    $('night-moon').style.left = over ? '100%' : pos(Math.min(g.wave, n - 1));
    $('night-time').textContent = g.clock(over ? n : g.wave);
    $('night-dawn').textContent = t('hud.dawn', { time: g.mission.dawn });
    $('stat-wave').setAttribute(
      'aria-label',
      t('hud.wave', {
        time: g.clock(g.wave),
        wave: Math.min(g.wave + 1, n),
        total: n,
      }),
    );
  }

  /** Ankündigung über der Tür: Wer klopft als Nächstes? */
  private renderNextVisit(): void {
    const g = this.game;
    const key = `${g.phase}|${g.wave}|${this.i18n.locale}`;
    if (key === this.lastNext) return;
    this.lastNext = key;
    const el = $('next-visit');
    if (g.phase !== 'build') {
      el.innerHTML = '';
      return;
    }
    const t = this.i18n.t.bind(this.i18n);
    el.innerHTML = `<span class="nv-head">${t('hud.nextVisit', { time: g.clock(g.wave) })}</span>${g
      .visitsOf(g.wave)
      .map((v) => this.visitLine(v, null, false))
      .join('')}`;
  }
}

function chainMult(chain: number): number {
  return [1, 1, 1.5, 2, 3][chain] ?? 1;
}
