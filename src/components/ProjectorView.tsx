import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  MapPin, 
  Copy, 
  Check, 
  Sparkles, 
  QrCode, 
  ExternalLink,
  UserCheck,
  ThumbsUp,
  BellRing,
  Eye,
  Footprints,
  Armchair
} from 'lucide-react';
import { Ticket, StudentCall, Course, TICKET_CATEGORIES } from '../types';
import { useTranslation, LanguageSwitcher } from '../lib/i18n';

interface ProjectorViewProps {
  tickets: Ticket[];
  calls?: StudentCall[];
  course?: Course | null;
  onOpenStudentPage: () => void;
  studentUrl: string;
}

export const ProjectorView: React.FC<ProjectorViewProps> = ({ 
  tickets, 
  calls = [],
  course,
  onOpenStudentPage, 
  studentUrl 
}) => {
  const { t, lang } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState('');
  
  // Real-time clock update
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(now.toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(studentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeTickets = tickets.filter(tItem => tItem.status === 'waiting' || tItem.status === 'in_progress');
  const inProgressTicket = activeTickets.find(tItem => tItem.status === 'in_progress');
  const waitingTickets = activeTickets.filter(tItem => tItem.status === 'waiting');
  const helpMode = course?.helpLocationMode || 'teacher_moves';

  return (
    <div className="space-y-6">
      {/* Top Banner for classroom */}
      <div className="pouce-card rounded-3xl p-6 sm:p-8 border border-violet-500/25 relative overflow-hidden bg-gradient-to-r from-[#141224] via-[#17142c] to-[#121020]">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d8f22a] animate-ping" />
              <span className="text-xs font-mono uppercase tracking-widest text-[#d8f22a] font-bold flex items-center gap-1.5">
                <ThumbsUp size={12} className="fill-[#d8f22a]" />
                {t('projector.tag')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-violet-500/20 border border-violet-500/35 text-violet-200">
                {helpMode === 'student_moves' ? <Armchair size={12} className="text-[#d8f22a]" /> : <Footprints size={12} className="text-[#d8f22a]" />}
                <span>
                  {helpMode === 'student_moves'
                    ? (lang === 'fr' ? "L'élève appelé vient au bureau du prof" : "Called student comes to teacher's desk")
                    : (lang === 'fr' ? "L'enseignant se déplace à votre table" : "Teacher comes to your table")}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#d8f22a] text-black font-black flex items-center justify-center shadow-lg shadow-[#d8f22a]/20">
                <ThumbsUp size={22} className="fill-black stroke-black" />
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                {course ? course.title : t('nav.brand')}
              </h1>
            </div>
            <p className="text-sm sm:text-base text-zinc-400 mt-2 font-mono">
              {t('projector.subtitle')}
            </p>
          </div>

          {/* Classroom Clock & Language Switcher */}
          <div className="flex items-center gap-4">
            <LanguageSwitcher className="bg-white/10 hover:bg-white/20 border-white/20 text-white" />
            <div className="flex flex-col items-center md:items-end font-mono">
              <span className="text-xs text-zinc-500 uppercase tracking-wider">{t('projector.clock')}</span>
              <span className="text-2xl sm:text-4xl font-extrabold text-[#d8f22a] tracking-widest bg-black/50 px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl border border-violet-500/30 shadow-inner">
                {currentTimeStr || '12:00:00'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Teacher Work Check Call Banner on Projector */}
      {calls.length > 0 && (
        <div className="space-y-3">
          {calls.map((callItem) => (
            <div
              key={callItem.id}
              className="rounded-3xl p-5 sm:p-6 border-2 border-[#d8f22a] bg-gradient-to-r from-violet-950/90 via-[#1a1333] to-violet-950/90 shadow-2xl shadow-[#d8f22a]/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#d8f22a] text-black flex items-center justify-center shrink-0 shadow-lg">
                  <BellRing size={28} className={callItem.status === 'pending' ? 'animate-bounce' : ''} />
                </div>
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-[#d8f22a] text-black mb-1">
                    {t('call.projectorBannerTag')}
                  </span>
                  <h2 className="font-display text-xl sm:text-3xl font-extrabold text-white">
                    {t('call.projectorBannerTitle', { name: callItem.studentName })}
                  </h2>
                  <p className="text-sm text-zinc-200 font-mono mt-1">
                    {callItem.message} {callItem.location ? `• ${callItem.location}` : ''}
                  </p>
                </div>
              </div>

              {callItem.status === 'acknowledged' && (
                <span className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-sm flex items-center gap-2 shrink-0">
                  <Eye size={16} />
                  <span>{t('roster.ackBadge')}</span>
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Main Grid: Left = QR Code for students / Right = Giant Queue list */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column (5 cols): QR Code card */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="pouce-card rounded-3xl p-6 sm:p-8 border border-violet-500/20 text-center flex flex-col items-center shadow-2xl relative overflow-hidden">
            <div className="w-full flex items-center justify-between text-xs font-mono text-zinc-400 mb-6 pb-3 border-b border-white/10">
              <span className="flex items-center gap-1.5 font-bold text-white">
                <QrCode size={14} className="text-[#d8f22a]" />
                {t('projector.scanTitle')}
              </span>
              <span className="text-[#d8f22a] font-bold">{t('projector.scanBadge')}</span>
            </div>

            {/* Giant QR Code strictly pointing to student URL */}
            <div className="p-4 sm:p-6 bg-white rounded-2xl shadow-2xl border-4 border-[#d8f22a] relative group">
              <QRCodeSVG
                value={studentUrl}
                size={230}
                level="M"
                includeMargin={false}
              />
            </div>

            {/* Steps instructions */}
            <div className="w-full mt-6 space-y-2.5 text-left font-mono text-xs">
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-white/5 border border-white/5">
                <span className="w-5 h-5 rounded-full bg-[#e2f952] text-black font-bold flex items-center justify-center shrink-0 text-[11px]">
                  1
                </span>
                <span className="text-zinc-300">{t('projector.step1')}</span>
              </div>
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-white/5 border border-white/5">
                <span className="w-5 h-5 rounded-full bg-[#e2f952] text-black font-bold flex items-center justify-center shrink-0 text-[11px]">
                  2
                </span>
                <span className="text-zinc-300">{t('projector.step2')}</span>
              </div>
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-white/5 border border-white/5">
                <span className="w-5 h-5 rounded-full bg-[#e2f952] text-black font-bold flex items-center justify-center shrink-0 text-[11px]">
                  3
                </span>
                <span className="text-zinc-300">{t('projector.step3')}</span>
              </div>
            </div>

            {/* Copy button & preview link */}
            <div className="w-full mt-6 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 py-3 px-4 bg-white/5 hover:bg-white/10 text-white rounded-xl border border-white/10 text-xs font-mono transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                <span>{copied ? t('teacher.linkCopied') : t('projector.copyDirect')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenStudentPage}
                className="py-3 px-4 bg-[#e2f952] hover:bg-[#d4ed3f] text-black font-bold rounded-xl text-xs font-mono transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{t('projector.testPage')}</span>
                <ExternalLink size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Right column (7 cols): Giant Live Queue */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Active spotlight: who is being helped right now */}
          {inProgressTicket ? (
            <div className="dacquet-card rounded-3xl p-6 border-2 border-[#e2f952] bg-[#161b22] shadow-2xl relative overflow-hidden animate-in fade-in">
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#e2f952] text-black flex items-center gap-1.5 shadow">
                  <UserCheck size={14} />
                  {t('projector.nowWith')}
                </span>
                <span className="text-xs font-mono text-[#e2f952] animate-pulse flex items-center gap-1.5">
                  {helpMode === 'student_moves' ? <Armchair size={14} /> : <Footprints size={14} />}
                  <span>
                    {helpMode === 'student_moves'
                      ? (lang === 'fr' ? "Attendu au bureau de l'enseignant" : "Expected at teacher's desk")
                      : (lang === 'fr' ? "L'enseignant est à sa table" : "Teacher is at student's table")}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-4 mt-2">
                <div className="w-14 h-14 rounded-2xl bg-[#e2f952] text-black flex items-center justify-center font-mono font-black text-2xl shadow-lg">
                  {helpMode === 'student_moves' ? '🪑' : '⚡'}
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    {inProgressTicket.studentName}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    {inProgressTicket.tableNumber && (
                      <span className="text-sm font-mono text-zinc-300 flex items-center gap-1">
                        <MapPin size={13} className="text-[#e2f952]" />
                        {inProgressTicket.tableNumber}
                      </span>
                    )}
                    <span className="text-sm text-zinc-400">•</span>
                    <span className="text-sm font-mono text-[#e2f952]">
                      {inProgressTicket.category}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="dacquet-card rounded-3xl p-5 border border-white/10 text-center py-6">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-500">
                {t('projector.available')}
              </span>
            </div>
          )}

          {/* Queue List */}
          <div className="dacquet-card rounded-3xl p-6 border border-white/10 flex-1 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-wide">
                  {t('projector.orderTitle')}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#e2f952] text-black">
                  {waitingTickets.length}
                </span>
              </div>
              <span className="text-xs font-mono text-zinc-400">
                {t('projector.strictFifo')}
              </span>
            </div>

            {waitingTickets.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[220px]">
                <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400 mb-3">
                  <Sparkles size={28} />
                </div>
                <h4 className="text-lg font-bold text-white">{t('projector.noStudents')}</h4>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs font-mono">
                  {t('projector.noStudentsDesc')}
                </p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1">
                {waitingTickets.map((ticket, index) => {
                  const categoryMeta = TICKET_CATEGORIES.find(c => c.label === ticket.category);
                  const badgeColor = categoryMeta?.color || '#9ca3af';

                  return (
                    <div
                      key={ticket.id}
                      className="p-4 rounded-2xl bg-[#0e1116] border border-white/10 flex items-center justify-between gap-4 hover:border-white/20 transition group"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {/* Number in line */}
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-mono font-black text-sm text-[#e2f952] shrink-0">
                          #{String(index + 1).padStart(2, '0')}
                        </div>

                        {/* Name & Table */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-white text-base truncate">
                              {ticket.studentName}
                            </span>
                            {ticket.tableNumber && (
                              <span className="text-xs font-mono text-zinc-400 flex items-center gap-0.5">
                                <MapPin size={11} className="text-[#e2f952]" />
                                {ticket.tableNumber}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 truncate max-w-md mt-0.5">
                            {ticket.description}
                          </p>
                        </div>
                      </div>

                      {/* Right Tag */}
                      <div className="flex items-center gap-2 shrink-0">
                        <span 
                          className="px-2.5 py-1 rounded-lg text-xs font-mono font-medium border"
                          style={{
                            backgroundColor: `${badgeColor}15`,
                            color: badgeColor,
                            borderColor: `${badgeColor}30`,
                          }}
                        >
                          {ticket.category}
                        </span>
                        {ticket.urgency === 'blocking' && (
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" title="Blocage urgent" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
