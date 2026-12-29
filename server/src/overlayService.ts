import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { EventEmitter } from 'events';
import type {
  OverlayElement,
  OverlayElementType,
  OverlayPreset,
  OverlayState,
  OverlayTheme,
} from './types';
import { DATA_DIR } from './config';
import { deleteAsset, isAssetUrl } from './lowerThirdAssets';
import { logger } from './logger';

const OVERLAYS_FILE = path.join(DATA_DIR, 'overlays.json');
/** Arquivo legado (lower thirds), lido uma vez para migração. */
const LEGACY_FILE = path.join(DATA_DIR, 'lower-thirds.json');

const MAX_NAME_LENGTH = 200;
const MAX_TEXT_LENGTH = 300;
const MAX_COLOR_LENGTH = 64;
const MAX_ELEMENTS = 12;
const MAX_NETWORKS = 8;
const MAX_DAYS = 7;
const MAX_THEME_FONTS = 40;

/** Dimensões de design (canvas 1920x1080). */
export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

export const DEFAULT_OVERLAY_THEME: OverlayTheme = {
  fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  accentColor: '#c9a96a',
  textColor: '#f8f2e6',
  subtitleColor: '#d9b7be',
  backgroundColor: 'rgba(61, 11, 22, 0.97)',
  radius: 2,
};

/** Tamanho e posição padrão de cada tipo de elemento, em unidades de design. */
const ELEMENT_DEFAULTS: Record<
  OverlayElementType,
  { x: number; y: number; width: number; height: number }
> = {
  name: { x: 96, y: 816, width: 1100, height: 112 },
  social: { x: 96, y: 96, width: 620, height: 120 },
  offering: { x: 1300, y: 96, width: 524, height: 320 },
  schedule: { x: 1300, y: 700, width: 524, height: 284 },
};

export function isOverlayElementType(value: unknown): value is OverlayElementType {
  return (
    typeof value === 'string' &&
    ['name', 'social', 'offering', 'schedule'].includes(value)
  );
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampFloat(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function readColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const color = value.trim();
  if (!color || color.length > MAX_COLOR_LENGTH) return fallback;
  const isHex = /^#[0-9a-f]{3,8}$/i.test(color);
  const isFunction = /^(rgb|hsl)a?\(\s*[\d.,%\s/-]+\s*\)$/i.test(color);
  return isHex || isFunction ? color : fallback;
}

function readText(value: unknown, fallback: string, max = MAX_TEXT_LENGTH): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, max);
}

function readFont(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const font = value.trim();
  if (!font || font.length > MAX_THEME_FONTS) return fallback;
  // Sem parênteses, vírgulas ou aspas: rejeita tentativas de injeção em CSS.
  if (/[;{}()<>]/.test(font)) return fallback;
  return font;
}

export function sanitizeOverlayTheme(
  input: unknown,
  base: OverlayTheme = DEFAULT_OVERLAY_THEME
): OverlayTheme {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return {
    fontFamily: readFont(raw.fontFamily, base.fontFamily),
    accentColor: readColor(raw.accentColor, base.accentColor),
    textColor: readColor(raw.textColor, base.textColor),
    subtitleColor: readColor(raw.subtitleColor, base.subtitleColor),
    backgroundColor: readColor(raw.backgroundColor, base.backgroundColor),
    radius: clampInt(raw.radius, base.radius, 0, 64),
  };
}

/**
 * Normaliza um elemento vindo do cliente. Campos ausentes ou inválidos caem no
 * valor de `base` (o elemento atual no update, os defaults na criação).
 */
