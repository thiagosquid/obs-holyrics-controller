export interface ServerSettings {
  host: string;
  port: number;
  openBrowser: boolean;
}

export interface HolyricsSettings {
  host: string;
  port: number;
  token: string;
  pollIntervalMs: number;
  previewIntervalMs: number;
  requestTimeoutMs: number;
  stageViewEnabled: boolean;
  stageViewPort: number;
  stageViewIntervalMs: number;
}

export interface AdminSettings {
  passwordHash: string;
}

export interface SecuritySettings {
  commandRateLimitMs: number;
}

export interface AppSettings {
  server: ServerSettings;
  holyrics: HolyricsSettings;
  admin: AdminSettings;
  security: SecuritySettings;
}

export interface SlideInfo {
  number: number;
  text: string;
  styled_text?: string;
  translations?: unknown;
  theme_id?: string;
  reference?: string;
  preview?: string | null;
}

export interface PresentationState {
  connected: boolean;
  connectionError?: string;
  apiVersion?: string;
  lastUpdate?: string;
  data: {
    id: string;
    type: 'song' | 'verse' | 'text' | 'audio' | 'image' | 'announcement' | 'automatic_presentation' | 'quick_presentation' | string;
    name: string;
    slide_number: number;
    total_slides: number;
    slide_type: string;
    slides: SlideInfo[];
  } | null;
}

export interface ApiResponse<T = unknown> {
  status: 'ok' | 'error';
  data?: T;
  error?: string | { message?: string; unauthorized_actions?: string; [key: string]: unknown };
}

export type CommandType =
  | 'next'
  | 'previous'
  | 'gotoIndex'
  | 'gotoDescription'
  | 'close'
  | 'toggleF9'
  | 'toggleF10'
  | 'showLyrics'
  | 'showMedia';

export interface QueuedCommand {
  id: string;
  sessionId: string;
  type: CommandType;
  params?: Record<string, unknown>;
  timestamp: number;
  result?: 'pending' | 'success' | 'error';
  error?: string;
}

export type PresenterPermission = 'view' | 'next' | 'previous' | 'goto' | 'expanded';

export interface PresenterSession {
  id: string;
  token: string;
  name: string;
  permissions: PresenterPermission[];
  createdAt: string;
  revoked: boolean;
  blocked: boolean;
}

export interface ClientInfo {
  socketId: string;
  sessionId?: string;
  isAdmin: boolean;
  isDock?: boolean;
  connectedAt: string;
  ip?: string;
}

/* ---------------------------------------------------------------------------
 * Sistema de overlays para igreja
 *
 * Um preset passa a ser um CONJUNTO de elementos (não um elemento só), cada um
 * com on/off próprio, posição livre em unidades de design (1920x1080) e
 * herança de um tema global.
 * ------------------------------------------------------------------------- */

export type OverlayElementType = 'name' | 'social' | 'offering' | 'schedule';

export interface OverlayTheme {
  fontFamily: string;
  accentColor: string;
  textColor: string;
  subtitleColor: string;
  backgroundColor: string;
  radius: number;
}

export interface OverlayElementBase {
  id: string;
  type: OverlayElementType;
  visible: boolean;
  /** Posição e tamanho em unidades de design (1920x1080). */
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}

export interface NameElementContent {
  name: string;
  role: string;
  showRole: boolean;
  backgroundImage: string | null;
  fontSize: number;
}

export interface NameElement extends OverlayElementBase {
  type: 'name';
  content: NameElementContent;
}

export interface SocialNetwork {
  network: string;
  handle: string;
}

export interface SocialElementContent {
  networks: SocialNetwork[];
  /** Milissegundos entre a troca de rede; 0 = mostra todas de uma vez. */
  intervalMs: number;
}

export interface SocialElement extends OverlayElementBase {
  type: 'social';
  content: SocialElementContent;
}

export interface OfferingElementContent {
  label: string;
  /** Chave Pix ou URL usada para gerar o QR Code. */
  qrPayload: string;
  details: string;
}

export interface OfferingElement extends OverlayElementBase {
  type: 'offering';
  content: OfferingElementContent;
}

export interface ScheduleDay {
  label: string;
  time: string;
}

export interface ScheduleElementContent {
  days: ScheduleDay[];
}

export interface ScheduleElement extends OverlayElementBase {
  type: 'schedule';
  content: ScheduleElementContent;
}

export type OverlayElement =
  | NameElement
  | SocialElement
  | OfferingElement
  | ScheduleElement;

export interface OverlayPreset {
  id: string;
  name: string;
  theme: OverlayTheme;
  elements: OverlayElement[];
  createdAt: string;
  updatedAt: string;
}

export interface OverlayState {
  presets: OverlayPreset[];
  activePresetId: string | null; // null = nada exibido
  updatedAt?: string;
}
