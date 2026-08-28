import { Service, Appointment, Consultation, ClinicSettings, DashboardMetrics, ReportData, Patient, PatientAccount, PatientPortalData } from '../types';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('doctor_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function getPatientAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('patient_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const API = {
  // Patient Account & Portal APIs
  async registerPatient(formData: { fullName: string; phone: string; age?: number; gender?: string; address?: string; password: string }): Promise<{ token: string; patient: PatientAccount }> {
    const res = await fetch('/api/patient/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(formData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    if (data.token) {
      localStorage.setItem('patient_token', data.token);
    }
    return data;
  },

  async loginPatient(credentials: { identifier?: string; phone?: string; password?: string; appointmentNumber?: string }): Promise<{ token: string; patient: PatientAccount }> {
    const res = await fetch('/api/patient/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(credentials),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Patient login failed');
    if (data.token) {
      localStorage.setItem('patient_token', data.token);
    }
    return data;
  },

  async getPatientProfile(): Promise<PatientAccount | null> {
    const res = await fetch('/api/patient/me', {
      headers: getPatientAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.patient;
  },

  async logoutPatient(): Promise<void> {
    await fetch('/api/patient/logout', {
      method: 'POST',
      headers: getPatientAuthHeaders(),
      credentials: 'include',
    });
    localStorage.removeItem('patient_token');
  },

  async getPatientPortalData(): Promise<PatientPortalData> {
    const res = await fetch('/api/patient/portal-data', {
      headers: getPatientAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load patient dashboard');
    return data;
  },

  async cancelPatientAppointment(appointmentId: number): Promise<void> {
    const res = await fetch(`/api/patient/appointments/${appointmentId}/cancel`, {
      method: 'POST',
      headers: getPatientAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Cancellation failed');
  },

  async updatePatientMpesaCode(appointmentId: number, mpesaCode: string): Promise<void> {
    const res = await fetch(`/api/patient/appointments/${appointmentId}/mpesa`, {
      method: 'POST',
      headers: getPatientAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ mpesaCode }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'M-Pesa update failed');
  },

  async requestPatientTest(testData: { appointmentId?: number; testName: string; urgency?: string; notes?: string }): Promise<void> {
    const res = await fetch('/api/patient/test-requests', {
      method: 'POST',
      headers: getPatientAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(testData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Test request failed');
  },

  async cancelPublicAppointment(appointmentNumber: string, phone: string): Promise<void> {
    const res = await fetch('/api/appointments/cancel-public', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentNumber, phone }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Cancellation failed');
  },

  // Public
  async getServices(): Promise<Service[]> {
    const res = await fetch('/api/services');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch services');
    return data.services;
  },

  async getPublicSettings(): Promise<ClinicSettings> {
    const res = await fetch('/api/settings/public');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch clinic settings');
    return data.settings;
  },

  async bookAppointment(formData: any): Promise<{ appointment: Appointment; paymentSettings: ClinicSettings }> {
    const res = await fetch('/api/appointments/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Booking failed');
    return data;
  },

  async lookupAppointment(appointmentNumber: string, phone: string): Promise<{ appointment: Appointment; consultation: Consultation | null; paymentSettings: ClinicSettings }> {
    const res = await fetch('/api/appointments/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentNumber, phone }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Lookup failed');
    return data;
  },

  async updateMpesaCode(appointmentNumber: string, phone: string, mpesaCode: string): Promise<void> {
    const res = await fetch('/api/appointments/mpesa-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentNumber, phone, mpesaCode }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Update failed');
  },

  async loginDoctor(username: string, password: string) {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    if (data.token) {
      localStorage.setItem('doctor_token', data.token);
    }
    return data;
  },

  async getDoctorMe() {
    const res = await fetch('/api/admin/me', {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.doctor;
  },

  async logoutDoctor() {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    localStorage.removeItem('doctor_token');
  },

  // Protected Admin/Doctor APIs
  async getDashboardMetrics(): Promise<{ metrics: DashboardMetrics; todayAppointments: Appointment[] }> {
    const res = await fetch('/api/admin/dashboard', {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load dashboard metrics');
    return data;
  },

  async getAppointments(status?: string, date?: string, search?: string): Promise<Appointment[]> {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (date) params.append('date', date);
    if (search) params.append('search', search);

    const res = await fetch(`/api/admin/appointments?${params.toString()}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch appointments');
    return data.appointments;
  },

  async getAppointmentDetails(id: number): Promise<{ appointment: Appointment; consultation: Consultation | null; pastConsultations: Consultation[] }> {
    const res = await fetch(`/api/admin/appointments/${id}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch appointment details');
    return data;
  },

  async updatePaymentStatus(id: number, paymentStatus: 'PAYMENT CONFIRMED' | 'PAYMENT PENDING', mpesaCode?: string) {
    const res = await fetch(`/api/admin/appointments/${id}/payment`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ paymentStatus, mpesaCode }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Payment update failed');
    return data;
  },

  async updateAppointmentStatus(id: number, status: string) {
    const res = await fetch(`/api/admin/appointments/${id}/status`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Status update failed');
    return data;
  },

  async saveConsultation(appointmentId: number, consultationData: any) {
    const res = await fetch(`/api/admin/consultations/${appointmentId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(consultationData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Consultation save failed');
    return data;
  },

  async searchPatients(q: string): Promise<Patient[]> {
    const res = await fetch(`/api/admin/patients/search?q=${encodeURIComponent(q)}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Patient search failed');
    return data.patients;
  },

  async getPatientHistory(patientId: number) {
    const res = await fetch(`/api/admin/patients/${patientId}/history`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load patient history');
    return data;
  },

  async getReport(type: 'daily' | 'monthly' | 'yearly', date?: string): Promise<ReportData> {
    const params = new URLSearchParams();
    params.append('type', type);
    if (date) params.append('date', date);

    const res = await fetch(`/api/admin/reports?${params.toString()}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Report generation failed');
    return data;
  },

  async updateSettings(settings: ClinicSettings) {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Settings update failed');
    return data;
  },

  async changePassword(oldPassword: string, newPassword: string) {
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ oldPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Password update failed');
    return data;
  }
};