export function sanitizeOverlayElement(
  type: OverlayElementType,
  input: unknown,
  base?: OverlayElement
): OverlayElement {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const defaults = ELEMENT_DEFAULTS[type];
  const content = (
    raw.content && typeof raw.content === 'object' ? raw.content : {}
  ) as Record<string, unknown>;

  const geometry = {
    visible: typeof raw.visible === 'boolean' ? raw.visible : base?.visible ?? true,
    x: clampFloat(raw.x, base?.x ?? defaults.x, -DESIGN_WIDTH, DESIGN_WIDTH * 2),
    y: clampFloat(raw.y, base?.y ?? defaults.y, -DESIGN_HEIGHT, DESIGN_HEIGHT * 2),
    width: clampFloat(raw.width, base?.width ?? defaults.width, 40, DESIGN_WIDTH),
    height: clampFloat(raw.height, base?.height ?? defaults.height, 24, DESIGN_HEIGHT),
    zIndex: clampInt(raw.zIndex, base?.zIndex ?? 1, 0, 999),
  };

  if (type === 'name') {
    return {
      id: base?.id ?? crypto.randomUUID(),
      type: 'name',
      ...geometry,
      content: {
        name: readText(content.name, base && base.type === 'name' ? base.content.name : ''),
        role: readText(content.role, base && base.type === 'name' ? base.content.role : ''),
        showRole:
          typeof content.showRole === 'boolean'
            ? content.showRole
            : base?.type === 'name'
              ? base.content.showRole
              : true,
        backgroundImage:
          content.backgroundImage === null
            ? null
            : typeof content.backgroundImage === 'string' && isAssetUrl(content.backgroundImage)
              ? content.backgroundImage
              : base?.type === 'name'
                ? base.content.backgroundImage
                : null,
        fontSize: clampInt(
          content.fontSize,
          base?.type === 'name' ? base.content.fontSize : 40,
          8,
          200
        ),
      },
    };
  }

  if (type === 'social') {
    const baseNetworks = base?.type === 'social' ? base.content.networks : [];
    let networks: Array<{ network: string; handle: string }> = [];
    if (Array.isArray(content.networks)) {
      networks = content.networks.slice(0, MAX_NETWORKS).map((item) => {
        const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          network: readText(entry.network, '', 40),
          handle: readText(entry.handle, '', 80),
        };
      });
    } else {
      networks = baseNetworks;
    }
    return {
      id: base?.id ?? crypto.randomUUID(),
      type: 'social',
      ...geometry,
      content: {
        networks,
        intervalMs: clampInt(
          content.intervalMs,
          base?.type === 'social' ? base.content.intervalMs : 0,
          0,
          60000
        ),
      },
    };
  }

  if (type === 'offering') {
    return {
      id: base?.id ?? crypto.randomUUID(),
      type: 'offering',
      ...geometry,
      content: {
        label: readText(
          content.label,
          base?.type === 'offering' ? base.content.label : 'Oferta',
          MAX_NAME_LENGTH
        ),
        qrPayload: readText(
          content.qrPayload,
          base?.type === 'offering' ? base.content.qrPayload : '',
          MAX_TEXT_LENGTH
        ),
        details: readText(
          content.details,
          base?.type === 'offering' ? base.content.details : '',
          MAX_TEXT_LENGTH
        ),
      },
    };
  }

  return {
    id: base?.id ?? crypto.randomUUID(),
    type: 'schedule',
    ...geometry,
    content: {
      days: Array.isArray(content.days)
        ? content.days.slice(0, MAX_DAYS).map((item) => {
            const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            return {
              label: readText(entry.label, '', 60),
              time: readText(entry.time, '', 60),
            };
          })
        : base?.type === 'schedule'
          ? base.content.days
          : [],
    },
  };
}

/**
 * Converte um preset legado de lower third (um único título/subtítulo) em um
 * preset de overlays com um elemento "Nome". Usado só na migração inicial.
 */
