import { useCallback, useEffect, useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { DockHeader } from '../components/DockHeader';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { MessageBanner } from '../components/ui/MessageBanner';
import type { LyricsPlaylistItem } from '../types';

export default function LyricsDock() {
  const { connected, state, sendCommand, commandResult } = useSocket({});
  const [feedback, setFeedback] = useState('');
  const [playlist, setPlaylist] = useState<LyricsPlaylistItem[]>([]);
  const [playlistError, setPlaylistError] = useState('');
  const [playlistOpen, setPlaylistOpen] = useState(true);

  const data = state?.data;
  const currentSlide = data?.slides?.find((s) => s.number === data?.slide_number);
  const text = currentSlide?.text || currentSlide?.reference || data?.name || '(nenhum conteúdo)';

  const loadPlaylist = useCallback(async () => {
    try {
      const res = await fetch('/api/playlists/lyrics');
      const json = await res.json();
      if (json.status === 'ok') {
        setPlaylist(json.items || []);
        setPlaylistError('');
      } else {
        setPlaylistError(json.error || 'Erro ao carregar playlist');
      }
    } catch {
      setPlaylistError('Servidor indisponível');
    }
  }, []);

  useEffect(() => {
    loadPlaylist();
    const timer = setInterval(loadPlaylist, 10000);
    return () => clearInterval(timer);
  }, [loadPlaylist]);

  useEffect(() => {
    if (!commandResult) return;
    setFeedback(commandResult.success ? 'Comando executado' : `Falha: ${commandResult.error || 'erro'}`);
    const timer = setTimeout(() => setFeedback(''), 2500);
    return () => clearTimeout(timer);
  }, [commandResult]);

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-ohc-canvas p-3 text-ohc-text">
      <DockHeader
        title="Letras"
        subtitle="Playlist de letras"
        accent="bg-ohc-lyrics-strong"
        connected={connected}
        holyricsConnected={state?.connected ?? false}
        version={__APP_VERSION__}
      />

      <section className="overflow-hidden rounded-xl bg-ohc-surface">
        <button
          type="button"
          onClick={() => setPlaylistOpen((v) => !v)}
          aria-expanded={playlistOpen}
          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] font-semibold text-ohc-text"
        >
          <span>Playlist de letras ({playlist.length})</span>
          <span className="text-ohc-muted">{playlistOpen ? '▲' : '▼'}</span>
        </button>
        {playlistOpen && (
          <div className="space-y-1 px-2 pb-2">
            {playlistError && <MessageBanner tone="error">{playlistError}</MessageBanner>}
            {playlist.length === 0 && !playlistError && (
              <EmptyState title="Playlist vazia" hint="Conecte o Holyrics para carregar as letras." />
            )}
            {playlist.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-ohc-canvas px-2 py-1.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{item.title || '(sem título)'}</p>
                  <p className="truncate text-[11px] text-ohc-muted">{item.artist || ''}</p>
                </div>
                <Button
                  variant="success"
                  className="flex-none px-2 py-1"
                  onClick={() => sendCommand('showLyrics', { id: item.id })}
                >
                  Exibir
                </Button>
              </div>
            ))}
            <button
              type="button"
              onClick={loadPlaylist}
              className="w-full py-1 text-[11px] text-ohc-muted hover:text-ohc-text"
            >
              Atualizar playlist
            </button>
          </div>
        )}
      </section>

      <section className="flex flex-1 flex-col gap-2 rounded-xl bg-ohc-surface p-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-ohc-muted">
          <span className="truncate">{data ? data.name || data.type : 'Aguardando o Holyrics'}</span>
          <span className="flex-none">{data ? `${data.slide_number}/${data.total_slides}` : '—'}</span>
        </div>
        <p className="whitespace-pre-wrap text-lg leading-relaxed">{text}</p>
      </section>

      <div className="min-h-[1.75rem]">
        {feedback && (
          <MessageBanner tone={feedback.startsWith('Falha') ? 'error' : 'success'}>
            {feedback}
          </MessageBanner>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => sendCommand('toggleF9')}>Tela vazia</Button>
        <Button onClick={() => sendCommand('toggleF10')}>Tela preta</Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button className="py-3" onClick={() => sendCommand('previous')}>
          Anterior
        </Button>
        <Button variant="danger" className="py-3" onClick={() => sendCommand('close')}>
          Fechar
        </Button>
        <Button variant="primary" className="py-3" onClick={() => sendCommand('next')}>
          Próximo
        </Button>
      </div>
    </div>
  );
}
