import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DATA_DIR } from './config';
import { logger } from './logger';

/**
 * Upload do fundo do lower third (PNG/SVG).
 *
 * Sem dependências novas: a imagem chega como data URI base64 no JSON
 * (`express.json` já aceita até 5 MB) e é gravada em `data/`, que acompanha
 * o executável no modo portátil. `public/` não serve porque o `pkg` só embute
 * o frontend compilado.
 */

export const ASSETS_DIR = path.join(DATA_DIR, 'lower-third-assets');
export const ASSETS_URL_PREFIX = '/api/lt-assets/';

const ASSET_FILE_RE = /^[a-f0-9-]+\.(png|svg)$/i;
const MAX_ASSET_BYTES = 2 * 1024 * 1024;
const MAX_DATA_URI_LENGTH = 4 * 1024 * 1024;
const MAX_WIDTH = 1100;
const MAX_HEIGHT = 112;

const DATA_URI_RE =
  /^data:(image\/png|image\/svg\+xml)(?:;charset=[^;,]+)?(;base64)?,([\s\S]*)$/i;

export type AssetMime = 'image/png' | 'image/svg+xml';

export interface ParsedAsset {
  mime: AssetMime;
  ext: 'png' | 'svg';
  buffer: Buffer;
}

export class LowerThirdAssetError extends Error {}

function ensureAssetsDir(): void {
  if (!fs.existsSync(ASSETS_DIR)) fs.mkdirSync(ASSETS_DIR, { recursive: true });
}

function fail(message: string): never {
  throw new LowerThirdAssetError(message);
}

function pngSize(buffer: Buffer): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buffer.length < 24 || signature.some((byte, index) => buffer[index] !== byte)) {
    return null;
  }
  if (buffer.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function svgSize(text: string): { width: number; height: number } | null {
  const openTag = text.match(/<svg\b[^>]*>/i)?.[0];
  if (!openTag) return null;

  const attr = (name: string) => {
    const match = openTag.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, 'i'));
    return match ? match[1].trim() : '';
  };
  const numeric = (value: string) => {
    const match = value.match(/^([\d.]+)\s*(px)?$/i);
    return match ? Number(match[1]) : NaN;
  };

  let width = numeric(attr('width'));
  let height = numeric(attr('height'));

  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    const viewBox = attr('viewBox').split(/[\s,]+/).map(Number);
    if (viewBox.length === 4 && viewBox.every(Number.isFinite)) {
      width = viewBox[2];
      height = viewBox[3];
    }
  }

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }
  return { width, height };
}

function assertDimensions(size: { width: number; height: number }): void {
  if (size.width > MAX_WIDTH || size.height > MAX_HEIGHT) {
    fail(
      `Imagem muito grande: máximo ${MAX_WIDTH}×${MAX_HEIGHT} (recebido ${Math.round(size.width)}×${Math.round(size.height)}).`
    );
  }
}

/** Remove scripts, handlers e referências externas de um SVG enviado. */
export function sanitizeSvg(text: string): string {
  let out = text;
  out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  out = out.replace(/<script\b[^>]*\/>/gi, '');
  out = out.replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject\s*>/gi, '');
  out = out.replace(/<(iframe|object|embed|link|meta|base)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  out = out.replace(/<(iframe|object|embed|link|meta|base)\b[^>]*\/?>/gi, '');
  out = out.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  out = out.replace(
    /(href|xlink:href)\s*=\s*("|')\s*(?:javascript:|data:text\/html|https?:|\/\/)[^"']*\2/gi,
    '$1="#"'
  );
  out = out.replace(/@import[^;]+;/gi, '');
  out = out.replace(/url\(\s*["']?(?:https?:|\/\/)[^)]*\)/gi, 'none');
  return out;
}

export function parseAssetDataUri(input: unknown): ParsedAsset {
  if (typeof input !== 'string' || !input.trim()) {
    fail('Nenhuma imagem recebida.');
  }
  if (input.length > MAX_DATA_URI_LENGTH) {
    fail('Imagem muito grande: máximo de 2 MB.');
  }

  const match = DATA_URI_RE.exec(input.trim());
  if (!match) {
    fail('Formato inválido: envie um PNG ou SVG.');
  }

  const mime = match[1].toLowerCase() as AssetMime;
  const isBase64 = Boolean(match[2]);
  const payload = match[3];

  let buffer: Buffer;
  try {
    buffer = isBase64
      ? Buffer.from(payload, 'base64')
      : Buffer.from(decodeURIComponent(payload), 'utf-8');
  } catch {
    fail('Não foi possível decodificar a imagem.');
  }

  if (buffer.length === 0) fail('Imagem vazia.');
  if (buffer.length > MAX_ASSET_BYTES) fail('Imagem muito grande: máximo de 2 MB.');

  if (mime === 'image/png') {
    const size = pngSize(buffer);
    if (!size) fail('PNG inválido.');
    assertDimensions(size);
    return { mime, ext: 'png', buffer };
  }

  const text = buffer.toString('utf-8');
  const size = svgSize(text);
  if (!size) {
    fail('Não foi possível determinar o tamanho do SVG (use width/height ou viewBox).');
  }
  assertDimensions(size);

  return {
    mime,
    ext: 'svg',
    buffer: Buffer.from(sanitizeSvg(text), 'utf-8'),
  };
}

export function saveAsset(asset: ParsedAsset): string {
  ensureAssetsDir();
  const file = `${crypto.randomUUID()}.${asset.ext}`;
  fs.writeFileSync(path.join(ASSETS_DIR, file), asset.buffer);
  return `${ASSETS_URL_PREFIX}${file}`;
}

export function isAssetUrl(value: string): boolean {
  if (!value.startsWith(ASSETS_URL_PREFIX)) return false;
  return ASSET_FILE_RE.test(value.slice(ASSETS_URL_PREFIX.length));
}

export function deleteAsset(url: string | null | undefined): void {
  if (!url || !isAssetUrl(url)) return;
  const file = url.slice(ASSETS_URL_PREFIX.length);
  try {
    fs.unlinkSync(path.join(ASSETS_DIR, file));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      logger.warn('Não foi possível remover o fundo do lower third:', err);
    }
  }
}

export function resolveAssetPath(file: string): string | null {
  if (!ASSET_FILE_RE.test(file)) return null;
  return path.join(ASSETS_DIR, file);
}
