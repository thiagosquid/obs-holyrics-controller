import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { EventEmitter } from 'events';
import type { LowerThirdPosition, LowerThirdPreset, LowerThirdState, LowerThirdStyle } from './types';
import { DATA_DIR } from './config';
import { logger } from './logger';

const LOWER_THIRDS_FILE = path.join(DATA_DIR, 'lower-thirds.json');

const MAX_TITLE_LENGTH = 200;
const MAX_SUBTITLE_LENGTH = 300;
const MAX_COLOR_LENGTH = 64;

export const LOWER_THIRD_POSITIONS: LowerThirdPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export const DEFAULT_LOWER_THIRD_STYLE: LowerThirdStyle = {
  title: '',
  subtitle: '',
  backgroundColor: 'rgba(15, 23, 42, 0.85)',
  textColor: '#ffffff',
  position: 'bottom-left',
  fontSize: 36,
};

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function isLowerThirdPosition(value: unknown): value is LowerThirdPosition {
  return typeof value === 'string' && (LOWER_THIRD_POSITIONS as string[]).includes(value);
}

function readColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const color = value.trim();
  if (!color || color.length > MAX_COLOR_LENGTH) return null;
  const isHex = /^#[0-9a-f]{3,8}$/i.test(color);
  const isFunction = /^(rgb|hsl)a?\(\s*[\d.,%\s/-]+\s*\)$/i.test(color);
  return isHex || isFunction ? color : null;
}

/**
 * Normaliza um estilo vindo do cliente: campos ausentes ou inválidos caem no
 * valor de `base` (o estilo atual no update, os defaults na criação).
 */
export function sanitizeLowerThirdStyle(
  input: unknown,
  base: LowerThirdStyle = DEFAULT_LOWER_THIRD_STYLE
): LowerThirdStyle {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;

  return {
    title:
      typeof raw.title === 'string' ? raw.title.slice(0, MAX_TITLE_LENGTH) : base.title,
    subtitle:
      typeof raw.subtitle === 'string'
        ? raw.subtitle.slice(0, MAX_SUBTITLE_LENGTH)
        : base.subtitle,
    backgroundColor: readColor(raw.backgroundColor) ?? base.backgroundColor,
    textColor: readColor(raw.textColor) ?? base.textColor,
    position: isLowerThirdPosition(raw.position) ? raw.position : base.position,
    fontSize:
      raw.fontSize === undefined ? base.fontSize : clampInt(raw.fontSize, base.fontSize, 8, 200),
  };
}

export class LowerThirdService extends EventEmitter {
  private presets = new Map<string, LowerThirdPreset>();
  private activePresetId: string | null = null;

  constructor() {
    super();
    this.load();
  }

  private load() {
    if (!fs.existsSync(LOWER_THIRDS_FILE)) return;
    try {
      const raw = fs.readFileSync(LOWER_THIRDS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as LowerThirdState | LowerThirdPreset[] | null;
      const list = Array.isArray(parsed) ? parsed : parsed?.presets;
      if (!Array.isArray(list)) return;

      const now = new Date().toISOString();
      for (const preset of list) {
        if (!preset || typeof preset.id !== 'string' || !preset.id) continue;
        this.presets.set(preset.id, {
          id: preset.id,
          name: typeof preset.name === 'string' && preset.name.trim() ? preset.name : 'Lower third',
          style: sanitizeLowerThirdStyle(preset.style),
          createdAt: preset.createdAt || now,
          updatedAt: preset.updatedAt || now,
        });
      }

      const active = Array.isArray(parsed) ? null : parsed?.activePresetId;
      this.activePresetId =
        typeof active === 'string' && this.presets.has(active) ? active : null;
    } catch (err) {
      logger.warn('Não foi possível carregar lower-thirds.json:', err);
    }
  }

  private save() {
    try {
      fs.writeFileSync(LOWER_THIRDS_FILE, JSON.stringify(this.getState(), null, 2));
    } catch (err) {
      logger.error('Não foi possível salvar lower-thirds.json:', err);
    }
  }

  getState(): LowerThirdState {
    return { presets: this.list(), activePresetId: this.activePresetId };
  }

  list(): LowerThirdPreset[] {
    return Array.from(this.presets.values());
  }

  create(input: { name: string; style: LowerThirdStyle }): LowerThirdPreset {
    const now = new Date().toISOString();
    const preset: LowerThirdPreset = {
      id: crypto.randomUUID(),
      name: input.name,
      style: sanitizeLowerThirdStyle(input.style),
      createdAt: now,
      updatedAt: now,
    };
    this.presets.set(preset.id, preset);
    this.save();
    this.emitChange();
    logger.info(`Lower third criado: ${preset.name}`);
    return preset;
  }

  update(
    id: string,
    patch: { name?: string; style?: Partial<LowerThirdStyle> }
  ): LowerThirdPreset | null {
    const preset = this.presets.get(id);
    if (!preset) return null;

    const next: LowerThirdPreset = {
      ...preset,
      name: patch.name ?? preset.name,
      style: patch.style ? sanitizeLowerThirdStyle(patch.style, preset.style) : preset.style,
      updatedAt: new Date().toISOString(),
    };
    this.presets.set(id, next);

    this.save();
    this.emitChange();
    return next;
  }

  remove(id: string): boolean {
    const ok = this.presets.delete(id);
    if (!ok) return false;
    if (this.activePresetId === id) this.activePresetId = null;
    this.save();
    this.emitChange();
    logger.info(`Lower third removido: ${id}`);
    return true;
  }

  setActive(id: string | null): boolean {
    if (id !== null && !this.presets.has(id)) return false;
    this.activePresetId = id;
    this.save();
    this.emitChange();
    return true;
  }

  getActive(): LowerThirdPreset | null {
    return this.activePresetId ? this.presets.get(this.activePresetId) ?? null : null;
  }

  private emitChange() {
    this.emit('change', this.getState());
  }
}
