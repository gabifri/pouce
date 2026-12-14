import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut,
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDocFromServer,
  collection,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  Timestamp,
  getDoc
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Ticket, Course, TeacherProfile, StudentCall, StudentCallStatus } from '../types';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId); /* CRITICAL: The app will break without this line */
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection test as required by skill
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

// TEACHER PROFILES
export async function saveTeacherProfile(profile: TeacherProfile): Promise<void> {
  const docRef = doc(db, 'teachers', profile.id);
  try {
    await setDoc(docRef, {
      ...profile,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `teachers/${profile.id}`);
  }
}

export async function getTeacherProfile(teacherId: string): Promise<TeacherProfile | null> {
  const docRef = doc(db, 'teachers', teacherId);
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as TeacherProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `teachers/${teacherId}`);
    return null;
  }
}

// COURSES
export function subscribeToCourses(onUpdate: (courses: Course[]) => void, onError?: (err: Error) => void) {
  const col = collection(db, 'courses');
  return onSnapshot(
    col,
    (snapshot) => {
      const courses: Course[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        courses.push({
          id: d.id,
          teacherId: data.teacherId || '',
          teacherName: data.teacherName || 'Enseignant',
          title: data.title || 'Sans titre',
          code: data.code || d.id,
          room: data.room || '',
          passcode: data.passcode || 'tp2026',
          active: data.active !== false,
          subjectDomain: data.subjectDomain || 'general',
          tools: Array.isArray(data.tools) ? data.tools : [],
          helpLocationMode: data.helpLocationMode === 'student_moves' ? 'student_moves' : 'teacher_moves',
          categories: data.categories || undefined,
          maxTimePerStudentMinutes: typeof data.maxTimePerStudentMinutes === 'number' ? data.maxTimePerStudentMinutes : 5,
          studentRoster: Array.isArray(data.studentRoster) ? data.studentRoster : [],
          checkedStudents: Array.isArray(data.checkedStudents) ? data.checkedStudents : [],
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt,
        });
      });
      // Sort newest first
      courses.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(courses);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'courses');
      if (onError) onError(error);
    }
  );
}

export async function createCourse(data: Omit<Course, 'id' | 'createdAt'>): Promise<string> {
  const cleanCode = data.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const courseId = `course_${cleanCode || Date.now()}`;
  const docRef = doc(db, 'courses', courseId);
  const now = new Date().toISOString();

  const payload: Record<string, any> = {
    teacherId: data.teacherId,
    teacherName: data.teacherName,
    title: data.title,
    code: cleanCode,
    passcode: data.passcode || 'tp2026',
    active: data.active,
    subjectDomain: data.subjectDomain || 'general',
    tools: Array.isArray(data.tools) ? data.tools.slice(0, 50) : [],
    helpLocationMode: data.helpLocationMode === 'student_moves' ? 'student_moves' : 'teacher_moves',
    maxTimePerStudentMinutes: typeof data.maxTimePerStudentMinutes === 'number' ? data.maxTimePerStudentMinutes : 5,
    studentRoster: Array.isArray(data.studentRoster) ? data.studentRoster.slice(0, 200) : [],
    checkedStudents: Array.isArray(data.checkedStudents) ? data.checkedStudents.slice(0, 200) : [],
    createdAt: now,
    updatedAt: now,
  };

  if (data.room) payload.room = data.room;
  if (data.categories) payload.categories = data.categories;

  try {
    await setDoc(docRef, payload);
    return courseId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}`);
    throw error;
  }
}

export async function updateCourse(courseId: string, partial: Partial<Course>): Promise<void> {
  const docRef = doc(db, 'courses', courseId);
  try {
    await updateDoc(docRef, {
      ...partial,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `courses/${courseId}`);
    throw error;
  }
}

export async function deleteCourse(courseId: string): Promise<void> {
  const docRef = doc(db, 'courses', courseId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courses/${courseId}`);
    throw error;
  }
}

// TICKETS (Multi-course aware)
export function subscribeToTickets(onUpdate: (tickets: Ticket[]) => void, onError?: (err: Error) => void) {
  const ticketsCol = collection(db, 'tickets');
  const q = query(ticketsCol);

  return onSnapshot(
    q,
    (snapshot) => {
      const tickets: Ticket[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        let createdAt = new Date().toISOString();
        if (data.createdAt instanceof Timestamp) {
          createdAt = data.createdAt.toDate().toISOString();
        } else if (typeof data.createdAt === 'string') {
          createdAt = data.createdAt;
        }

        let startedAt = undefined;
        if (data.startedAt instanceof Timestamp) {
          startedAt = data.startedAt.toDate().toISOString();
        } else if (typeof data.startedAt === 'string') {
          startedAt = data.startedAt;
        }

        let updatedAt = undefined;
        if (data.updatedAt instanceof Timestamp) {
          updatedAt = data.updatedAt.toDate().toISOString();
        } else if (typeof data.updatedAt === 'string') {
          updatedAt = data.updatedAt;
        }

        let resolvedAt = undefined;
        if (data.resolvedAt instanceof Timestamp) {
          resolvedAt = data.resolvedAt.toDate().toISOString();
        } else if (typeof data.resolvedAt === 'string') {
          resolvedAt = data.resolvedAt;
        }

        tickets.push({
          id: docSnap.id,
          courseId: data.courseId || 'general',
          studentName: data.studentName || 'Anonyme',
          tableNumber: data.tableNumber || '',
          category: data.category || 'Autre',
          description: data.description || '',
          screenshotUrl: data.screenshotUrl || undefined,
          status: data.status || 'waiting',
          urgency: data.urgency || 'normal',
          createdAt,
          startedAt,
          updatedAt,
          resolvedAt,
          resolvedBy: data.resolvedBy,
          studentUid: data.studentUid,
        });
      });

      // Sort by createdAt ascending (FIFO: first in, first out)
      tickets.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      onUpdate(tickets);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tickets');
      if (onError) onError(error);
    }
  );
}

