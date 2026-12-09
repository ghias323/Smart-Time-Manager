import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  AndroidFileCategory,
  downloadAndroidProjectZip,
} from '../data/androidProjectManifest';

const CATEGORIES: Array<'All' | AndroidFileCategory> = [
  'All',
  'Scheduling & Audio Engine',
  'Room & DataStore',
  'Jetpack Compose UI',
  'Manifest & Resources',
  'Unit Tests',
  'Guide & Gradle',
];

export const AndroidCodeView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | AndroidFileCategory>('All');
  const [selectedPath, setSelectedPath] = useState<string>(ANDROID_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const filteredFiles = useMemo(() => {
    if (selectedCategory === 'All') return ANDROID_PROJECT_FILES;
    return ANDROID_PROJECT_FILES.filter((f) => f.category === selectedCategory);
  }, [selectedCategory]);

  const activeFile = useMemo(
    () =>
      ANDROID_PROJECT_FILES.find((f) => f.path === selectedPath) ??
      filteredFiles[0] ??
      ANDROID_PROJECT_FILES[0],
    [selectedPath, filteredFiles]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some embedded frames
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Native Android Studio Kotlin Project &amp; APK Guide
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Complete Kotlin, Jetpack Compose, Room, DataStore, AlarmManager, BroadcastReceiver, and JUnit4 source code ready for Android Studio.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {downloading ? 'Packaging ZIP...' : 'Download Android Project (.zip)'}
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              const firstMatch =
                cat === 'All'
                  ? ANDROID_PROJECT_FILES[0]
                  : ANDROID_PROJECT_FILES.find((f) => f.category === cat);
              if (firstMatch) setSelectedPath(firstMatch.path);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Split Explorer + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <nav
          aria-label="Android project files"
          className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 max-h-[620px] overflow-y-auto space-y-1"
        >
          {filteredFiles.map((file) => {
            const isSelected = file.path === activeFile.path;
            const shortName = file.path.split('/').pop() ?? file.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors flex items-start gap-2.5 ${
                  isSelected
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <FileCode2 className="w-4 h-4 shrink-0 mt-0.5 opacity-75" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{shortName}</p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    {file.path}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="lg:col-span-8 rounded-2xl bg-slate-950 text-slate-100 border border-slate-800 overflow-hidden flex flex-col max-h-[620px]">
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-mono text-slate-200 truncate">{activeFile.path}</p>
              <p className="text-[11px] text-slate-400 truncate">{activeFile.description}</p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy File'}
            </button>
          </div>
          <pre className="p-4 overflow-auto text-xs font-mono leading-relaxed text-slate-200 flex-1">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>

      {/* Build & Install APK Steps */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-5 h-5 text-teal-700 dark:text-teal-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Building &amp; Installing the Signed APK Locally
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Binary APK compilation requires the Android SDK &amp; Gradle toolchain. Download the ZIP archive above, then run these steps on your computer with Android Studio Ladybug (or newer):
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <p className="font-semibold text-slate-900 dark:text-slate-100">1. Open &amp; Sync Gradle</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Unzip SmartScheduledSilentMode-Android.zip, open the folder in Android Studio, and run unit tests with <code className="font-mono">./gradlew testDebugUnitTest</code>.
            </p>
          </div>
          <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <p className="font-semibold text-slate-900 dark:text-slate-100">2. Generate Signed APK</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Choose Build &rarr; Generate Signed Bundle / APK &rarr; APK, create a .jks keystore, select the release variant, or run <code className="font-mono">./gradlew assembleRelease</code>.
            </p>
          </div>
          <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <p className="font-semibold text-slate-900 dark:text-slate-100">3. Install &amp; Grant DND</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Install via <code className="font-mono">adb install -r app/build/outputs/apk/release/app-release.apk</code>, then open Settings inside the app to grant Do Not Disturb Access.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
