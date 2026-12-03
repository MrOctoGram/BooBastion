import { HAUNTS, visitorById } from '../game/content';
import type { Game, GameEvent } from '../game/simulation';
import { SCARE_TYPES, type Reaction } from '../game/types';
import type { I18n, MessageKey } from '../i18n';
import { iconSvg, SCARE_COLORS } from './icons';
import { shareOrCopy } from './report';

/**
 * Bedienoberfläche der Graubox als HTML über dem Spielbild.
 * Wird bei jedem Bild mit `update()` aufgefrischt, reagiert auf Klicks und meldet
 * Bauwünsche an das Spiel.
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
  onSelectSlot(slot: number | null, range: number): void;
}

export class GameUi {
  private selectedSlot: number | null = null;
  private speed = 1;
  private lastRender = '';
  private floatLayer = $('floats');

  constructor(
    private game: Game,
    private readonly i18n: I18n,
    private readonly cb: GameUiCallbacks,
  ) {
    $('btn-wave').addEventListener('click', () => {
      if (this.game.phase === 'build') {
        this.closeSheet();
        this.game.startWave();
      } else if (this.game.phase === 'wave') {
        this.speed = this.speed === 1 ? 2 : 1;
        this.cb.onSpeedChange(this.speed);
      }
      this.lastRender = '';
    });
    $('btn-visitors').addEventListener('click', () => this.showBriefing(false));
    $('briefing-close').addEventListener('click', () => ($('briefing').hidden = true));
    $('sheet-close').addEventListener('click', () => this.closeSheet());
    $('end-again').addEventListener('click', () => this.cb.onRestart());
    $('end-report').addEventListener('click', () => void this.shareReport());
    i18n.onChange(() => {
      this.lastRender = '';
      if (!$('briefing').hidden) this.renderBriefing();
      if (this.selectedSlot !== null) this.openSlot(this.selectedSlot);
    });
  }

  setGame(game: Game): void {
    this.game = game;
    this.speed = 1;
    this.cb.onSpeedChange(1);
    this.closeSheet();
    $('end').hidden = true;
    this.lastRender = '';
    this.floatLayer.replaceChildren();
  }

  // ---------- Besucherliste ----------

  showBriefing(intro: boolean): void {
    this.renderBriefing();
    $('briefing-close').textContent = this.i18n.t(intro ? 'mission.go' : 'build.close');
    $('briefing').hidden = false;
  }

  private renderBriefing(): void {
    const t = this.i18n.t.bind(this.i18n);
    const head = SCARE_TYPES.map(
      (s) =>
        `<th title="${t(`scare.${s}` as MessageKey)}">${iconSvg(s, SCARE_COLORS[s], 20)}<span class="sr">${t(`scare.${s}` as MessageKey)}</span></th>`,
    ).join('');
    const rows = this.game
      .visitorTypesInMission()
      .map((id) => {
        const v = visitorById(id);
        const cells = SCARE_TYPES.map((s) => {
          const r = v.reactions[s];
          const cls = r === 'lure' ? 'lure' : r === 2 ? 'fear' : r === 0.5 ? 'tough' : 'normal';
          return `<td class="${cls}" title="${t(reactionLabel(r))}">${reactionMark(r)}</td>`;
        }).join('');
        return `<tr><th scope="row"><img src="${import.meta.env.BASE_URL}assets/figuren/${v.sprite}.webp" alt="" loading="lazy"><span><strong>${t(`visitor.${id}` as MessageKey)}</strong><small>${t(`visitor.${id}.note` as MessageKey)}</small></span></th>${cells}</tr>`;
      })
      .join('');
    const next = this.game.waveSummary(this.game.wave);
    const nextHtml = next.length
      ? `<p class="next"><strong>${t('mission.nextWave')}:</strong> ${next
          .map((n) => `${n.count}× ${t(`visitor.${n.visitor}` as MessageKey)}`)
          .join(', ')}</p>`
      : '';
    const legend = (['fear', 'tough', 'lure'] as const)
      .map(
        (k) =>
          `<span class="${k}">${reactionMark(k === 'fear' ? 2 : k === 'tough' ? 0.5 : 'lure')} ${t(`reaction.${k}`)}</span>`,
      )
      .join('');
    $('briefing-body').innerHTML = `
      <h2>${t('mission.title')}</h2>
      <p>${t('mission.intro')}</p>
      <table class="fears"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>
      <p class="legend">${legend}</p>
      ${nextHtml}`;
  }

  // ---------- Bauen ----------

  handleTapOnSlot(slot: number | null): void {
    if (this.game.phase === 'won' || this.game.phase === 'lost') return;
    if (slot === null) {
      this.closeSheet();
      return;
    }
    this.openSlot(slot);
  }

  private openSlot(slot: number): void {
    const t = this.i18n.t.bind(this.i18n);
    this.selectedSlot = slot;
    const existing = this.game.haunts[slot];
    const body = $('sheet-body');
    if (existing) {
      const d = existing.def;
      $('sheet-title').textContent = t(`haunt.${d.id}` as MessageKey);
      body.innerHTML = `
        <div class="haunt-info">
          <span class="type" style="--c:${SCARE_COLORS[d.type]}">${iconSvg(d.type, SCARE_COLORS[d.type], 22)} ${t(`scare.${d.type}` as MessageKey)}</span>
          <span>${t('build.damage', { damage: d.damage })} · ${t('build.cooldown', { seconds: d.cooldown })}</span>
          <span>${t('build.range', { range: d.range })} · ${t(d.area ? 'build.area' : 'build.single')}</span>
          <button type="button" id="btn-sell" class="danger">${t('build.sell', { value: this.game.sellValue(slot) })}</button>
        </div>`;
      $('btn-sell').addEventListener('click', () => {
        this.game.sell(slot);
        this.openSlot(slot);
      });
      this.cb.onSelectSlot(slot, d.range);
    } else {
      $('sheet-title').textContent = t('build.title');
      body.innerHTML = `<div class="cards">${HAUNTS.map(
        (h) => `
        <button type="button" class="card" data-haunt="${h.id}" style="--c:${SCARE_COLORS[h.type]}">
          <span class="card-icon">${iconSvg(h.type, SCARE_COLORS[h.type], 26)}</span>
          <span class="card-name">${t(`haunt.${h.id}` as MessageKey)}</span>
          <span class="card-meta">${t(`scare.${h.type}` as MessageKey)} · ${t(h.area ? 'build.area' : 'build.single')}</span>
          <span class="card-cost">${iconSvg('shiver', '#e8e2d6', 14)} ${h.cost}</span>
        </button>`,
      ).join('')}</div>`;
      body.querySelectorAll<HTMLButtonElement>('.card').forEach((btn) => {
        const id = btn.dataset.haunt!;
        btn.addEventListener('click', () => {
          if (this.game.build(slot, id)) this.closeSheet();
        });
        btn.addEventListener('pointerenter', () => {
          this.cb.onSelectSlot(slot, HAUNTS.find((h) => h.id === id)!.range);
        });
      });
      this.cb.onSelectSlot(slot, 0);
    }
    $('sheet').hidden = false;
    this.refreshAffordable();
  }

  private refreshAffordable(): void {
    document.querySelectorAll<HTMLButtonElement>('#sheet .card').forEach((btn) => {
      const h = HAUNTS.find((x) => x.id === btn.dataset.haunt)!;
      btn.disabled = this.game.shivers < h.cost;
    });
  }

  private closeSheet(): void {
    this.selectedSlot = null;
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
            c.textContent = t('toast.chain', {
              mult: String(chainMult(e.chain)).replace('.', ','),
            });
            el.appendChild(c);
          }
        }
        el.style.left = `${pos.x + (Math.random() - 0.5) * 24}px`;
        el.style.top = `${pos.y}px`;
        this.floatLayer.appendChild(el);
        el.addEventListener('animationend', () => el.remove());
        // Bei sehr vielen Zahlen die ältesten entfernen (Leistung auf dem Handy)
        if (this.floatLayer.childElementCount > 40) this.floatLayer.firstElementChild?.remove();
      } else if (e.kind === 'waveEnd') {
        this.toast(t('toast.waveDone', { bonus: e.bonus }));
      } else if (e.kind === 'won' || e.kind === 'lost') {
        this.showEnd();
      }
    }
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
    $('end-stats').textContent = t('end.stats', {
      health: this.game.houseHealth,
      max: this.game.mission.houseHealth,
    });
    $('end-again').textContent = t('end.again');
    const canShare = matchMedia('(pointer: coarse)').matches && 'share' in navigator;
    $('end-report').textContent = t(canShare ? 'report.share' : 'report.copy');
    $('end-report-status').textContent = '';
    $<HTMLTextAreaElement>('end-report-text').hidden = true;
    this.closeSheet();
    $('end').hidden = false;
  }

  private async shareReport(): Promise<void> {
    const text = this.cb.getReportText();
    const result = await shareOrCopy(text);
    const status = $('end-report-status');
    const area = $<HTMLTextAreaElement>('end-report-text');
    if (result === 'copied') status.textContent = this.i18n.t('report.copied');
    if (result === 'failed') {
      status.textContent = this.i18n.t('report.copyFailed');
      area.value = text;
      area.hidden = false;
      area.select();
    }
  }

  // ---------- Werte oben ----------

  update(): void {
    const g = this.game;
    const key = [
      g.phase,
      g.wave,
      Math.floor(g.shivers),
      g.houseHealth,
      Math.floor(g.energy),
      this.speed,
      this.i18n.locale,
    ].join('|');
    if (key === this.lastRender) return;
    this.lastRender = key;
    const t = this.i18n.t.bind(this.i18n);
    $('stat-house').innerHTML = `${iconSvg('heart', '#ff3b4a')} <b>${g.houseHealth}</b>`;
    $('stat-house').title = t('hud.house');
    $('stat-shivers').innerHTML = `${iconSvg('shiver', '#e8e2d6')} <b>${Math.floor(g.shivers)}</b>`;
    $('stat-shivers').title = t('hud.shivers');
    $('stat-energy').title = t('hud.energy');
    $('energy-fill').style.width = `${g.energy}%`;
    $('stat-wave').textContent = t('hud.wave', {
      wave: Math.min(g.wave + 1, g.waveCount),
      total: g.waveCount,
    });
    const btn = $('btn-wave');
    btn.hidden = g.phase === 'won' || g.phase === 'lost';
    btn.textContent =
      g.phase === 'build' ? t('hud.startWave') : t('hud.speed', { speed: this.speed });
    btn.classList.toggle('primary', g.phase === 'build');
    $('hint').hidden = g.phase !== 'build';
    if (this.selectedSlot !== null) this.refreshAffordable();
  }
}

function chainMult(chain: number): number {
  return [1, 1, 1.5, 2, 3][chain] ?? 1;
}
