import { useCallback, useEffect, useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useStageView } from '../hooks/useStageView';
import { DockHeader } from '../components/DockHeader';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { MessageBanner } from '../components/ui/MessageBanner';
import { controlClass } from '../components/ui/Field';
import type { MediaPlaylistItem } from '../types';

const TYPE_LABEL: Record<string, string> = {
  song: 'Música',
  verse: 'Versículo',
  text: 'Texto',
  audio: 'Áudio',
  video: 'Vídeo',
  image: 'Imagem',
  file: 'Arquivo',
  announcement: 'Anúncio',
  automatic_presentation: 'Apresentação automática',
  countdown: 'Contagem regressiva',
  uri: 'URL',
};

export default function SlidesDock() {
  const { connected, state, sendCommand, commandResult } = useSocket({});
  const stageView = useStageView();
  const [gotoValue, setGotoValue] = useState('');
  const [feedback, setFeedback] = useState('');
  const [playlist, setPlaylist] = useState<MediaPlaylistItem[]>([]);
  const [playlistError, setPlaylistError] = useState('');
  const [playlistOpen, setPlaylistOpen] = useState(true);
  const data = state?.data;

  useEffect(() => {
    if (!commandResult) return;
    setFeedback(commandResult.success ? 'Comando executado' : `Falha: ${commandResult.error || 'erro'}`);
    const timer = setTimeout(() => setFeedback(''), 2500);
    return () => clearTimeout(timer);
  }, [commandResult]);

  const loadPlaylist = useCallback(async () => {
    try {
      const res = await fetch('/api/playlists/media');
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

  const currentSlide = data?.slides?.find((s) => s.number === data?.slide_number);
  const prevSlide = data?.slides?.find((s) => s.number === (data?.slide_number ?? 0) - 1);
  const nextSlide = data?.slides?.find((s) => s.number === (data?.slide_number ?? 0) + 1);

  const previewUrl = (preview?: string | null) => {
    if (!preview) return undefined;
    return preview.startsWith('data:') ? preview : `data:image/jpeg;base64,${preview}`;
  };

  const handleGoto = () => {
    const idx = parseInt(gotoValue, 10);
    if (!isNaN(idx) && data) {
      sendCommand('gotoIndex', { index: idx - 1 });
      setGotoValue('');
    }
  };

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-ohc-canvas p-3 text-ohc-text">
      <DockHeader
        title="Slides"
        subtitle="Playlist de mídia"
        accent="bg-ohc-slides-strong"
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
          <span>Playlist de mídia ({playlist.length})</span>
          <span className="text-ohc-muted">{playlistOpen ? '▲' : '▼'}</span>
        </button>
        {playlistOpen && (
          <div className="space-y-1 px-2 pb-2">
            {playlistError && <MessageBanner tone="error">{playlistError}</MessageBanner>}
            {playlist.length === 0 && !playlistError && (
              <EmptyState title="Playlist vazia" hint="Adicione mídias no Holyrics para exibi-las aqui." />
            )}
            {playlist.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-ohc-canvas px-2 py-1.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{item.name || '(sem nome)'}</p>
                  <p className="truncate text-[11px] text-ohc-muted">{TYPE_LABEL[item.type] || item.type}</p>
                </div>
                <Button
                  variant="success"
                  className="flex-none px-2 py-1"
                  onClick={() => sendCommand('showMedia', { id: item.id })}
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
            <p className="px-1 text-[11px] leading-tight text-ohc-muted">
              Arquivos externos (PPT/ODP) podem abrir em outro programa e não ser controláveis pela API.
            </p>
          </div>
        )}
      </section>

      <section className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-ohc-surface p-2">
        {stageView.src ? (
          <img
            src={stageView.src}
            alt="Prévia do Holyrics"
            className="max-h-48 w-full rounded-lg border border-ohc-border object-contain"
          />
        ) : currentSlide?.preview ? (
          <img
            src={previewUrl(currentSlide.preview)}
            alt="Slide atual"
            className="max-h-48 w-full rounded-lg border border-ohc-border object-contain"
          />
        ) : (
          <p className="py-8 text-[13px] text-ohc-muted">Sem prévia disponível</p>
        )}

        <p className="text-[11px] text-ohc-muted">
          {stageView.src
            ? 'Prévia do Holyrics (stage view, 1280x720)'
            : stageView.error
              ? `Stage view: ${stageView.error}`
              : 'Prévia da API do Holyrics'}
        </p>

        <div className="flex w-full justify-center gap-2">
          {prevSlide?.preview && (
            <img
              src={previewUrl(prevSlide.preview)}
              alt="Anterior"
              className="h-16 rounded-lg border border-ohc-border opacity-70"
            />
          )}
          {nextSlide?.preview && (
            <img
              src={previewUrl(nextSlide.preview)}
              alt="Próximo"
              className="h-16 rounded-lg border border-ohc-border opacity-70"
            />
          )}
        </div>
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

      <div className="flex gap-2">
        <input
          type="number"
          min={1}
          value={gotoValue}
          onChange={(e) => setGotoValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleGoto()}
          placeholder="Ir para slide"
          className={`${controlClass} flex-1`}
        />
        <Button variant="primary" className="px-3" onClick={handleGoto}>
          Ir
        </Button>
      </div>
    </div>
  );
}
