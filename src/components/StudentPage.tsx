import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, 
  Image as ImageIcon, 
  X, 
  CheckCircle2, 
  Clock, 
  Zap, 
  Flame, 
  Sparkles, 
  Clipboard, 
  ThumbsUp,
  BellRing,
  Bell,
  ChevronDown,
  Plus,
  Footprints,
  Armchair
} from 'lucide-react';
import { Ticket, Course, StudentCall, DEFAULT_TICKET_CATEGORIES, TicketUrgency } from '../types';
import { createTicket, updateTicketStatus, updateStudentCallStatus, updateCourse } from '../lib/firebase';
import { compressImageToDataUrl } from '../lib/imageUtils';
import { soundFx } from '../lib/sound';
import { useTranslation, LanguageSwitcher } from '../lib/i18n';

interface StudentPageProps {
  tickets: Ticket[];
  calls: StudentCall[];
  course?: Course | null;
  courses: Course[];
  onSelectCourse: (courseCode: string) => void;
  onOpenScreenshot: (url: string, title?: string) => void;
  onNavigateToLanding: () => void;
}

const NOTION_TAG_STYLES = [
  'bg-violet-500/20 text-violet-200 border-violet-500/40',
  'bg-[#d8f22a]/20 text-[#d8f22a] border-[#d8f22a]/40',
  'bg-sky-500/20 text-sky-200 border-sky-500/40',
  'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
  'bg-amber-500/20 text-amber-200 border-amber-500/40',
  'bg-rose-500/20 text-rose-200 border-rose-500/40',
  'bg-cyan-500/20 text-cyan-200 border-cyan-500/40',
  'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-500/40',
];

function getNotionTagStyle(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return NOTION_TAG_STYLES[Math.abs(hash) % NOTION_TAG_STYLES.length];
}

