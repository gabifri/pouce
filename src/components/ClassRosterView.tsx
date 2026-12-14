import React, { useState } from 'react';
import {
  Users,
  BellRing,
  CheckCircle2,
  UserPlus,
  Shuffle,
  Trash2,
  MapPin,
  Eye,
  RotateCcw,
  FileEdit,
  Pencil,
  X,
  Check
} from 'lucide-react';
import { Course, Ticket, StudentCall } from '../types';
import {
  updateCourse,
  createStudentCall,
  updateStudentCallStatus,
  deleteStudentCall,
  updateTicketStudentName,
  deleteTicket
} from '../lib/firebase';
import { soundFx } from '../lib/sound';
import { useTranslation } from '../lib/i18n';

interface ClassRosterViewProps {
  course: Course | null | undefined;
  tickets: Ticket[];
  calls: StudentCall[];
  soundEnabled: boolean;
}

export const ClassRosterView: React.FC<ClassRosterViewProps> = ({
  course,
  tickets,
  calls,
  soundEnabled,
}) => {
  const { t, lang } = useTranslation();
  const [newStudentInput, setNewStudentInput] = useState('');
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState(() => (course?.studentRoster || []).join('\n'));
  const [callMessage, setCallMessage] = useState(() => t('roster.defaultCallMsg'));
  const [callLocation, setCallLocation] = useState<'desk' | 'seat'>('desk');
  const [isSaving, setIsSaving] = useState(false);

  // Inline rename state for fixing typos or bad jokes
  const [editingStudentName, setEditingStudentName] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');

  const currentCourseId = course?.id || course?.code || 'general';
  const roster = course?.studentRoster || [];
  const checkedStudents = course?.checkedStudents || [];

  // Combine roster names + any student who created a ticket in this course
  const ticketStudentNames = Array.from(
    new Set(tickets.map(tk => tk.studentName.trim()).filter(Boolean))
  );

  const allStudents = Array.from(
    new Set([
      ...roster,
      ...ticketStudentNames.filter(
        tName => !roster.some(r => r.toLowerCase() === tName.toLowerCase())
      ),
    ])
  );

  // Active calls for this course (pending or acknowledged)
  const courseCalls = calls.filter(
    c =>
      (c.courseId === currentCourseId || (course && c.courseId === course.code)) &&
      (c.status === 'pending' || c.status === 'acknowledged')
  );

  const isStudentChecked = (name: string) =>
    checkedStudents.some(s => s.toLowerCase() === name.toLowerCase());

  const getActiveCallForStudent = (name: string): StudentCall | undefined =>
    courseCalls.find(c => c.studentName.toLowerCase() === name.toLowerCase());

  const parseNames = (raw: string): string[] => {
    return Array.from(
      new Set(
        raw
          .split(/[\n,;]+/)
          .map(s => s.trim())
          .filter(s => s.length > 0 && s.length <= 60)
      )
    );
  };

  const handleAddStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !newStudentInput.trim()) return;
    const toAdd = parseNames(newStudentInput);
    if (toAdd.length === 0) return;

    const merged = Array.from(new Set([...roster, ...toAdd])).slice(0, 200);
    try {
      setIsSaving(true);
      await updateCourse(course.id, { studentRoster: merged });
      setNewStudentInput('');
      setBulkText(merged.join('\n'));
    } catch (err) {
      console.error('Error adding students:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBulkRoster = async () => {
    if (!course) return;
    const parsed = parseNames(bulkText).slice(0, 200);
    try {
      setIsSaving(true);
      await updateCourse(course.id, { studentRoster: parsed });
      setIsBulkOpen(false);
    } catch (err) {
      console.error('Error saving bulk roster:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartRename = (name: string) => {
    setEditingStudentName(name);
    setEditingValue(name);
  };

  const handleConfirmRename = async (oldName: string) => {
    const cleanNew = editingValue.trim().slice(0, 60);
    setEditingStudentName(null);
    if (!cleanNew || cleanNew === oldName) return;

    try {
      setIsSaving(true);
      if (course) {
        const wasInRoster = roster.some(s => s.toLowerCase() === oldName.toLowerCase());
        const updatedRoster = wasInRoster
          ? Array.from(
              new Set(
                roster.map(s => (s.toLowerCase() === oldName.toLowerCase() ? cleanNew : s))
              )
            )
          : Array.from(new Set([...roster, cleanNew])).slice(0, 200);

        const updatedChecked = Array.from(
          new Set(
            checkedStudents.map(s => (s.toLowerCase() === oldName.toLowerCase() ? cleanNew : s))
          )
        );

        await updateCourse(course.id, {
          studentRoster: updatedRoster,
          checkedStudents: updatedChecked,
        });
        setBulkText(updatedRoster.join('\n'));
      }

      // Also rename on any existing tickets for this student in this course
      const matchingTickets = tickets.filter(
        tk => tk.studentName.trim().toLowerCase() === oldName.toLowerCase()
      );
      for (const tk of matchingTickets) {
        await updateTicketStudentName(tk.id, cleanNew).catch(() => {});
      }
    } catch (err) {
      console.error('Error renaming student:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveFromRoster = async (name: string) => {
    if (!course) return;
    const nextRoster = roster.filter(s => s.toLowerCase() !== name.toLowerCase());
    const nextChecked = checkedStudents.filter(s => s.toLowerCase() !== name.toLowerCase());
    await updateCourse(course.id, {
      studentRoster: nextRoster,
      checkedStudents: nextChecked,
    }).catch(() => {});
    setBulkText(nextRoster.join('\n'));

    // Cancel any active call for this name
    const activeCall = getActiveCallForStudent(name);
    if (activeCall) {
      await deleteStudentCall(activeCall.id).catch(() => {});
    }

    // If this name also had tickets in the queue and was deleted (e.g., troll/joke name), remove its tickets if confirmed or if not in roster
    const matchingTickets = tickets.filter(
      tk => tk.studentName.trim().toLowerCase() === name.toLowerCase()
    );
    if (matchingTickets.length > 0) {
      const shouldDeleteTickets = window.confirm(
        lang === 'fr'
          ? `Supprimer aussi ${matchingTickets.length} ticket(s) associé(s) à "${name}" ?`
          : `Also delete ${matchingTickets.length} ticket(s) associated with "${name}"?`
      );
      if (shouldDeleteTickets) {
        for (const tk of matchingTickets) {
          await deleteTicket(tk.id).catch(() => {});
        }
      }
    }
  };

  const handleCallStudent = async (studentName: string) => {
    const existingCall = getActiveCallForStudent(studentName);
    if (existingCall) {
      await deleteStudentCall(existingCall.id).catch(() => {});
    }

    const locationText =
      callLocation === 'desk' ? t('roster.locationDesk') : t('roster.locationSeat');

    await createStudentCall({
      courseId: currentCourseId,
      studentName,
      message: callMessage.trim() || t('roster.defaultCallMsg'),
      location: locationText,
    });

    if (soundEnabled) {
      soundFx.playNewTicketChime();
    }
  };

  const handleCancelCall = async (callId: string) => {
    await deleteStudentCall(callId).catch(() => {});
  };

  const handleToggleChecked = async (studentName: string, forceCheck?: boolean) => {
    const activeCall = getActiveCallForStudent(studentName);
    if (activeCall) {
      await updateStudentCallStatus(activeCall.id, 'completed').catch(() => {});
    }

    if (!course) return;
    const currentlyChecked = isStudentChecked(studentName);
    const shouldBeChecked = forceCheck !== undefined ? forceCheck : !currentlyChecked;

    let nextChecked: string[];
    if (shouldBeChecked) {
      nextChecked = Array.from(new Set([...checkedStudents, studentName])).slice(0, 200);
      if (soundEnabled) {
        soundFx.playResolvedChime();
      }
    } else {
      nextChecked = checkedStudents.filter(s => s.toLowerCase() !== studentName.toLowerCase());
    }

    await updateCourse(course.id, { checkedStudents: nextChecked }).catch(() => {});
  };

  const handleRandomPickUnchecked = async () => {
    const unchecked = allStudents.filter(
      s => !isStudentChecked(s) && !getActiveCallForStudent(s)
    );
    if (unchecked.length === 0) return;
    const picked = unchecked[Math.floor(Math.random() * unchecked.length)];
    await handleCallStudent(picked);
  };

  const handleResetAllChecks = async () => {
    if (!course) return;
    await updateCourse(course.id, { checkedStudents: [] }).catch(() => {});
    for (const c of courseCalls) {
      await deleteStudentCall(c.id).catch(() => {});
    }
  };

  const checkedCount = allStudents.filter(s => isStudentChecked(s)).length;

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Actions Card */}
      <div className="pouce-card rounded-3xl p-6 sm:p-8 border border-violet-500/25 bg-[#12101e]/95 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#d8f22a]/15 border border-[#d8f22a]/30 text-[#d8f22a] flex items-center justify-center shrink-0">
              <Users size={24} />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                {t('roster.title')}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 font-mono mt-1 max-w-2xl">
                {t('roster.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setBulkText(roster.join('\n'));
                setIsBulkOpen(!isBulkOpen);
              }}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold text-zinc-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
            >
              <FileEdit size={14} />
              <span>{t('roster.bulkToggle')}</span>
            </button>

            {allStudents.length > 0 && (
              <button
                type="button"
                onClick={handleRandomPickUnchecked}
                disabled={allStudents.filter(s => !isStudentChecked(s)).length === 0}
                className="px-4 py-2 rounded-xl bg-[#d8f22a] hover:bg-[#c7e023] text-black text-xs font-mono font-extrabold transition shadow-lg shadow-[#d8f22a]/20 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Shuffle size={14} />
                <span>{t('roster.randomPick')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Bulk Import / Edit Drawer */}
        {isBulkOpen && (
          <div className="p-4 rounded-2xl bg-[#090a10] border border-violet-500/30 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-violet-300 font-bold">
                {t('courseModal.rosterLabel')}
              </span>
              <button
                type="button"
                onClick={() => setIsBulkOpen(false)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={t('courseModal.rosterPlaceholder')}
              className="w-full bg-[#12101e] border border-white/15 focus:border-[#d8f22a] rounded-xl px-4 py-3 text-xs text-white font-mono focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-zinc-500">
                {parseNames(bulkText).length} {lang === 'fr' ? 'élèves détectés' : 'students detected'}
              </span>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveBulkRoster}
                className="px-4 py-2 rounded-xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-mono font-bold text-xs transition cursor-pointer"
              >
                {t('roster.saveBulk')}
              </button>
            </div>
          </div>
        )}

        {/* Quick add student form + Custom notification message configuration */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-white/10">
          {/* Quick add student */}
          <form onSubmit={handleAddStudents} className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
              {t('roster.addBtn')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newStudentInput}
                onChange={(e) => setNewStudentInput(e.target.value)}
                placeholder={t('roster.addPlaceholder')}
                className="flex-1 bg-[#090a10] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
              />
              <button
                type="submit"
                disabled={isSaving || !newStudentInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-mono font-bold text-xs transition flex items-center gap-1.5 shrink-0 disabled:opacity-40 cursor-pointer"
              >
                <UserPlus size={14} />
                <span>{t('courseModal.addTopic')}</span>
              </button>
            </div>
          </form>

          {/* Notification message & location config */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                {t('roster.callMessageLabel')}
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCallLocation('desk')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition cursor-pointer ${
                    callLocation === 'desk'
                      ? 'bg-[#d8f22a] text-black'
                      : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('roster.locationDesk')}
                </button>
                <button
                  type="button"
                  onClick={() => setCallLocation('seat')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition cursor-pointer ${
                    callLocation === 'seat'
                      ? 'bg-[#d8f22a] text-black'
                      : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('roster.locationSeat')}
                </button>
              </div>
            </div>
            <input
              type="text"
              value={callMessage}
              onChange={(e) => setCallMessage(e.target.value)}
              className="w-full bg-[#090a10] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
            />
          </div>
        </div>

        {/* Stats & Progress Bar */}
        {allStudents.length > 0 && (
          <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 w-full sm:w-auto flex-1">
              <span className="text-xs font-mono font-bold text-white whitespace-nowrap">
                {t('roster.statsChecked', { checked: checkedCount, total: allStudents.length })}
              </span>
              <div className="flex-1 max-w-xs h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-[#d8f22a] transition-all duration-300"
                  style={{
                    width: `${allStudents.length > 0 ? Math.round((checkedCount / allStudents.length) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>

            {checkedCount > 0 && (
              <button
                type="button"
                onClick={handleResetAllChecks}
                className="text-xs font-mono text-zinc-400 hover:text-white flex items-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>{t('roster.resetChecks')}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Student Roster List */}
      {allStudents.length === 0 ? (
        <div className="pouce-card rounded-3xl p-12 text-center border border-white/10 bg-[#12101e]/80">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#d8f22a] mb-3">
            <Users size={24} />
          </div>
          <h3 className="text-base font-bold text-white">{t('roster.emptyTitle')}</h3>
          <p className="text-xs text-zinc-400 mt-1 max-w-md mx-auto font-mono">
            {t('roster.emptyDesc')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {allStudents.map((studentName, idx) => {
            const checked = isStudentChecked(studentName);
            const activeCall = getActiveCallForStudent(studentName);
            const studentTickets = tickets.filter(
              tk => tk.studentName.toLowerCase() === studentName.toLowerCase()
            );
            const lastTable = studentTickets.find(tk => tk.tableNumber)?.tableNumber;
            const isEditing = editingStudentName === studentName;

            return (
              <div
                key={studentName}
                className={`pouce-card rounded-2xl p-4 border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  activeCall?.status === 'acknowledged'
                    ? 'border-[#d8f22a] bg-[#d8f22a]/10 ring-1 ring-[#d8f22a]/40'
                    : activeCall?.status === 'pending'
                    ? 'border-violet-400 bg-violet-500/15 ring-1 ring-violet-400/40 animate-pulse'
                    : checked
                    ? 'border-emerald-500/25 bg-emerald-950/10 opacity-85'
                    : 'border-white/10 bg-[#12101e]/85 hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl font-mono font-bold text-xs flex items-center justify-center shrink-0 border ${
                      checked
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : activeCall
                        ? 'bg-[#d8f22a] text-black border-[#d8f22a]'
                        : 'bg-white/5 text-zinc-300 border-white/10'
                    }`}
                  >
                    {checked ? <Check size={16} /> : String(idx + 1).padStart(2, '0')}
                  </div>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleConfirmRename(studentName);
                            } else if (e.key === 'Escape') {
                              setEditingStudentName(null);
                            }
                          }}
                          className="w-full max-w-[200px] bg-[#090a10] border border-[#d8f22a] rounded-lg px-2.5 py-1 text-xs text-white font-mono focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleConfirmRename(studentName)}
                          className="p-1.5 rounded-lg bg-[#d8f22a] text-black hover:bg-[#c7e023] transition cursor-pointer"
                          title={lang === 'fr' ? 'Valider la correction' : 'Save name'}
                        >
                          <Check size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingStudentName(null)}
                          className="p-1.5 rounded-lg bg-white/10 text-zinc-300 hover:text-white transition cursor-pointer"
                          title={lang === 'fr' ? 'Annuler' : 'Cancel'}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4
                          onClick={() => handleStartRename(studentName)}
                          className="font-bold text-white text-sm truncate cursor-pointer hover:text-[#d8f22a] transition flex items-center gap-1.5 group/name"
                          title={lang === 'fr' ? 'Cliquer pour corriger le nom' : 'Click to edit name'}
                        >
                          <span>{studentName}</span>
                          <Pencil size={11} className="text-zinc-500 group-hover/name:text-[#d8f22a] transition" />
                        </h4>
                        {lastTable && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/5 border border-white/10 text-zinc-300">
                            <MapPin size={10} className="text-[#d8f22a]" />
                            {lastTable}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {activeCall?.status === 'pending' && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-violet-500 text-white flex items-center gap-1">
                          <BellRing size={10} className="animate-bounce" />
                          {t('roster.callingBadge')}
                        </span>
                      )}
                      {activeCall?.status === 'acknowledged' && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#d8f22a] text-black flex items-center gap-1">
                          <Eye size={10} />
                          {t('roster.ackBadge')}
                        </span>
                      )}
                      {!activeCall && checked && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          {t('roster.checkedBadge')}
                        </span>
                      )}
                      {!activeCall && !checked && (
                        <span className="text-[11px] font-mono text-zinc-500">
                          {t('roster.notCheckedBadge')}
                        </span>
                      )}
                      {studentTickets.length > 0 && (
                        <span className="text-[10px] font-mono text-zinc-400">
                          • {studentTickets.length} ticket{studentTickets.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end shrink-0">
                  {activeCall ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleChecked(studentName, true)}
                        className="px-3 py-1.5 rounded-xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-mono font-extrabold text-xs transition flex items-center gap-1 cursor-pointer shadow"
                      >
                        <CheckCircle2 size={13} />
                        <span>{t('roster.markChecked')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelCall(activeCall.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-300 font-mono text-xs transition cursor-pointer"
                        title={t('roster.cancelCall')}
                      >
                        <X size={14} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCallStudent(studentName)}
                        className="px-3 py-1.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-200 hover:text-white font-mono font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <BellRing size={13} />
                        <span>{t('roster.callBtn')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleChecked(studentName)}
                        className={`p-2 rounded-xl border text-xs transition cursor-pointer ${
                          checked
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                            : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                        }`}
                        title={checked ? t('roster.unmarkChecked') : t('roster.markChecked')}
                      >
                        <CheckCircle2 size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartRename(studentName)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-400 hover:text-[#d8f22a] transition cursor-pointer"
                        title={lang === 'fr' ? 'Corriger / Renommer cet élève' : 'Edit / Rename student'}
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveFromRoster(studentName)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-zinc-500 hover:text-red-400 transition cursor-pointer"
                        title={lang === 'fr' ? 'Supprimer cet élève de la liste' : 'Remove student from list'}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
