import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { queryAll, queryOne, runQuery } from './db';
import {
  requireDoctorAuth,
  createSession,
  createPatientSession,
  destroySession,
  requirePatientAuth,
  getPatientSession,
  AuthRequest
} from './auth';

export const apiRouter = express.Router();

// Helper to format appointment numbers like NEH-000001
function formatAppointmentNumber(id: number): string {
  return `NEH-${String(id).padStart(6, '0')}`;
}

// Helper to format patient numbers like PAT-000001
function formatPatientNumber(id: number): string {
  return `PAT-${String(id).padStart(6, '0')}`;
}

// ==========================================
// PUBLIC ENDPOINTS
// ==========================================

// 1. Get List of Services & Fees
apiRouter.get('/services', async (req: Request, res: Response) => {
  try {
    const services = await queryAll('SELECT * FROM services ORDER BY id ASC');
    res.json({ services });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Get Public Clinic & Payment Settings
apiRouter.get('/settings/public', async (req: Request, res: Response) => {
  try {
    const rows = await queryAll('SELECT setting_key, setting_value FROM clinic_settings');
    const settings: Record<string, string> = {};
    for (const r of rows) {
      settings[r.setting_key] = r.setting_value;
    }
    res.json({ settings });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Book Consultation / Register Patient
apiRouter.post('/appointments/book', async (req: Request, res: Response) => {
  try {
    const {
      fullName,
      age,
      gender,
      phone,
      address,
      serviceId,
      clinicName,
      preferredDate,
      preferredTime,
      mainComplaint,
      mpesaCode
    } = req.body;

    // Basic Input Validations
    if (!fullName || !age || !gender || !phone || !address || (!serviceId && !clinicName) || !preferredDate || !preferredTime || !mainComplaint) {
      return res.status(400).json({ error: 'All registration fields are required.' });
    }

    const cleanPhone = String(phone).trim();
    const cleanName = String(fullName).trim();
    const ageNum = parseInt(String(age), 10);

    if (isNaN(ageNum) || ageNum < 0 || ageNum > 130) {
      return res.status(400).json({ error: 'Please enter a valid age.' });
    }

    // Find service & Fee
    let service: any = null;
    if (serviceId) {
      service = await queryOne('SELECT * FROM services WHERE id = ?', [serviceId]);
    } else if (clinicName) {
      service = await queryOne('SELECT * FROM services WHERE name = ?', [clinicName]);
    }

    if (!service) {
      return res.status(400).json({ error: 'Selected consultation service is invalid.' });
    }

    // Patient lookup or creation by phone
    let patient = await queryOne('SELECT * FROM patients WHERE phone = ?', [cleanPhone]);
    let patientId = 0;
    let patientNumber = '';

    if (patient) {
      patientId = patient.id;
      patientNumber = patient.patient_number;
      // Update patient profile info if changed
      await runQuery(
        'UPDATE patients SET full_name = ?, age = ?, gender = ?, address = ? WHERE id = ?',
        [cleanName, ageNum, gender, address, patientId]
      );
    } else {
      // Create new patient
      const lastPat = await queryOne('SELECT MAX(id) as maxId FROM patients');
      const nextPatId = (lastPat?.maxId || 0) + 1;
      patientNumber = formatPatientNumber(nextPatId);

      const patRes = await runQuery(
        'INSERT INTO patients (patient_number, full_name, age, gender, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
        [patientNumber, cleanName, ageNum, gender, cleanPhone, address]
      );
      patientId = Number(patRes.lastInsertRowid);
    }

    // Generate appointment number
    const lastApp = await queryOne('SELECT MAX(id) as maxId FROM appointments');
    const nextAppId = (lastApp?.maxId || 0) + 1;
    const appointmentNumber = formatAppointmentNumber(nextAppId);

    const cleanMpesa = mpesaCode ? String(mpesaCode).trim().toUpperCase() : '';

    // Insert Appointment
    const appRes = await runQuery(
      `INSERT INTO appointments 
       (appointment_number, patient_id, service_id, clinic_name, fee, preferred_date, preferred_time, main_complaint, status, payment_status, mpesa_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Payment', 'PAYMENT PENDING', ?)`,
      [appointmentNumber, patientId, service.id, service.name, service.fee, preferredDate, preferredTime, mainComplaint, cleanMpesa]
    );

    const appointmentId = Number(appRes.lastInsertRowid);

    // Fetch public settings for payment display
    const settingsRows = await queryAll('SELECT setting_key, setting_value FROM clinic_settings');
    const settings: Record<string, string> = {};
    for (const r of settingsRows) {
      settings[r.setting_key] = r.setting_value;
    }

    res.json({
      success: true,
      appointment: {
        id: appointmentId,
        appointmentNumber,
        patientNumber,
        fullName: cleanName,
        phone: cleanPhone,
        clinicName: service.name,
        fee: service.fee,
        preferredDate,
        preferredTime,
        mainComplaint,
        status: 'Pending Payment',
        paymentStatus: 'PAYMENT PENDING',
        mpesaCode: cleanMpesa,
      },
      paymentSettings: settings
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Patient Status & Feedback Lookup (Secured by Appointment No + Phone)
apiRouter.post('/appointments/lookup', async (req: Request, res: Response) => {
  try {
    const { appointmentNumber, phone } = req.body;

    if (!appointmentNumber || !phone) {
      return res.status(400).json({ error: 'Both Appointment Number and Phone Number are required for verification.' });
    }

    const cleanAppNo = String(appointmentNumber).trim().toUpperCase();
    const cleanPhone = String(phone).trim();

    const sql = `
      SELECT a.*, p.full_name, p.age, p.gender, p.phone, p.address, p.patient_number
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE UPPER(a.appointment_number) = ? AND p.phone = ?
    `;

    const appt = await queryOne(sql, [cleanAppNo, cleanPhone]);

    if (!appt) {
      return res.status(404).json({
        error: 'Appointment not found. Please verify that both the Appointment Number (e.g. NEH-000001) and Phone Number are entered correctly.'
      });
    }

    // Check if there is a consultation record
    let consultation = null;
    if (appt.status === 'Completed' || appt.status === 'In Consultation') {
      consultation = await queryOne('SELECT * FROM consultations WHERE appointment_id = ?', [appt.id]);
    }

    // Fetch payment settings
    const settingsRows = await queryAll('SELECT setting_key, setting_value FROM clinic_settings');
    const settings: Record<string, string> = {};
    for (const r of settingsRows) {
      settings[r.setting_key] = r.setting_value;
    }

    res.json({
      appointment: appt,
      consultation: consultation ? {
        temperature: consultation.temperature,
        bloodPressure: consultation.blood_pressure,
        pulseRate: consultation.pulse_rate,
        respiratoryRate: consultation.respiratory_rate,
        oxygenSaturation: consultation.oxygen_saturation,
        weight: consultation.weight,
        treatmentAdvice: consultation.treatment_advice,
        followUpDate: consultation.follow_up_date,
        doctorFeedback: consultation.doctor_feedback,
        completedAt: consultation.completed_at
      } : null,
      paymentSettings: settings
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Patient Update M-Pesa Code
apiRouter.post('/appointments/mpesa-code', async (req: Request, res: Response) => {
  try {
    const { appointmentNumber, phone, mpesaCode } = req.body;

    if (!appointmentNumber || !phone || !mpesaCode) {
      return res.status(400).json({ error: 'Appointment number, phone number, and M-Pesa code are required.' });
    }

    const cleanAppNo = String(appointmentNumber).trim().toUpperCase();
    const cleanPhone = String(phone).trim();
    const cleanMpesa = String(mpesaCode).trim().toUpperCase();

    const appt = await queryOne(`
      SELECT a.id FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE UPPER(a.appointment_number) = ? AND p.phone = ?
    `, [cleanAppNo, cleanPhone]);

    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found or verification failed.' });
    }

    await runQuery('UPDATE appointments SET mpesa_code = ? WHERE id = ?', [cleanMpesa, appt.id]);

    res.json({ success: true, message: 'M-Pesa transaction code submitted successfully.' });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// PATIENT PORTAL & ACCOUNT ENDPOINTS
// ==========================================

// Patient Registration
apiRouter.post('/patient/register', async (req: Request, res: Response) => {
  try {
    const { fullName, phone, age, gender, address, password } = req.body;

    if (!fullName || !phone || !password) {
      return res.status(400).json({ error: 'Full name, phone number, and password are required.' });
    }

    if (password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters long.' });
    }

    const cleanPhone = String(phone).trim();
    const cleanName = String(fullName).trim();
    const passwordHash = await bcrypt.hash(password, 10);

    let patient = await queryOne('SELECT * FROM patients WHERE phone = ?', [cleanPhone]);

    if (patient) {
      await runQuery(
        'UPDATE patients SET full_name = ?, age = ?, gender = ?, address = ?, password_hash = ? WHERE id = ?',
        [cleanName, age || patient.age || 0, gender || patient.gender || 'Other', address || patient.address || '', passwordHash, patient.id]
      );
      patient = await queryOne('SELECT * FROM patients WHERE id = ?', [patient.id]);
    } else {
      const lastPat = await queryOne('SELECT MAX(id) as maxId FROM patients');
      const nextPatId = (lastPat?.maxId || 0) + 1;
      const patientNumber = formatPatientNumber(nextPatId);

      const patRes = await runQuery(
        'INSERT INTO patients (patient_number, full_name, age, gender, phone, address, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [patientNumber, cleanName, age || 25, gender || 'Other', cleanPhone, address || 'Nairobi', passwordHash]
      );
      patient = await queryOne('SELECT * FROM patients WHERE id = ?', [Number(patRes.lastInsertRowid)]);
    }

    const token = createPatientSession(patient.id, patient.patient_number, patient.full_name, patient.phone);

    res.cookie('patient_token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 });
    res.json({
      success: true,
      token,
      patient: {
        id: patient.id,
        patientNumber: patient.patient_number,
        fullName: patient.full_name,
        phone: patient.phone,
        age: patient.age,
        gender: patient.gender,
        address: patient.address,
      }
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Patient Login
apiRouter.post('/patient/login', async (req: Request, res: Response) => {
  try {
    const { identifier, phone, password, appointmentNumber } = req.body;
    const loginTarget = String(identifier || phone || '').trim();

    if (!loginTarget) {
      return res.status(400).json({ error: 'Phone number or Patient Number is required.' });
    }

    let patient = await queryOne(
      'SELECT * FROM patients WHERE phone = ? OR LOWER(patient_number) = LOWER(?)',
      [loginTarget, loginTarget]
    );

    if (!patient && (loginTarget.toUpperCase().startsWith('NEH-') || appointmentNumber)) {
      const apptNo = (appointmentNumber || loginTarget).trim().toUpperCase();
      const appt = await queryOne(
        `SELECT p.* FROM appointments a JOIN patients p ON a.patient_id = p.id WHERE UPPER(a.appointment_number) = ?`,
        [apptNo]
      );
      if (appt) patient = appt;
    }

    if (!patient) {
      return res.status(404).json({ error: 'No patient account found with that Phone Number or Appointment Reference.' });
    }

    if (patient.password_hash) {
      if (!password) {
        return res.status(400).json({ error: 'Password is required to access your patient account.' });
      }
      const valid = await bcrypt.compare(password, patient.password_hash);
      if (!valid) {
        return res.status(400).json({ error: 'Incorrect password. Please try again.' });
      }
    } else if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      await runQuery('UPDATE patients SET password_hash = ? WHERE id = ?', [passwordHash, patient.id]);
    }

    const token = createPatientSession(patient.id, patient.patient_number, patient.full_name, patient.phone);

    res.cookie('patient_token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 });
    res.json({
      success: true,
      token,
      patient: {
        id: patient.id,
        patientNumber: patient.patient_number,
        fullName: patient.full_name,
        phone: patient.phone,
        age: patient.age,
        gender: patient.gender,
        address: patient.address,
      }
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Patient Get Profile
apiRouter.get('/patient/me', async (req: AuthRequest, res: Response) => {
  let token = '';
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.patient_token) {
    token = req.cookies.patient_token;
  }

  const session = getPatientSession(token);
  if (!session) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  const patient = await queryOne('SELECT * FROM patients WHERE id = ?', [session.patientId]);
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  res.json({
    patient: {
      id: patient.id,
      patientNumber: patient.patient_number,
      fullName: patient.full_name,
      phone: patient.phone,
      age: patient.age,
      gender: patient.gender,
      address: patient.address,
    }
  });
});

// Patient Logout
apiRouter.post('/patient/logout', (req: Request, res: Response) => {
  res.clearCookie('patient_token');
  res.json({ success: true });
});

// Patient Portal Data
apiRouter.get('/patient/portal-data', requirePatientAuth, async (req: AuthRequest, res: Response) => {
  try {
    const patientId = req.sessionPatient!.patientId;

    const patient = await queryOne('SELECT * FROM patients WHERE id = ?', [patientId]);
    if (!patient) {
      return res.status(404).json({ error: 'Patient record not found.' });
    }

    const appointments = await queryAll(
      `SELECT id, appointment_number as appointmentNumber, clinic_name as clinicName, fee,
              preferred_date as preferredDate, preferred_time as preferredTime, main_complaint as mainComplaint,
              status, payment_status as paymentStatus, mpesa_code as mpesaCode, created_at as createdAt
       FROM appointments
       WHERE patient_id = ?
       ORDER BY id DESC`,
      [patientId]
    );

    const consultations = await queryAll(
      `SELECT c.id, c.appointment_id as appointmentId, a.appointment_number as appointmentNumber, a.clinic_name as clinicName,
              c.temperature, c.blood_pressure as bloodPressure, c.pulse_rate as pulseRate, c.respiratory_rate as respiratoryRate,
              c.oxygen_saturation as oxygenSaturation, c.weight, c.assessment_diagnosis as assessmentDiagnosis,
              c.clinical_findings as clinicalFindings, c.treatment_advice as treatmentAdvice, c.investigations,
              c.follow_up_date as followUpDate, c.doctor_feedback as doctorFeedback, c.completed_at as completedAt
       FROM consultations c
       JOIN appointments a ON c.appointment_id = a.id
       WHERE c.patient_id = ?
       ORDER BY c.id DESC`,
      [patientId]
    );

    const testRequests = await queryAll(
      `SELECT id, appointment_id as appointmentId, test_name as testName, urgency, notes, status, created_at as createdAt
       FROM test_requests
       WHERE patient_id = ?
       ORDER BY id DESC`,
      [patientId]
    );

    const settingsRows = await queryAll('SELECT setting_key, setting_value FROM clinic_settings');
    const settings: Record<string, string> = {};
    for (const r of settingsRows) {
      settings[r.setting_key] = r.setting_value;
    }

    res.json({
      patient: {
        id: patient.id,
        patientNumber: patient.patient_number,
        fullName: patient.full_name,
        phone: patient.phone,
        age: patient.age,
        gender: patient.gender,
        address: patient.address,
      },
      appointments,
      consultations,
      testRequests,
      paymentSettings: settings
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Patient Cancel Appointment
apiRouter.post('/patient/appointments/:id/cancel', requirePatientAuth, async (req: AuthRequest, res: Response) => {
  try {
    const patientId = req.sessionPatient!.patientId;
    const appointmentId = Number(req.params.id);

    const appt = await queryOne('SELECT * FROM appointments WHERE id = ? AND patient_id = ?', [appointmentId, patientId]);
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found or permission denied.' });
    }

    if (appt.status === 'Completed' || appt.status === 'In Consultation') {
      return res.status(400).json({ error: 'Cannot cancel an appointment that is already in consultation or completed.' });
    }

    await runQuery("UPDATE appointments SET status = 'CANCELLED' WHERE id = ?", [appointmentId]);

    res.json({ success: true, message: 'Appointment cancelled successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Patient Update M-Pesa Code
apiRouter.post('/patient/appointments/:id/mpesa', requirePatientAuth, async (req: AuthRequest, res: Response) => {
  try {
    const patientId = req.sessionPatient!.patientId;
    const appointmentId = Number(req.params.id);
    const { mpesaCode } = req.body;

    if (!mpesaCode) {
      return res.status(400).json({ error: 'M-Pesa transaction reference code is required.' });
    }

    const cleanMpesa = String(mpesaCode).trim().toUpperCase();

    const appt = await queryOne('SELECT * FROM appointments WHERE id = ? AND patient_id = ?', [appointmentId, patientId]);
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found or permission denied.' });
    }

    await runQuery('UPDATE appointments SET mpesa_code = ? WHERE id = ?', [cleanMpesa, appointmentId]);

    res.json({ success: true, message: 'M-Pesa code updated successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Patient Submit Test Request
apiRouter.post('/patient/test-requests', requirePatientAuth, async (req: AuthRequest, res: Response) => {
  try {
    const patientId = req.sessionPatient!.patientId;
    const { appointmentId, testName, urgency, notes } = req.body;

    if (!testName) {
      return res.status(400).json({ error: 'Test name or description is required.' });
    }

    const cleanTest = String(testName).trim();
    const cleanUrgency = String(urgency || 'routine').trim();
    const cleanNotes = String(notes || '').trim();

    await runQuery(
      `INSERT INTO test_requests (patient_id, appointment_id, test_name, urgency, notes, status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
      [patientId, appointmentId || null, cleanTest, cleanUrgency, cleanNotes]
    );

    res.json({ success: true, message: 'Medical test request submitted successfully to clinic.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Public Endpoint to Cancel Appointment by reference number + phone
apiRouter.post('/appointments/cancel-public', async (req: Request, res: Response) => {
  try {
    const { appointmentNumber, phone } = req.body;

    if (!appointmentNumber || !phone) {
      return res.status(400).json({ error: 'Appointment number and phone number are required.' });
    }

    const cleanAppNo = String(appointmentNumber).trim().toUpperCase();
    const cleanPhone = String(phone).trim();

    const appt = await queryOne(`
      SELECT a.id, a.status FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE UPPER(a.appointment_number) = ? AND p.phone = ?
    `, [cleanAppNo, cleanPhone]);

    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found or verification failed.' });
    }

    if (appt.status === 'Completed' || appt.status === 'In Consultation') {
      return res.status(400).json({ error: 'Cannot cancel an appointment that is already in consultation or completed.' });
    }

    await runQuery("UPDATE appointments SET status = 'CANCELLED' WHERE id = ?", [appt.id]);

    res.json({ success: true, message: 'Appointment has been cancelled successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Admin Login
apiRouter.post('/admin/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const admin = await queryOne('SELECT * FROM admin_users WHERE username = ?', [String(username).trim()]);

    if (!admin) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const validPassword = await bcrypt.compare(password, admin.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = createSession(admin.id, admin.username, admin.full_name, admin.role);

    // Set HTTP-only cookie
    res.cookie('doctor_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 30 * 60 * 1000 // 30 mins
    });

    res.json({
      success: true,
      token,
      doctor: {
        id: admin.id,
        username: admin.username,
        fullName: admin.full_name,
        role: admin.role
      }
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Get Current Doctor Info
apiRouter.get('/admin/me', requireDoctorAuth, (req: AuthRequest, res: Response) => {
  res.json({ doctor: req.sessionDoctor });
});

// 8. Admin Logout
apiRouter.post('/admin/logout', requireDoctorAuth, (req: AuthRequest, res: Response) => {
  let token = '';
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.doctor_token) {
    token = req.cookies.doctor_token;
  }

  destroySession(token);
  res.clearCookie('doctor_token');
  res.json({ success: true, message: 'Logged out successfully.' });
});

// ==========================================
// PROTECTED DOCTOR / ADMIN ENDPOINTS
// ==========================================

// 9. Doctor Dashboard Metrics
apiRouter.get('/admin/dashboard', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];

    // Today's appointments count
    const todayApptsRow = await queryOne(
      "SELECT count(*) as cnt FROM appointments WHERE preferred_date = ?",
      [todayStr]
    );

    // Pending payments count
    const pendingPaymentsRow = await queryOne(
      "SELECT count(*) as cnt FROM appointments WHERE payment_status = 'PAYMENT PENDING' AND status != 'Cancelled'"
    );

    // Confirmed appointments count
    const confirmedApptsRow = await queryOne(
      "SELECT count(*) as cnt FROM appointments WHERE payment_status = 'PAYMENT CONFIRMED' AND status != 'Cancelled'"
    );

    // Patients waiting count
    const patientsWaitingRow = await queryOne(
      "SELECT count(*) as cnt FROM appointments WHERE status = 'Waiting' AND preferred_date = ?",
      [todayStr]
    );

    // Completed consultations count today
    const completedTodayRow = await queryOne(
      "SELECT count(*) as cnt FROM appointments WHERE status = 'Completed' AND preferred_date = ?",
      [todayStr]
    );

    // Today's total revenue (confirmed or completed today)
    const todayRevenueRow = await queryOne(
      "SELECT SUM(fee) as total FROM appointments WHERE payment_status = 'PAYMENT CONFIRMED' AND preferred_date = ?",
      [todayStr]
    );

    // Today's appointments list
    const todayAppointments = await queryAll(`
      SELECT a.*, p.full_name, p.age, p.gender, p.phone, p.patient_number
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.preferred_date = ?
      ORDER BY a.id DESC
    `, [todayStr]);

    res.json({
      metrics: {
        todayAppointments: todayApptsRow?.cnt || 0,
        pendingPayments: pendingPaymentsRow?.cnt || 0,
        confirmedAppointments: confirmedApptsRow?.cnt || 0,
        patientsWaiting: patientsWaitingRow?.cnt || 0,
        completedConsultations: completedTodayRow?.cnt || 0,
        todayRevenue: todayRevenueRow?.total || 0,
      },
      todayAppointments
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. List Appointments with filters
apiRouter.get('/admin/appointments', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { status, date, search } = req.query;

    let sql = `
      SELECT a.*, p.full_name, p.age, p.gender, p.phone, p.address, p.patient_number
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status && status !== 'All') {
      if (status === 'Pending Payment') {
        sql += " AND a.payment_status = 'PAYMENT PENDING'";
      } else if (status === 'Confirmed') {
        sql += " AND (a.status = 'Payment Confirmed' OR a.payment_status = 'PAYMENT CONFIRMED')";
      } else {
        sql += " AND a.status = ?";
        params.push(status);
      }
    }

    if (date) {
      sql += " AND a.preferred_date = ?";
      params.push(date);
    }

    if (search) {
      const q = `%${String(search).trim()}%`;
      sql += " AND (p.full_name LIKE ? OR p.phone LIKE ? OR a.appointment_number LIKE ? OR p.patient_number LIKE ?)";
      params.push(q, q, q, q);
    }

    sql += " ORDER BY a.id DESC";

    const appointments = await queryAll(sql, params);
    res.json({ appointments });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Get Single Appointment Details
apiRouter.get('/admin/appointments/:id', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id;

    const sql = `
      SELECT a.*, p.full_name, p.age, p.gender, p.phone, p.address, p.patient_number
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.id = ?
    `;

    const appt = await queryOne(sql, [id]);
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    // Get Consultation details if present
    const consultation = await queryOne('SELECT * FROM consultations WHERE appointment_id = ?', [id]);

    // Get Previous Consultations for this patient
    const pastConsultations = await queryAll(`
      SELECT c.*, a.appointment_number, a.clinic_name, a.preferred_date
      FROM consultations c
      JOIN appointments a ON c.appointment_id = a.id
      WHERE c.patient_id = ? AND c.appointment_id != ?
      ORDER BY c.id DESC
    `, [appt.patient_id, id]);

    res.json({
      appointment: appt,
      consultation,
      pastConsultations
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 12. Update Payment Status (Confirm/Pending)
apiRouter.post('/admin/appointments/:id/payment', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id;
    const { paymentStatus, mpesaCode } = req.body;

    if (!paymentStatus || !['PAYMENT CONFIRMED', 'PAYMENT PENDING'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'Invalid payment status value.' });
    }

    const appt = await queryOne('SELECT * FROM appointments WHERE id = ?', [id]);
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    const cleanMpesa = mpesaCode ? String(mpesaCode).trim().toUpperCase() : appt.mpesa_code;

    // Update appointment payment_status & overall status if confirmed
    let newStatus = appt.status;
    if (paymentStatus === 'PAYMENT CONFIRMED' && appt.status === 'Pending Payment') {
      newStatus = 'Payment Confirmed';
    } else if (paymentStatus === 'PAYMENT PENDING' && appt.status === 'Payment Confirmed') {
      newStatus = 'Pending Payment';
    }

    await runQuery(
      'UPDATE appointments SET payment_status = ?, status = ?, mpesa_code = ? WHERE id = ?',
      [paymentStatus, newStatus, cleanMpesa, id]
    );

    // Record in payments table log
    await runQuery(
      'INSERT INTO payments (appointment_id, amount, mpesa_code, status, verified_by) VALUES (?, ?, ?, ?, ?)',
      [id, appt.fee, cleanMpesa, paymentStatus, req.sessionDoctor?.fullName || 'Doctor']
    );

    res.json({
      success: true,
      message: `Payment status updated to ${paymentStatus}`,
      appointment: { ...appt, payment_status: paymentStatus, status: newStatus, mpesa_code: cleanMpesa }
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 13. Update Appointment Status
apiRouter.post('/admin/appointments/:id/status', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id;
    const { status } = req.body;

    const validStatuses = ['Pending Payment', 'Payment Confirmed', 'Waiting', 'In Consultation', 'Completed', 'Cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid appointment status value.' });
    }

    const appt = await queryOne('SELECT * FROM appointments WHERE id = ?', [id]);
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    // Business Rule Requirement: Payment MUST be confirmed before consultation
    if (['In Consultation', 'Completed'].includes(status) && appt.payment_status !== 'PAYMENT CONFIRMED') {
      return res.status(400).json({
        error: 'Cannot start or complete consultation until the payment status is PAYMENT CONFIRMED.'
      });
    }

    await runQuery('UPDATE appointments SET status = ? WHERE id = ?', [status, id]);

    res.json({ success: true, message: `Appointment status changed to ${status}` });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 14. Save or Complete Consultation
apiRouter.post('/admin/consultations/:appointmentId', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const appointmentId = req.params.appointmentId;
    const {
      temperature,
      bloodPressure,
      pulseRate,
      respiratoryRate,
      oxygenSaturation,
      weight,
      historyNotes,
      clinicalFindings,
      assessmentDiagnosis,
      investigations,
      treatmentAdvice,
      followUpDate,
      doctorFeedback,
      complete
    } = req.body;

    const appt = await queryOne('SELECT * FROM appointments WHERE id = ?', [appointmentId]);
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    if (appt.payment_status !== 'PAYMENT CONFIRMED') {
      return res.status(400).json({ error: 'Payment must be confirmed before recording consultation.' });
    }

    // Check if consultation record exists
    const existing = await queryOne('SELECT id FROM consultations WHERE appointment_id = ?', [appointmentId]);

    const temp = parseFloat(String(temperature || 0));
    const pulse = parseInt(String(pulseRate || 0), 10);
    const resp = parseInt(String(respiratoryRate || 0), 10);
    const o2 = parseFloat(String(oxygenSaturation || 0));
    const wt = parseFloat(String(weight || 0));

    if (existing) {
      await runQuery(`
        UPDATE consultations SET
          temperature = ?,
          blood_pressure = ?,
          pulse_rate = ?,
          respiratory_rate = ?,
          oxygen_saturation = ?,
          weight = ?,
          history_notes = ?,
          clinical_findings = ?,
          assessment_diagnosis = ?,
          investigations = ?,
          treatment_advice = ?,
          follow_up_date = ?,
          doctor_feedback = ?,
          completed_at = CURRENT_TIMESTAMP
        WHERE appointment_id = ?
      `, [
        temp, bloodPressure || '', pulse, resp, o2, wt,
        historyNotes || '', clinicalFindings || '', assessmentDiagnosis || '',
        investigations || '', treatmentAdvice || '', followUpDate || '', doctorFeedback || '',
        appointmentId
      ]);
    } else {
      await runQuery(`
        INSERT INTO consultations
        (appointment_id, patient_id, temperature, blood_pressure, pulse_rate, respiratory_rate, oxygen_saturation, weight, history_notes, clinical_findings, assessment_diagnosis, investigations, treatment_advice, follow_up_date, doctor_feedback)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        appointmentId, appt.patient_id, temp, bloodPressure || '', pulse, resp, o2, wt,
        historyNotes || '', clinicalFindings || '', assessmentDiagnosis || '',
        investigations || '', treatmentAdvice || '', followUpDate || '', doctorFeedback || ''
      ]);
    }

    // Update appointment status to 'Completed' if requested, otherwise 'In Consultation'
    const newStatus = complete ? 'Completed' : 'In Consultation';
    await runQuery('UPDATE appointments SET status = ? WHERE id = ?', [newStatus, appointmentId]);

    res.json({
      success: true,
      message: complete ? 'Consultation saved and completed successfully.' : 'Consultation notes saved as draft.',
      status: newStatus
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 15. Search Patients & View Complete Patient History
apiRouter.get('/admin/patients/search', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.json({ patients: [] });
    }

    const searchTerm = `%${String(q).trim()}%`;
    const sql = `
      SELECT DISTINCT p.*,
        (SELECT COUNT(*) FROM appointments WHERE patient_id = p.id) as total_appointments,
        (SELECT MAX(created_at) FROM appointments WHERE patient_id = p.id) as last_visit
      FROM patients p
      LEFT JOIN appointments a ON a.patient_id = p.id
      WHERE p.full_name LIKE ?
         OR p.phone LIKE ?
         OR p.patient_number LIKE ?
         OR a.appointment_number LIKE ?
      ORDER BY p.id DESC
      LIMIT 50
    `;

    const patients = await queryAll(sql, [searchTerm, searchTerm, searchTerm, searchTerm]);
    res.json({ patients });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 16. Get Full Patient Clinical History
apiRouter.get('/admin/patients/:patientId/history', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const patientId = req.params.patientId;

    const patient = await queryOne('SELECT * FROM patients WHERE id = ?', [patientId]);
    if (!patient) {
      return res.status(404).json({ error: 'Patient profile not found.' });
    }

    const historySql = `
      SELECT a.*, c.temperature, c.blood_pressure, c.pulse_rate, c.respiratory_rate,
             c.oxygen_saturation, c.weight, c.history_notes, c.clinical_findings,
             c.assessment_diagnosis, c.investigations, c.treatment_advice,
             c.follow_up_date, c.doctor_feedback, c.completed_at
      FROM appointments a
      LEFT JOIN consultations c ON c.appointment_id = a.id
      WHERE a.patient_id = ?
      ORDER BY a.id DESC
    `;

    const history = await queryAll(historySql, [patientId]);

    res.json({
      patient,
      history
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 17. Reports (Daily, Monthly, Yearly with clinic revenue breakdown)
apiRouter.get('/admin/reports', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { type, date } = req.query; // type: 'daily' | 'monthly' | 'yearly'
    const reportType = type || 'daily';

    let datePattern = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    if (date) {
      datePattern = String(date);
    }

    let filterClause = "preferred_date = ?";
    let params = [datePattern];

    if (reportType === 'monthly') {
      // YYYY-MM
      const yearMonth = datePattern.substring(0, 7);
      filterClause = "preferred_date LIKE ?";
      params = [`${yearMonth}%`];
    } else if (reportType === 'yearly') {
      // YYYY
      const year = datePattern.substring(0, 4);
      filterClause = "preferred_date LIKE ?";
      params = [`${year}%`];
    }

    // Metrics queries
    const totalAppointments = await queryOne(`SELECT COUNT(*) as cnt FROM appointments WHERE ${filterClause}`, params);
    const completedConsultations = await queryOne(`SELECT COUNT(*) as cnt FROM appointments WHERE status = 'Completed' AND ${filterClause}`, params);
    const cancelledAppointments = await queryOne(`SELECT COUNT(*) as cnt FROM appointments WHERE status = 'Cancelled' AND ${filterClause}`, params);
    const pendingPayments = await queryOne(`SELECT COUNT(*) as cnt FROM appointments WHERE payment_status = 'PAYMENT PENDING' AND ${filterClause}`, params);
    const confirmedPayments = await queryOne(`SELECT COUNT(*) as cnt FROM appointments WHERE payment_status = 'PAYMENT CONFIRMED' AND ${filterClause}`, params);

    // Revenue by Clinic
    const outpatientRev = await queryOne(`
      SELECT SUM(fee) as total FROM appointments 
      WHERE clinic_name = 'Outpatient Clinic' AND payment_status = 'PAYMENT CONFIRMED' AND ${filterClause}
    `, params);

    const chestRev = await queryOne(`
      SELECT SUM(fee) as total FROM appointments 
      WHERE clinic_name = 'Chest Clinic' AND payment_status = 'PAYMENT CONFIRMED' AND ${filterClause}
    `, params);

    const diabetesRev = await queryOne(`
      SELECT SUM(fee) as total FROM appointments 
      WHERE clinic_name = 'Diabetes Clinic' AND payment_status = 'PAYMENT CONFIRMED' AND ${filterClause}
    `, params);

    const hypertensionRev = await queryOne(`
      SELECT SUM(fee) as total FROM appointments 
      WHERE clinic_name = 'Hypertension Clinic' AND payment_status = 'PAYMENT CONFIRMED' AND ${filterClause}
    `, params);

    const totalRev = await queryOne(`
      SELECT SUM(fee) as total FROM appointments 
      WHERE payment_status = 'PAYMENT CONFIRMED' AND ${filterClause}
    `, params);

    const appointmentsList = await queryAll(`
      SELECT a.*, p.full_name, p.phone
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE ${filterClause}
      ORDER BY a.id DESC
    `, params);

    res.json({
      reportType,
      reportDate: datePattern,
      metrics: {
        numberAppointments: totalAppointments?.cnt || 0,
        completedConsultations: completedConsultations?.cnt || 0,
        cancelledAppointments: cancelledAppointments?.cnt || 0,
        pendingPayments: pendingPayments?.cnt || 0,
        confirmedPayments: confirmedPayments?.cnt || 0,
        revenueOutpatient: outpatientRev?.total || 0,
        revenueChest: chestRev?.total || 0,
        revenueDiabetes: diabetesRev?.total || 0,
        revenueHypertension: hypertensionRev?.total || 0,
        totalRevenue: totalRev?.total || 0,
      },
      appointments: appointmentsList
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 18. Update Clinic & Payment Settings
apiRouter.post('/admin/settings', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { mpesaPhone, mpesa_phone, paybillNumber, tillNumber, paymentInstructions, clinicName, clinicPhone, clinicAddress } = req.body;

    const settingsMap: Record<string, string> = {
      mpesa_phone: mpesa_phone || mpesaPhone || '0798271925',
      paybill_number: paybillNumber ?? '',
      till_number: tillNumber ?? '',
      payment_instructions: paymentInstructions ?? '',
      clinic_name: clinicName ?? 'NOVA E-HEALTH CLINIC',
      clinic_phone: clinicPhone ?? '',
      clinic_address: clinicAddress ?? ''
    };

    for (const [key, val] of Object.entries(settingsMap)) {
      await runQuery(
        'INSERT INTO clinic_settings (setting_key, setting_value) VALUES (?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value',
        [key, val]
      );
    }

    res.json({ success: true, message: 'Clinic & Payment Settings updated successfully.' });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 19. Change Doctor Password
apiRouter.post('/admin/change-password', requireDoctorAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const username = req.sessionDoctor?.username;

    if (!username) {
      return res.status(401).json({ error: 'Unauthorized. Doctor session required.' });
    }

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: 'Both current password and new password are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const admin = await queryOne('SELECT * FROM admin_users WHERE LOWER(username) = LOWER(?)', [username]);
    if (!admin) {
      return res.status(404).json({ error: 'Doctor account not found.' });
    }

    const validPassword = await bcrypt.compare(oldPassword, admin.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Current password is incorrect. (Default initial password is doctor123)' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await runQuery('UPDATE admin_users SET password_hash = ? WHERE id = ?', [newHash, admin.id]);

    res.json({ success: true, message: 'Doctor password updated successfully.' });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
