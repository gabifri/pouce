import React, { useState, useEffect, useRef } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Trash2, 
  ExternalLink, 
  MapPin, 
  Search, 
  Play, 
  UserCheck, 
  RotateCcw,
  Flame,
  Check,
  Zap,
  Timer,
  BellRing,
  Plus,
  X,
  Footprints,
  Armchair
} from 'lucide-react';
import { Ticket, Course, TICKET_CATEGORIES, HelpLocationMode } from '../types';
import { updateTicketStatus, deleteTicket, updateCourse } from '../lib/firebase';
import { soundFx } from '../lib/sound';
import { useTranslation } from '../lib/i18n';

interface TeacherViewProps {
  tickets: Ticket[];
  course?: Course | null;
  soundEnabled?: boolean;
  onOpenScreenshot: (url: string, title?: string) => void;
  onOpenPasscodeModal: () => void;
  onQuickCallStudent?: (studentName: string) => void;
  isUnlocked: boolean;
}

export const TeacherView: React.FC<TeacherViewProps> = ({
  tickets,
  course,
  soundEnabled = true,
  onOpenScreenshot,
  onOpenPasscodeModal: _unused,
  onQuickCallStudent,
  isUnlocked: _isUnlocked,
}) => {
  const { t, lang } = useTranslation();
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'resolved'>('active');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(Date.now());

  // Timer configuration (synced with course.maxTimePerStudentMinutes or local state)
  const [maxMinutes, setMaxMinutes] = useState<number>(() => {
    if (typeof course?.maxTimePerStudentMinutes === 'number') {
      return course.maxTimePerStudentMinutes;
    }
    const saved = localStorage.getItem('pouce_max_mins_per_student');
    return saved !== null ? Number(saved) : 5;
  });

  // Extra bonus minutes added for a specific ticket ID (+2 min button)
  const [bonusMinutesByTicket, setBonusMinutesByTicket] = useState<Record<string, number>>({});
  // Dismissed alert state per ticket ID + threshold
  const [dismissedAlertKey, setDismissedAlertKey] = useState<string | null>(null);
  // Track which ticket+limit has already triggered the sound/notification so we only chime once per threshold
  const notifiedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof course?.maxTimePerStudentMinutes === 'number') {
      setMaxMinutes(course.maxTimePerStudentMinutes);
    }
  }, [course?.maxTimePerStudentMinutes]);

  // Tick every 1 second so the active student timer is live and responsive
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSelectMaxMinutes = async (mins: number) => {
    setMaxMinutes(mins);
    localStorage.setItem('pouce_max_mins_per_student', String(mins));
    if (course?.id) {
      await updateCourse(course.id, { maxTimePerStudentMinutes: mins }).catch(() => {});
    }
  };

  const handleToggleHelpLocationMode = async (mode: HelpLocationMode) => {
    if (!course?.id) return;
    await updateCourse(course.id, { helpLocationMode: mode }).catch(() => {});
  };

  // Format relative minutes since ticket creation
  const getElapsedMinutes = (dateString: string) => {
    const created = new Date(dateString).getTime();
    const diffMs = currentTime - created;
    const minutes = Math.floor(diffMs / 60000);
    return Math.max(0, minutes);
  };

  // Format MM:SS for active student timer
  const formatSecondsMMSS = (totalSeconds: number) => {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Format hour HH:MM
  const formatTime = (dateString: string) => {
    try {
      const d = new Date(dateString);
      return d.toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  const handleSetInProgress = async (ticket: Ticket) => {
    try {
      setProcessingId(ticket.id);
      await updateTicketStatus(ticket.id, 'in_progress', 'Instructor');
    } catch (e) {
      console.error(e);
    } finally {
      setProcessingId(null);
    }
  };

  const handleResolve = async (ticket: Ticket) => {
    try {
      setProcessingId(ticket.id);
      if (soundEnabled) {
        soundFx.playResolvedChime();
      }
      await updateTicketStatus(ticket.id, 'resolved', 'Instructor');
    } catch (e) {
      console.error(e);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (ticketId: string) => {
    if (window.confirm(t('queue.deleteConfirm'))) {
      try {
        setProcessingId(ticketId);
        await deleteTicket(ticketId);
      } catch (e) {
        console.error(e);
      } finally {
        setProcessingId(null);
      }
    }
  };

  const handleClearAllResolved = async () => {
    const resolved = tickets.filter(t => t.status === 'resolved');
    if (resolved.length === 0) return;
    if (window.confirm(t('queue.clearResolved') + ` (${resolved.length}) ?`)) {
      for (const tItem of resolved) {
        await deleteTicket(tItem.id).catch(() => {});
      }
    }
  };

  // Filter tickets
  const activeTickets = tickets.filter(t => t.status === 'waiting' || t.status === 'in_progress');
  const resolvedTickets = tickets.filter(t => t.status === 'resolved');

  const displayedList = (activeTab === 'active' ? activeTickets : resolvedTickets)
    .filter(tItem => {
      if (filterCategory !== 'all' && tItem.category !== filterCategory) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          tItem.studentName.toLowerCase().includes(query) ||
          tItem.description.toLowerCase().includes(query) ||
          (tItem.tableNumber && tItem.tableNumber.toLowerCase().includes(query))
        );
      }
      return true;
    });

  // Calculate stats & active timer with student
  const waitingCount = activeTickets.filter(t => t.status === 'waiting').length;
  const inProgressTicket = activeTickets.find(t => t.status === 'in_progress');
  const resolvedTodayCount = resolvedTickets.length;

  // Compute exact seconds spent with the in_progress student
  const inProgressStartIso = inProgressTicket
    ? (inProgressTicket.startedAt || inProgressTicket.updatedAt || inProgressTicket.createdAt)
    : null;
  const activeSecondsWithStudent = inProgressStartIso
    ? Math.max(0, Math.floor((currentTime - new Date(inProgressStartIso).getTime()) / 1000))
    : 0;

  const bonusMins = inProgressTicket ? (bonusMinutesByTicket[inProgressTicket.id] || 0) : 0;
  const effectiveLimitMinutes = maxMinutes > 0 ? maxMinutes + bonusMins : 0;
  const effectiveLimitSeconds = effectiveLimitMinutes * 60;
  const isTimerOverLimit = Boolean(
    inProgressTicket &&
    effectiveLimitSeconds > 0 &&
    activeSecondsWithStudent >= effectiveLimitSeconds
  );

  const currentAlertKey = inProgressTicket ? `${inProgressTicket.id}_${effectiveLimitMinutes}` : null;

  // Trigger audio + browser notification when timer exceeds the limit
  useEffect(() => {
    if (isTimerOverLimit && inProgressTicket && currentAlertKey && notifiedKeyRef.current !== currentAlertKey) {
      notifiedKeyRef.current = currentAlertKey;
      if (soundEnabled) {
        soundFx.playTimerExpiredAlert();
      }
      soundFx.sendBrowserNotification(
        t('timer.exceededTitle', { name: inProgressTicket.studentName }),
        t('timer.exceededDesc', { mins: effectiveLimitMinutes })
      );
    }
  }, [isTimerOverLimit, inProgressTicket, currentAlertKey, effectiveLimitMinutes, soundEnabled, t]);

  const handleAddBonusTime = (ticketId: string) => {
    setBonusMinutesByTicket(prev => ({
      ...prev,
      [ticketId]: (prev[ticketId] || 0) + 2,
    }));
  };

  const timerPresetMinutes = [0, 3, 5, 7, 10, 15];
  const progressRatio = effectiveLimitSeconds > 0
    ? Math.min(100, Math.round((activeSecondsWithStudent / effectiveLimitSeconds) * 100))
    : 0;
  const currentHelpMode: HelpLocationMode = course?.helpLocationMode || 'teacher_moves';

  return (
    <div className="space-y-6">
      {/* Mode Temps Max / Étudiant + Mode Déplacement control bar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <div className="xl:col-span-7 pouce-card rounded-2xl p-4 border border-violet-500/25 bg-[#12101e]/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#d8f22a]/15 border border-[#d8f22a]/30 text-[#d8f22a] flex items-center justify-center shrink-0">
              <Timer size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-white font-bold">
                  {t('timer.modeLabel')}
                </span>
                {maxMinutes > 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#d8f22a] text-black">
                    {maxMinutes} min
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-zinc-400">
                    {t('timer.off')}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 font-mono">
                {lang === 'fr'
                  ? 'Alerte sonore & visuelle dès que vous dépassez ce temps'
                  : 'Audio & visual alert when you exceed this duration'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {timerPresetMinutes.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => handleSelectMaxMinutes(mins)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition cursor-pointer ${
                  maxMinutes === mins
                    ? 'bg-[#d8f22a] text-black border-[#d8f22a] shadow-md shadow-[#d8f22a]/20'
                    : 'bg-[#090a10] text-zinc-400 border-white/10 hover:text-white hover:border-white/25'
                }`}
              >
                {mins === 0 ? t('timer.off') : `${mins} min`}
              </button>
            ))}
          </div>
        </div>

        {/* Quick toggle for Help Location Mode: Teacher moves vs Student comes to desk */}
        <div className="xl:col-span-5 pouce-card rounded-2xl p-4 border border-violet-500/25 bg-[#12101e]/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-white font-bold block">
              {lang === 'fr' ? 'Organisation des passages' : 'Assistance Mode'}
            </span>
            <p className="text-[11px] text-zinc-400 font-mono">
              {currentHelpMode === 'student_moves'
                ? (lang === 'fr' ? "L'élève appelé se déplace à votre bureau" : 'Called student comes to your desk')
                : (lang === 'fr' ? 'Vous vous déplacez à la table de l\'élève' : 'You go to the student\'s table')}
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-[#090a10] p-1 rounded-xl border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => handleToggleHelpLocationMode('teacher_moves')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer ${
                currentHelpMode === 'teacher_moves'
                  ? 'bg-[#d8f22a] text-black shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
              title={lang === 'fr' ? 'Le prof se déplace vers l\'élève' : 'Teacher goes to student'}
            >
              <Footprints size={13} />
              <span>{lang === 'fr' ? 'Prof se déplace' : 'Teacher moves'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleHelpLocationMode('student_moves')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer ${
                currentHelpMode === 'student_moves'
                  ? 'bg-[#d8f22a] text-black shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
              title={lang === 'fr' ? 'L\'élève vient au bureau du prof' : 'Student comes to desk'}
            >
              <Armchair size={13} />
              <span>{lang === 'fr' ? 'Élève vient' : 'Student comes'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Prominent Notification Alert Banner when time is exceeded with current student */}
      {isTimerOverLimit && inProgressTicket && dismissedAlertKey !== currentAlertKey && (
        <div className="rounded-3xl p-5 sm:p-6 bg-red-500/15 border-2 border-red-500 shadow-2xl shadow-red-500/20 animate-pulse flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-red-500 text-white flex items-center justify-center shrink-0 shadow-lg">
              <BellRing size={24} className="animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-base sm:text-lg font-extrabold text-white">
                  {t('timer.exceededTitle', { name: inProgressTicket.studentName })}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-black bg-red-500 text-white">
                  {formatSecondsMMSS(activeSecondsWithStudent)} / {formatSecondsMMSS(effectiveLimitSeconds)}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-red-200 mt-1 font-mono">
                {t('timer.exceededDesc', { mins: effectiveLimitMinutes })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-end shrink-0">
            <button
              type="button"
              onClick={() => handleAddBonusTime(inProgressTicket.id)}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <Plus size={14} />
              <span>{t('timer.add2Min')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleResolve(inProgressTicket)}
              className="px-4 py-2 rounded-xl bg-[#d8f22a] hover:bg-[#c7e023] text-black text-xs font-mono font-black transition shadow-lg cursor-pointer"
            >
              {t('timer.resolveNow')}
            </button>
            <button
              type="button"
              onClick={() => setDismissedAlertKey(currentAlertKey)}
              className="p-2 rounded-xl bg-black/40 hover:bg-black/60 text-red-200 hover:text-white transition cursor-pointer"
              title={t('timer.dismiss')}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Top dashboard summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="dacquet-card rounded-2xl p-4 sm:p-5 border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">{t('teacher.waiting')}</span>
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-mono">
              {waitingCount}
            </span>
            <span className="text-xs text-zinc-500 font-mono">
              {waitingCount > 1 ? (lang === 'fr' ? 'élèves' : 'students') : (lang === 'fr' ? 'élève' : 'student')}
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 mt-2">
            {waitingCount === 0 ? (lang === 'fr' ? "Tout le monde est débloqué 🎉" : "All students unblocked 🎉") : t('projector.strictFifo')}
          </p>
        </div>

        {/* Active Student & Live Countdown / Stopwatch Card */}
        <div className={`dacquet-card rounded-2xl p-4 sm:p-5 border relative overflow-hidden transition ${
          isTimerOverLimit
            ? 'border-red-500 bg-red-500/10 ring-1 ring-red-500/40'
            : inProgressTicket
            ? 'border-[#d8f22a]/50 bg-[#14170f]'
            : 'border-white/10'
        }`}>
          <div className="flex items-center justify-between text-zinc-400 mb-1.5">
            <span className="text-xs font-mono uppercase tracking-wider">{t('queue.currentlyWith')}</span>
            <UserCheck size={16} className={isTimerOverLimit ? 'text-red-400' : 'text-[#d8f22a]'} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="text-base sm:text-lg font-bold text-white truncate font-mono">
              {inProgressTicket ? inProgressTicket.studentName : (lang === 'fr' ? 'Personne' : 'None')}
            </div>
            {inProgressTicket && (
              <span className={`px-2 py-0.5 rounded-lg text-xs font-mono font-extrabold ${
                isTimerOverLimit
                  ? 'bg-red-500 text-white animate-pulse'
                  : progressRatio >= 80
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-[#d8f22a]/20 text-[#d8f22a] border border-[#d8f22a]/30'
              }`}>
                {formatSecondsMMSS(activeSecondsWithStudent)}
                {effectiveLimitMinutes > 0 ? ` / ${effectiveLimitMinutes}m` : ''}
              </span>
            )}
          </div>

          {inProgressTicket && effectiveLimitSeconds > 0 ? (
            <div className="mt-2.5 space-y-1">
              <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isTimerOverLimit ? 'bg-red-500' : progressRatio >= 80 ? 'bg-amber-400' : 'bg-[#d8f22a]'
                  }`}
                  style={{ width: `${Math.min(100, progressRatio)}%` }}
                />
              </div>
              <p className="text-[10px] text-zinc-400 font-mono truncate">
                {t('student.location')}: {inProgressTicket.tableNumber || '-'}
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500 mt-2 truncate">
              {inProgressTicket ? `${t('student.location')}: ${inProgressTicket.tableNumber || '-'}` : (lang === 'fr' ? 'En attente du prochain' : 'Ready for next student')}
            </p>
          )}
        </div>

        <div className="dacquet-card rounded-2xl p-4 sm:p-5 border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">{t('teacher.resolved')}</span>
            <CheckCircle2 size={16} className="text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-emerald-400 tracking-tight font-mono">
              {resolvedTodayCount}
            </span>
            <span className="text-xs text-zinc-500 font-mono">
              {lang === 'fr' ? 'blocages résolus' : 'issues solved'}
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 mt-2">
            {lang === 'fr' ? "Session d'autonomie du jour" : "Today's lab session"}
          </p>
        </div>

        <div className="dacquet-card rounded-2xl p-4 sm:p-5 border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">{t('queue.maxWait')}</span>
            <Clock size={16} className="text-purple-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-mono">
              {waitingCount > 0 ? getElapsedMinutes(activeTickets[0].createdAt) : 0}
            </span>
            <span className="text-xs text-zinc-500 font-mono">min</span>
          </div>
          <p className="text-[11px] text-zinc-500 mt-2">
            {lang === 'fr' ? "Depuis la demande la plus ancienne" : "Oldest pending request"}
          </p>
        </div>
      </div>

      {/* Control bar: Tabs + Search + Category Filter */}
      <div className="dacquet-card rounded-2xl p-4 border border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Active vs Resolved switch */}
        <div className="flex items-center gap-1.5 p-1 bg-[#0b0d10] border border-white/10 rounded-xl w-full md:w-auto">
          <button
            onClick={() => setActiveTab('active')}
            className={`flex-1 md:flex-initial px-4 py-2 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'active'
                ? 'bg-[#e2f952] text-black shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>{t('queue.activeTab')}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
              activeTab === 'active' ? 'bg-black text-[#e2f952]' : 'bg-white/10 text-white'
            }`}>
              {activeTickets.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('resolved')}
            className={`flex-1 md:flex-initial px-4 py-2 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'resolved'
                ? 'bg-[#e2f952] text-black shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>{t('queue.resolvedTab')}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
              activeTab === 'resolved' ? 'bg-black text-[#e2f952]' : 'bg-white/10 text-white'
            }`}>
              {resolvedTickets.length}
            </span>
          </button>
        </div>

        {/* Search & filters */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('queue.searchPlaceholder')}
              className="w-full bg-[#0b0d10] border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#e2f952] transition font-mono"
            />
          </div>

          {/* Category filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full sm:w-auto bg-[#0b0d10] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-[#e2f952] transition font-mono cursor-pointer"
          >
            <option value="all">{t('queue.allTopics')}</option>
            {Array.from(
              new Set([
                ...(course?.categories && course.categories.length > 0
                  ? course.categories
                  : TICKET_CATEGORIES.map(c => c.label)),
                ...tickets.map(tk => tk.category).filter(Boolean),
              ])
            ).map(catLabel => (
              <option key={catLabel} value={catLabel}>{catLabel}</option>
            ))}
          </select>

          {activeTab === 'resolved' && resolvedTickets.length > 0 && (
            <button
              onClick={handleClearAllResolved}
              className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-mono transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Trash2 size={13} />
              <span>{t('queue.clearResolved')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Ticket Queue List */}
      <div className="space-y-3">
        {displayedList.length === 0 ? (
          <div className="dacquet-card rounded-2xl p-12 text-center border border-white/10">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 mb-3">
              <CheckCircle2 size={24} className="text-[#e2f952]" />
            </div>
            <h3 className="text-base font-bold text-white tracking-wide">
              {activeTab === 'active' ? t('queue.emptyActive') : t('queue.emptyResolved')}
            </h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
              {activeTab === 'active'
                ? t('queue.emptyActiveDesc')
                : (lang === 'fr' ? "Les demandes marquées comme résolues apparaîtront ici." : "Tickets marked as resolved will appear here.")}
            </p>
          </div>
        ) : (
          displayedList.map((ticket, index) => {
            const elapsedMins = getElapsedMinutes(ticket.createdAt);
            const isInProgress = ticket.status === 'in_progress';
            const isResolved = ticket.status === 'resolved';

            // Category color
            const categoryMeta = TICKET_CATEGORIES.find(c => c.label === ticket.category);
            const badgeColor = categoryMeta?.color || '#9ca3af';

            return (
              <div
                key={ticket.id}
                className={`dacquet-card rounded-2xl p-5 border transition-all duration-200 relative overflow-hidden group ${
                  isInProgress && isTimerOverLimit
                    ? 'border-red-500 bg-red-950/20 ring-1 ring-red-500/40 shadow-xl shadow-red-500/10'
                    : isInProgress
                    ? 'border-[#e2f952] bg-[#12151a]/95 ring-1 ring-[#e2f952]/40 shadow-xl shadow-[#e2f952]/5'
                    : isResolved
                    ? 'border-white/5 bg-[#0e1014]/60 opacity-75'
                    : 'border-white/10 hover:border-white/20 bg-[#12151a]/80'
                }`}
              >
                {/* Visual side indicator */}
                <div 
                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    isInProgress && isTimerOverLimit
                      ? 'bg-red-500'
                      : isInProgress 
                      ? 'bg-[#e2f952]' 
                      : isResolved 
                      ? 'bg-emerald-500' 
                      : ticket.urgency === 'blocking'
                      ? 'bg-red-500'
                      : 'bg-zinc-700'
                  }`}
                />

                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  {/* Left Column: Number, Name, Table, Tags */}
                  <div className="flex items-start gap-4 flex-1">
                    {/* Index badge */}
                    <div className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono font-bold text-sm border shrink-0 ${
                      isInProgress
                        ? 'bg-[#e2f952] text-black border-[#e2f952]'
                        : isResolved
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-white/5 text-zinc-300 border-white/10'
                    }`}>
                      <span className="text-[10px] leading-none opacity-60">#</span>
                      <span className="text-base leading-none">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-bold text-white tracking-tight">
                          {ticket.studentName}
                        </h4>

                        {ticket.tableNumber && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-white/5 border border-white/10 text-zinc-300">
                            <MapPin size={11} className="text-[#e2f952]" />
                            {ticket.tableNumber}
                          </span>
                        )}

                        {/* Category tag */}
                        <span 
                          className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium border"
                          style={{
                            backgroundColor: `${badgeColor}15`,
                            color: badgeColor,
                            borderColor: `${badgeColor}30`,
                          }}
                        >
                          {ticket.category}
                        </span>

                        {/* Urgency */}
                        {ticket.urgency === 'blocking' && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider font-bold bg-red-500/10 text-red-400 border border-red-500/30 flex items-center gap-1">
                            <Flame size={11} />
                            {t('queue.blockingBadge')}
                          </span>
                        )}
                        {ticket.urgency === 'quick_question' && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20 flex items-center gap-1">
                            <Zap size={11} />
                            {t('queue.quickBadge')}
                          </span>
                        )}

                        {isInProgress && (
                          <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold border flex items-center gap-1.5 ${
                            isTimerOverLimit
                              ? 'bg-red-500 text-white border-red-400 animate-pulse'
                              : 'bg-[#e2f952]/10 text-[#e2f952] border-[#e2f952]/30'
                          }`}>
                            <Timer size={12} />
                            <span>{t('queue.attending')} • {formatSecondsMMSS(activeSecondsWithStudent)}</span>
                            {effectiveLimitMinutes > 0 && (
                              <span>/ {effectiveLimitMinutes}m</span>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Problem description */}
                      <p className="text-sm text-zinc-300 leading-relaxed font-sans pr-2 break-words">
                        {ticket.description}
                      </p>

                      {/* Time info */}
                      <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono pt-1">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          {t('queue.timeReq', { time: formatTime(ticket.createdAt) })}
                        </span>
                        {!isResolved && (
                          <span className={`font-semibold ${
                            elapsedMins > 15 ? 'text-red-400' : elapsedMins > 5 ? 'text-amber-400' : 'text-zinc-400'
                          }`}>
                            {t('queue.waitingTime', { mins: elapsedMins })}
                          </span>
                        )}
                        {isResolved && ticket.resolvedAt && (
                          <span className="text-emerald-400 font-medium">
                            {t('queue.resolvedTime', { time: formatTime(ticket.resolvedAt) })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Screenshot thumbnail & Action Buttons */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto justify-end pt-2 lg:pt-0 border-t lg:border-t-0 border-white/5">
                    {/* Screenshot thumbnail if available */}
                    {ticket.screenshotUrl && (
                      <button
                        type="button"
                        onClick={() => onOpenScreenshot(ticket.screenshotUrl!, `${ticket.studentName} (${ticket.category})`)}
                        className="relative group/thumb border border-white/15 rounded-xl overflow-hidden hover:border-[#e2f952] transition shrink-0 bg-black/40 h-11 w-16 flex items-center justify-center cursor-pointer"
                        title={t('queue.hasScreenshot')}
                      >
                        <img
                          src={ticket.screenshotUrl}
                          alt="Screenshot"
                          className="w-full h-full object-cover group-hover/thumb:scale-105 transition"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition">
                          <ExternalLink size={14} className="text-white" />
                        </div>
                      </button>
                    )}

                    {/* Quick Call Student for Check button */}
                    {onQuickCallStudent && (
                      <button
                        type="button"
                        onClick={() => onQuickCallStudent(ticket.studentName)}
                        className="px-3 py-2 rounded-xl text-xs font-mono font-bold bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 transition flex items-center gap-1.5 cursor-pointer"
                        title={t('roster.callBtn')}
                      >
                        <BellRing size={13} />
                        <span className="hidden sm:inline">{t('roster.quickCallFromQueue')}</span>
                      </button>
                    )}

                    {/* Button: Attend (In progress) */}
                    {!isResolved && (
                      <button
                        type="button"
                        disabled={processingId === ticket.id}
                        onClick={() => handleSetInProgress(ticket)}
                        className={`px-3 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          isInProgress
                            ? 'bg-[#e2f952] text-black shadow'
                            : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                        }`}
                      >
                        <Play size={13} className={isInProgress ? 'fill-black' : ''} />
                        <span>{isInProgress ? t('queue.attending') : t('queue.attend')}</span>
                      </button>
                    )}

                    {/* Button: Resolve (Primary) */}
                    {!isResolved ? (
                      <button
                        type="button"
                        disabled={processingId === ticket.id}
                        onClick={() => handleResolve(ticket)}
                        className="px-4 py-2 rounded-xl text-xs font-mono font-bold bg-[#e2f952] hover:bg-[#d4ed3f] text-black transition shadow-lg shadow-[#e2f952]/10 flex items-center gap-1.5 active:scale-95 cursor-pointer"
                      >
                        <Check size={14} />
                        <span>{t('queue.resolve')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={processingId === ticket.id}
                        onClick={() => handleSetInProgress(ticket)}
                        className="px-3 py-1.5 rounded-xl text-xs font-mono bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw size={12} />
                        <span>{t('queue.reopen')}</span>
                      </button>
                    )}

                    {/* Button: Delete / Clean */}
                    <button
                      type="button"
                      disabled={processingId === ticket.id}
                      onClick={() => handleDelete(ticket.id)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-500 hover:text-red-400 border border-white/10 transition cursor-pointer"
                      title={t('queue.delete')}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
