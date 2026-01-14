import React, { useState, useEffect } from 'react';
import { Module, Lesson, COURSE_CONTENT } from '../data/courseData';
import { PlayCircle, Lock, MonitorPlay, ChevronRight, ChevronDown, CheckCircle2, Sparkles, Settings, ArrowLeft } from 'lucide-react';
import { getUserVideos, VideoTranslation } from '../services/databaseService';

interface CourseLibraryProps {
  onSelectLesson: (lesson: Lesson) => void;
  onBack: () => void;
  onOpenSettings?: () => void;
}

const CourseLibrary: React.FC<CourseLibraryProps> = ({ onSelectLesson, onBack, onOpenSettings }) => {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({ "m1": true });
  const [cachedFiles, setCachedFiles] = useState<Set<string>>(new Set());
  const [userVideos, setUserVideos] = useState<VideoTranslation[]>([]);
  const [userId, setUserId] = useState<string>('anon');

  useEffect(() => {
      try {
          const raw = localStorage.getItem('user_profile');
          const u = raw ? JSON.parse(raw) : null;
          setUserId(u?.sub || u?.id || 'anon');
      } catch {}

      // Load cached files to show status
      const loadCache = async () => {
          try {
              const cacheService = await import('../services/cacheService');
              const files = await cacheService.getAllCachedFilenames();
              if (files && files.length > 0) {
                 setCachedFiles(new Set(files));
              }
          } catch (e) {
              console.error("Failed to load cache index", e);
          }
      };
      
      // Load user videos from database
      const loadUserVideos = async () => {
          try {
              const videos = await getUserVideos();
              setUserVideos(videos);
              // Also add to cached files set for UI display
              const videoFilenames = videos.map(v => v.fileName);
              setCachedFiles(prev => new Set([...prev, ...videoFilenames]));
          } catch (e) {
              console.error("Failed to load user videos", e);
          }
      };
      
      loadCache();
      loadUserVideos();
  }, []);

  const toggleModule = (modId: string) => {
    setExpandedModules(prev => ({ ...prev, [modId]: !prev[modId] }));
  };

  const getUrlFilename = (videoUrl?: string): string | null => {
      if (!videoUrl) return null;
      try {
          const filename = decodeURIComponent(videoUrl.split('/').pop() || "");
          return filename || null;
      } catch {
          return null;
      }
  };

  const isReasonableDurationLabel = (s: string): boolean => {
      // Accept "MM:SS", "H:MM:SS", "HH:MM:SS", "50 min"
      return /^\d{1,2}:\d{2}(:\d{2})?$/.test(s.trim()) || /^\d+\s*min$/i.test(s.trim());
  };

  const parseTimeToSeconds = (timeStr: string): number => {
      const parts = timeStr.split(':').map((p) => Number(p));
      if (parts.some((n) => Number.isNaN(n))) return 0;
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      return 0;
  };

  const formatDuration = (seconds: number): string => {
      const s = Math.max(0, Math.floor(seconds));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
      return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const findVideoForLesson = (lesson: Lesson): VideoTranslation | null => {
      const byTitle = userVideos.find(v => v.title === lesson.title);
      if (byTitle) return byTitle;
      const filename = getUrlFilename(lesson.videoUrl);
      if (filename) {
          const byFile = userVideos.find(v => v.fileName === filename);
          if (byFile) return byFile;
      }
      return null;
  };

  const isLessonCached = (lesson: Lesson) => {
      // If courseData already contains translation data, treat as ready
      if (lesson.data) return true;
      // If a DB video exists for this lesson, treat as ready
      if (findVideoForLesson(lesson)) return true;
      // Fallback: IndexedDB filename check
      const filename = getUrlFilename(lesson.videoUrl);
      return filename ? cachedFiles.has(filename) : false;
  };

  const getDurationForLesson = (lesson: Lesson): string | null => {
      // Prefer DB duration (more reliable than manual strings)
      const v = findVideoForLesson(lesson);
      if (v?.durationLabel) return v.durationLabel;

      // Fallback: derive from embedded translation data (last subtitle endTime)
      if (lesson.data?.subtitles?.length) {
          const last = lesson.data.subtitles[lesson.data.subtitles.length - 1];
          const end = parseTimeToSeconds(last.endTime);
          if (end > 0) return formatDuration(end);
      }

      // Finally: use courseData duration only if it looks like a duration
      if (lesson.duration && isReasonableDurationLabel(lesson.duration)) return lesson.duration;

      return null;
  };

  const getProgressForLesson = (lesson: Lesson): number | null => {
      // Prefer DB progress if the lesson matches a stored video
      const byTitle = userVideos.find(v => v.title === lesson.title);
      if (typeof byTitle?.progressSeconds === 'number') return byTitle.progressSeconds;

      if (lesson.videoUrl) {
          try {
              const filename = decodeURIComponent(lesson.videoUrl.split('/').pop() || "");
              const byFile = userVideos.find(v => v.fileName === filename);
              if (typeof byFile?.progressSeconds === 'number') return byFile.progressSeconds;
          } catch {}
      }

      // Fallback local progress (works even if DB row not found)
      try {
          const key = `watch_progress:${userId}:${lesson.title}`;
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          if (typeof parsed?.seconds === 'number') return parsed.seconds;
      } catch {}
      return null;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-8 font-sans">
      <div className="max-w-5xl mx-auto">
        <header className="mb-12 flex items-center justify-between">
            <div>
                 <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white mb-4 transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Back to Home
                 </button>
                 <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent mb-2">
                    Thư Viện Khóa Học
                 </h1>
                 <p className="text-gray-400">ZBrush Masterclass - Bilingual Edition</p>
            </div>
            
            <button 
                onClick={onOpenSettings}
                className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors group"
                title="Settings"
            >
                <Settings className="w-5 h-5 text-gray-400 group-hover:text-white" />
            </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Main Content List */}
            <div className="md:col-span-2 space-y-6">
                {COURSE_CONTENT.map((module) => (
                    <div key={module.id} className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
                        <button 
                            onClick={() => toggleModule(module.id)}
                            className="w-full flex items-center justify-between p-6 hover:bg-white/5 transition-colors text-left"
                        >
                            <h3 className="text-xl font-bold text-gray-200">{module.title}</h3>
                            {expandedModules[module.id] ? <ChevronDown className="text-gray-500" /> : <ChevronRight className="text-gray-500" />}
                        </button>
                        
                        {expandedModules[module.id] && (
                            <div className="border-t border-white/5">
                                {module.lessons.map((lesson, idx) => {
                                    const isCached = isLessonCached(lesson);
                                    const durationLabel = getDurationForLesson(lesson);
                                    const progressSeconds = getProgressForLesson(lesson);
                                    
                                    return (
                                    <div 
                                        key={lesson.id}
                                        onClick={() => onSelectLesson(lesson)}
                                        className={`p-5 flex items-center gap-4 hover:bg-indigo-500/10 cursor-pointer transition-colors group border-b border-white/5 last:border-0 ${isCached ? 'bg-indigo-900/10' : ''}`}
                                    >
                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all font-bold text-sm ${isCached ? 'bg-green-500/20 text-green-400 shadow-[0_0_10px_rgba(74,222,128,0.2)]' : 'bg-white/5 text-gray-400 group-hover:bg-indigo-500 group-hover:text-white'}`}>
                                            {isCached ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h4 className={`font-semibold transition-colors ${isCached ? 'text-indigo-200' : 'text-gray-200 group-hover:text-white'}`}>
                                                    {lesson.title}
                                                </h4>
                                                {isCached && (
                                                    <span className="text-[10px] font-bold bg-gradient-to-r from-green-900 to-emerald-900 text-green-300 px-2 py-0.5 rounded border border-green-700/50 flex items-center gap-1">
                                                        <Sparkles className="w-3 h-3" /> AI Ready
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{lesson.description}</p>
                                            {progressSeconds && progressSeconds > 1 && (
                                                <p className="text-[10px] text-indigo-300 font-mono mt-1">
                                                    Continue at {Math.floor(progressSeconds / 60)}:{Math.floor(progressSeconds % 60).toString().padStart(2, '0')}
                                                </p>
                                            )}
                                        </div>
                                        {durationLabel && (
                                            <div className="flex items-center gap-2 text-xs text-gray-500 font-mono bg-black/20 px-3 py-1 rounded-full">
                                                <PlayCircle className="w-3 h-3" />
                                                {durationLabel}
                                            </div>
                                        )}
                                    </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Sidebar Stats */}
            <div className="space-y-6">
                <div className="bg-gradient-to-br from-indigo-900/20 to-purple-900/20 border border-indigo-500/20 rounded-2xl p-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <MonitorPlay className="w-5 h-5 text-indigo-400" />
                        Tiến độ học tập
                    </h3>
                    <div className="w-full bg-black/40 h-2 rounded-full mb-2 overflow-hidden">
                        <div className="bg-indigo-500 h-full w-[0%]"></div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-400">
                        <span>0% Hoàn thành</span>
                        <span>0/{COURSE_CONTENT.reduce((acc, m) => acc + m.lessons.length, 0)} Bài</span>
                    </div>
                </div>

                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center">
                    <p className="text-gray-400 text-sm mb-4">Bạn chưa bắt đầu bài học nào.</p>
                    <button className="w-full py-3 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-colors">
                        Học ngay
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CourseLibrary;
