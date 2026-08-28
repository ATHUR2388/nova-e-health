import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';

export interface DoctorSession {
  userId: number;
  username: string;
  fullName: string;
  role: string;
  createdAt: number;
  lastActive: number;
}

export interface PatientSession {
  patientId: number;
  patientNumber: string;
  fullName: string;
  phone: string;
  createdAt: number;
  lastActive: number;
}

// In-memory active session store (or persisted in DB if needed)
const activeSessions = new Map<string, DoctorSession>();
const activePatientSessions = new Map<string, PatientSession>();

// Session timeout: 30 minutes of inactivity
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

export function createSession(userId: number, username: string, fullName: string, role: string = 'doctor'): string {
  const token = crypto.randomBytes(32).toString('hex');
  const session: DoctorSession = {
    userId,
    username,
    fullName,
    role,
    createdAt: Date.now(),
    lastActive: Date.now(),
  };
  activeSessions.set(token, session);
  return token;
}

export function createPatientSession(patientId: number, patientNumber: string, fullName: string, phone: string): string {
  const token = 'pat_' + crypto.randomBytes(32).toString('hex');
  const session: PatientSession = {
    patientId,
    patientNumber,
    fullName,
    phone,
    createdAt: Date.now(),
    lastActive: Date.now(),
  };
  activePatientSessions.set(token, session);
  return token;
}

export function getSession(token: string): DoctorSession | null {
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;

  // Check session inactivity timeout
  if (Date.now() - session.lastActive > SESSION_TIMEOUT_MS) {
    activeSessions.delete(token);
    return null;
  }

  // Update last active time
  session.lastActive = Date.now();
  return session;
}

export function getPatientSession(token: string): PatientSession | null {
  if (!token) return null;
  const session = activePatientSessions.get(token);
  if (!session) return null;

  if (Date.now() - session.lastActive > SESSION_TIMEOUT_MS) {
    activePatientSessions.delete(token);
    return null;
  }

  session.lastActive = Date.now();
  return session;
}

export function destroySession(token: string) {
  if (token) {
    activeSessions.delete(token);
    activePatientSessions.delete(token);
  }
}

// Express auth middleware
export interface AuthRequest extends Request {
  sessionDoctor?: DoctorSession;
  sessionPatient?: PatientSession;
}

export function requireDoctorAuth(req: AuthRequest, res: Response, next: NextFunction) {
  let token = '';

  // Extract from Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.doctor_token) {
    token = req.cookies.doctor_token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized. Doctor login required.' });
  }

  const session = getSession(token);
  if (!session) {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }

  req.sessionDoctor = session;
  next();
}

export function requirePatientAuth(req: AuthRequest, res: Response, next: NextFunction) {
  let token = '';

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.patient_token) {
    token = req.cookies.patient_token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized. Patient login required.' });
  }

  const session = getPatientSession(token);
  if (!session) {
    return res.status(401).json({ error: 'Patient session expired or invalid. Please log in again.' });
  }

  req.sessionPatient = session;
  next();
}
