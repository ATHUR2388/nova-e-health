import bcrypt from 'bcryptjs';
import { executeSql, queryOne, runQuery } from './db';

export async function initDatabase() {
  console.log('Initializing SQLite Database schema...');

  // 1. Services Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      fee INTEGER NOT NULL,
      description TEXT
    );
  `);

  // 2. Clinic Settings Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS clinic_settings (
      setting_key TEXT PRIMARY KEY,
      setting_value TEXT
    );
  `);

  // 3. Admin Users Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT DEFAULT 'doctor',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 4. Patients Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_number TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      password_hash TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Ensure password_hash column exists on patients table
  try {
    await executeSql(`ALTER TABLE patients ADD COLUMN password_hash TEXT DEFAULT ''`);
  } catch (e) {
    // Column already exists
  }

  // 5. Appointments Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_number TEXT UNIQUE NOT NULL,
      patient_id INTEGER NOT NULL,
      service_id INTEGER NOT NULL,
      clinic_name TEXT NOT NULL,
      fee INTEGER NOT NULL,
      preferred_date TEXT NOT NULL,
      preferred_time TEXT NOT NULL,
      main_complaint TEXT NOT NULL,
      status TEXT DEFAULT 'Pending Payment',
      payment_status TEXT DEFAULT 'PAYMENT PENDING',
      mpesa_code TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(patient_id) REFERENCES patients(id),
      FOREIGN KEY(service_id) REFERENCES services(id)
    );
  `);

  // 6. Consultations Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER UNIQUE NOT NULL,
      patient_id INTEGER NOT NULL,
      temperature REAL DEFAULT 0,
      blood_pressure TEXT DEFAULT '',
      pulse_rate INTEGER DEFAULT 0,
      respiratory_rate INTEGER DEFAULT 0,
      oxygen_saturation REAL DEFAULT 0,
      weight REAL DEFAULT 0,
      history_notes TEXT DEFAULT '',
      clinical_findings TEXT DEFAULT '',
      assessment_diagnosis TEXT DEFAULT '',
      investigations TEXT DEFAULT '',
      treatment_advice TEXT DEFAULT '',
      follow_up_date TEXT DEFAULT '',
      doctor_feedback TEXT DEFAULT '',
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(appointment_id) REFERENCES appointments(id),
      FOREIGN KEY(patient_id) REFERENCES patients(id)
    );
  `);

  // 7. Payments Log Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      mpesa_code TEXT NOT NULL,
      status TEXT NOT NULL,
      verified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      verified_by TEXT DEFAULT 'Doctor',
      FOREIGN KEY(appointment_id) REFERENCES appointments(id)
    );
  `);

  // 8. Patient Test Requests Table
  await executeSql(`
    CREATE TABLE IF NOT EXISTS test_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL,
      appointment_id INTEGER,
      test_name TEXT NOT NULL,
      urgency TEXT DEFAULT 'routine',
      notes TEXT DEFAULT '',
      status TEXT DEFAULT 'PENDING',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(patient_id) REFERENCES patients(id),
      FOREIGN KEY(appointment_id) REFERENCES appointments(id)
    );
  `);

  // Seed default services if empty
  const existingService = await queryOne('SELECT count(*) as count FROM services');
  if (!existingService || existingService.count === 0) {
    console.log('Seeding initial consultation services...');
    await runQuery(`
      INSERT INTO services (name, fee, description) VALUES
      ('Outpatient Clinic', 150, 'General health consultations, checkups, and routine outpatient care.'),
      ('Chest Clinic', 200, 'Respiratory system evaluations, coughs, asthma, and pulmonology care.'),
      ('Diabetes Clinic', 250, 'Blood sugar management, insulin guidance, and diabetic health consultations.'),
      ('Hypertension Clinic', 250, 'Blood pressure monitoring, cardiovascular care, and hypertension therapy.')
    `);
  } else {
    // Ensure exact required service prices
    await executeSql("UPDATE services SET fee = 150 WHERE name = 'Outpatient Clinic'");
    await executeSql("UPDATE services SET fee = 200 WHERE name = 'Chest Clinic'");
    await executeSql("UPDATE services SET fee = 250 WHERE name = 'Diabetes Clinic'");
    await executeSql("UPDATE services SET fee = 250 WHERE name = 'Hypertension Clinic'");
  }

  // Seed default doctor admin user if empty
  const existingAdmin = await queryOne('SELECT count(*) as count FROM admin_users');
  if (!existingAdmin || existingAdmin.count === 0) {
    console.log('Seeding initial Doctor/Admin user...');
    const defaultPasswordHash = await bcrypt.hash('doctor123', 10);
    await runQuery(
      `INSERT INTO admin_users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)`,
      ['doctor', defaultPasswordHash, 'Dr. Nova (Lead Physician)', 'doctor']
    );
  }

  // Seed or update default settings
  const settingsKeys = [
    ['mpesa_phone', '0798271925'],
    ['paybill_number', 'Send Money: 0798271925'],
    ['till_number', '0798271925'],
    ['payment_instructions', '1. Open M-Pesa menu on your phone.\n2. Select Send Money.\n3. Enter Phone Number: 0798271925 (+254798271925).\n4. Enter Fee Amount (e.g. KSh 150 / 200 / 250).\n5. Complete M-Pesa payment and paste the Transaction Code (e.g. QFK81239X) below.'],
    ['clinic_name', 'NOVA E-HEALTH CLINIC'],
    ['clinic_phone', '0798271925'],
    ['clinic_address', 'Medical Center Suite 10, Nairobi']
  ];

  for (const [key, val] of settingsKeys) {
    const existing = await queryOne('SELECT setting_value FROM clinic_settings WHERE setting_key = ?', [key]);
    if (!existing) {
      await runQuery('INSERT INTO clinic_settings (setting_key, setting_value) VALUES (?, ?)', [key, val]);
    }
  }

  // FORCE UPDATE existing M-Pesa phone & instructions to user's requested number
  await executeSql("UPDATE clinic_settings SET setting_value = '0798271925' WHERE setting_key = 'mpesa_phone'");
  await executeSql("UPDATE clinic_settings SET setting_value = 'Send Money: 0798271925' WHERE setting_key = 'paybill_number'");
  await executeSql("UPDATE clinic_settings SET setting_value = '0798271925' WHERE setting_key = 'till_number'");
  await executeSql("UPDATE clinic_settings SET setting_value = '0798271925' WHERE setting_key = 'clinic_phone'");
  await executeSql(`UPDATE clinic_settings SET setting_value = '1. Open M-Pesa menu on your phone.\n2. Select Send Money.\n3. Enter Phone Number: 0798271925 (+254798271925).\n4. Enter Fee Amount (e.g. KSh 150 / 200 / 250).\n5. Complete M-Pesa payment and paste the Transaction Code (e.g. QFK81239X) below.' WHERE setting_key = 'payment_instructions'`);

  console.log('Database initialization & seeding completed.');
}
