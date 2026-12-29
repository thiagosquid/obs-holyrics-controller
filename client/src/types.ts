export interface SlideInfo {
  number: number;
  text: string;
  styled_text?: string;
  translations?: unknown;
  theme_id?: string;
  reference?: string;
  preview?: string | null;
}

export interface PresentationData {
  id: string;
  type: string;
  name: string;
  slide_number: number;
  total_slides: number;
  slide_type: string;
  slides: SlideInfo[];
}

export interface PresentationState {
  connected: boolean;
  connectionError?: string;
  apiVersion?: string;
  lastUpdate?: string;
  data: PresentationData | null;
}

export interface PresenterSessionInfo {
  name: string;
  permissions: string[];
}

export interface PresenterSession {
  id: string;
  token: string;
  name: string;
  permissions: string[];
  createdAt: string;
  revoked: boolean;
  blocked: boolean;
}

export interface AppSettings {
  server: {
    host: string;
    port: number;
    openBrowser: boolean;
  };
  holyrics: {
    host: string;
    port: number;
    token: string;
    pollIntervalMs: number;
    previewIntervalMs: number;
    requestTimeoutMs: number;
    stageViewEnabled: boolean;
    stageViewPort: number;
    stageViewIntervalMs: number;
  };
  security: {
    commandRateLimitMs: number;
  };
}

export interface ConnectedClient {
  socketId: string;
  type: 'admin' | 'dock' | 'presenter';
  name: string;
  ip?: string;
  connectedAt: string;
}

export interface ServerInfo {
  lanIp: string;
  port: number;
}

export type CompatibilityStatus = 'available' | 'unavailable' | 'unverified';

export interface CompatibilityFeature {
  key: string;
  name: string;
  minVersion: string;
  verified: boolean;
  implemented: boolean;
  note?: string;
  status: CompatibilityStatus;
}

export interface ServerStatus {
  status: string;
  server: { online: boolean; version?: string };
  holyrics: { connected: boolean; error?: string; version?: string };
  presentation: {
    type: string;
    name: string;
    slide_number: number;
    total_slides: number;
    slide_type: string;
  } | null;
  lastUpdate?: string;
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

export interface LyricsPlaylistItem {
  id: string;
  title: string;
  artist?: string;
  author?: string;
}

export interface MediaPlaylistItem {
  id: string;
  type: string;
  name: string;
}

export interface BibleVersion {
  key: string;
  version: string;
  title: string;
  language?: { id?: string; iso?: string; name?: string; alt_name?: string };
}

export interface BibleBook {
  id: number;
  name: string;
  abbrev: string;
}

/* ---------------------------------------------------------------------------
 * Sistema de overlays para igreja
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
  intervalMs: number;
}

export interface SocialElement extends OverlayElementBase {
  type: 'social';
  content: SocialElementContent;
}

export interface OfferingElementContent {
  label: string;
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
  activePresetId: string | null;
  updatedAt?: string;
}