function migrateLegacyPreset(legacy: {
  id: string;
  name: string;
  style?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}): OverlayPreset {
  const style = legacy.style ?? {};
  const position = typeof style.position === 'string' ? style.position : 'bottom-left';
  const anchorX =
    position.endsWith('right')
      ? DESIGN_WIDTH - 96 - 1100
      : position.endsWith('center')
        ? (DESIGN_WIDTH - 1100) / 2
        : 96;
  const anchorY = position.startsWith('top') ? 96 : DESIGN_HEIGHT - 152 - 112;

  const theme = sanitizeOverlayTheme({
    fontFamily: DEFAULT_OVERLAY_THEME.fontFamily,
    accentColor: style.accentColor,
    textColor: style.textColor,
    subtitleColor: style.subtitleColor,
    backgroundColor: style.backgroundColor,
  });

  return {
    id: legacy.id,
    name: legacy.name || 'Lower third',
    theme,
    elements: [
      {
        id: crypto.randomUUID(),
        type: 'name',
        visible: true,
        x: anchorX,
        y: anchorY,
        width: 1100,
        height: 112,
        zIndex: 1,
        content: {
          name: typeof style.title === 'string' ? style.title : '',
          role: typeof style.subtitle === 'string' ? style.subtitle : '',
          showRole: true,
          backgroundImage:
            typeof style.backgroundImage === 'string' && isAssetUrl(style.backgroundImage)
              ? style.backgroundImage
              : null,
          fontSize: typeof style.fontSize === 'number' ? style.fontSize : 40,
        },
      },
    ],
    createdAt: legacy.createdAt || new Date().toISOString(),
    updatedAt: legacy.updatedAt || new Date().toISOString(),
  };
}

/**
 * Mescla a lista enviada pelo cliente com a lista atual da cena.
 *
 * Elementos já existentes são atualizados; elementos novos (id desconhecido)
 * são acrescentados; elementos que o cliente não mencionou são preservados.
 * Assim um cliente com estado velho nunca apaga elementos por acidente.
 */
function mergeElements(
  current: OverlayElement[],
  incoming: OverlayElement[]
): OverlayElement[] {
  const merged = current.map((element) => {
    const update = incoming.find((el) => el.id === element.id);
    return update ? sanitizeOverlayElement(element.type, update, element) : element;
  });

  for (const element of incoming) {
    if (!current.some((el) => el.id === element.id)) {
      merged.push(sanitizeOverlayElement(element.type, element));
    }
  }

  return merged;
}

export class OverlayService extends EventEmitter {
  private presets = new Map<string, OverlayPreset>();
  private activePresetId: string | null = null;

  constructor() {
    super();
    this.load();
  }

  private load() {
    if (fs.existsSync(OVERLAYS_FILE)) {
      this.loadCurrent();
      return;
    }
    // Primeira execução: migra os presets de lower third existentes.
    if (this.loadLegacy()) {
      this.save();
      return;
    }
    this.seedDefault();
  }

