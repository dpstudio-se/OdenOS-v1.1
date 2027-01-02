import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}


function makeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`.slice(0, 120);
}

function clampStr(val: string, maxLen: number, fallback = '-'): string {
  const trimmed = val.trim();
  if (!trimmed) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await syncUserProfile(result.user);
  return result.user;
}

export async function logOutUser(): Promise<void> {
  await signOut(auth);
}

export async function syncUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const displayName = clampStr(user.displayName || user.email || 'OdinOS User', 120, 'OdinOS User');
    const photoUrl = (user.photoURL || '').slice(0, 512);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName,
        photoUrl,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        photoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface PersistedChatRecord {
  id: string;
  ownerId: string;
  tabContext:
    | 'simulering'
    | 'karna36912'
    | 'odinos'
    | 'fysik'
    | 'kamrar'
    | 'uppgifter'
    | '3d'
    | 'odensvav'
    | 'mobilnod';
  mode: 'chat' | 'agent' | 'cli';
  role: 'user' | 'model';
  model: string;
  text: string;
  createdAtMs: number;
}

export async function saveChatMessageToDb(input: {
  tabContext: PersistedChatRecord['tabContext'];
  mode: PersistedChatRecord['mode'];
  role: PersistedChatRecord['role'];
  model: string;
  text: string;
}): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const docId = makeDocId('msg');
  const path = `chatMessages/${docId}`;
  try {
    await setDoc(doc(db, 'chatMessages', docId), {
      ownerId: uid,
      tabContext: input.tabContext,
      mode: input.mode,
      role: input.role,
      model: clampStr(input.model, 64, 'gemini-helium'),
      text: clampStr(input.text, 12000),
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadChatMessagesFromDb(): Promise<PersistedChatRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'chatMessages';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          tabContext: data.tabContext ?? 'odinos',
          mode: data.mode ?? 'chat',
          role: data.role ?? 'user',
          model: String(data.model ?? 'gemini-helium'),
          text: String(data.text ?? ''),
          createdAtMs: ts,
        } as PersistedChatRecord;
      })
      .reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PersistedKnowledgeItem {
  id: string;
  title: string;
  content: string;
  modality: 'text' | 'image' | 'audio';
  createdAtMs: number;
}

export async function saveKnowledgeItemToDb(input: {
  title: string;
  content: string;
  modality: 'text' | 'image' | 'audio';
}): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const docId = makeDocId('know');
  const path = `knowledgeItems/${docId}`;
  try {
    await setDoc(doc(db, 'knowledgeItems', docId), {
      ownerId: uid,
      title: clampStr(input.title, 160, 'Kunskapspost'),
      content: clampStr(input.content, 8000),
      modality: input.modality,
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadKnowledgeItemsFromDb(): Promise<PersistedKnowledgeItem[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'knowledgeItems';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        content: String(data.content ?? ''),
        modality: (data.modality ?? 'text') as 'text' | 'image' | 'audio',
        createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteKnowledgeItemFromDb(id: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `knowledgeItems/${id}`;
  try {
    await deleteDoc(doc(db, 'knowledgeItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface PersistedDocumentAnalysis {
  id: string;
  filename: string;
  mimeType: string;
  prompt: string;
  summary: string;
  createdAtMs: number;
}

export async function saveDocumentAnalysisToDb(input: {
  filename: string;
  mimeType: string;
  prompt: string;
  summary: string;
}): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const docId = makeDocId('doc');
  const path = `documentAnalyses/${docId}`;
  try {
    await setDoc(doc(db, 'documentAnalyses', docId), {
      ownerId: uid,
      filename: clampStr(input.filename, 200, 'dokument'),
      mimeType: clampStr(input.mimeType, 128, 'application/pdf'),
      prompt: clampStr(input.prompt, 2000),
      summary: clampStr(input.summary, 20000),
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadDocumentAnalysesFromDb(): Promise<PersistedDocumentAnalysis[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'documentAnalyses';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        filename: String(data.filename ?? ''),
        mimeType: String(data.mimeType ?? ''),
        prompt: String(data.prompt ?? ''),
        summary: String(data.summary ?? ''),
        createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PersistedResearchJob {
  id: string;
  topic: string;
  status: 'planning' | 'running' | 'completed';
  plan: string;
  report: string;
  createdAtMs: number;
}

export async function saveResearchJobToDb(input: {
  topic: string;
  status: 'planning' | 'running' | 'completed';
  plan: string;
  report: string;
}): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const docId = makeDocId('res');
  const path = `researchJobs/${docId}`;
  try {
    await setDoc(doc(db, 'researchJobs', docId), {
      ownerId: uid,
      topic: clampStr(input.topic, 400),
      status: input.status,
      plan: input.plan.slice(0, 10000),
      report: input.report.slice(0, 40000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadResearchJobsFromDb(): Promise<PersistedResearchJob[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'researchJobs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        topic: String(data.topic ?? ''),
        status: (data.status ?? 'completed') as 'planning' | 'running' | 'completed',
        plan: String(data.plan ?? ''),
        report: String(data.report ?? ''),
        createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PersistedDecisionRun {
  id: string;
  mode: 'noul' | 'choice' | 'score';
  prompt: string;
  verdict: string;
  confidence: number;
  createdAtMs: number;
}

export async function saveDecisionRunToDb(input: {
  mode: 'noul' | 'choice' | 'score';
  prompt: string;
  verdict: string;
  confidence: number;
}): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const docId = makeDocId('dec');
  const path = `decisionRuns/${docId}`;
  try {
    await setDoc(doc(db, 'decisionRuns', docId), {
      ownerId: uid,
      mode: input.mode,
      prompt: clampStr(input.prompt, 2000),
      verdict: clampStr(input.verdict, 500),
      confidence: Math.max(0, Math.min(1, Number.isFinite(input.confidence) ? input.confidence : 0)),
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadDecisionRunsFromDb(): Promise<PersistedDecisionRun[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'decisionRuns';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        mode: (data.mode ?? 'noul') as 'noul' | 'choice' | 'score',
        prompt: String(data.prompt ?? ''),
        verdict: String(data.verdict ?? ''),
        confidence: typeof data.confidence === 'number' ? data.confidence : 0,
        createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PersistedSvgProject {
  id: string;
  title: string;
  prompt: string;
  svgCode: string;
  createdAtMs: number;
}

export async function saveSvgProjectToDb(input: {
  id?: string;
  title: string;
  prompt: string;
  svgCode: string;
}): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  if (input.id) {
    const path = `svgProjects/${input.id}`;
    try {
      await updateDoc(doc(db, 'svgProjects', input.id), {
        title: clampStr(input.title, 160, 'SVG-projekt'),
        svgCode: clampStr(input.svgCode, 120000, '<svg></svg>'),
        updatedAt: serverTimestamp(),
      });
      return input.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
  const docId = makeDocId('svg');
  const path = `svgProjects/${docId}`;
  try {
    await setDoc(doc(db, 'svgProjects', docId), {
      ownerId: uid,
      title: clampStr(input.title, 160, 'SVG-projekt'),
      prompt: clampStr(input.prompt, 2000),
      svgCode: clampStr(input.svgCode, 120000, '<svg></svg>'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadSvgProjectsFromDb(): Promise<PersistedSvgProject[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'svgProjects';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? 'SVG'),
        prompt: String(data.prompt ?? ''),
        svgCode: String(data.svgCode ?? ''),
        createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
