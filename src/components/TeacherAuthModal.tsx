import React, { useState } from 'react';
import { X, LogIn, ArrowRight, ThumbsUp } from 'lucide-react';
import { loginWithGoogle, saveTeacherProfile } from '../lib/firebase';
import { TeacherProfile } from '../types';
import { useTranslation } from '../lib/i18n';

interface TeacherAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (profile: TeacherProfile) => void;
  defaultMode?: 'login' | 'signup';
}

export const TeacherAuthModal: React.FC<TeacherAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultMode = 'signup',
}) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [school, setSchool] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (mode === 'signup') {
        const teacherId = `teacher_${Date.now()}`;
        const profile: TeacherProfile = {
          id: teacherId,
          firstName: firstName.trim() || 'Teacher',
          lastName: lastName.trim() || '',
          email: email.trim(),
          school: school.trim() || 'School / University',
          createdAt: new Date().toISOString(),
        };

        localStorage.setItem('tpissue_active_teacher', JSON.stringify(profile));
        await saveTeacherProfile(profile);
        onSuccess(profile);
        onClose();
      } else {
        // Quick login: find or create profile
        const existingRaw = localStorage.getItem('tpissue_active_teacher');
        let profile: TeacherProfile;
        if (existingRaw) {
          profile = JSON.parse(existingRaw);
        } else {
          profile = {
            id: `teacher_${Date.now()}`,
            firstName: email.split('@')[0] || 'Teacher',
            lastName: '',
            email: email.trim(),
            school: 'School / University',
            createdAt: new Date().toISOString(),
          };
          localStorage.setItem('tpissue_active_teacher', JSON.stringify(profile));
          await saveTeacherProfile(profile);
        }
        onSuccess(profile);
        onClose();
      }
    } catch (err) {
      console.error(err);
      alert("Authentication error.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      const user = await loginWithGoogle();
      const displayNameParts = (user.displayName || 'Teacher').split(' ');
      const fName = displayNameParts[0] || 'Teacher';
      const lName = displayNameParts.slice(1).join(' ') || '';

      const profile: TeacherProfile = {
        id: user.uid,
        firstName: fName,
        lastName: lName,
        email: user.email || '',
        school: 'Academic Institution',
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem('tpissue_active_teacher', JSON.stringify(profile));
      await saveTeacherProfile(profile);
      onSuccess(profile);
      onClose();
    } catch (err) {
      console.error('Google auth error', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in">
      <div className="w-full max-w-md bg-[#12151a] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition"
        >
          <X size={18} />
        </button>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#d8f22a] text-black font-black text-xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#d8f22a]/20">
            <ThumbsUp size={22} className="fill-black stroke-black" />
          </div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
            {mode === 'signup' ? t('authModal.signupTitle') : t('authModal.loginTitle')}
          </h2>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            {mode === 'signup'
              ? t('authModal.signupSubtitle')
              : t('authModal.loginSubtitle')}
          </p>
        </div>

        {/* Switch tab */}
        <div className="flex p-1 bg-[#090a10] border border-violet-500/20 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-2 text-xs font-mono font-bold rounded-lg transition ${
              mode === 'signup' ? 'bg-[#d8f22a] text-black shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {t('authModal.tabSignup')}
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 text-xs font-mono font-bold rounded-lg transition ${
              mode === 'login' ? 'bg-[#d8f22a] text-black shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {t('authModal.tabLogin')}
          </button>
        </div>

        {/* Google auth CTA */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl text-xs font-mono text-white transition flex items-center justify-center gap-2 mb-4 font-bold cursor-pointer"
        >
          <LogIn size={15} className="text-[#e2f952]" />
          <span>{t('authModal.google')}</span>
        </button>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/10" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-[#12151a] px-3 text-zinc-500 font-mono text-[10px]">{t('authModal.orForm')}</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">{t('authModal.firstName')}</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Jean-Baptiste"
                    className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">{t('authModal.lastName')}</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Dacquet"
                    className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">{t('authModal.school')}</label>
                <input
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder={t('authModal.schoolPlaceholder')}
                  className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">{t('authModal.email')}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="instructor@university.edu"
              className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">{t('authModal.password')}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#0a0c0f] border border-white/15 focus:border-[#e2f952] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-4 py-3 px-4 rounded-xl bg-[#e2f952] hover:bg-[#d4ed3f] text-black font-extrabold text-xs font-mono transition shadow-lg shadow-[#e2f952]/10 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>{mode === 'signup' ? t('authModal.submitSignup') : t('authModal.submitLogin')}</span>
            <ArrowRight size={14} />
          </button>
        </form>
      </div>
    </div>
  );
};
