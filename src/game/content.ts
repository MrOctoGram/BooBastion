import haunts from './data/haunts.json';
import map from './data/herrenhaus.map.json';
import mission from './data/herrenhaus-1.mission.json';
import occasions from './data/occasions.json';
import visitors from './data/visitors.json';
import type { HauntDef, MapDef, MissionDef, OccasionDef, VisitorDef } from './types';

/**
 * Alle Spieldaten. Zahlen stehen in den JSON-Dateien in src/game/data/,
 * damit Balancing nur Daten ändert und keinen Code.
 */
export const VISITORS = visitors as VisitorDef[];
export const HAUNTS = haunts as HauntDef[];
export const OCCASIONS = occasions as OccasionDef[];
export const MAPS: Record<string, MapDef> = { [map.id]: map as MapDef };
export const MISSIONS: Record<string, MissionDef> = { [mission.id]: mission as MissionDef };

export const visitorById = (id: string): VisitorDef => {
  const v = VISITORS.find((d) => d.id === id);
  if (!v) throw new Error(`Unbekannter Besucher: ${id}`);
  return v;
};

export const hauntById = (id: string): HauntDef => {
  const h = HAUNTS.find((d) => d.id === id);
  if (!h) throw new Error(`Unbekanntes Spukwesen: ${id}`);
  return h;
};

export const occasionById = (id: string): OccasionDef => {
  const o = OCCASIONS.find((d) => d.id === id);
  if (!o) throw new Error(`Unbekannter Anlass: ${id}`);
  return o;
};