  private loadCurrent() {
    try {
      const raw = fs.readFileSync(OVERLAYS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as OverlayState | OverlayPreset[] | null;
      const list = Array.isArray(parsed) ? parsed : parsed?.presets;
      if (!Array.isArray(list)) return;

      const now = new Date().toISOString();
      for (const preset of list) {
        if (!preset || typeof preset.id !== 'string' || !preset.id) continue;
        const elements = Array.isArray(preset.elements)
          ? preset.elements
              .filter((el) => el && isOverlayElementType(el.type))
              .slice(0, MAX_ELEMENTS)
              .map((el) => sanitizeOverlayElement(el.type, el))
          : [];
        this.presets.set(preset.id, {
          id: preset.id,
          name: typeof preset.name === 'string' && preset.name.trim() ? preset.name : 'Cena',
          theme: sanitizeOverlayTheme(preset.theme),
          elements,
          createdAt: preset.createdAt || now,
          updatedAt: preset.updatedAt || now,
        });
      }

      const active = Array.isArray(parsed) ? null : parsed?.activePresetId;
      this.activePresetId =
        typeof active === 'string' && this.presets.has(active) ? active : null;
    } catch (err) {
      logger.warn('Não foi possível carregar overlays.json:', err);
    }
  }

  /** Lê o arquivo legado e converte os presets. Retorna true se houver migração. */
  private loadLegacy(): boolean {
    if (!fs.existsSync(LEGACY_FILE)) return false;
    try {
      const raw = fs.readFileSync(LEGACY_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as
        | { presets?: Array<Record<string, unknown>>; activePresetId?: string }
        | Array<Record<string, unknown>>
        | null;
      const list = Array.isArray(parsed) ? parsed : parsed?.presets;
      if (!Array.isArray(list) || list.length === 0) return false;

      for (const preset of list) {
        if (!preset || typeof preset.id !== 'string' || !preset.id) continue;
        const migrated = migrateLegacyPreset(preset as never);
        this.presets.set(migrated.id, migrated);
      }

      const active = Array.isArray(parsed) ? null : parsed?.activePresetId;
      this.activePresetId =
        typeof active === 'string' && this.presets.has(active) ? active : null;

      logger.info(`Migrados ${list.length} lower third(s) para overlays.`);
      return true;
    } catch (err) {
      logger.warn('Não foi possível migrar lower-thirds.json:', err);
      return false;
    }
  }

  /** Cria uma cena inicial já com os 4 tipos de elemento do lote 1. */
  private seedDefault() {
    const now = new Date().toISOString();
    const preset: OverlayPreset = {
      id: crypto.randomUUID(),
      name: 'Cena padrão',
      theme: { ...DEFAULT_OVERLAY_THEME },
      elements: [
        {
          id: crypto.randomUUID(),
          type: 'name',
          visible: false,
          ...ELEMENT_DEFAULTS.name,
          zIndex: 1,
          content: {
            name: 'Nome do preletor',
            role: 'Cargo ou função',
            showRole: true,
            backgroundImage: null,
            fontSize: 40,
          },
        },
        {
          id: crypto.randomUUID(),
          type: 'social',
          visible: false,
          ...ELEMENT_DEFAULTS.social,
          zIndex: 2,
          content: { networks: [], intervalMs: 0 },
        },
        {
          id: crypto.randomUUID(),
          type: 'offering',
          visible: false,
          ...ELEMENT_DEFAULTS.offering,
          zIndex: 3,
          content: { label: 'Oferta', qrPayload: '', details: '' },
        },
        {
          id: crypto.randomUUID(),
          type: 'schedule',
          visible: false,
          ...ELEMENT_DEFAULTS.schedule,
          zIndex: 4,
          content: { days: [] },
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    this.presets.set(preset.id, preset);
    this.save();
  }

  private save() {
    try {
      fs.writeFileSync(OVERLAYS_FILE, JSON.stringify(this.getState(), null, 2));
    } catch (err) {
      logger.error('Não foi possível salvar overlays.json:', err);
    }
  }

  getState(): OverlayState {
    return { presets: this.list(), activePresetId: this.activePresetId };
  }

  list(): OverlayPreset[] {
    return Array.from(this.presets.values());
  }

  getActive(): OverlayPreset | null {
    return this.activePresetId ? this.presets.get(this.activePresetId) ?? null : null;
  }

  create(input: { name: string; theme?: OverlayTheme; elements?: OverlayElement[] }): OverlayPreset {
    const now = new Date().toISOString();
    const preset: OverlayPreset = {
      id: crypto.randomUUID(),
      name: input.name,
      theme: sanitizeOverlayTheme(input.theme),
      elements: (input.elements ?? [])
        .slice(0, MAX_ELEMENTS)
        .map((el) => sanitizeOverlayElement(el.type, el)),
      createdAt: now,
      updatedAt: now,
    };
    this.presets.set(preset.id, preset);
    this.save();
    this.emitChange();
    logger.info(`Cena criada: ${preset.name}`);
    return preset;
  }

  update(
    id: string,
    patch: { name?: string; theme?: Partial<OverlayTheme>; elements?: OverlayElement[] }
  ): OverlayPreset | null {
    const preset = this.presets.get(id);
    if (!preset) return null;

    const next: OverlayPreset = {
      ...preset,
      name: patch.name ?? preset.name,
      theme: patch.theme ? sanitizeOverlayTheme(patch.theme, preset.theme) : preset.theme,
      elements: patch.elements
        ? mergeElements(preset.elements, patch.elements)
        : preset.elements,
      updatedAt: new Date().toISOString(),
    };
    this.presets.set(id, next);

    // Remove imagens de fundo que deixaram de ser referenciadas.
    this.cleanupAssets(preset, next);

    this.save();
    this.emitChange();
    return next;
  }

  remove(id: string): boolean {
    const preset = this.presets.get(id);
    if (!preset) return false;
    this.presets.delete(id);
    if (this.activePresetId === id) this.activePresetId = null;
    for (const element of preset.elements) {
      if (element.type === 'name') deleteAsset(element.content.backgroundImage);
    }
    this.save();
    this.emitChange();
    logger.info(`Cena removida: ${id}`);
    return true;
  }

  setActive(id: string | null): boolean {
    if (id !== null && !this.presets.has(id)) return false;
    this.activePresetId = id;
    this.save();
    this.emitChange();
    return true;
  }

  /**
   * Atualiza um elemento específico, mesclando com o que já existe. Campos
   * ausentes no patch preservam o valor atual.
   */
  updateElement(
    presetId: string,
    elementId: string,
    input: unknown
  ): OverlayPreset | null {
    const preset = this.presets.get(presetId);
    if (!preset) return null;
    const current = preset.elements.find((el) => el.id === elementId);
    if (!current) return null;

    const merged = sanitizeOverlayElement(current.type, input, current);
    const next: OverlayPreset = {
      ...preset,
      elements: preset.elements.map((el) => (el.id === elementId ? merged : el)),
      updatedAt: new Date().toISOString(),
    };
    this.presets.set(presetId, next);

    if (current.type === 'name' && merged.type === 'name') {
      const before = current.content.backgroundImage;
      const after = merged.content.backgroundImage;
      if (before && before !== after) deleteAsset(before);
    }

    this.save();
    this.emitChange();
    return next;
  }

  /** Liga/desliga um elemento específico (on/off individual). */
  setElementVisible(presetId: string, elementId: string, visible: boolean): OverlayPreset | null {
    const preset = this.presets.get(presetId);
    if (!preset) return null;
    const element = preset.elements.find((el) => el.id === elementId);
    if (!element) return null;

    const next: OverlayPreset = {
      ...preset,
      elements: preset.elements.map((el) =>
        el.id === elementId ? { ...el, visible } : el
      ),
      updatedAt: new Date().toISOString(),
    };
    this.presets.set(presetId, next);
    this.save();
    this.emitChange();
    return next;
  }

  addElement(presetId: string, type: OverlayElementType): OverlayPreset | null {
    const preset = this.presets.get(presetId);
    if (!preset) return null;
    if (preset.elements.length >= MAX_ELEMENTS) return null;

    const element = sanitizeOverlayElement(type, {});
    const next: OverlayPreset = {
      ...preset,
      elements: [
        ...preset.elements,
        { ...element, zIndex: preset.elements.length + 1 },
      ],
      updatedAt: new Date().toISOString(),
    };
    this.presets.set(presetId, next);
    this.save();
    this.emitChange();
    return next;
  }

  removeElement(presetId: string, elementId: string): OverlayPreset | null {
    const preset = this.presets.get(presetId);
    if (!preset) return null;
    const target = preset.elements.find((el) => el.id === elementId);
    if (!target) return null;

    const next: OverlayPreset = {
      ...preset,
      elements: preset.elements.filter((el) => el.id !== elementId),
      updatedAt: new Date().toISOString(),
    };
    this.presets.set(presetId, next);
    if (target.type === 'name') deleteAsset(target.content.backgroundImage);
    this.save();
    this.emitChange();
    return next;
  }

  /** Apaga imagens de fundo que o preset anterior usava e o novo não usa mais. */
  private cleanupAssets(before: OverlayPreset, after: OverlayPreset) {
    const stillUsed = new Set(
      after.elements
        .filter((el) => el.type === 'name' && el.content.backgroundImage)
        .map((el) => (el.type === 'name' ? el.content.backgroundImage : null))
    );
    for (const element of before.elements) {
      if (element.type !== 'name') continue;
      const url = element.content.backgroundImage;
      if (url && !stillUsed.has(url)) deleteAsset(url);
    }
  }

  private emitChange() {
    this.emit('change', this.getState());
  }
}
