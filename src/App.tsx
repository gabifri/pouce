import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  auth, 
  testConnection, 
  subscribeToTickets, 
  subscribeToCourses, 
  subscribeToStudentCalls,
  createCourse,
  logoutUser
} from './lib/firebase';
import { Ticket, Course, TeacherProfile, StudentCall } from './types';
import { LandingPage } from './components/LandingPage';
import { TeacherDashboard } from './components/TeacherDashboard';
import { TeacherPage } from './components/TeacherPage';
import { StudentPage } from './components/StudentPage';
import { TeacherAuthModal } from './components/TeacherAuthModal';
import { ScreenshotModal } from './components/ScreenshotModal';
import { soundFx } from './lib/sound';

type ViewMode = 'landing' | 'teacher_dashboard' | 'teacher_course' | 'student';

export default function App() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [calls, setCalls] = useState<StudentCall[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTeacher, setActiveTeacher] = useState<TeacherProfile | null>(() => {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('tpissue_active_teacher') : null;
    return raw ? JSON.parse(raw) : null;
  });

  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('course') || null;
  });

  // Determine initial view from URL
  const determineInitialView = (): ViewMode => {
    if (typeof window === 'undefined') return 'landing';
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();

    if (params.get('page') === 'eleve' || params.get('page') === 'student' || path.endsWith('/eleve') || hash === '#eleve') {
      return 'student';
    }
    if (params.get('page') === 'prof' || path.endsWith('/prof') || hash === '#prof') {
      return params.get('course') ? 'teacher_course' : 'teacher_dashboard';
    }
    if (params.get('course')) {
      return 'student';
    }
    return 'landing';
  };

  const [viewMode, setViewMode] = useState<ViewMode>(determineInitialView);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('signup');
  const [isProfUnlocked, setIsProfUnlocked] = useState<boolean>(() => {
    return typeof window !== 'undefined' && sessionStorage.getItem('jb_prof_authenticated') === 'true';
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('jb_sound_enabled') !== 'false' : true;
  });
  const [screenshotModal, setScreenshotModal] = useState<{ url: string; title?: string } | null>(null);
  const [hasTestedConnection, setHasTestedConnection] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Sync with browser URL history
  const updateUrl = (mode: ViewMode, courseCode?: string | null) => {
    setViewMode(mode);
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (courseCode) {
        url.searchParams.set('course', courseCode);
      } else if (!courseCode && mode === 'landing') {
        url.searchParams.delete('course');
      }

      if (mode === 'student') {
        url.searchParams.set('page', 'eleve');
      } else if (mode === 'teacher_course') {
        url.searchParams.set('page', 'prof');
      } else if (mode === 'teacher_dashboard') {
        url.searchParams.set('page', 'dashboard');
      } else {
        url.searchParams.delete('page');
      }

      window.history.pushState({ mode, courseCode }, '', url.toString());
    } catch (e) {
      console.warn('History pushState error', e);
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setSelectedCourseCode(params.get('course'));
      setViewMode(determineInitialView());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Connection test on mount
  useEffect(() => {
    if (!hasTestedConnection) {
      testConnection();
      setHasTestedConnection(true);
    }
  }, [hasTestedConnection]);

  // Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        setIsProfUnlocked(true);
        sessionStorage.setItem('jb_prof_authenticated', 'true');
        if (!activeTeacher) {
          const parts = (user.displayName || 'Enseignant').split(' ');
          const prof: TeacherProfile = {
            id: user.uid,
            firstName: parts[0] || 'Enseignant',
            lastName: parts.slice(1).join(' ') || '',
            email: user.email || '',
            school: 'Établissement académique',
            createdAt: new Date().toISOString(),
          };
          setActiveTeacher(prof);
          localStorage.setItem('tpissue_active_teacher', JSON.stringify(prof));
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Listen to courses in real-time
  useEffect(() => {
    const unsubscribe = subscribeToCourses((fetchedCourses) => {
      setCourses(fetchedCourses);

      // If database is empty, seed a starter course for instant testing
      if (fetchedCourses.length === 0) {
        createCourse({
          teacherId: 'teacher_jb_demo',
          teacherName: 'Jean-Baptiste Dacquet',
          title: 'Développement Web & React',
          code: 'REACT-TP',
          room: 'Salle 204',
          passcode: 'tp2026',
          active: true,
          maxTimePerStudentMinutes: 5,
          studentRoster: [
            'Lucas Martin',
            'Sarah Bernard',
            'Mehdi K.',
            'Emma Dubois',
            'Thomas Leroy',
            'Chloé Petit',
          ],
          checkedStudents: [],
          categories: [
            'React State & Hooks',
            'JavaScript / TS',
            'HTML & CSS',
            'Git & Terminal',
            'Erreur console',
            'Autre question'
          ],
        }).catch(() => {});
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to tickets in real-time
  useEffect(() => {
    let previousCount = -1;
    const unsubscribe = subscribeToTickets(
      (newTickets) => {
        const activeCount = newTickets.filter(tItem => tItem.status === 'waiting').length;
        if (previousCount >= 0 && activeCount > previousCount && soundEnabled) {
          soundFx.playNewTicketChime();
        }
        previousCount = activeCount;
        setTickets(newTickets);
        setIsLoading(false);
      },
      (err) => {
        console.error('Error fetching tickets:', err);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [soundEnabled]);

  // Listen to teacher student calls in real-time
  useEffect(() => {
    const unsubscribe = subscribeToStudentCalls(
      (newCalls) => {
        setCalls(newCalls);
      },
      (err) => {
        console.error('Error fetching calls:', err);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleToggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    localStorage.setItem('jb_sound_enabled', String(nextVal));
    if (nextVal) {
      soundFx.playResolvedChime();
    }
  };

  const handleOpenScreenshot = (url: string, title?: string) => {
    setScreenshotModal({ url, title });
  };

  const handleTeacherLogout = () => {
    logoutUser();
    setActiveTeacher(null);
    localStorage.removeItem('tpissue_active_teacher');
    sessionStorage.removeItem('jb_prof_authenticated');
    setIsProfUnlocked(false);
    updateUrl('landing');
  };

  // Find active course object if any
  const currentCourse = courses.find(
    c => c.code.toLowerCase() === (selectedCourseCode || '').toLowerCase() || c.id === selectedCourseCode
  ) || courses[0] || null;

  // Compute exact URL for student QR code
  const getStudentUrlForCourse = (courseCode: string) => {
    if (typeof window === 'undefined') return `https://pouce.app?course=${courseCode}&page=eleve`;
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('course', courseCode);
    url.searchParams.set('page', 'eleve');
    return url.toString();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#090a10] text-[#f3f4f6] flex flex-col items-center justify-center space-y-4 p-4 bg-grid-pattern">
        <div className="w-12 h-12 border-2 border-white/10 border-t-[#d8f22a] rounded-full animate-spin" />
        <p className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
          Chargement de Pouce...
        </p>
      </div>
    );
  }

  return (
    <>
      {/* 1. LANDING PAGE */}
      {viewMode === 'landing' && (
        <LandingPage
          onOpenTeacherSignup={() => {
            setAuthModalMode('signup');
            setIsAuthModalOpen(true);
          }}
          onOpenTeacherLogin={() => {
            setAuthModalMode('login');
            setIsAuthModalOpen(true);
          }}
          onJoinStudentCourse={(code) => {
            setSelectedCourseCode(code);
            updateUrl('student', code);
          }}
        />
      )}

      {/* 2. TEACHER DASHBOARD (Courses list & management) */}
      {viewMode === 'teacher_dashboard' && activeTeacher && (
        <TeacherDashboard
          teacher={activeTeacher}
          courses={courses}
          tickets={tickets}
          onSelectCourse={(course) => {
            setSelectedCourseCode(course.code);
            updateUrl('teacher_course', course.code);
          }}
          onLogout={handleTeacherLogout}
          onOpenLanding={() => updateUrl('landing')}
        />
      )}

      {/* 3. TEACHER COURSE CONSOLE (Specific course queue, roster/calls, projector & analytics) */}
      {viewMode === 'teacher_course' && (
        <TeacherPage
          tickets={tickets}
          calls={calls}
          currentUser={currentUser}
          course={currentCourse}
          isUnlocked={isProfUnlocked || !!currentUser}
          onUnlock={() => setIsProfUnlocked(true)}
          onLock={() => setIsProfUnlocked(false)}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenScreenshot={handleOpenScreenshot}
          onNavigateToStudent={() => {
            updateUrl('student', currentCourse?.code || selectedCourseCode);
          }}
          onBackToDashboard={() => {
            if (activeTeacher) {
              updateUrl('teacher_dashboard');
            } else {
              updateUrl('landing');
            }
          }}
          studentUrl={getStudentUrlForCourse(currentCourse?.code || 'REACT-TP')}
        />
      )}

      {/* 4. STUDENT PAGE (Frictionless help request form, live position & teacher call notification) */}
      {viewMode === 'student' && (
        <StudentPage
          tickets={tickets}
          calls={calls}
          course={currentCourse}
          courses={courses}
          onSelectCourse={(code) => {
            setSelectedCourseCode(code);
            updateUrl('student', code);
          }}
          onOpenScreenshot={handleOpenScreenshot}
          onNavigateToLanding={() => updateUrl('landing')}
        />
      )}

      {/* Screenshot Lightbox Modal */}
      <ScreenshotModal
        imageUrl={screenshotModal?.url || null}
        title={screenshotModal?.title}
        onClose={() => setScreenshotModal(null)}
      />

      {/* Teacher Signup / Login Modal */}
      <TeacherAuthModal
        isOpen={isAuthModalOpen}
        defaultMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={(profile) => {
          setActiveTeacher(profile);
          setIsProfUnlocked(true);
          updateUrl('teacher_dashboard');
        }}
      />
    </>
  );
}
