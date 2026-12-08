import { getApps, initializeApp } from 'firebase-admin/app';
import { cert, getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

type FirebaseServiceAccountEnv = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
  projectId?: string;
  clientEmail?: string;
  privateKey?: string;
};

function readServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return undefined;

  let parsed: FirebaseServiceAccountEnv;
  try {
    parsed = JSON.parse(raw) as FirebaseServiceAccountEnv;
  } catch {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT must contain the complete Firebase service-account JSON.'
    );
  }

  const projectId = parsed.project_id || parsed.projectId;
  const clientEmail = parsed.client_email || parsed.clientEmail;
  const privateKey = (parsed.private_key || parsed.privateKey || '').replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email, or private_key.'
    );
  }

  if (projectId !== firebaseConfig.projectId) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT belongs to a different Firebase project than the client app.'
    );
  }

  return { projectId, clientEmail, privateKey };
}

const serviceAccount = readServiceAccount();

if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
    ...(serviceAccount ? { credential: cert(serviceAccount) } : {}),
  });
}

export const adminAuth = getAuth();
