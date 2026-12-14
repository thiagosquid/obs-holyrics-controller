export type AdminSection = 'operar' | 'iniciar' | 'pessoas' | 'config' | 'logs';

export const ADMIN_NAV: Array<{ key: AdminSection; label: string; short: string }> = [
  { key: 'operar', label: 'Operar', short: 'Operar' },
  { key: 'iniciar', label: 'Iniciar', short: 'Iniciar' },
  { key: 'pessoas', label: 'Pessoas', short: 'Pessoas' },
  { key: 'config', label: 'Configuração', short: 'Config' },
  { key: 'logs', label: 'Logs', short: 'Logs' },
];
