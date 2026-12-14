import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { 
  KeyRound, 
  ArrowRight, 
  LogIn, 
  Eye, 
  EyeOff, 
  Settings, 
  Trash2,
  ChevronLeft,
  ListOrdered,
  Presentation,
  BarChart3,
  ExternalLink,
  Volume2,
  VolumeX,
  Minimize2,
  Maximize2,
  LogOut,
  ThumbsUp,
  Users,
  Footprints,
  Armchair,
  Plus,
  Wrench,
  Layers
} from 'lucide-react';
import {
  Ticket,
  Course,
  StudentCall,
  SUBJECT_DOMAINS,
  TOOL_PRESETS,
  HelpLocationMode,
  buildSuggestedTopics
} from '../types';
import { TeacherView } from './TeacherView';
import { ProjectorView } from './ProjectorView';
import { AnalyticsView } from './AnalyticsView';
import { ClassRosterView } from './ClassRosterView';
import { loginWithGoogle, deleteTicket, updateCourse, createStudentCall } from '../lib/firebase';
import { soundFx } from '../lib/sound';
import { useTranslation, LanguageSwitcher } from '../lib/i18n';

interface TeacherPageProps {
  tickets: Ticket[];
  calls: StudentCall[];
  currentUser: User | null;
  course?: Course | null;
  isUnlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenScreenshot: (url: string, title?: string) => void;
  onNavigateToStudent: () => void;
  onBackToDashboard: () => void;
  studentUrl: string;
}

