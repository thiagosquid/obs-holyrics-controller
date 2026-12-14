import type { BibleBook, BibleVersion } from '../../types';
import { cardClass, inputClass, labelClass } from './classes';

type LibraryTab = 'songs' | 'verse' | 'texts';

interface LibraryItem {
  id: string;
  title: string;
  artist?: string;
  folder?: string;
}

interface Props {
  libraryTab: LibraryTab;
  onLibraryTab: (tab: LibraryTab) => void;
  libraryQuery: string;
  onLibraryQuery: (value: string) => void;
  libraryResults: LibraryItem[];
  libraryMessage: string;
  onSearch: () => void;
  onShowItem: (id: string) => void;
  bibleVersions: BibleVersion[];
  bibleVersion: string;
  onBibleVersion: (key: string) => void;
  bibleBooks: BibleBook[];
  bibleBookId: string;
  onBibleBookId: (id: string) => void;
  bibleChapter: string;
  onBibleChapter: (value: string) => void;
  bibleVerse: string;
  onBibleVerse: (value: string) => void;
  bibleVerseEnd: string;
  onBibleVerseEnd: (value: string) => void;
  bibleLoading: boolean;
  verseQuick: boolean;
  onVerseQuick: (value: boolean) => void;
  reference: string;
  onShowVerse: () => void;
}

/** Iniciar apresentação: busca na biblioteca do Holyrics ou versículo rápido. */
export function IniciarSection({
  libraryTab,
  onLibraryTab,
  libraryQuery,
  onLibraryQuery,
  libraryResults,
  libraryMessage,
  onSearch,
  onShowItem,
  bibleVersions,
  bibleVersion,
  onBibleVersion,
  bibleBooks,
  bibleBookId,
  onBibleBookId,
  bibleChapter,
  onBibleChapter,
  bibleVerse,
  onBibleVerse,
  bibleVerseEnd,
  onBibleVerseEnd,
  bibleLoading,
  verseQuick,
  onVerseQuick,
  reference,
  onShowVerse,
}: Props) {
  return (
    <section className={cardClass}>
      <h2 className="font-semibold">Iniciar apresentação</h2>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['songs', 'Músicas'],
            ['verse', 'Versículo'],
            ['texts', 'Textos'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => onLibraryTab(key)}
            className={`px-3 py-1.5 rounded text-sm ${libraryTab === key ? 'bg-ohc-primary' : 'bg-ohc-surface2 hover:bg-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {libraryTab === 'verse' ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className={labelClass}>Versão</label>
              <select
                className={inputClass}
                value={bibleVersion}
                onChange={(e) => onBibleVersion(e.target.value)}
              >
                {bibleVersions.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Livro</label>
              <select
                className={inputClass}
                value={bibleBookId}
                onChange={(e) => onBibleBookId(e.target.value)}
              >
                {bibleBooks.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Capítulo</label>
              <input
                className={inputClass}
                type="number"
                min={1}
                value={bibleChapter}
                onChange={(e) => onBibleChapter(e.target.value)}
              />
            </div>
            <div>
              <label className={labelClass}>Versículo</label>
              <input
                className={inputClass}
                type="number"
                min={1}
                value={bibleVerse}
                onChange={(e) => onBibleVerse(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <div className="w-full sm:w-44">
              <label className={labelClass}>Até o versículo (opcional)</label>
              <input
                className={inputClass}
                type="number"
                min={1}
                value={bibleVerseEnd}
                onChange={(e) => onBibleVerseEnd(e.target.value)}
              />
            </div>
            <button
              onClick={onShowVerse}
              className="bg-ohc-primary hover:bg-sky-800 px-4 py-2 rounded text-sm whitespace-nowrap"
            >
              Exibir versículo
            </button>
            <div className="text-xs text-ohc-muted sm:ml-2">
              Referência: <span className="text-ohc-text">{reference || '—'}</span>
              {bibleLoading ? ' (carregando livros...)' : ''}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-ohc-text">
            <input
              type="checkbox"
              checked={verseQuick}
              onChange={(e) => onVerseQuick(e.target.checked)}
            />
            Abrir como apresentação rápida (mantém a apresentação atual, ex.: PPT)
          </label>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className={inputClass}
            value={libraryQuery}
            onChange={(e) => onLibraryQuery(e.target.value)}
            placeholder={
              libraryTab === 'songs'
                ? 'Buscar música pelo título, letra ou artista'
                : 'Buscar texto pelo título'
            }
            onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          />
          <button
            onClick={onSearch}
            className="bg-ohc-primary hover:bg-sky-800 px-4 py-2 rounded text-sm whitespace-nowrap"
          >
            Buscar
          </button>
        </div>
      )}

      <p className="text-xs text-ohc-muted">
        {libraryTab === 'verse'
          ? 'Selecione a versão, o livro, o capítulo e o versículo. O nome do livro segue o idioma da versão escolhida.'
          : 'A busca consulta a API oficial do Holyrics (SearchLyrics / SearchText).'}
      </p>

      {libraryMessage && <p className="text-xs text-ohc-text">{libraryMessage}</p>}

      {libraryTab !== 'verse' && libraryResults.length > 0 && (
        <div className="space-y-1 max-h-72 overflow-auto">
          {libraryResults.map((item) => (
            <div
              key={item.id}
              className="bg-ohc-canvas p-2 rounded flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{item.title || '(sem título)'}</div>
                <div className="text-xs text-ohc-muted truncate">{item.artist || item.folder || ''}</div>
              </div>
              <button
                onClick={() => onShowItem(item.id)}
                className="bg-ohc-success-bg hover:bg-green-900 px-3 py-1.5 rounded text-xs flex-shrink-0"
              >
                Exibir
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
