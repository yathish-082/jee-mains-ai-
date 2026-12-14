import React, { useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Eye,
  EyeOff,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { inferSourceKindFromUrl } from '../services/youtubeService';
import { ResourceSourceKind, Subject } from '../types/jee';

export const YouTubeSourcesView: React.FC = () => {
  const {
    youtubeApiKey,
    setYoutubeApiKey,
    sources,
    addSource,
    removeSource,
    fetchSourceMetadata,
    syllabus,
  } = useApp();

  const [activeSubject, setActiveSubject] = useState<Subject>('Physics');
  const [showKey, setShowKey] = useState(false);
  const [chapterFilter, setChapterFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');

  // Form states
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [kind, setKind] = useState<ResourceSourceKind>('channel');
  const [description, setDescription] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [topicTags, setTopicTags] = useState('');
  const [isPreferred, setIsPreferred] = useState(true);
  const [fetchingId, setFetchingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const subjectChapters = syllabus.chapters
    .filter((c) => c.subject === activeSubject)
    .sort((a, b) => a.unitNumber - b.unitNumber);

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!url.trim() || !title.trim()) {
      setFormError('Please provide both a source title and a valid URL.');
      return;
    }
    try {
      new URL(url.trim());
    } catch {
      setFormError('Please enter a valid URL starting with https://');
      return;
    }

    const ch = syllabus.chapters.find((c) => c.id === chapterId);
    addSource({
      subject: activeSubject,
      kind,
      title: title.trim(),
      url: url.trim(),
      description: description.trim(),
      chapterId: ch?.id,
      chapterName: ch?.name,
      topicTags: topicTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      isPreferred,
    });

    setTitle('');
    setUrl('');
    setDescription('');
    setChapterId('');
    setTopicTags('');
  };

  const handleFetchMetadata = async (id: string) => {
    setFetchingId(id);
    try {
      await fetchSourceMetadata(id);
    } finally {
      setFetchingId(null);
    }
  };

  const subjectSources = sources.filter((s) => {
    if (s.subject !== activeSubject) return false;
    if (chapterFilter && s.chapterId !== chapterFilter) return false;
    if (topicFilter.trim()) {
      const q = topicFilter.toLowerCase();
      const matchesSource =
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.topicTags.some((t) => t.toLowerCase().includes(q));
      const matchesVideo = s.videos.some(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q)
      );
      return matchesSource || matchesVideo;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            YouTube Channels & Educational Sources
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Curate your own Physics, Chemistry, and Mathematics YouTube
            channels, playlists, videos, courses, and educational websites.
            Metadata is retrieved strictly via the official YouTube Data API v3.
          </p>
        </div>

        {/* YouTube Data API Key (In Memory Only) */}
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label
              htmlFor="yt-api-key"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
            >
              YouTube Data API v3 Key (In-Memory Only):
            </label>
            <div className="relative flex-1 max-w-md">
              <input
                id="yt-api-key"
                type={showKey ? 'text' : 'password'}
                placeholder="Enter YouTube Data API v3 key (optional for saved links)"
                value={youtubeApiKey}
                onChange={(e) => setYoutubeApiKey(e.target.value)}
                autoComplete="off"
                className="w-full pr-9 pl-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                title={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
          <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              Browser-side API calls expose credentials to the browser runtime
              and are not suitable for protecting production secrets. Keys are
              kept in memory only and never saved or exported. Public YouTube Data
              API keys retrieve video titles, descriptions, thumbnails, and
              durations—third-party captions/transcripts are not accessible
              without channel-owner OAuth.
            </span>
          </div>
        </div>
      </header>

      {/* Three Subject Source Sections Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          {(['Physics', 'Chemistry', 'Mathematics'] as Subject[]).map((subj) => {
            const count = sources.filter((s) => s.subject === subj).length;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  setActiveSubject(subj);
                  setChapterFilter('');
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                  activeSubject === subj
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {subj} Sources ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={chapterFilter}
            onChange={(e) => setChapterFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="">All Chapters</option>
            {subjectChapters.map((c) => (
              <option key={c.id} value={c.id}>
                Unit {c.unitNumber}: {c.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter videos or topics..."
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-52"
            />
          </div>
        </div>
      </div>

      {/* Add Source Form */}
      <form
        onSubmit={handleAddSource}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Add {activeSubject} Resource
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <input
            type="text"
            placeholder="Source / Channel / Course Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            type="url"
            placeholder="https://youtube.com/@... or playlist / course URL"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setKind(inferSourceKindFromUrl(e.target.value));
            }}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as ResourceSourceKind)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="channel">YouTube Channel</option>
            <option value="playlist">YouTube Playlist</option>
            <option value="video">Individual YouTube Video</option>
            <option value="course">Course URL</option>
            <option value="website">Educational Website</option>
          </select>
          <select
            value={chapterId}
            onChange={(e) => setChapterId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="">General {activeSubject} (All Chapters)</option>
            {subjectChapters.map((c) => (
              <option key={c.id} value={c.id}>
                Unit {c.unitNumber}: {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            placeholder="Short description (e.g., Full Mechanics derivations & JEE Main revision)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            type="text"
            placeholder="Topic tags (comma-separated, e.g. Electrostatics, Gauss Law)"
            value={topicTags}
            onChange={(e) => setTopicTags(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>

        {formError && (
          <div className="text-xs text-red-700 dark:text-red-400">
            {formError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={isPreferred}
              onChange={(e) => setIsPreferred(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700"
            />
            Prioritize this source when planning and generating notes
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            <Plus className="w-3.5 h-3.5" />
            Add {activeSubject} Source
          </button>
        </div>
      </form>

      {/* Sources List */}
      {subjectSources.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-2">
          <PlayCircle className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No {activeSubject} Sources Added Yet
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Add your preferred YouTube channels, playlists, courses, or
            educational reference websites above. We never invent YouTube links.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {subjectSources.map((src) => {
            const isYouTube =
              src.kind === 'channel' ||
              src.kind === 'playlist' ||
              src.kind === 'video';

            return (
              <div
                key={src.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {src.subject} · {src.kind}
                      {src.chapterName ? ` · ${src.chapterName}` : ''}
                      {src.isPreferred ? ' · Preferred' : ''}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {src.title}
                    </h3>
                    {src.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {src.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 hover:underline break-all"
                      >
                        {src.url}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isYouTube && (
                      <button
                        type="button"
                        disabled={fetchingId === src.id}
                        onClick={() => handleFetchMetadata(src.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            fetchingId === src.id ? 'animate-spin' : ''
                          }`}
                        />
                        Fetch YouTube Metadata
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeSource(src.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      title="Remove source"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {src.fetchError && (
                  <div className="p-3 rounded-lg note-hl-warning text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{src.fetchError}</span>
                  </div>
                )}

                {src.videos.length > 0 && (
                  <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Fetched {src.videos.length} video(s) via YouTube Data API
                      v3 · Transcript access unavailable via public API key
                      (using title &amp; description metadata)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {src.videos.map((v) => (
                        <a
                          key={v.id}
                          href={v.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden hover:border-slate-400 dark:hover:border-slate-600 transition-colors flex flex-col"
                        >
                          {v.thumbnailUrl && (
                            <div className="relative aspect-video bg-slate-100 dark:bg-slate-950 overflow-hidden">
                              <img
                                src={v.thumbnailUrl}
                                alt={v.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              {v.duration && (
                                <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 text-[11px] font-mono bg-slate-950/85 text-white rounded tabular-nums">
                                  {v.duration}
                                </span>
                              )}
                            </div>
                          )}
                          <div className="p-3 space-y-1 flex-1">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 group-hover:text-sky-700 dark:group-hover:text-sky-400">
                              {v.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {v.channelName}
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