export const TeacherPage: React.FC<TeacherPageProps> = ({
  tickets,
  calls,
  currentUser,
  course,
  isUnlocked,
  onUnlock,
  onLock,
  soundEnabled,
  onToggleSound,
  onOpenScreenshot,
  onNavigateToStudent,
  onBackToDashboard,
  studentUrl,
}) => {
  const { t, lang } = useTranslation();
  const [activeTab, setActiveTab] = useState<'queue' | 'roster' | 'projector' | 'analytics' | 'settings'>('queue');
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Password login form states
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  // Custom password & course settings management
  const [newPasscode, setNewPasscode] = useState('');
  const [passcodeChangedSuccess, setPasscodeChangedSuccess] = useState(false);
  const [editTitle, setEditTitle] = useState(course?.title || '');
  const [editRoom, setEditRoom] = useState(course?.room || '');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [customToolInput, setCustomToolInput] = useState('');
  const [courseSavedSuccess, setCourseSavedSuccess] = useState(false);

  React.useEffect(() => {
    if (course) {
      setEditTitle(course.title || '');
      setEditRoom(course.room || '');
    }
  }, [course?.id, course?.title, course?.room]);

  // Filter tickets to current course
  const currentCourseId = course?.id || course?.code || 'general';
  const courseTickets = tickets.filter(tItem => tItem.courseId === currentCourseId || (!course && tItem.courseId === 'general'));
  const courseCalls = calls.filter(
    c =>
      (c.courseId === currentCourseId || (course && c.courseId === course.code)) &&
      (c.status === 'pending' || c.status === 'acknowledged')
  );

  const currentDomain = course?.subjectDomain || 'general';
  const currentTools = course?.tools || [];
  const currentHelpMode: HelpLocationMode = course?.helpLocationMode || 'teacher_moves';
  const currentCategories = (course?.categories && course.categories.length > 0)
    ? course.categories
    : buildSuggestedTopics(currentDomain, currentTools, lang).slice(0, 6);

  const handleSaveCourseDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !editTitle.trim()) return;
    await updateCourse(course.id, {
      title: editTitle.trim(),
      room: editRoom.trim(),
    });
    setCourseSavedSuccess(true);
    setTimeout(() => setCourseSavedSuccess(false), 3000);
  };

  const handleSelectDomainInSettings = async (domainId: string) => {
    if (!course) return;
    const domainObj = SUBJECT_DOMAINS.find(d => d.id === domainId);
    const nextTools = domainObj ? [...domainObj.defaultTools] : [];
    const suggested = buildSuggestedTopics(domainId, nextTools, lang).slice(0, 7);
    await updateCourse(course.id, {
      subjectDomain: domainId,
      tools: nextTools,
      categories: suggested,
    });
  };

  const handleToggleToolInSettings = async (toolName: string) => {
    if (!course) return;
    const exists = currentTools.includes(toolName);
    const nextTools = exists
      ? currentTools.filter(item => item !== toolName)
      : [...currentTools, toolName];

    let nextCategories = [...currentCategories];
    if (!exists) {
      const toolPreset = TOOL_PRESETS.find(tp => tp.name === toolName);
      if (toolPreset) {
        const toAdd = lang === 'en' ? toolPreset.suggestedTopicsEn : toolPreset.suggestedTopicsFr;
        nextCategories = Array.from(new Set([...toAdd, ...nextCategories])).slice(0, 15);
      }
    }

    await updateCourse(course.id, {
      tools: nextTools,
      categories: nextCategories,
    });
  };

  const handleAddCustomToolInSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !customToolInput.trim()) return;
    const clean = customToolInput.trim();
    const nextTools = currentTools.includes(clean) ? currentTools : [...currentTools, clean];
    const customTopic = lang === 'en' ? `Issue / Question on ${clean}` : `Problème / Question sur ${clean}`;
    const nextCats = currentCategories.includes(customTopic)
      ? currentCategories
      : [customTopic, ...currentCategories];
    await updateCourse(course.id, {
      tools: nextTools,
      categories: nextCats,
    });
    setCustomToolInput('');
  };

  const handleSetHelpLocationMode = async (mode: HelpLocationMode) => {
    if (!course) return;
    await updateCourse(course.id, { helpLocationMode: mode });
  };

  const handleAddCategoryInSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !newCategoryInput.trim()) return;
    const clean = newCategoryInput.trim();
    if (currentCategories.includes(clean)) {
      setNewCategoryInput('');
      return;
    }
    const updated = [...currentCategories, clean];
    await updateCourse(course.id, { categories: updated });
    setNewCategoryInput('');
  };

  const handleAddSuggestedCategoryInSettings = async (cat: string) => {
    if (!course || currentCategories.includes(cat)) return;
    await updateCourse(course.id, { categories: [...currentCategories, cat] });
  };

  const handleRemoveCategoryInSettings = async (catToRemove: string) => {
    if (!course || currentCategories.length <= 1) return;
    const updated = currentCategories.filter(c => c !== catToRemove);
    await updateCourse(course.id, { categories: updated });
  };

  const handleToggleCourseActive = async () => {
    if (!course) return;
    await updateCourse(course.id, { active: !course.active });
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    }
  };

  const handlePasscodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedPasscode = course?.passcode || localStorage.getItem('jb_prof_passcode') || '';
    if (expectedPasscode && passcode.trim().toLowerCase() === expectedPasscode.toLowerCase()) {
      sessionStorage.setItem('jb_prof_authenticated', 'true');
      setError(false);
      onUnlock();
    } else {
      setError(true);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      setIsLoadingAuth(true);
      await loginWithGoogle();
      sessionStorage.setItem('jb_prof_authenticated', 'true');
      onUnlock();
    } catch (err) {
      console.error('Google sign-in error:', err);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasscode.trim().length >= 3) {
      if (course) {
        await updateCourse(course.id, { passcode: newPasscode.trim() });
      }
      localStorage.setItem('jb_prof_passcode', newPasscode.trim());
      setPasscodeChangedSuccess(true);
      setTimeout(() => setPasscodeChangedSuccess(false), 3000);
      setNewPasscode('');
    }
  };

  const handleResetCourseQueue = async () => {
    if (window.confirm(t('settings.resetConfirm'))) {
      for (const tItem of courseTickets) {
        await deleteTicket(tItem.id).catch(() => {});
      }
    }
  };

  const handleQuickCallStudent = async (studentName: string) => {
    await createStudentCall({
      courseId: currentCourseId,
      studentName,
      message: t('roster.defaultCallMsg'),
      location: t('roster.locationDesk'),
    });
    if (soundEnabled) {
      soundFx.playNewTicketChime();
    }
    setActiveTab('roster');
  };

  const waitingCount = courseTickets.filter(tItem => tItem.status === 'waiting').length;
  const unusedSuggestions = buildSuggestedTopics(currentDomain, currentTools, lang).filter(
    s => !currentCategories.includes(s)
  );

  // Lockscreen
  if (!isUnlocked && !currentUser) {
    return (
      <div className="min-h-screen bg-[#0b0d10] text-[#f3f4f6] flex flex-col justify-center items-center p-4 bg-grid-pattern">
        <div className="w-full max-w-md bg-[#12151a] border border-white/10 rounded-3xl p-8 shadow-2xl relative animate-in fade-in">
          <div className="absolute right-5 top-5">
            <LanguageSwitcher />
          </div>

          <div className="flex items-center justify-center w-16 h-16 mx-auto rounded-2xl bg-[#e2f952]/10 border border-[#e2f952]/30 text-[#e2f952] mb-6 shadow-inner">
            <KeyRound size={32} />
          </div>

          <div className="text-center mb-6">
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider bg-white/5 border border-white/10 text-[#e2f952] mb-2 font-bold">
              {t('teacherLock.title')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {course ? course.title : t('teacherLock.title')}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1 font-mono">
              {course ? `${course.code}` : ''}
            </p>
          </div>

          <form onSubmit={handlePasscodeSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 flex justify-between items-center">
                <span>{t('teacherLock.label')}</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError(false);
                  }}
                  placeholder={t('teacherLock.placeholder')}
                  className={`w-full bg-[#0a0c0f] border ${
                    error ? 'border-red-500 ring-1 ring-red-500' : 'border-white/15 focus:border-[#e2f952]'
                  } rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none transition pr-11 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {error && (
                <p className="text-xs text-red-400 font-medium mt-1">
                  {t('teacherLock.error')}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-[#e2f952] hover:bg-[#d4ed3f] text-black font-extrabold py-3.5 px-4 rounded-xl transition shadow-lg shadow-[#e2f952]/10 active:scale-[0.99] text-sm font-mono cursor-pointer"
            >
              <span>{t('teacherLock.unlockBtn')}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#12151a] px-3 text-zinc-500 font-mono text-[10px]">{t('teacherLock.orGoogle')}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isLoadingAuth}
            className="w-full flex items-center justify-center gap-2.5 bg-white/5 hover:bg-white/10 text-white font-medium py-3 px-4 rounded-xl border border-white/10 transition text-xs font-mono disabled:opacity-60 cursor-pointer"
          >
            <LogIn size={15} className="text-zinc-400" />
            <span>{isLoadingAuth ? t('teacherLock.googleLoading') : t('teacherLock.googleBtn')}</span>
          </button>

          <div className="mt-8 pt-6 border-t border-white/10 text-center flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-xs text-zinc-400 hover:text-white transition font-mono cursor-pointer"
            >
              {t('teacherLock.backDashboard')}
            </button>
            <button
              type="button"
              onClick={onNavigateToStudent}
              className="text-xs text-[#e2f952] hover:underline transition font-mono flex items-center gap-1 cursor-pointer"
            >
              <span>{t('teacherLock.studentPage')}</span>
              <ExternalLink size={12} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0d10] text-[#f3f4f6] flex flex-col bg-grid-pattern selection:bg-[#e2f952] selection:text-black">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#0b0d10]/90 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Brand & Course Title */}
          <div className="flex items-center justify-between w-full md:w-auto gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={onBackToDashboard}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
                title="Back to courses"
              >
                <ChevronLeft size={16} />
              </button>

              <div className="w-9 h-9 rounded-xl bg-[#d8f22a] text-black flex items-center justify-center font-black text-sm shadow-md shadow-[#d8f22a]/20">
                <ThumbsUp size={18} className="fill-black stroke-black" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-extrabold text-base tracking-tight text-white truncate max-w-[200px] sm:max-w-sm">
                    {course ? course.title : t('nav.brand')}
                  </span>
                  {course && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#d8f22a] text-black">
                      {course.code}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400 font-mono hidden sm:block">
                  {t('teacherConsole.subtitle')}
                </p>
              </div>
            </div>

            {/* Mobile counter */}
            <div className="flex md:hidden items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-medium ${
                waitingCount > 0 ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
              }`}>
                {waitingCount} {t('teacher.waiting')}
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 p-1 bg-[#12151a] border border-white/10 rounded-xl overflow-x-auto max-w-full">
            <button
              onClick={() => setActiveTab('queue')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium font-mono transition whitespace-nowrap cursor-pointer ${
                activeTab === 'queue' ? 'bg-[#e2f952] text-black font-bold shadow' : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <ListOrdered size={14} />
              <span>{t('teacherConsole.queueTab')}</span>
              {waitingCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  activeTab === 'queue' ? 'bg-black text-[#e2f952]' : 'bg-[#e2f952] text-black font-bold'
                }`}>
                  {waitingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('roster')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium font-mono transition whitespace-nowrap cursor-pointer ${
                activeTab === 'roster' ? 'bg-[#e2f952] text-black font-bold shadow' : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users size={14} />
              <span>{t('teacherConsole.rosterTab')}</span>
              {courseCalls.length > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  activeTab === 'roster' ? 'bg-black text-[#e2f952]' : 'bg-violet-500 text-white font-bold'
                }`}>
                  {courseCalls.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('projector')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium font-mono transition whitespace-nowrap cursor-pointer ${
                activeTab === 'projector' ? 'bg-[#e2f952] text-black font-bold shadow' : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Presentation size={14} />
              <span>{t('teacherConsole.projectTab')}</span>
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium font-mono transition whitespace-nowrap cursor-pointer ${
                activeTab === 'analytics' ? 'bg-[#e2f952] text-black font-bold shadow' : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <BarChart3 size={14} />
              <span>{t('teacherConsole.analyticsTab')}</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium font-mono transition whitespace-nowrap cursor-pointer ${
                activeTab === 'settings' ? 'bg-[#e2f952] text-black font-bold shadow' : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Settings size={14} />
              <span>{t('teacherConsole.settingsTab')}</span>
            </button>
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <LanguageSwitcher />

            <button
              onClick={onNavigateToStudent}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-mono text-zinc-300 hover:text-white transition cursor-pointer"
              title={t('teacherConsole.studentLink')}
            >
              <span>{t('teacherConsole.studentLink')}</span>
              <ExternalLink size={12} />
            </button>

            <button
              onClick={onToggleSound}
              title={soundEnabled ? t('teacherConsole.soundOn') : t('teacherConsole.soundOff')}
              className={`p-2 rounded-xl border text-xs transition flex items-center cursor-pointer ${
                soundEnabled ? 'bg-[#e2f952]/10 border-[#e2f952]/30 text-[#e2f952]' : 'bg-white/5 border-white/10 text-zinc-500'
              }`}
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>

            <button
              onClick={toggleFullscreen}
              title={t('teacherConsole.fullscreen')}
              className="p-2 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            <button
              onClick={() => {
                sessionStorage.removeItem('jb_prof_authenticated');
                onLock();
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-zinc-400 hover:text-red-400 transition cursor-pointer"
              title={t('teacherConsole.lock')}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'queue' && (
          <TeacherView
            tickets={courseTickets}
            course={course}
            soundEnabled={soundEnabled}
            onOpenScreenshot={onOpenScreenshot}
            onOpenPasscodeModal={() => {}}
            onQuickCallStudent={handleQuickCallStudent}
            isUnlocked={true}
          />
        )}

        {activeTab === 'roster' && (
          <ClassRosterView
            course={course}
            tickets={courseTickets}
            calls={calls}
            soundEnabled={soundEnabled}
          />
        )}

        {activeTab === 'projector' && (
          <ProjectorView
            tickets={courseTickets}
            calls={courseCalls}
            course={course}
            onOpenStudentPage={onNavigateToStudent}
            studentUrl={studentUrl}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView tickets={courseTickets} />
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="dacquet-card rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-xl font-bold text-white mb-1">
                    {t('settings.title', { title: course ? course.title : 'General' })}
                  </h2>
                  <p className="text-xs text-zinc-400 font-mono">
                    {t('settings.codeLabel')} <strong className="text-[#d8f22a]">{course?.code || 'DEV-WEB'}</strong>
                  </p>
                </div>

                {course && (
                  <button
                    type="button"
                    onClick={handleToggleCourseActive}
                    className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold border transition cursor-pointer ${
                      course.active
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                    }`}
                  >
                    {course.active ? '● File ouverte (Mettre en pause)' : '⏸ File en pause (Rouvrir)'}
                  </button>
                )}
              </div>

              {/* 1. Edit Course Title & Room */}
              {course && (
                <form onSubmit={handleSaveCourseDetails} className="space-y-4 pb-6 border-b border-white/10">
                  <h3 className="text-sm font-bold text-white font-display">
                    Informations du cours / TP
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                        {t('courseModal.nameLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                        {t('courseModal.roomLabel')}
                      </label>
                      <input
                        type="text"
                        value={editRoom}
                        onChange={(e) => setEditRoom(e.target.value)}
                        placeholder={t('courseModal.roomPlaceholder')}
                        className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#d8f22a] hover:bg-[#c7e023] text-black font-bold text-xs font-mono rounded-xl transition cursor-pointer"
                    >
                      {t('settings.save')}
                    </button>
                    {courseSavedSuccess && (
                      <span className="text-xs text-emerald-400 font-mono">
                        ✓ Informations du cours mises à jour !
                      </span>
                    )}
                  </div>
                </form>
              )}

              {/* 2. Who moves? Teacher goes to student vs Student comes to teacher desk */}
              {course && (
                <div className="space-y-3 pb-6 border-b border-white/10">
                  <h3 className="text-sm font-bold text-white font-display">
                    {lang === 'en' ? 'Who moves during assistance?' : 'Mode de déplacement pendant le TP'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSetHelpLocationMode('teacher_moves')}
                      className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 cursor-pointer ${
                        currentHelpMode === 'teacher_moves'
                          ? 'bg-[#d8f22a]/15 border-[#d8f22a] text-white shadow'
                          : 'bg-[#0a0c0f] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Footprints size={18} className="text-[#d8f22a] shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-xs font-bold">
                          {lang === 'en' ? 'Teacher goes to the student' : 'Le prof se déplace vers l\'élève'}
                        </span>
                        <span className="block text-[10px] font-mono text-zinc-400 mt-0.5">
                          {lang === 'en'
                            ? 'Student waits at their table/workstation'
                            : 'L\'élève attend à sa table / son poste'}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSetHelpLocationMode('student_moves')}
                      className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 cursor-pointer ${
                        currentHelpMode === 'student_moves'
                          ? 'bg-[#d8f22a]/15 border-[#d8f22a] text-white shadow'
                          : 'bg-[#0a0c0f] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Armchair size={18} className="text-violet-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-xs font-bold">
                          {lang === 'en' ? 'Student comes to teacher desk' : 'L\'élève vient au bureau du prof'}
                        </span>
                        <span className="block text-[10px] font-mono text-zinc-400 mt-0.5">
                          {lang === 'en'
                            ? 'Student is notified to come to your desk'
                            : 'L\'élève est appelé à venir au bureau du prof'}
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* 3. General Domain & Tools Used */}
              {course && (
                <div className="space-y-4 pb-6 border-b border-white/10">
                  <div>
                    <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
                      <Layers size={15} className="text-[#d8f22a]" />
                      <span>
                        {lang === 'en' ? 'General Subject & Tools Used' : 'Domaine général & Outils utilisés'}
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">
                      {lang === 'en'
                        ? 'Select a discipline and software to automatically generate matching problem topics.'
                        : 'Sélectionnez un domaine et vos logiciels (Suite Adobe, Figma, 3D, Code...) pour adapter les sujets proposés.'}
                    </p>
                  </div>

                  {/* Domains */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SUBJECT_DOMAINS.map((dom) => {
                      const isSelected = currentDomain === dom.id;
                      return (
                        <button
                          key={dom.id}
                          type="button"
                          onClick={() => handleSelectDomainInSettings(dom.id)}
                          className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-[#d8f22a]/15 border-[#d8f22a] text-white'
                              : 'bg-[#0a0c0f] border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <span className="text-xs font-bold">
                            {lang === 'en' ? dom.labelEn : dom.labelFr}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isSelected ? 'bg-[#d8f22a]' : 'bg-zinc-700'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* Tools */}
                  <div className="space-y-2 pt-1">
                    <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <Wrench size={12} className="text-violet-400" />
                      <span>{lang === 'en' ? 'Tools / Software:' : 'Outils & Logiciels du cours :'}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {TOOL_PRESETS.map((tool) => {
                        const active = currentTools.includes(tool.name);
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => handleToggleToolInSettings(tool.name)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-mono transition border cursor-pointer ${
                              active
                                ? 'bg-violet-500/25 border-violet-400 text-white font-bold'
                                : 'bg-[#0a0c0f] border-white/10 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {tool.name}
                          </button>
                        );
                      })}
                      {currentTools
                        .filter(tName => !TOOL_PRESETS.some(tp => tp.name === tName))
                        .map((customTool) => (
                          <button
                            key={customTool}
                            type="button"
                            onClick={() => handleToggleToolInSettings(customTool)}
                            className="px-3 py-1.5 rounded-xl text-xs font-mono bg-violet-500/25 border border-violet-400 text-white font-bold cursor-pointer"
                          >
                            ✓ {customTool}
                          </button>
                        ))}
                    </div>

                    <form onSubmit={handleAddCustomToolInSettings} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={customToolInput}
                        onChange={(e) => setCustomToolInput(e.target.value)}
                        placeholder={
                          lang === 'en'
                            ? 'Add another tool (e.g. Procreate, TouchDesigner...)'
                            : 'Ajouter un autre outil (ex: Procreate, TouchDesigner, Ableton...)'
                        }
                        className="flex-1 bg-[#0a0c0f] border border-white/15 focus:border-violet-400 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
                      />
                      <button
                        type="submit"
                        disabled={!customToolInput.trim()}
                        className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-mono transition disabled:opacity-40 cursor-pointer"
                      >
                        + {lang === 'en' ? 'Tool' : 'Outil'}
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* 4. Edit Problem Categories / Topics */}
              {course && (
                <div className="space-y-3 pb-6 border-b border-white/10">
                  <div>
                    <h3 className="text-sm font-bold text-white font-display">
                      {t('courseModal.topicsLabel')}
                    </h3>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">
                      Ajoutez ou supprimez des sujets de blocage : ils se mettent à jour instantanément sur le formulaire des élèves.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {currentCategories.map((cat) => (
                      <span
                        key={cat}
                        className="px-3 py-1.5 rounded-xl text-xs font-mono bg-[#d8f22a]/10 border border-[#d8f22a]/35 text-white flex items-center gap-2"
                      >
                        <span>{cat}</span>
                        {currentCategories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCategoryInSettings(cat)}
                            className="text-zinc-400 hover:text-red-400 font-bold cursor-pointer"
                            title="Supprimer ce sujet"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>

                  {unusedSuggestions.length > 0 && (
                    <div className="p-3 rounded-2xl bg-[#090a10] border border-white/10 space-y-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                        {lang === 'en'
                          ? 'Suggested problems for your domain & tools (click to add):'
                          : 'Suggestions liées à votre domaine & vos outils (cliquez pour ajouter) :'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {unusedSuggestions.map((sugg) => (
                          <button
                            key={sugg}
                            type="button"
                            onClick={() => handleAddSuggestedCategoryInSettings(sugg)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white transition flex items-center gap-1 cursor-pointer"
                          >
                            <Plus size={11} className="text-[#d8f22a]" />
                            <span>{sugg}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleAddCategoryInSettings} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      placeholder={t('courseModal.topicPlaceholder')}
                      className="flex-1 bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
                    />
                    <button
                      type="submit"
                      disabled={!newCategoryInput.trim()}
                      className="px-4 py-2.5 bg-[#d8f22a] hover:bg-[#c7e023] text-black font-bold text-xs font-mono rounded-xl transition disabled:opacity-40 cursor-pointer"
                    >
                      {t('courseModal.addTopic')}
                    </button>
                  </form>
                </div>
              )}

              {/* 5. Student Roster Moderation & Quick Edit in Settings */}
              {course && (
                <div className="space-y-3 pb-6 border-b border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
                        <Users size={15} className="text-[#d8f22a]" />
                        <span>
                          {lang === 'en'
                            ? 'Class Student List (Edit & Moderation)'
                            : 'Liste des élèves de la classe (Édition & Modération)'}
                        </span>
                      </h3>
                      <p className="text-xs text-zinc-400 font-mono mt-0.5">
                        {lang === 'en'
                          ? 'Remove inappropriate names or click any name to edit a typo.'
                          : 'Supprimez un nom inapproprié avec × ou cliquez sur l\'onglet Classe & Contrôle pour renommer un élève.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('roster')}
                      className="px-3 py-1.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/35 text-xs font-mono font-bold text-violet-200 transition cursor-pointer shrink-0"
                    >
                      {lang === 'en' ? 'Manage Roster' : 'Gérer la classe →'}
                    </button>
                  </div>

                  {(course.studentRoster || []).length === 0 ? (
                    <p className="text-xs text-zinc-500 font-mono">
                      {lang === 'en'
                        ? 'No students in the class list yet.'
                        : 'Aucun élève enregistré dans la liste pour le moment.'}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(course.studentRoster || []).map((stuName) => (
                        <span
                          key={stuName}
                          className="px-3 py-1.5 rounded-xl text-xs font-mono bg-white/5 border border-white/15 text-zinc-200 flex items-center gap-2"
                        >
                          <span>{stuName}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              const nextRoster = (course.studentRoster || []).filter(s => s !== stuName);
                              const nextChecked = (course.checkedStudents || []).filter(s => s !== stuName);
                              await updateCourse(course.id, {
                                studentRoster: nextRoster,
                                checkedStudents: nextChecked,
                              });
                            }}
                            className="text-zinc-400 hover:text-red-400 font-bold cursor-pointer"
                            title={lang === 'en' ? 'Remove student' : 'Supprimer ce nom de la liste'}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 6. Change Passcode */}
              <form onSubmit={handleChangePasscode} className="space-y-4 pb-6 border-b border-white/10">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-300">
                    {t('settings.pinLabel')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newPasscode}
                      onChange={(e) => setNewPasscode(e.target.value)}
                      placeholder={t('settings.pinPlaceholder')}
                      className="flex-1 bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
                    />
                    <button
                      type="submit"
                      disabled={newPasscode.trim().length < 3}
                      className="px-4 py-2.5 bg-[#e2f952] hover:bg-[#d4ed3f] text-black font-bold text-xs font-mono rounded-xl transition disabled:opacity-40 cursor-pointer"
                    >
                      {t('settings.save')}
                    </button>
                  </div>
                  {passcodeChangedSuccess && (
                    <p className="text-xs text-emerald-400 font-mono mt-1">
                      {t('settings.pinSuccess')}
                    </p>
                  )}
                </div>
              </form>

              {/* 4. Reset session queue */}
              <div className="pt-2 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  {t('settings.resetTitle')}
                </h3>
                <p className="text-xs text-zinc-400">
                  {t('settings.resetDesc')}
                </p>
                <button
                  type="button"
                  onClick={handleResetCourseQueue}
                  className="px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-mono font-bold transition flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>{t('settings.resetBtn')}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-5 px-4 bg-[#08090b] text-center text-xs text-zinc-500 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#d8f22a]" />
            <span className="text-zinc-400 font-bold">{t('nav.brand')}</span>
            <span>• {t('teacherConsole.courseManagement', { title: course?.title || '' })}</span>
          </div>

          <div className="text-[11px] text-zinc-400">
            Développé par <strong className="text-[#d8f22a]">16:9 Prod</strong> + <strong className="text-violet-400">GabiFri Aka Léo TORRAS</strong>
          </div>

          <button
            onClick={onBackToDashboard}
            className="text-zinc-400 hover:text-white transition cursor-pointer"
          >
            {t('teacherConsole.backCourses')}
          </button>
        </div>
      </footer>
    </div>
  );
};
