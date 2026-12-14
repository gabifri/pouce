import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  Check, 
  Presentation, 
  Image as ImageIcon, 
  BarChart3, 
  ThumbsUp,
  Clock,
  Zap,
  Users
} from 'lucide-react';
import { useTranslation, LanguageSwitcher } from '../lib/i18n';

interface LandingPageProps {
  onOpenTeacherSignup: () => void;
  onOpenTeacherLogin: () => void;
  onJoinStudentCourse: (courseCode: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenTeacherSignup,
  onOpenTeacherLogin,
  onJoinStudentCourse,
}) => {
  const { t, lang } = useTranslation();
  const [studentCodeInput, setStudentCodeInput] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentCodeInput.trim()) {
      onJoinStudentCourse(studentCodeInput.trim().toUpperCase());
    }
  };

  return (
    <div className="min-h-screen bg-[#090a10] text-[#f3f4f6] flex flex-col bg-grid-pattern selection:bg-[#d8f22a] selection:text-black">
      {/* Global Navbar */}
      <header className="sticky top-0 z-40 bg-[#090a10]/85 backdrop-blur-xl border-b border-violet-500/15 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#d8f22a] to-[#bce11a] text-black font-black flex items-center justify-center shadow-lg shadow-[#d8f22a]/25 transform transition hover:scale-105">
              <ThumbsUp size={20} className="fill-black stroke-black stroke-[2.5]" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-xl tracking-tight text-white">
                {t('nav.brand')}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#d8f22a]/10 border border-[#d8f22a]/30 text-[#d8f22a] hidden sm:inline">
                {t('nav.tag')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Switcher */}
            <LanguageSwitcher />

            <button
              onClick={onOpenTeacherLogin}
              className="px-3.5 py-2 text-xs font-mono font-medium text-zinc-300 hover:text-white rounded-xl hover:bg-white/5 transition"
            >
              {t('nav.login')}
            </button>
            <button
              onClick={onOpenTeacherSignup}
              className="px-4 py-2 bg-[#d8f22a] hover:bg-[#c6df22] text-black font-extrabold text-xs font-mono rounded-xl transition shadow-lg shadow-[#d8f22a]/20 flex items-center gap-1.5 cursor-pointer transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>{t('nav.signup')}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 pt-16 sm:pt-24 pb-20 text-center relative">
          {/* Subtle glow orb */}
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />

          {/* Eyebrow */}
          <div className="relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-950/40 border border-violet-500/30 text-xs font-mono text-[#d8f22a] mb-8 shadow-sm">
            <ThumbsUp size={13} className="text-[#d8f22a] fill-[#d8f22a]" />
            <span className="font-semibold tracking-wide uppercase">{t('landing.heroTag')}</span>
          </div>

          {/* Headline with Unbounded Display Font */}
          <h1 className="relative font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.15]">
            {t('landing.heroTitle')}
          </h1>

          {/* Subtitle */}
          <p className="relative text-base sm:text-xl text-zinc-300 mt-6 max-w-2xl mx-auto leading-relaxed font-sans">
            {t('landing.heroSubtitle')}
          </p>

          {/* CTAs */}
          <div className="relative mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onOpenTeacherSignup}
              className="w-full sm:w-auto py-4 px-8 rounded-2xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-black text-sm sm:text-base font-mono transition shadow-xl shadow-[#d8f22a]/25 flex items-center justify-center gap-2.5 cursor-pointer transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <ThumbsUp size={18} className="fill-black stroke-black" />
              <span>{t('landing.ctaTeacher')}</span>
              <ArrowRight size={18} />
            </button>

            {/* Quick student join box */}
            <form onSubmit={handleJoinSubmit} className="w-full sm:w-auto flex items-center gap-2 bg-[#12101e]/80 border border-violet-500/25 rounded-2xl p-1.5 pl-4 backdrop-blur-md">
              <input
                type="text"
                value={studentCodeInput}
                onChange={(e) => setStudentCodeInput(e.target.value.toUpperCase())}
                placeholder={t('landing.joinPlaceholder')}
                className="bg-transparent text-xs font-mono text-white placeholder-zinc-500 focus:outline-none w-52 uppercase font-bold"
              />
              <button
                type="submit"
                className="py-2.5 px-4 rounded-xl bg-violet-600/30 hover:bg-violet-600/50 text-[#d8f22a] border border-violet-500/30 font-mono text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>{t('landing.joinBtn')}</span>
                <ArrowRight size={13} />
              </button>
            </form>
          </div>

          {/* Quick stats / Highlights bar */}
          <div className="mt-14 pt-8 border-t border-white/5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center max-w-3xl mx-auto">
            <div className="p-3">
              <div className="text-2xl font-display font-extrabold text-[#d8f22a]">100%</div>
              <div className="text-xs font-mono text-zinc-400 mt-0.5">Ordre strict (FIFO)</div>
            </div>
            <div className="p-3">
              <div className="text-2xl font-display font-extrabold text-violet-400">Ctrl+V</div>
              <div className="text-xs font-mono text-zinc-400 mt-0.5">Screenshots directs</div>
            </div>
            <div className="p-3">
              <div className="text-2xl font-display font-extrabold text-[#d8f22a]">0 €</div>
              <div className="text-xs font-mono text-zinc-400 mt-0.5">Gratuit pour les profs</div>
            </div>
            <div className="p-3">
              <div className="text-2xl font-display font-extrabold text-violet-400">Scan QR</div>
              <div className="text-xs font-mono text-zinc-400 mt-0.5">Sans appli à installer</div>
            </div>
          </div>
        </section>

        {/* Comparison: Before vs After */}
        <section className="max-w-6xl mx-auto px-4 py-14">
          <div className="text-center mb-12">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {t('landing.whyTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 font-mono">
              {t('landing.whySubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* The Old Way */}
            <div className="pouce-card rounded-3xl p-6 sm:p-8 border border-red-500/20 bg-[#140c11]/80">
              <div className="flex items-center gap-2 text-red-400 font-mono text-xs font-bold uppercase tracking-wider mb-5">
                <span className="w-2 h-2 rounded-full bg-red-400" />
                <span>{t('landing.oldWayTitle')}</span>
              </div>
              <ul className="space-y-4 text-xs sm:text-sm text-zinc-300 font-sans">
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold text-base leading-none">✕</span>
                  <span>{t('landing.old1')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold text-base leading-none">✕</span>
                  <span>{t('landing.old2')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold text-base leading-none">✕</span>
                  <span>{t('landing.old3')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold text-base leading-none">✕</span>
                  <span>{t('landing.old4')}</span>
                </li>
              </ul>
            </div>

            {/* The Pouce Way */}
            <div className="pouce-card rounded-3xl p-6 sm:p-8 border-2 border-[#d8f22a] bg-[#12131b]/90 shadow-xl shadow-[#d8f22a]/5">
              <div className="flex items-center gap-2 text-[#d8f22a] font-mono text-xs font-bold uppercase tracking-wider mb-5">
                <ThumbsUp size={15} className="fill-[#d8f22a]" />
                <span>{t('landing.newWayTitle')}</span>
              </div>
              <ul className="space-y-4 text-xs sm:text-sm text-zinc-200 font-sans">
                <li className="flex items-start gap-3">
                  <Check className="text-[#d8f22a] shrink-0 mt-0.5" size={17} />
                  <span>{t('landing.new1')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-[#d8f22a] shrink-0 mt-0.5" size={17} />
                  <span>{t('landing.new2')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-[#d8f22a] shrink-0 mt-0.5" size={17} />
                  <span>{t('landing.new3')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-[#d8f22a] shrink-0 mt-0.5" size={17} />
                  <span>{t('landing.new4')}</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="max-w-6xl mx-auto px-4 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="pouce-card rounded-3xl p-6 border border-violet-500/20 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#d8f22a]/10 border border-[#d8f22a]/20 text-[#d8f22a] flex items-center justify-center">
                <Presentation size={24} />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                {t('landing.feat1Title')}
              </h3>
              <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                {t('landing.feat1Desc')}
              </p>
            </div>

            <div className="pouce-card rounded-3xl p-6 border border-violet-500/20 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center">
                <ImageIcon size={24} />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                {t('landing.feat2Title')}
              </h3>
              <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                {t('landing.feat2Desc')}
              </p>
            </div>

            <div className="pouce-card rounded-3xl p-6 border border-violet-500/20 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <BarChart3 size={24} />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                {t('landing.feat3Title')}
              </h3>
              <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                {t('landing.feat3Desc')}
              </p>
            </div>
          </div>
        </section>

        {/* Call to action banner */}
        <section className="max-w-5xl mx-auto px-4 py-16 text-center">
          <div className="pouce-card rounded-3xl p-8 sm:p-14 border-2 border-[#d8f22a]/40 bg-gradient-to-b from-[#161426] to-[#0c0a15] shadow-2xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#d8f22a]/5 rounded-full blur-3xl pointer-events-none" />
            
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight max-w-2xl mx-auto">
              {t('landing.ctaBannerTitle')}
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 max-w-xl mx-auto font-sans leading-relaxed">
              {t('landing.ctaBannerDesc')}
            </p>
            <div className="pt-2">
              <button
                onClick={onOpenTeacherSignup}
                className="py-4 px-8 rounded-2xl bg-[#d8f22a] hover:bg-[#c7e023] text-black font-black text-sm sm:text-base font-mono transition shadow-xl shadow-[#d8f22a]/25 inline-flex items-center gap-2.5 cursor-pointer transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <ThumbsUp size={18} className="fill-black stroke-black" />
                <span>{t('landing.ctaBannerBtn')}</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-violet-500/15 py-8 px-4 bg-[#07070d] text-center text-xs text-zinc-500 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <div className="w-5 h-5 rounded-lg bg-[#d8f22a] flex items-center justify-center">
              <ThumbsUp size={11} className="fill-black stroke-black" />
            </div>
            <span className="text-zinc-200 font-bold font-display">Pouce</span>
            <span>• {t('landing.footerTag')}</span>
          </div>
          <div className="text-zinc-400">
            {lang === 'en' ? 'Developed by ' : 'Développé par '}
            <strong className="text-[#d8f22a]">16:9 Prod</strong> + <strong className="text-violet-400">GabiFri Aka Léo TORRAS</strong>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <span className="text-zinc-600">pouce.app</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