export async function createTicket(ticketData: Omit<Ticket, 'id' | 'createdAt' | 'status'> & { id?: string }): Promise<string> {
  const ticketId = ticketData.id || `ticket_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const docRef = doc(db, 'tickets', ticketId);
  const nowIso = new Date().toISOString();

  const payload: Record<string, any> = {
    courseId: ticketData.courseId || 'general',
    studentName: ticketData.studentName.trim().slice(0, 60),
    category: ticketData.category.slice(0, 50),
    description: ticketData.description.trim().slice(0, 1000),
    status: 'waiting',
    urgency: ticketData.urgency || 'normal',
    createdAt: nowIso,
  };

  if (ticketData.tableNumber?.trim()) {
    payload.tableNumber = ticketData.tableNumber.trim().slice(0, 30);
  }
  if (ticketData.screenshotUrl) {
    payload.screenshotUrl = ticketData.screenshotUrl;
  }
  if (ticketData.studentUid) {
    payload.studentUid = ticketData.studentUid;
  }

  try {
    await setDoc(docRef, payload);
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tickets/${ticketId}`);
    throw error;
  }
}

export async function updateTicketStatus(
  ticketId: string, 
  status: Ticket['status'], 
  resolvedBy?: string
): Promise<void> {
  const docRef = doc(db, 'tickets', ticketId);
  const nowIso = new Date().toISOString();
  const updateData: Record<string, any> = {
    status,
    updatedAt: nowIso,
  };

  if (status === 'in_progress') {
    updateData.startedAt = nowIso;
  }

  if (status === 'resolved') {
    updateData.resolvedAt = nowIso;
    if (resolvedBy) {
      updateData.resolvedBy = resolvedBy.slice(0, 60);
    }
  }

  try {
    await updateDoc(docRef, updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tickets/${ticketId}`);
    throw error;
  }
}

export async function updateTicketStudentName(ticketId: string, newStudentName: string): Promise<void> {
  const docRef = doc(db, 'tickets', ticketId);
  try {
    await updateDoc(docRef, {
      studentName: newStudentName.trim().slice(0, 60),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tickets/${ticketId}`);
    throw error;
  }
}

export async function deleteTicket(ticketId: string): Promise<void> {
  const docRef = doc(db, 'tickets', ticketId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tickets/${ticketId}`);
    throw error;
  }
}

// STUDENT CALLS (Teacher calling students to check work)
export function subscribeToStudentCalls(onUpdate: (calls: StudentCall[]) => void, onError?: (err: Error) => void) {
  const callsCol = collection(db, 'calls');
  return onSnapshot(
    callsCol,
    (snapshot) => {
      const calls: StudentCall[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        calls.push({
          id: docSnap.id,
          courseId: data.courseId || 'general',
          studentName: data.studentName || '',
          message: data.message || '',
          location: data.location || undefined,
          status: data.status || 'pending',
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt,
        });
      });
      calls.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(calls);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'calls');
      if (onError) onError(error);
    }
  );
}

export async function createStudentCall(data: {
  courseId: string;
  studentName: string;
  message: string;
  location?: string;
}): Promise<string> {
  const callId = `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const docRef = doc(db, 'calls', callId);
  const nowIso = new Date().toISOString();

  const payload: Record<string, any> = {
    courseId: data.courseId.slice(0, 128),
    studentName: data.studentName.trim().slice(0, 60),
    message: data.message.trim().slice(0, 300),
    status: 'pending',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (data.location?.trim()) {
    payload.location = data.location.trim().slice(0, 60);
  }

  try {
    await setDoc(docRef, payload);
    return callId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `calls/${callId}`);
    throw error;
  }
}

export async function updateStudentCallStatus(callId: string, status: StudentCallStatus): Promise<void> {
  const docRef = doc(db, 'calls', callId);
  try {
    await updateDoc(docRef, {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `calls/${callId}`);
    throw error;
  }
}

export async function deleteStudentCall(callId: string): Promise<void> {
  const docRef = doc(db, 'calls', callId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `calls/${callId}`);
    throw error;
  }
}

// Authentication helpers
export async function loginWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.error('Google login error:', error);
    const code = error?.code;
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

    if (code === 'auth/unauthorized-domain') {
      const msg = `Le domaine « ${hostname} » n'est pas encore autorisé dans Firebase.\n\nPour corriger cela :\n1. Allez sur https://console.firebase.google.com\n2. Ouvrez votre projet > Authentication > Paramètres (Settings) > Domaines autorisés\n3. Cliquez sur "Ajouter un domaine" et collez : ${hostname}`;
      alert(msg);
      throw new Error(msg);
    } else if (code === 'auth/operation-not-allowed') {
      const msg = `La connexion Google n'est pas encore activée dans votre console Firebase.\n\nPour corriger cela :\n1. Allez sur https://console.firebase.google.com\n2. Ouvrez votre projet > Authentication > Sign-in method\n3. Cliquez sur "Google", activez le switch et enregistrez.`;
      alert(msg);
      throw new Error(msg);
    } else if (code === 'auth/popup-blocked') {
      const msg = `La fenêtre de connexion Google a été bloquée par votre navigateur.\n\nVeuillez autoriser les fenêtres pop-up pour ce site ou ouvrir l'application dans un nouvel onglet.`;
      alert(msg);
      throw new Error(msg);
    } else if (code === 'auth/popup-closed-by-user') {
      throw new Error('La fenêtre de connexion a été fermée.');
    }
    throw error;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}
