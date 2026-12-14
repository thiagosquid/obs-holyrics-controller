import { useEffect, useState } from 'react';
import { useStageView } from '../hooks/useStageView';
import { useSocket } from '../hooks/useSocket';
import { DockHeader } from '../components/DockHeader';
import { Button } from '../components/ui/Button';
import { Field, controlClass } from '../components/ui/Field';
import type { BibleBook, BibleVersion } from '../types';

export default function BibleDock() {
  const [versions, setVersions] = useState<BibleVersion[]>([]);
  const [version, setVersion] = useState('');
  const [books, setBooks] = useState<BibleBook[]>([]);
  const [bookId, setBookId] = useState('');
  const [chapter, setChapter] = useState('1');
  const [verse, setVerse] = useState('1');
  const [verseEnd, setVerseEnd] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const stageView = useStageView();
  const { connected, state } = useSocket({});

  const loadBooks = async (language: string) => {
    if (!language) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/bible/books?language=${encodeURIComponent(language)}`);
      const json = await res.json();
      if (json.status === 'ok') {
        const list: BibleBook[] = json.books || [];
        setBooks(list);
        if (list.length > 0) setBookId(String(list[0].id));
      } else {
        setBooks([]);
        setMessage(json.error || 'Erro ao carregar livros.');
      }
    } catch {
      setBooks([]);
      setMessage('Servidor indisponível.');
    } finally {
      setLoading(false);
    }
  };

  const loadVersions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bible/versions');
      const json = await res.json();
      if (json.status !== 'ok') {
        setMessage(json.error || 'Erro ao carregar versões.');
        return;
      }
      const list: BibleVersion[] = json.versions || [];
      setVersions(list);
      const defaultKey = json.defaultVersion || list[0]?.key || '';
      setVersion(defaultKey);
      const selected = list.find((v) => v.key === defaultKey);
      const language =
        selected?.language?.iso || selected?.language?.id || String(defaultKey).split('_')[0];
      if (language) await loadBooks(language);
    } catch {
      setMessage('Servidor indisponível.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVersions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeVersion = (key: string) => {
    setVersion(key);
    const selected = versions.find((v) => v.key === key);
    const language = selected?.language?.iso || selected?.language?.id || key.split('_')[0];
    if (language) loadBooks(language);
  };

  const buildReference = () => {
    const book = books.find((b) => String(b.id) === bookId);
    const chapterNumber = parseInt(chapter, 10);
    const verseNumber = parseInt(verse, 10);
    if (!book || !chapterNumber || !verseNumber) return '';
    const end = parseInt(verseEnd, 10);
    const range = end && end >= verseNumber ? `-${end}` : '';
    return `${book.name} ${chapterNumber}:${verseNumber}${range}`;
  };

  const showVerse = async () => {
    const references = buildReference();
    if (!references) {
      setMessage('Selecione livro, capítulo e versículo.');
      return;
    }
    setBusy(true);
    setMessage('Abrindo versículo...');
    try {
      const res = await fetch('/api/bible/show', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          references,
          version: version || undefined,
          quick: true,
        }),
      });
      const json = await res.json();
      setMessage(
        json.status === 'ok'
          ? `${references} aberto em modo rápido. O PPT continua por baixo.`
          : json.error || 'Erro ao abrir versículo.'
      );
    } catch {
      setMessage('Servidor indisponível.');
    } finally {
      setBusy(false);
    }
  };

  const closeQuick = async () => {
    setBusy(true);
    setMessage('Fechando versículo rápido...');
    try {
      const res = await fetch('/api/bible/quick/close', { method: 'POST' });
      const json = await res.json();
      setMessage(
        json.status === 'ok'
          ? 'Versículo fechado. A apresentação anterior voltou.'
          : json.error || 'Nenhum versículo rápido ativo.'
      );
    } catch {
      setMessage('Servidor indisponível.');
    } finally {
      setBusy(false);
    }
  };

  const navigate = async (direction: 'next' | 'previous') => {
    setBusy(true);
    setMessage(direction === 'next' ? 'Próximo versículo...' : 'Versículo anterior...');
    try {
      const res = await fetch(`/api/bible/${direction}`, { method: 'POST' });
      const json = await res.json();
      setMessage(
        json.status === 'ok'
          ? direction === 'next'
            ? 'Avançou um versículo.'
            : 'Voltou um versículo.'
          : json.error || 'Nenhum versículo rápido ativo.'
      );
    } catch {
      setMessage('Servidor indisponível.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-ohc-canvas p-3 text-ohc-text">
      <DockHeader
        title="Bíblia"
        subtitle="Versículo rápido"
        accent="bg-ohc-bible-strong"
        connected={connected}
        holyricsConnected={state?.connected ?? false}
        version={__APP_VERSION__}
      />

      <div className="relative flex aspect-video max-h-44 items-center justify-center overflow-hidden rounded-lg border border-ohc-border bg-black">
        {stageView.src ? (
          <img src={stageView.src} alt="Prévia atual" className="h-full w-full object-contain" />
        ) : (
          <span className="text-[11px] text-ohc-muted">Prévia indisponível</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button block disabled={busy} onClick={() => navigate('previous')}>
          Anterior
        </Button>
        <Button block disabled={busy} onClick={() => navigate('next')}>
          Próximo
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <Field label="Versão">
          <select
            className={controlClass}
            value={version}
            onChange={(e) => changeVersion(e.target.value)}
            disabled={loading || versions.length === 0}
          >
            {versions.map((v) => (
              <option key={v.key} value={v.key}>
                {v.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Livro">
          <select
            className={controlClass}
            value={bookId}
            onChange={(e) => setBookId(e.target.value)}
            disabled={loading || books.length === 0}
          >
            {books.map((b) => (
              <option key={b.id} value={String(b.id)}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-3 gap-2">
          <Field label="Capítulo">
            <input
              className={controlClass}
              type="number"
              min={1}
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
            />
          </Field>
          <Field label="Versículo">
            <input
              className={controlClass}
              type="number"
              min={1}
              value={verse}
              onChange={(e) => setVerse(e.target.value)}
            />
          </Field>
          <Field label="Até (opcional)">
            <input
              className={controlClass}
              type="number"
              min={1}
              value={verseEnd}
              onChange={(e) => setVerseEnd(e.target.value)}
            />
          </Field>
        </div>

        <p className="text-[11px] text-ohc-muted">
          Referência: <span className="text-ohc-text">{buildReference() || '—'}</span>
        </p>
      </div>

      <div className="mt-auto grid grid-cols-1 gap-2">
        <Button variant="primary" block className="py-2.5" disabled={busy || loading} onClick={showVerse}>
          Exibir versículo
        </Button>
        <Button variant="warn" block className="py-2" disabled={busy} onClick={closeQuick}>
          Fechar versículo rápido
        </Button>
      </div>

      <div className="min-h-[2.5rem] text-[11px] text-ohc-muted">{message}</div>
    </div>
  );
}
