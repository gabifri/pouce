import React, { useState } from 'react';
import { 
  Plus, 
  BookOpen, 
  Presentation, 
  ListOrdered, 
  Copy, 
  Check, 
  Trash2, 
  BarChart3, 
  MapPin,
  LogOut,
  ThumbsUp
} from 'lucide-react';
import { Course, Ticket, TeacherProfile } from '../types';
import { updateCourse, deleteCourse } from '../lib/firebase';
import { CreateCourseModal } from './CreateCourseModal';
import { useTranslation, LanguageSwitcher } from '../lib/i18n';

interface TeacherDashboardProps {
  teacher: TeacherProfile;
  courses: Course[];
  tickets: Ticket[];
  onSelectCourse: (course: Course, view: 'queue' | 'projector' | 'analytics') => void;
  onLogout: () => void;
  onOpenLanding: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  teacher,
  courses,
  tickets,
  onSelectCourse,
  onLogout,
  onOpenLanding,
}) => {
  const { t } = useTranslation();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Filter courses strictly belonging to this teacher
  const myCourses = courses.filter(c => c.teacherId === teacher.id);

  const handleCopyStudentLink = (courseCode: string) => {
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('course', courseCode);
    url.searchParams.set('page', 'eleve');
    navigator.clipboard.writeText(url.toString());
    setCopiedCode(courseCode);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleToggleCourseActive = async (course: Course) => {
    try {
      await updateCourse(course.id, { active: !course.active });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (window.confirm(t('teacher.confirmDeleteCourse'))) {
      try {
        await deleteCourse(courseId);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Aggregated stats
  const totalWaiting = tickets.filter(t => t.status === 'waiting').length;
  const totalResolved = tickets.filter(t => t.status === 'resolved').length;

  return (
    <div className="min-h-screen bg-[#090a10] text-[#f3f4f6] flex flex-col bg-grid-pattern selection:bg-[#d8f22a] selection:text-black">
      {/* Teacher Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#090a10]/90 backdrop-blur-xl border-b border-violet-500/15 px-4 sm:px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              onClick={onOpenLanding}
              className="w-10 h-10 rounded-2xl bg-[#d8f22a] text-black font-black text-sm flex items-center justify-center cursor-pointer shadow-md shadow-[#d8f22a]/20 hover:scale-105 transition"
              title="Pouce"
            >
              <ThumbsUp size={20} className="fill-black stroke-black" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-lg tracking-tight text-white">
                  {t('nav.brand')}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#d8f22a] text-black">
                  {t('teacher.dashTitle')}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 font-mono">
                {t('nav.teacherPortal')} • {teacher.firstName} {teacher.lastName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-extrabold text-xs font-mono transition flex items-center gap-1.5 shadow-md shadow-[#d8f22a]/15 cursor-pointer"
            >
              <Plus size={15} />
              <span>{t('teacher.newCourse')}</span>
            </button>

            <button
              onClick={onLogout}
              className="p-2 text-zinc-400 hover:text-red-400 rounded-xl bg-white/5 border border-white/10 transition cursor-pointer"
              title={t('nav.logout')}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        {/* Profile & KPI Summary */}
        <div className="dacquet-card rounded-3xl p-6 sm:p-8 border border-white/10 bg-gradient-to-r from-[#12151a] via-[#161b24] to-[#12151a] shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#e2f952]" />
                <span className="text-xs font-mono uppercase tracking-widest text-[#e2f952] font-bold">
                  {teacher.school || 'Enseignant / Instructor'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                {t('teacher.welcome', { name: teacher.firstName })}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1 font-mono">
                {t('teacher.welcomeDesc')}
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-3 sm:gap-4 font-mono">
              <div className="p-4 rounded-2xl bg-black/40 border border-white/10 text-center min-w-[100px]">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#e2f952] block">
                  {myCourses.length}
                </span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
                  {t('teacher.coursesCreated')}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-black/40 border border-white/10 text-center min-w-[100px]">
                <span className="text-2xl sm:text-3xl font-extrabold text-white block">
                  {totalWaiting}
                </span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
                  {t('teacher.waiting')}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-black/40 border border-white/10 text-center min-w-[100px]">
                <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400 block">
                  {totalResolved}
                </span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
                  {t('teacher.resolved')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Courses Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen size={18} className="text-[#e2f952]" />
              <h2 className="text-xl font-bold text-white tracking-wide">
                {t('teacher.yourCourses')}
              </h2>
            </div>
            <span className="text-xs font-mono text-zinc-400">
              {t('teacher.coursesCount', { count: myCourses.length })}
            </span>
          </div>

          {myCourses.length === 0 ? (
            <div className="dacquet-card rounded-3xl p-12 text-center border border-white/10 space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#e2f952]/10 border border-[#e2f952]/20 text-[#e2f952] flex items-center justify-center">
                <BookOpen size={28} />
              </div>
              <h3 className="text-lg font-bold text-white">
                {t('teacher.noCoursesTitle')}
              </h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto font-mono">
                {t('teacher.noCoursesDesc')}
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-2 py-3 px-6 rounded-xl bg-[#e2f952] hover:bg-[#d4ed3f] text-black font-extrabold text-xs font-mono transition shadow-lg shadow-[#e2f952]/10 inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} />
                <span>{t('teacher.createFirst')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myCourses.map((course) => {
                const courseTickets = tickets.filter(t => t.courseId === course.id || t.courseId === course.code);
                const courseWaiting = courseTickets.filter(t => t.status === 'waiting').length;
                const courseInProgress = courseTickets.filter(t => t.status === 'in_progress').length;
                const courseResolved = courseTickets.filter(t => t.status === 'resolved').length;

                return (
                  <div
                    key={course.id}
                    className="dacquet-card rounded-3xl p-6 border border-white/10 flex flex-col justify-between hover:border-white/20 transition group shadow-xl relative overflow-hidden"
                  >
                    <div>
                      {/* Top status bar */}
                      <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-3">
                        <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-white/5 text-[#e2f952] border border-white/10">
                          {course.code}
                        </span>

                        <button
                          onClick={() => handleToggleCourseActive(course)}
                          className={`text-xs font-mono flex items-center gap-1.5 transition cursor-pointer ${
                            course.active ? 'text-emerald-400' : 'text-zinc-500'
                          }`}
                          title="Toggle queue status"
                        >
                          <span className={`w-2 h-2 rounded-full ${course.active ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
                          <span>{course.active ? t('teacher.queueOpen') : t('teacher.queueClosed')}</span>
                        </button>
                      </div>

                      {/* Course title & Room */}
                      <h3 className="text-xl font-black text-white tracking-tight group-hover:text-[#e2f952] transition">
                        {course.title}
                      </h3>

                      {course.room && (
                        <p className="text-xs font-mono text-zinc-400 flex items-center gap-1 mt-1">
                          <MapPin size={12} className="text-[#e2f952]" />
                          <span>{course.room}</span>
                        </p>
                      )}

                      {/* Real-time counters */}
                      <div className="grid grid-cols-3 gap-2 my-5 text-center font-mono">
                        <div className="p-2.5 rounded-xl bg-[#0a0c0f] border border-white/5">
                          <span className="text-lg font-bold text-white block">{courseWaiting}</span>
                          <span className="text-[10px] text-zinc-500 uppercase">{t('teacher.waiting')}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#0a0c0f] border border-white/5">
                          <span className="text-lg font-bold text-[#e2f952] block">{courseInProgress}</span>
                          <span className="text-[10px] text-zinc-500 uppercase">{t('projector.inProgress')}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#0a0c0f] border border-white/5">
                          <span className="text-lg font-bold text-emerald-400 block">{courseResolved}</span>
                          <span className="text-[10px] text-zinc-500 uppercase">{t('teacher.resolved')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="space-y-2 pt-2 border-t border-white/5">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onSelectCourse(course, 'queue')}
                          className="py-2.5 px-3 rounded-xl bg-[#e2f952] hover:bg-[#d4ed3f] text-black font-extrabold text-xs font-mono transition flex items-center justify-center gap-1.5 shadow cursor-pointer"
                        >
                          <ListOrdered size={14} />
                          <span>{t('teacher.manageQueue')}</span>
                        </button>

                        <button
                          onClick={() => onSelectCourse(course, 'projector')}
                          className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold text-xs font-mono transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Presentation size={14} />
                          <span>{t('teacher.project')}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => handleCopyStudentLink(course.code)}
                          className="flex-1 py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 text-[11px] font-mono transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedCode === course.code ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                          <span>{copiedCode === course.code ? t('teacher.linkCopied') : t('teacher.copyLink')}</span>
                        </button>

                        <button
                          onClick={() => onSelectCourse(course, 'analytics')}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
                          title="Analytics"
                        >
                          <BarChart3 size={14} />
                        </button>

                        <button
                          onClick={() => handleDeleteCourse(course.id)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-5 px-4 bg-[#08090b] text-center text-xs text-zinc-500 font-mono mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#d8f22a]" />
            <span className="text-zinc-400 font-bold">{t('nav.brand')}</span>
          </div>
          <div className="text-[11px] text-zinc-400">
            Développé par <strong className="text-[#d8f22a]">16:9 Prod</strong> + <strong className="text-violet-400">GabiFri Aka Léo TORRAS</strong>
          </div>
        </div>
      </footer>

      {/* Modal to add course */}
      <CreateCourseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        teacherId={teacher.id}
        teacherName={`${teacher.firstName} ${teacher.lastName}`.trim()}
        onCourseCreated={() => {}}
      />
    </div>
  );
};
