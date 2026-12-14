import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Timer,
  Users,
  Layers,
  Wrench,
  Sparkles,
  Footprints,
  Armchair,
  Plus
} from 'lucide-react';
import { createCourse } from '../lib/firebase';
import {
  SUBJECT_DOMAINS,
  TOOL_PRESETS,
  HelpLocationMode,
  buildSuggestedTopics
} from '../types';
import { useTranslation } from '../lib/i18n';

interface CreateCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacherId: string;
  teacherName: string;
  onCourseCreated: (courseId: string) => void;
}

export const CreateCourseModal: React.FC<CreateCourseModalProps> = ({
  isOpen,
  onClose,
  teacherId,
  teacherName,
  onCourseCreated,
}) => {
  const { t, lang } = useTranslation();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [room, setRoom] = useState('');
  const [passcode, setPasscode] = useState('');
  const [subjectDomain, setSubjectDomain] = useState<string>('design');
  const [selectedTools, setSelectedTools] = useState<string[]>([
    'Suite Adobe (Ps / Ai / Id)',
    'Figma',
  ]);
  const [customToolInput, setCustomToolInput] = useState('');
  const [helpLocationMode, setHelpLocationMode] = useState<HelpLocationMode>('teacher_moves');
  const [maxTimePerStudentMinutes, setMaxTimePerStudentMinutes] = useState<number>(5);
  const [rosterText, setRosterText] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [categories, setCategories] = useState<string[]>(() =>
    buildSuggestedTopics('design', ['Suite Adobe (Ps / Ai / Id)', 'Figma'], lang).slice(0, 7)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSelectDomain = (domainId: string) => {
    setSubjectDomain(domainId);
    const domainObj = SUBJECT_DOMAINS.find(d => d.id === domainId);
    const nextTools = domainObj ? [...domainObj.defaultTools] : [];
    setSelectedTools(nextTools);
    const suggested = buildSuggestedTopics(domainId, nextTools, lang);
    setCategories(suggested.slice(0, 7));
  };

  const handleToggleTool = (toolName: string) => {
    const exists = selectedTools.includes(toolName);
    const nextTools = exists
      ? selectedTools.filter(item => item !== toolName)
      : [...selectedTools, toolName];
    setSelectedTools(nextTools);

    // Automatically add tool-specific suggested topics if the tool was just selected
    if (!exists) {
      const toolPreset = TOOL_PRESETS.find(tp => tp.name === toolName);
      if (toolPreset) {
        const toAdd = lang === 'en' ? toolPreset.suggestedTopicsEn : toolPreset.suggestedTopicsFr;
        setCategories(prev => Array.from(new Set([...toAdd, ...prev])).slice(0, 12));
      }
    }
  };

  const handleAddCustomTool = () => {
    const clean = customToolInput.trim();
    if (!clean) return;
    if (!selectedTools.includes(clean)) {
      setSelectedTools([...selectedTools, clean]);
      const customTopic =
        lang === 'en' ? `Question / Issue on ${clean}` : `Problème / Question sur ${clean}`;
      if (!categories.includes(customTopic)) {
        setCategories([customTopic, ...categories]);
      }
    }
    setCustomToolInput('');
  };

  const handleAddCategory = () => {
    if (categoryInput.trim() && !categories.includes(categoryInput.trim())) {
      setCategories([...categories, categoryInput.trim()]);
      setCategoryInput('');
    }
  };

  const handleRemoveCategory = (cat: string) => {
    if (categories.length > 1) {
      setCategories(categories.filter(c => c !== cat));
    }
  };

  const parseRoster = (raw: string): string[] => {
    return Array.from(
      new Set(
        raw
          .split(/[\n,;]+/)
          .map(s => s.trim())
          .filter(s => s.length > 0 && s.length <= 60)
      )
    ).slice(0, 200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) return;

    try {
      setIsSubmitting(true);
      const parsedStudents = parseRoster(rosterText);
      const newCourseId = await createCourse({
        teacherId,
        teacherName,
        title: title.trim(),
        code: code.trim().toUpperCase(),
        room: room.trim() || undefined,
        passcode: passcode.trim() || 'tp2026',
        active: true,
        subjectDomain,
        tools: selectedTools,
        helpLocationMode,
        categories,
        maxTimePerStudentMinutes,
        studentRoster: parsedStudents,
        checkedStudents: [],
      });

      onCourseCreated(newCourseId);
      onClose();
    } catch (err) {
      console.error('Error creating course', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const timerOptions = [0, 3, 5, 7, 10, 15];
  const allSuggestions = buildSuggestedTopics(subjectDomain, selectedTools, lang);
  const unusedSuggestions = allSuggestions.filter(s => !categories.includes(s));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in">
      <div className="w-full max-w-2xl bg-[#12101e] border border-violet-500/25 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#d8f22a]/10 border border-[#d8f22a]/30 flex items-center justify-center text-[#d8f22a]">
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white tracking-tight">
                {t('courseModal.title')}
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                {t('courseModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Course Title & Code/Room */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1">
              <span>{t('courseModal.nameLabel')}</span>
              <span className="text-[#d8f22a]">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'e.g. Graphic Design Studio, Motion Design, Web Dev React...'
                  : 'Ex: Workshop DA & Identité Visuelle, Montage Premiere, Dév Web...'
              }
              className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1">
                <span>{t('courseModal.codeLabel')}</span>
                <span className="text-[#d8f22a]">*</span>
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Ex: DA-TP, MOTION-1"
                className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none font-mono uppercase font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-300">
                {t('courseModal.roomLabel')}
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder={t('courseModal.roomPlaceholder')}
                className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-300">
                {t('courseModal.pinLabel')}
              </label>
              <input
                type="text"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={lang === 'en' ? 'Choose a PIN...' : 'Choisissez un code...'}
                className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* 1. General Subject Domain Selector */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Layers size={13} className="text-[#d8f22a]" />
              <span>
                {lang === 'en'
                  ? '1. General Subject / Discipline (auto-adapts topics)'
                  : '1. Domaine général du cours (adapte automatiquement les sujets)'}
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUBJECT_DOMAINS.map((dom) => {
                const isSelected = subjectDomain === dom.id;
                return (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => handleSelectDomain(dom.id)}
                    className={`p-3 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-[#d8f22a]/15 border-[#d8f22a] text-white shadow-md shadow-[#d8f22a]/10'
                        : 'bg-[#0a0c0f] border-white/10 text-zinc-400 hover:text-white hover:border-white/25'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {lang === 'en' ? dom.labelEn : dom.labelFr}
                    </span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isSelected ? 'bg-[#d8f22a]' : 'bg-zinc-700'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Tools & Software Used */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Wrench size={13} className="text-violet-400" />
              <span>
                {lang === 'en'
                  ? '2. Tools & Software used (adds matching problem topics)'
                  : '2. Outils & Logiciels utilisés (propose les problèmes adaptés)'}
              </span>
            </label>

            <div className="flex flex-wrap gap-1.5">
              {TOOL_PRESETS.map((tool) => {
                const active = selectedTools.includes(tool.name);
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleToggleTool(tool.name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono transition border cursor-pointer ${
                      active
                        ? 'bg-violet-500/25 border-violet-400 text-white font-bold shadow'
                        : 'bg-[#0a0c0f] border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {tool.name}
                  </button>
                );
              })}
              {selectedTools
                .filter(tName => !TOOL_PRESETS.some(tp => tp.name === tName))
                .map((customTool) => (
                  <button
                    key={customTool}
                    type="button"
                    onClick={() => handleToggleTool(customTool)}
                    className="px-3 py-1.5 rounded-xl text-xs font-mono bg-violet-500/25 border border-violet-400 text-white font-bold cursor-pointer"
                  >
                    ✓ {customTool}
                  </button>
                ))}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={customToolInput}
                onChange={(e) => setCustomToolInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTool();
                  }
                }}
                placeholder={
                  lang === 'en'
                    ? 'Add another tool (e.g. TouchDesigner, AutoCAD, Ableton...)'
                    : 'Ajouter un autre outil (ex: TouchDesigner, Procreate, Ableton, AutoCAD...)'
                }
                className="flex-1 bg-[#0a0c0f] border border-white/15 focus:border-violet-400 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={handleAddCustomTool}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-mono transition cursor-pointer"
              >
                + {lang === 'en' ? 'Tool' : 'Outil'}
              </button>
            </div>
          </div>

          {/* 3. Problem Topics / Categories + Smart Suggestions */}
          <div className="space-y-2.5 pt-1 p-4 rounded-2xl bg-[#090a10] border border-white/10">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#d8f22a]" />
                <span>{t('courseModal.topicsLabel')}</span>
              </span>
              <span className="text-[11px] text-[#d8f22a] font-bold">
                {categories.length} {lang === 'en' ? 'topics active' : 'sujets actifs'}
              </span>
            </label>

            {/* Active categories */}
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <span
                  key={cat}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-mono bg-[#d8f22a]/10 border border-[#d8f22a]/35 text-white flex items-center gap-1.5"
                >
                  <span>{cat}</span>
                  {categories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(cat)}
                      className="text-zinc-400 hover:text-red-400 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>

            {/* Additional suggested topics from selected domain & tools */}
            {unusedSuggestions.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                  {lang === 'en'
                    ? 'Suggested problems for your domain & tools (click to add):'
                    : 'Problèmes suggérés selon votre domaine & vos outils (cliquez pour ajouter) :'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {unusedSuggestions.map((sugg) => (
                    <button
                      key={sugg}
                      type="button"
                      onClick={() => setCategories([...categories, sugg])}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={11} className="text-[#d8f22a]" />
                      <span>{sugg}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom topic input */}
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                placeholder={t('courseModal.topicPlaceholder')}
                className="flex-1 bg-[#12101e] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-mono transition cursor-pointer"
              >
                {t('courseModal.addTopic')}
              </button>
            </div>
          </div>

          {/* 4. Who moves? Teacher goes to student vs Student comes to teacher desk */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 block">
              {lang === 'en'
                ? '4. How does assistance happen when a student is called?'
                : '4. Organisation des déplacements pendant le TP'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setHelpLocationMode('teacher_moves')}
                className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 cursor-pointer ${
                  helpLocationMode === 'teacher_moves'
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
                      ? 'Student stays at their table/workstation'
                      : 'L\'élève indique sa table/poste et attend le prof'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setHelpLocationMode('student_moves')}
                className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 cursor-pointer ${
                  helpLocationMode === 'student_moves'
                    ? 'bg-[#d8f22a]/15 border-[#d8f22a] text-white shadow'
                    : 'bg-[#0a0c0f] border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                <Armchair size={18} className="text-violet-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-xs font-bold">
                    {lang === 'en' ? 'Student comes to teacher desk' : 'L\'élève vient voir le prof au bureau'}
                  </span>
                  <span className="block text-[10px] font-mono text-zinc-400 mt-0.5">
                    {lang === 'en'
                      ? 'When their turn comes, student is notified to come to your desk'
                      : 'Quand c\'est son tour, l\'élève est invité à venir au bureau'}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* 5. Max time per student timer option */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Timer size={13} className="text-[#d8f22a]" />
              <span>{t('courseModal.timerLabel')}</span>
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {timerOptions.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setMaxTimePerStudentMinutes(mins)}
                  className={`py-2 px-2 rounded-xl text-xs font-mono font-bold border transition cursor-pointer ${
                    maxTimePerStudentMinutes === mins
                      ? 'bg-[#d8f22a] text-black border-[#d8f22a] shadow'
                      : 'bg-[#0a0c0f] text-zinc-400 border-white/10 hover:text-white'
                  }`}
                >
                  {mins === 0 ? t('courseModal.timerOff') : `${mins}m`}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Optional Student Roster */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Users size={13} className="text-violet-400" />
                <span>{t('courseModal.rosterLabel')}</span>
              </span>
              {parseRoster(rosterText).length > 0 && (
                <span className="text-[11px] text-[#d8f22a] font-bold">
                  {parseRoster(rosterText).length}
                </span>
              )}
            </label>
            <textarea
              rows={3}
              value={rosterText}
              onChange={(e) => setRosterText(e.target.value)}
              placeholder={t('courseModal.rosterPlaceholder')}
              className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#d8f22a] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono resize-y"
            />
            <p className="text-[10px] text-zinc-500 font-mono">
              {lang === 'en'
                ? 'Students can pick their name as a tag or add themselves if not listed.'
                : 'Les élèves pourront sélectionner leur nom sous forme d\'étiquette (ou s\'ajouter s\'ils n\'y figurent pas).'}
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !title.trim() || !code.trim()}
            className="w-full mt-6 py-3.5 px-4 rounded-xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-extrabold text-sm font-mono transition shadow-lg shadow-[#d8f22a]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>{isSubmitting ? t('courseModal.submitting') : t('courseModal.submit')}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
