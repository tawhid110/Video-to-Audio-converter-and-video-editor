import React from 'react';
import {Check, Download, Save, Trash2} from 'lucide-react';
import {EmptyState} from '../../../shared/components/EmptyState';
import {FileDropzone} from '../../../shared/components/FileDropzone';
import {formatBytes} from '../../../shared/utils/formatters';
import {GENRE_SUGGESTIONS} from '../logic';
import {useId3Editor} from '../hooks/useId3Editor';
import {Id3CoverArtPanel} from './Id3CoverArtPanel';

export const Id3EditorView: React.FC = () => {
  const {
    mp3File,
    form,
    setForm,
    coverArt,
    output,
    isSaving,
    errorMessage,
    loadMp3Files,
    selectCoverImage,
    clearCoverArt,
    loadSampleMp3,
    writeAndPrepareDownload,
    downloadTaggedMp3,
    resetAll,
  } = useId3Editor();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
          MP3 Tag & Cover Art Editor
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Inspect and write pure-JavaScript ID3v2.3 frames and embedded album artwork instantaneously offline.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </div>
      )}

      <FileDropzone
        accept="audio/mpeg,.mp3"
        multiple={false}
        title="Drop an MP3 file to edit ID3v2 tags"
        description="Reads existing TIT2, TPE1, TALB, TYER, TRCK, TCON, COMM, and APIC artwork frames"
        onFilesSelected={loadMp3Files}
        sampleActionLabel={mp3File ? 'Load Sample MP3' : undefined}
        onLoadSample={mp3File ? loadSampleMp3 : undefined}
      />

      {mp3File ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              writeAndPrepareDownload();
            }}
            className="rounded-2xl border border-blue-200/80 bg-white p-6 space-y-5 dark:border-blue-400/12 dark:bg-[#15223b]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {mp3File.name}
                </h2>
                <p className="tabular-metric mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Source size: {formatBytes(mp3File.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={resetAll}
                aria-label="Clear loaded MP3 file"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="id3-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Track Title
                </label>
                <input
                  id="id3-title"
                  type="text"
                  value={form.title}
                  onChange={(event) => setForm({...form, title: event.target.value})}
                  placeholder="e.g. Midnight Tape"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="id3-artist" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Artist(s)
                </label>
                <input
                  id="id3-artist"
                  type="text"
                  value={form.artist}
                  onChange={(event) => setForm({...form, artist: event.target.value})}
                  placeholder="Comma-separated artists"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="id3-album" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Album
                </label>
                <input
                  id="id3-album"
                  type="text"
                  value={form.album}
                  onChange={(event) => setForm({...form, album: event.target.value})}
                  placeholder="Album title"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="id3-genre" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Genre
                </label>
                <input
                  id="id3-genre"
                  list="id3-genre-list"
                  type="text"
                  value={form.genre}
                  onChange={(event) => setForm({...form, genre: event.target.value})}
                  placeholder="Ambient, Electronic, Podcast..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <datalist id="id3-genre-list">
                  {GENRE_SUGGESTIONS.map((genre) => (
                    <option key={genre} value={genre} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="id3-year" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Release Year
                </label>
                <input
                  id="id3-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={form.year}
                  onChange={(event) => setForm({...form, year: event.target.value})}
                  placeholder="2026"
                  className="tabular-metric mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="id3-track" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Track Number
                </label>
                <input
                  id="id3-track"
                  type="text"
                  value={form.track}
                  onChange={(event) => setForm({...form, track: event.target.value})}
                  placeholder="1/10"
                  className="tabular-metric mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="id3-comment" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Comment / Notes
              </label>
              <textarea
                id="id3-comment"
                rows={2}
                value={form.comment}
                onChange={(event) => setForm({...form, comment: event.target.value})}
                placeholder="Production notes or credits"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {isSaving ? 'Writing ID3v2 Frames...' : 'Write Tags & Prepare MP3'}
              </button>

              {output && (
                <button
                  type="button"
                  onClick={downloadTaggedMp3}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download {output.filename}
                </button>
              )}
            </div>

            {output && (
              <div
                data-testid="id3-verified-output"
                className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Verified ID3v2.3 Output · <span className="tabular-metric">{formatBytes(output.size)}</span>
                </div>
                <p className="mt-1 text-emerald-800/90 dark:text-emerald-300/90">
                  {output.verifiedTags.title || 'Untitled'}
                  {output.verifiedTags.artist ? ` · ${output.verifiedTags.artist}` : ''}
                  {output.verifiedTags.album ? ` · ${output.verifiedTags.album}` : ''}
                  {output.verifiedTags.year ? ` (${output.verifiedTags.year})` : ''}
                  {output.hasCoverArt ? ' · Cover artwork embedded' : ''}
                </p>
              </div>
            )}
          </form>

          <Id3CoverArtPanel
            coverArt={coverArt}
            onSelectImage={selectCoverImage}
            onClearImage={clearCoverArt}
          />
        </div>
      ) : (
        <EmptyState
          title="No MP3 file selected"
          description="Drop any .mp3 file above to inspect and rewrite its ID3v2 metadata and cover artwork, or load a sample MP3 with artwork."
          actionLabel="Load Sample MP3"
          onAction={loadSampleMp3}
        />
      )}
    </div>
  );
};