export const StudentPage: React.FC<StudentPageProps> = ({
  tickets,
  calls,
  course,
  courses,
  onSelectCourse,
  onOpenScreenshot,
  onNavigateToLanding,
}) => {
  const { t, lang } = useTranslation();
  // Pre-fill from localStorage if available
  const [studentName, setStudentName] = useState(() => localStorage.getItem('jb_bozo_student_name') || '');
  const [tableNumber, setTableNumber] = useState(() => localStorage.getItem('jb_bozo_table_number') || '');
  
  const courseCategories = (course?.categories && course.categories.length > 0)
    ? course.categories
    : DEFAULT_TICKET_CATEGORIES.map(c => c.label);

  const [category, setCategory] = useState<string>(courseCategories[0] || 'Erreur console / Bug');
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<TicketUrgency>('normal');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(() => localStorage.getItem('jb_last_ticket_id') || null);
  const [selfResolvedSuccess, setSelfResolvedSuccess] = useState(false);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [courseCodeSearch, setCourseCodeSearch] = useState('');
  const [codeNotFound, setCodeNotFound] = useState(false);
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );

  // Notion-style Student Name Tag Dropdown state
  const [isRosterDropdownOpen, setIsRosterDropdownOpen] = useState(false);
  const [rosterSearchInput, setRosterSearchInput] = useState('');
  const [isAddingToRoster, setIsAddingToRoster] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const rosterDropdownRef = useRef<HTMLDivElement>(null);
  const rosterInputRef = useRef<HTMLInputElement>(null);
  const lastAlertedCallIdRef = useRef<string | null>(null);

  // Keep selected category valid if course categories change
  useEffect(() => {
    if (courseCategories.length > 0 && !courseCategories.includes(category)) {
      setCategory(courseCategories[0]);
    }
  }, [course?.id, course?.categories]);

  // Close Notion dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (rosterDropdownRef.current && !rosterDropdownRef.current.contains(e.target as Node)) {
        setIsRosterDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter tickets to current course
  const currentCourseId = course?.id || course?.code || 'general';
  const courseTickets = tickets.filter(tItem => tItem.courseId === currentCourseId || (!course && tItem.courseId === 'general'));

  // Check if current student has an active ticket in this course queue
  const myActiveTicket = courseTickets.find(
    tItem => (tItem.id === justSubmittedId || (studentName.trim() && tItem.studentName.toLowerCase() === studentName.trim().toLowerCase())) &&
         (tItem.status === 'waiting' || tItem.status === 'in_progress')
  );

  // Check if current student is being called by the teacher for a work check
  const myActiveCall = calls.find(
    c =>
      (c.courseId === currentCourseId || (course && c.courseId === course.code)) &&
      (c.status === 'pending' || c.status === 'acknowledged') &&
      studentName.trim().length > 0 &&
      c.studentName.trim().toLowerCase() === studentName.trim().toLowerCase()
  );

  // Trigger audio + vibration + browser notification when called by teacher
  useEffect(() => {
    if (myActiveCall && myActiveCall.status === 'pending' && lastAlertedCallIdRef.current !== myActiveCall.id) {
      lastAlertedCallIdRef.current = myActiveCall.id;
      soundFx.playStudentCalledAlert();
      soundFx.sendBrowserNotification(
        t('call.studentAlertTitle'),
        `${myActiveCall.message}${myActiveCall.location ? ` (${myActiveCall.location})` : ''}`
      );
    }
  }, [myActiveCall, t]);

  // Flash browser tab title while teacher call is pending
  useEffect(() => {
    if (!myActiveCall || myActiveCall.status !== 'pending') {
      document.title = 'Pouce — La file d\'attente intelligente pour les TP';
      return;
    }
    let toggle = false;
    const interval = setInterval(() => {
      document.title = toggle
        ? `🔔 APPEL DU PROF (${myActiveCall.studentName}) !`
        : 'Pouce — Contrôle de TP';
      toggle = !toggle;
    }, 900);
    return () => {
      clearInterval(interval);
      document.title = 'Pouce — La file d\'attente intelligente pour les TP';
    };
  }, [myActiveCall]);

  const handleEnableBrowserNotifs = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        soundFx.playResolvedChime();
      }
    } catch (e) {
      console.warn(e);
    }
  };

  const handleAcknowledgeCall = async () => {
    if (!myActiveCall) return;
    try {
      await updateStudentCallStatus(myActiveCall.id, 'acknowledged');
      soundFx.playResolvedChime();
    } catch (e) {
      console.error('Error acknowledging call:', e);
    }
  };

  const rosterList = course?.studentRoster || [];

  const handleSelectRosterName = (name: string) => {
    setStudentName(name);
    setRosterSearchInput('');
    setIsRosterDropdownOpen(false);
    localStorage.setItem('jb_bozo_student_name', name);
  };

  const handleCreateAndSelectRosterName = async (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    setStudentName(clean);
    setRosterSearchInput('');
    setIsRosterDropdownOpen(false);
    localStorage.setItem('jb_bozo_student_name', clean);

    if (course?.id) {
      const alreadyExists = rosterList.some(r => r.toLowerCase() === clean.toLowerCase());
      if (!alreadyExists) {
        try {
          setIsAddingToRoster(true);
          const updatedRoster = Array.from(new Set([...rosterList, clean])).slice(0, 200);
          await updateCourse(course.id, { studentRoster: updatedRoster });
        } catch (err) {
          console.error('Failed to add student to class roster:', err);
        } finally {
          setIsAddingToRoster(false);
        }
      }
    }
  };

  const waitingTickets = courseTickets.filter(tItem => tItem.status === 'waiting');
  const inProgressTicket = courseTickets.find(tItem => tItem.status === 'in_progress');
  const myQueueIndex = myActiveTicket && myActiveTicket.status === 'waiting' 
    ? waitingTickets.findIndex(tItem => tItem.id === myActiveTicket.id)
    : -1;

  // Handle Ctrl+V / Cmd+V paste of screenshots
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            try {
              const compressed = await compressImageToDataUrl(file);
              setScreenshotDataUrl(compressed);
            } catch (err) {
              console.error('Image compression failed', err);
            }
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      setScreenshotDataUrl(compressed);
    } catch (err) {
      console.error('Compression failed', err);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = (studentName.trim() || rosterSearchInput.trim());
    if (!finalName || !description.trim()) return;

    try {
      setIsSubmitting(true);
      if (finalName !== studentName) {
        setStudentName(finalName);
      }
      localStorage.setItem('jb_bozo_student_name', finalName);
      if (tableNumber.trim()) {
        localStorage.setItem('jb_bozo_table_number', tableNumber.trim());
      }

      // If the course has a roster (or if the student typed a new name), auto-append to roster if not present
      if (course?.id && rosterList.length > 0) {
        const exists = rosterList.some(r => r.toLowerCase() === finalName.toLowerCase());
        if (!exists) {
          const updatedRoster = Array.from(new Set([...rosterList, finalName])).slice(0, 200);
          await updateCourse(course.id, { studentRoster: updatedRoster }).catch(() => {});
        }
      }

      const newId = await createTicket({
        courseId: currentCourseId,
        studentName: finalName,
        tableNumber: tableNumber.trim() || undefined,
        category,
        description: description.trim(),
        urgency,
        screenshotUrl: screenshotDataUrl || undefined,
      });

      soundFx.playNewTicketChime();
      setJustSubmittedId(newId);
      localStorage.setItem('jb_last_ticket_id', newId);
      setDescription('');
      setScreenshotDataUrl(null);
    } catch (err) {
      console.error('Submit ticket error', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelfResolve = async () => {
    if (!myActiveTicket) return;
    try {
      await updateTicketStatus(myActiveTicket.id, 'resolved', 'Student (Autonomy)');
      soundFx.playResolvedChime();
      setSelfResolvedSuccess(true);
      setTimeout(() => {
        setSelfResolvedSuccess(false);
        setJustSubmittedId(null);
        localStorage.removeItem('jb_last_ticket_id');
      }, 4000);
    } catch (err) {
      console.error('Self resolve error', err);
    }
  };

  const helpMode = course?.helpLocationMode || 'teacher_moves';
  const filteredRoster = rosterList.filter(rName =>
    !rosterSearchInput.trim() || rName.toLowerCase().includes(rosterSearchInput.trim().toLowerCase())
  );
  const exactRosterMatch = rosterList.some(
    rName => rName.toLowerCase() === rosterSearchInput.trim().toLowerCase()
  );

  // If no course selected, show private code entry
  if (!course) {
    return (
      <div className="min-h-screen bg-[#090a10] text-[#f3f4f6] flex flex-col justify-center items-center p-4 bg-grid-pattern">
        <div className="w-full max-w-md bg-[#12101e]/85 border border-violet-500/25 rounded-3xl p-6 sm:p-8 shadow-2xl relative text-center backdrop-blur-xl">
          <div className="absolute right-5 top-5">
            <LanguageSwitcher />
          </div>

          <div className="w-14 h-14 rounded-2xl bg-[#d8f22a] text-black font-black text-xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[#d8f22a]/20">
            <ThumbsUp size={26} className="fill-black stroke-black" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">{t('student.joinTitle')}</h2>
          <p className="text-xs text-zinc-400 font-mono mt-1 mb-6">
            {t('student.joinSubtitle')}
          </p>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (courseCodeSearch.trim()) {
                const cleanCode = courseCodeSearch.trim().toUpperCase();
                const found = courses.find(c => c.code.toUpperCase() === cleanCode);
                if (found) {
                  setCodeNotFound(false);
                  onSelectCourse(cleanCode);
                } else {
                  setCodeNotFound(true);
                }
              }
            }}
            className="space-y-3 mb-6"
          >
            <div className="flex gap-2">
              <input
                type="text"
                autoFocus
                value={courseCodeSearch}
                onChange={(e) => {
                  setCourseCodeSearch(e.target.value.toUpperCase());
                  if (codeNotFound) setCodeNotFound(false);
                }}
                placeholder={t('student.joinPlaceholder')}
                className="flex-1 bg-[#090a10] border border-violet-500/30 focus:border-[#d8f22a] rounded-xl px-4 py-3 text-sm text-white uppercase font-mono font-bold tracking-wider placeholder-zinc-600 focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-3 bg-[#d8f22a] hover:bg-[#c7e023] text-black font-extrabold text-xs font-mono rounded-xl transition shadow-lg shadow-[#d8f22a]/20 cursor-pointer flex items-center gap-1.5"
              >
                <span>{t('student.joinBtn')}</span>
              </button>
            </div>

            {codeNotFound && (
              <p className="text-xs text-red-400 font-mono bg-red-500/10 border border-red-500/20 rounded-xl p-2.5">
                {t('student.codeNotFound')}
              </p>
            )}
          </form>

          <p className="text-[11px] text-zinc-500 font-mono">
            {t('student.qrTip')}
          </p>

          <div className="mt-6 pt-4 border-t border-white/10">
            <button
              onClick={onNavigateToLanding}
              className="text-xs text-zinc-400 hover:text-white transition font-mono"
            >
              {t('student.backHome')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090a10] text-[#f3f4f6] flex flex-col bg-grid-pattern selection:bg-[#d8f22a] selection:text-black">
      {/* Student Top Header */}
      <header className="sticky top-0 z-40 bg-[#090a10]/90 backdrop-blur-xl border-b border-violet-500/15 px-4 sm:px-6 py-3.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div 
              onClick={onNavigateToLanding}
              className="w-9 h-9 rounded-xl bg-[#d8f22a] text-black flex items-center justify-center font-black text-sm shadow-md shadow-[#d8f22a]/20 cursor-pointer hover:scale-105 transition"
              title="Pouce"
            >
              <ThumbsUp size={18} className="fill-black stroke-black" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display font-extrabold text-base tracking-tight text-white">
                  {course ? course.title : t('nav.brand')}
                </span>
                {course && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#d8f22a]/10 border border-[#d8f22a]/30 text-[#d8f22a]">
                    {course.code}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 font-mono">
                {course ? `${course.teacherName} ${course.room ? `• ${course.room}` : ''}` : t('student.helpTitle')}
              </p>
            </div>
          </div>

          {/* Language Switcher, Notification toggle & Live indicator */}
          <div className="flex items-center gap-2">
            {typeof window !== 'undefined' && 'Notification' in window && notifPermission !== 'granted' && (
              <button
                type="button"
                onClick={handleEnableBrowserNotifs}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-[11px] font-mono text-violet-200 transition cursor-pointer"
                title={t('call.enableNotifs')}
              >
                <Bell size={12} className="text-[#d8f22a]" />
                <span>{t('call.enableNotifs')}</span>
              </button>
            )}

            <LanguageSwitcher />

            <button
              onClick={() => setShowQueueModal(!showQueueModal)}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono transition flex items-center gap-2 cursor-pointer"
            >
              <span className={`w-2 h-2 rounded-full ${waitingTickets.length > 0 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
              <strong className="text-white">{t('student.waitingCount', { count: waitingTickets.length })}</strong>
            </button>
          </div>
        </div>
      </header>

      {/* Main Student Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center space-y-6">
        {/* LIVE TEACHER CALL NOTIFICATION BANNER FOR STUDENT */}
        {myActiveCall && (
          <div
            className={`rounded-3xl p-6 sm:p-7 border-2 shadow-2xl transition animate-in zoom-in-95 ${
              myActiveCall.status === 'pending'
                ? 'bg-gradient-to-r from-violet-950/90 via-[#1b1435] to-violet-950/90 border-[#d8f22a] shadow-[#d8f22a]/20'
                : 'bg-[#12101e] border-emerald-500/50'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
                    myActiveCall.status === 'pending'
                      ? 'bg-[#d8f22a] text-black animate-bounce'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  <BellRing size={28} />
                </div>
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-widest bg-[#d8f22a] text-black mb-1.5">
                    {t('call.studentAlertBadge')} • {myActiveCall.studentName}
                  </span>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
                    {t('call.studentAlertTitle')}
                  </h2>
                  <p className="text-sm text-zinc-200 mt-1 font-medium">
                    {myActiveCall.message}
                  </p>
                  {myActiveCall.location && (
                    <p className="text-xs font-mono text-[#d8f22a] mt-1.5 flex items-center gap-1.5">
                      <MapPin size={13} />
                      <span>{t('call.studentAlertLocation', { location: myActiveCall.location })}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-auto shrink-0">
                {myActiveCall.status === 'pending' ? (
                  <button
                    type="button"
                    onClick={handleAcknowledgeCall}
                    className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-mono font-black text-xs sm:text-sm shadow-xl shadow-[#d8f22a]/25 transition active:scale-95 cursor-pointer"
                  >
                    {t('call.studentAckBtn')}
                  </button>
                ) : (
                  <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold text-center">
                    {t('call.studentAckDone')}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {course && !course.active ? (
          <div className="dacquet-card rounded-3xl p-8 border border-amber-500/30 text-center space-y-3 bg-[#17140f]">
            <Clock size={36} className="mx-auto text-amber-400" />
            <h2 className="text-2xl font-black text-white">{t('student.queueClosed')}</h2>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-md mx-auto font-mono">
              {t('student.queueClosedDesc')}
            </p>
          </div>
        ) : myActiveTicket ? (
          /* Active Ticket Card */
          <div className="dacquet-card rounded-3xl p-6 sm:p-8 border-2 border-[#e2f952] bg-[#12151a] shadow-2xl relative overflow-hidden animate-in fade-in">
            <div className="flex items-center justify-between mb-4">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#e2f952] text-black">
                {t('student.ticketRegistered')}
              </span>
              <span className="text-xs font-mono text-zinc-400">
                {new Date(myActiveTicket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            <div className="space-y-4">
              {myActiveTicket.status === 'in_progress' ? (
                <div className="p-5 rounded-2xl bg-[#e2f952]/15 border-2 border-[#e2f952] flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#e2f952] text-black flex items-center justify-center shrink-0 shadow-lg">
                    {helpMode === 'student_moves' ? <Armchair size={24} /> : <Footprints size={24} />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-lg">
                      {helpMode === 'student_moves'
                        ? (lang === 'fr' ? "🪑 C'est ton tour ! Viens au bureau de l'enseignant" : "🪑 It's your turn! Come to the teacher's desk")
                        : t('student.teacherArriving')}
                    </h3>
                    <p className="text-xs text-zinc-300 font-mono mt-1">
                      {helpMode === 'student_moves'
                        ? (lang === 'fr'
                            ? "Prends ton ordinateur ou prépare ta question et rejoins le bureau du prof."
                            : "Bring your laptop or prepare your question and head to the instructor's desk.")
                        : t('student.teacherArrivingDesc')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-[#0e1116] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#e2f952] text-black font-mono font-black text-3xl flex items-center justify-center shadow-lg shrink-0">
                      #{myQueueIndex >= 0 ? myQueueIndex + 1 : 1}
                    </div>
                    <div>
                      <h3 className="text-xl sm:text-2xl font-black text-white">
                        {myQueueIndex === 0 
                          ? t('student.inLineNext') 
                          : t('student.inLineRank', { rank: myQueueIndex + 1 })}
                      </h3>
                      <p className="text-xs text-zinc-400 font-mono mt-1 flex items-center gap-1.5">
                        <Clock size={13} className="text-[#e2f952]" />
                        <span>{t('student.estWait')}</span>
                        <span className="text-[#e2f952] font-bold">
                          {myQueueIndex === 0 ? t('student.estWaitNext') : t('student.estWaitMins', { mins: (myQueueIndex + 1) * 4 })}
                        </span>
                      </p>
                      <p className="text-[11px] text-violet-300 font-mono mt-1.5 flex items-center gap-1">
                        {helpMode === 'student_moves' ? <Armchair size={12} /> : <Footprints size={12} />}
                        <span>
                          {helpMode === 'student_moves'
                            ? (lang === 'fr' ? "Quand ce sera ton tour : tu iras voir le prof au bureau" : "When called: you will go to the teacher's desk")
                            : (lang === 'fr' ? "Quand ce sera ton tour : le prof viendra à ta table" : "When called: the teacher will come to your table")}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right sm:border-l border-white/10 sm:pl-5">
                    <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider block">
                      {t('student.location')}
                    </span>
                    <span className="text-sm font-bold text-zinc-200 font-mono">
                      {myActiveTicket.tableNumber || '-'}
                    </span>
                  </div>
                </div>
              )}

              {/* Summary of ticket */}
              <div className="p-4 rounded-2xl bg-[#0a0c0f] border border-white/5 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#e2f952]">
                    {myActiveTicket.category}
                  </span>
                  <span className="text-zinc-600">•</span>
                  <span className="text-xs text-zinc-400 font-medium">
                    {myActiveTicket.studentName}
                  </span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed font-sans">
                  {myActiveTicket.description}
                </p>
                {myActiveTicket.screenshotUrl && (
                  <button
                    type="button"
                    onClick={() => onOpenScreenshot(myActiveTicket.screenshotUrl!, "Screenshot")}
                    className="mt-2 text-xs text-[#e2f952] hover:underline flex items-center gap-1.5 font-mono cursor-pointer"
                  >
                    <ImageIcon size={13} />
                    <span>{t('student.viewScreenshot')}</span>
                  </button>
                )}
              </div>

              {/* Self-resolve button */}
              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleSelfResolve}
                  className="flex-1 py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm font-mono bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                >
                  <Sparkles size={16} />
                  <span>{t('student.selfResolvedBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJustSubmittedId(null);
                    localStorage.removeItem('jb_last_ticket_id');
                  }}
                  className="py-3 px-4 rounded-xl font-medium text-xs font-mono bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 transition cursor-pointer"
                >
                  {t('student.askAnother')}
                </button>
              </div>
            </div>
          </div>
        ) : selfResolvedSuccess ? (
          <div className="dacquet-card rounded-3xl p-8 border border-emerald-500/30 text-center space-y-3 bg-[#0f1914] animate-in zoom-in-95">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shadow-lg">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="text-2xl font-black text-white">{t('student.bravoTitle')}</h3>
            <p className="text-sm text-zinc-300 max-w-md mx-auto font-mono">
              {t('student.bravoDesc')}
            </p>
          </div>
        ) : (
          /* Submission Form */
          <div className="dacquet-card rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl relative">
            <div className="mb-6 pb-4 border-b border-white/10">
              <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#e2f952]" />
                  <span className="text-xs font-mono uppercase tracking-widest text-[#e2f952] font-bold">
                    {course ? `${course.title}` : t('student.helpTitle')}
                  </span>
                </div>

                {/* Help Mode Indicator Badge */}
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-violet-500/15 border border-violet-500/30 text-violet-200">
                  {helpMode === 'student_moves' ? <Armchair size={12} className="text-[#d8f22a]" /> : <Footprints size={12} className="text-[#d8f22a]" />}
                  <span>
                    {helpMode === 'student_moves'
                      ? (lang === 'fr' ? "Mode : Tu viens au bureau du prof" : "Mode: You come to teacher's desk")
                      : (lang === 'fr' ? "Mode : Le prof se déplace à ta table" : "Mode: Teacher comes to your table")}
                  </span>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {t('student.helpTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                {t('student.helpSubtitle')}
              </p>

              {/* Active software / tools pills if defined on course */}
              {course?.tools && course.tools.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap mt-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mr-1">
                    {lang === 'fr' ? 'Logiciels :' : 'Tools:'}
                  </span>
                  {course.tools.map((toolName) => (
                    <span
                      key={toolName}
                      className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/5 border border-white/10 text-zinc-300"
                    >
                      {toolName}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Row 1: Student Name (Notion Tag Selector when roster exists, or hybrid input) & Table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 relative" ref={rosterDropdownRef}>
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1">
                    <span>{t('student.nameLabel')}</span>
                    <span className="text-[#e2f952]">*</span>
                  </label>

                  {/* Select / Creatable Tag Input */}
                  <div
                    onClick={() => {
                      setIsRosterDropdownOpen(true);
                      setTimeout(() => rosterInputRef.current?.focus(), 20);
                    }}
                    className={`w-full min-h-[46px] bg-[#0a0c0f] border rounded-xl px-3 py-2 text-sm text-white transition flex items-center justify-between gap-2 cursor-text ${
                      isRosterDropdownOpen
                        ? 'border-[#d8f22a] ring-1 ring-[#d8f22a]/30'
                        : 'border-white/15 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
                      {studentName.trim() && !isRosterDropdownOpen ? (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${getNotionTagStyle(
                            studentName.trim()
                          )}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                          <span className="truncate">{studentName}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setStudentName('');
                              setRosterSearchInput('');
                              setIsRosterDropdownOpen(true);
                              setTimeout(() => rosterInputRef.current?.focus(), 20);
                            }}
                            className="hover:opacity-100 opacity-70 ml-0.5 cursor-pointer"
                            title={lang === 'fr' ? 'Changer de nom' : 'Change name'}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ) : (
                        <input
                          ref={rosterInputRef}
                          type="text"
                          value={isRosterDropdownOpen ? rosterSearchInput : studentName}
                          onFocus={() => {
                            if (!isRosterDropdownOpen) {
                              setRosterSearchInput(studentName);
                              setIsRosterDropdownOpen(true);
                            }
                          }}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRosterSearchInput(val);
                            setStudentName(val);
                            localStorage.setItem('jb_bozo_student_name', val);
                            if (!isRosterDropdownOpen) setIsRosterDropdownOpen(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && isRosterDropdownOpen) {
                              e.preventDefault();
                              const query = rosterSearchInput.trim();
                              if (!query) return;
                              const exact = rosterList.find(r => r.toLowerCase() === query.toLowerCase());
                              if (exact) {
                                handleSelectRosterName(exact);
                              } else if ( filteredRoster.length === 1 && filteredRoster[0].toLowerCase().startsWith(query.toLowerCase()) ) {
                                handleSelectRosterName(filteredRoster[0]);
                              } else {
                                handleCreateAndSelectRosterName(query);
                              }
                            } else if (e.key === 'Escape') {
                              setIsRosterDropdownOpen(false);
                            }
                          }}
                          placeholder={
                            rosterList.length > 0
                              ? (lang === 'fr' ? 'Sélectionne ou tape ton nom...' : 'Select or type your name...')
                              : t('student.namePlaceholder')
                          }
                          className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none font-medium"
                        />
                      )}
                    </div>
                    <ChevronDown
                      size={15}
                      className={`text-zinc-500 shrink-0 transition-transform ${
                        isRosterDropdownOpen ? 'rotate-180 text-[#d8f22a]' : ''
                      }`}
                    />
                  </div>

                  {/* Popover Dropdown */}
                  {isRosterDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#12101e] border border-violet-500/35 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
                      <div className="px-3 py-2 border-b border-white/10 bg-[#090a10]/70 flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                          {rosterList.length > 0
                            ? (lang === 'fr'
                                ? 'Choisis ton nom ou tape pour l\'ajouter'
                                : 'Select your name or type to add')
                            : (lang === 'fr'
                                ? 'Tape ton prénom puis clique sur Ajouter'
                                : 'Type your name and click Add')}
                        </span>
                        {rosterList.length > 0 && (
                          <span className="text-[10px] font-mono text-zinc-500">
                            {rosterList.length} {lang === 'fr' ? 'élèves' : 'students'}
                          </span>
                        )}
                      </div>

                      <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
                        {filteredRoster.map((rName) => {
                          const isSelected = studentName.trim().toLowerCase() === rName.toLowerCase();
                          return (
                            <button
                              key={rName}
                              type="button"
                              onClick={() => handleSelectRosterName(rName)}
                              className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between transition cursor-pointer ${
                                isSelected
                                  ? 'bg-white/10'
                                  : 'hover:bg-white/5'
                              }`}
                            >
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${getNotionTagStyle(
                                  rName
                                )}`}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                                <span>{rName}</span>
                              </span>
                              {isSelected && (
                                <span className="text-[10px] font-mono text-[#d8f22a] font-bold">
                                  ✓
                                </span>
                              )}
                            </button>
                          );
                        })}

                        {/* "+ Create [Name]" option when typed name is not in the list */}
                        {rosterSearchInput.trim().length > 0 && !exactRosterMatch && (
                          <button
                            type="button"
                            disabled={isAddingToRoster}
                            onClick={() => handleCreateAndSelectRosterName(rosterSearchInput)}
                            className="w-full px-2.5 py-2.5 rounded-xl bg-[#d8f22a]/10 hover:bg-[#d8f22a]/20 border border-[#d8f22a]/30 text-left flex items-center justify-between gap-2 transition cursor-pointer mt-1"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Plus size={14} className="text-[#d8f22a] shrink-0" />
                              <span className="text-xs font-mono text-zinc-200 truncate">
                                {lang === 'fr' ? 'Ajouter' : 'Add'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold border shrink-0 ${getNotionTagStyle(
                                  rosterSearchInput.trim()
                                )}`}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                                <span>{rosterSearchInput.trim()}</span>
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-[#d8f22a] shrink-0">
                              ↵ Enter
                            </span>
                          </button>
                        )}

                        {filteredRoster.length === 0 && !rosterSearchInput.trim() && (
                          <p className="text-xs text-zinc-500 font-mono text-center py-4">
                            {lang === 'fr'
                              ? 'Écris ton prénom ci-dessus pour l\'ajouter.'
                              : 'Type your name above to add it.'}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1">
                    <MapPin size={12} className="text-[#e2f952]" />
                    <span>{t('student.tableLabel')}</span>
                  </label>
                  <input
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder={t('student.tablePlaceholder')}
                    className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none transition font-medium"
                  />
                </div>
              </div>

              {/* Row 2: Category selector */}
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1">
                  <span>{t('student.topicLabel')}</span>
                  <span className="text-[#e2f952]">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {courseCategories.map((catLabel) => {
                    const isSelected = category === catLabel;
                    return (
                      <button
                        key={catLabel}
                        type="button"
                        onClick={() => setCategory(catLabel)}
                        className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between min-h-[52px] cursor-pointer ${
                          isSelected
                            ? 'border-[#e2f952] bg-[#e2f952]/10 ring-1 ring-[#e2f952]/30'
                            : 'border-white/10 bg-[#0a0c0f] hover:border-white/20'
                        }`}
                      >
                        <span className="text-xs font-bold truncate text-white">
                          {catLabel}
                        </span>
                        <span className={`w-2.5 h-1 rounded-full mt-1.5 ${isSelected ? 'bg-[#e2f952]' : 'bg-zinc-700'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 3: Description */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1">
                    <span>{t('student.descLabel')}</span>
                    <span className="text-[#e2f952]">*</span>
                  </label>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {description.length}/1000
                  </span>
                </div>
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('student.descPlaceholder')}
                  className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none transition leading-relaxed resize-none"
                />
              </div>

              {/* Row 4: Urgency selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-300">
                  {t('student.urgencyLabel')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setUrgency('quick_question')}
                    className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                      urgency === 'quick_question'
                        ? 'border-purple-500 bg-purple-500/10 text-white'
                        : 'border-white/10 bg-[#0a0c0f] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Zap size={16} className="text-purple-400 shrink-0" />
                    <div>
                      <span className="block text-xs font-bold">{t('student.urgencyQuick')}</span>
                      <span className="block text-[10px] text-zinc-500 font-mono">{t('student.urgencyQuickDesc')}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUrgency('normal')}
                    className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                      urgency === 'normal'
                        ? 'border-[#e2f952] bg-[#e2f952]/10 text-white'
                        : 'border-white/10 bg-[#0a0c0f] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Clock size={16} className="text-[#e2f952] shrink-0" />
                    <div>
                      <span className="block text-xs font-bold">{t('student.urgencyNormal')}</span>
                      <span className="block text-[10px] text-zinc-500 font-mono">{t('student.urgencyNormalDesc')}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUrgency('blocking')}
                    className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                      urgency === 'blocking'
                        ? 'border-red-500 bg-red-500/10 text-white'
                        : 'border-white/10 bg-[#0a0c0f] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Flame size={16} className="text-red-400 shrink-0" />
                    <div>
                      <span className="block text-xs font-bold">{t('student.urgencyBlocking')}</span>
                      <span className="block text-[10px] text-zinc-500 font-mono">{t('student.urgencyBlockingDesc')}</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Row 5: Screenshot upload / Paste */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon size={13} className="text-[#e2f952]" />
                    <span>{t('student.screenshotLabel')}</span>
                  </span>
                  <span className="text-[10px] text-[#e2f952] font-mono flex items-center gap-1">
                    <Clipboard size={11} />
                    {t('student.screenshotPaste')}
                  </span>
                </label>

                {screenshotDataUrl ? (
                  <div className="relative p-2.5 rounded-xl bg-[#0a0c0f] border border-white/15 flex items-center gap-4">
                    <img
                      src={screenshotDataUrl}
                      alt="Capture"
                      className="w-20 h-16 object-cover rounded-lg border border-white/10"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-bold text-white block">{t('student.screenshotAttached')}</span>
                      <span className="text-[11px] text-emerald-400 font-mono">{t('student.screenshotReady')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setScreenshotDataUrl(null)}
                      className="p-2 text-zinc-400 hover:text-red-400 rounded-lg hover:bg-white/5 transition cursor-pointer"
                      title="Remove"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-4 sm:p-6 text-center cursor-pointer transition ${
                      isDragging
                        ? 'border-[#e2f952] bg-[#e2f952]/5'
                        : 'border-white/15 hover:border-white/30 bg-[#0a0c0f]'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleImageFile(e.target.files[0]);
                        }
                      }}
                    />
                    <ImageIcon size={22} className="mx-auto text-zinc-500 mb-2" />
                    <p className="text-xs text-zinc-300 font-medium">
                      {t('student.screenshotDrop')}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-mono mt-1">
                      {t('student.screenshotLimits')}
                    </p>
                  </div>
                )}
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 rounded-2xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-black text-sm sm:text-base font-mono transition shadow-xl shadow-[#d8f22a]/20 flex items-center justify-center gap-2.5 active:scale-[0.99] disabled:opacity-50 cursor-pointer transform hover:scale-[1.01]"
              >
                <ThumbsUp size={19} className="fill-black stroke-black" />
                <span>{isSubmitting ? t('student.submitting') : t('student.submit')}</span>
              </button>
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-5 px-4 bg-[#08090b] text-center text-xs text-zinc-500 font-mono mt-auto">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#d8f22a]" />
            <span className="text-zinc-400 font-bold">{t('nav.brand')}</span>
            <span className="hidden sm:inline">• {t('nav.studentPortal')}</span>
          </div>

          <div className="text-[11px] text-zinc-400">
            Développé par <strong className="text-[#d8f22a]">16:9 Prod</strong> + <strong className="text-violet-400">GabiFri Aka Léo TORRAS</strong>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <button
              onClick={onNavigateToLanding}
              className="text-zinc-400 hover:text-white transition cursor-pointer"
            >
              {t('student.backHome')}
            </button>
          </div>
        </div>
      </footer>

      {/* Live queue peek modal */}
      {showQueueModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in"
          onClick={() => setShowQueueModal(false)}
        >
          <div 
            className="w-full max-w-md bg-[#12151a] border border-white/15 rounded-2xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-bold text-white text-sm">
                {t('student.queueAtBoard')}
              </h3>
              <button
                onClick={() => setShowQueueModal(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {inProgressTicket && (
              <div className="p-3 rounded-xl bg-[#e2f952]/10 border border-[#e2f952]/30 flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-300">{t('student.inProgressWith')}</span>
                <strong className="text-[#e2f952] font-bold">{inProgressTicket.studentName}</strong>
              </div>
            )}

            {waitingTickets.length === 0 ? (
              <p className="text-xs text-zinc-500 font-mono text-center py-6">
                {t('student.noWaiting')}
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {waitingTickets.map((tItem, idx) => (
                  <div 
                    key={tItem.id}
                    className="p-3 rounded-xl bg-[#0a0c0f] border border-white/5 flex items-center justify-between text-xs font-mono"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#e2f952] font-bold">#{idx + 1}</span>
                      <span className="text-white font-medium">{tItem.studentName}</span>
                    </div>
                    <span className="text-zinc-500 text-[11px]">{tItem.category}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
