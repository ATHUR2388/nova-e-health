export interface Service {
  id: number;
  name: string;
  fee: number;
  description: string;
}

export interface Patient {
  id: number;
  patient_number: string;
  full_name: string;
  age: number;
  gender: string;
  phone: string;
  address: string;
  created_at?: string;
}

export interface Appointment {
  id: number;
  appointment_number: string;
  patient_id: number;
  service_id: number;
  clinic_name: string;
  fee: number;
  preferred_date: string;
  preferred_time: string;
  main_complaint: string;
  status: 'Pending Payment' | 'Payment Confirmed' | 'Waiting' | 'In Consultation' | 'Completed' | 'Cancelled';
  payment_status: 'PAYMENT PENDING' | 'PAYMENT CONFIRMED';
  mpesa_code: string;
  created_at: string;
  full_name?: string;
  age?: number;
  gender?: string;
  phone?: string;
  address?: string;
  patient_number?: string;
}

export interface Consultation {
  id?: number;
  appointment_id: number;
  patient_id: number;
  temperature: number;
  blood_pressure: string;
  pulse_rate: number;
  respiratory_rate: number;
  oxygen_saturation: number;
  weight: number;
  history_notes: string;
  clinical_findings: string;
  assessment_diagnosis: string;
  investigations: string;
  treatment_advice: string;
  follow_up_date: string;
  doctor_feedback: string;
  completed_at?: string;
}

export interface ClinicSettings {
  mpesa_phone?: string;
  paybill_number: string;
  till_number: string;
  payment_instructions: string;
  clinic_name: string;
  clinic_phone: string;
  clinic_address: string;
}

export interface DoctorSession {
  userId: number;
  username: string;
  fullName: string;
  role: string;
}

export interface PatientAccount {
  id: number;
  patientNumber: string;
  fullName: string;
  phone: string;
  age?: number;
  gender?: string;
  address?: string;
}

export interface PatientTestRequest {
  id: number;
  appointmentId?: number;
  testName: string;
  urgency: 'routine' | 'urgent' | 'emergency';
  notes?: string;
  status: 'PENDING' | 'APPROVED' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
}

export interface PatientPortalData {
  patient: PatientAccount;
  appointments: {
    id: number;
    appointmentNumber: string;
    clinicName: string;
    fee: number;
    preferredDate: string;
    preferredTime: string;
    mainComplaint: string;
    status: string;
    paymentStatus: string;
    mpesaCode: string;
    createdAt: string;
  }[];
  consultations: {
    id: number;
    appointmentId: number;
    appointmentNumber: string;
    clinicName: string;
    temperature: number;
    bloodPressure: string;
    pulseRate: number;
    respiratoryRate: number;
    oxygenSaturation: number;
    weight: number;
    assessmentDiagnosis: string;
    clinicalFindings: string;
    treatmentAdvice: string;
    investigations: string;
    followUpDate: string;
    doctorFeedback: string;
    completedAt: string;
  }[];
  testRequests: PatientTestRequest[];
  paymentSettings: ClinicSettings;
}

export interface DashboardMetrics {
  todayAppointments: number;
  pendingPayments: number;
  confirmedAppointments: number;
  patientsWaiting: number;
  completedConsultations: number;
  todayRevenue: number;
}

export interface ReportMetrics {
  numberAppointments: number;
  completedConsultations: number;
  cancelledAppointments: number;
  pendingPayments: number;
  confirmedPayments: number;
  revenueOutpatient: number;
  revenueChest: number;
  revenueDiabetes: number;
  revenueHypertension: number;
  totalRevenue: number;
}

export interface ReportData {
  reportType: 'daily' | 'monthly' | 'yearly';
  reportDate: string;
  metrics: ReportMetrics;
  appointments: Appointment[];
}
