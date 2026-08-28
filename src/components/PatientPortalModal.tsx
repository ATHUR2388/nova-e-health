import React, { useState, useEffect } from 'react';
import {
  X, User, Phone, Key, Calendar, FileText, FlaskConical, AlertCircle,
  CheckCircle2, Clock, XCircle, LogOut, PlusCircle, Smartphone, RefreshCw, Send, Lock
} from 'lucide-react';
import { PatientAccount, PatientPortalData } from '../types';
import { API } from '../lib/api';

interface PatientPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBooking: () => void;
  currentPatient: PatientAccount | null;
  setCurrentPatient: (patient: PatientAccount | null) => void;
}

export const PatientPortalModal: React.FC<PatientPortalModalProps> = ({
  isOpen,
  onClose,
  onOpenBooking,
  currentPatient,
  setCurrentPatient,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  
  // Login Form
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  
  // Register Form
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regGender, setRegGender] = useState('Male');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Portal Data
  const [activeTab, setActiveTab] = useState<'appointments' | 'instructions' | 'test_requests'>('appointments');
  const [portalData, setPortalData] = useState<PatientPortalData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  // Editing M-Pesa code per appointment
  const [mpesaInputs, setMpesaInputs] = useState<Record<number, string>>({});
  const [updatingMpesaId, setUpdatingMpesaId] = useState<number | null>(null);

  // Cancelling appointment state
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  // New Test Request Form
  const [testName, setTestName] = useState('Complete Blood Count (CBC)');
  const [customTestName, setCustomTestName] = useState('');
  const [testUrgency, setTestUrgency] = useState<'routine' | 'urgent' | 'emergency'>('routine');
  const [testNotes, setTestNotes] = useState('');
  const [submittingTest, setSubmittingTest] = useState(false);

  // Quick select common tests
  const COMMON_TESTS = [
    'Complete Blood Count (CBC)',
    'Fasting Blood Sugar / HbA1c',
    'Chest X-Ray',
    'Urinalysis',
    'Lipid Profile (Cholesterol)',
    'Kidney Function Test (Urea/Creatinine)',
    'Liver Function Test (LFT)',
    'Malaria Antigen Test',
    'Typhoid Widal Test',
    'ECG / EKG (Heart Checkup)',
    'Other (Specify in notes)'
  ];

  useEffect(() => {
    if (isOpen && currentPatient) {
      fetchPortalData();
    }
  }, [isOpen, currentPatient]);

  const fetchPortalData = async () => {
    setLoadingData(true);
    setActionErr('');
    try {
      const data = await API.getPatientPortalData();
      setPortalData(data);
      // Pre-fill mpesa inputs
      const initialCodes: Record<number, string> = {};
      data.appointments.forEach((a) => {
        initialCodes[a.id] = a.mpesaCode || '';
      });
      setMpesaInputs(initialCodes);
    } catch (err: any) {
      console.error(err);
      setActionErr(err.message || 'Failed to load account data.');
    } finally {
      setLoadingData(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);

    try {
      const res = await API.loginPatient({
        identifier,
        password,
      });
      setCurrentPatient(res.patient);
      setAuthSuccess('Logged in successfully!');
      setTimeout(() => setAuthSuccess(''), 2000);
    } catch (err: any) {
      setAuthError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);

    try {
      const res = await API.registerPatient({
        fullName: regFullName,
        phone: regPhone,
        age: regAge ? parseInt(regAge, 10) : 25,
        gender: regGender,
        address: regAddress,
        password: regPassword,
      });
      setCurrentPatient(res.patient);
      setAuthSuccess('Patient account created successfully!');
      setTimeout(() => setAuthSuccess(''), 2000);
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await API.logoutPatient();
    setCurrentPatient(null);
    setPortalData(null);
  };

  const handleUpdateMpesa = async (appointmentId: number) => {
    const code = mpesaInputs[appointmentId];
    if (!code) return;
    setUpdatingMpesaId(appointmentId);
    setActionMsg('');
    setActionErr('');

    try {
      await API.updatePatientMpesaCode(appointmentId, code);
      setActionMsg(`M-Pesa code '${code.toUpperCase()}' updated successfully!`);
      await fetchPortalData();
    } catch (err: any) {
      setActionErr(err.message || 'Failed to update M-Pesa code.');
    } finally {
      setUpdatingMpesaId(null);
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    setCancellingId(appointmentId);
    setActionMsg('');
    setActionErr('');

    try {
      await API.cancelPatientAppointment(appointmentId);
      setActionMsg('Appointment cancelled successfully.');
      await fetchPortalData();
    } catch (err: any) {
      setActionErr(err.message || 'Failed to cancel appointment.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleRequestTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTest = testName === 'Other (Specify in notes)' ? customTestName : testName;
    if (!finalTest) {
      setActionErr('Please specify the medical test name.');
      return;
    }

    setSubmittingTest(true);
    setActionMsg('');
    setActionErr('');

    try {
      await API.requestPatientTest({
        testName: finalTest,
        urgency: testUrgency,
        notes: testNotes,
      });
      setActionMsg('Medical test request submitted to doctor!');
      setCustomTestName('');
      setTestNotes('');
      await fetchPortalData();
    } catch (err: any) {
      setActionErr(err.message || 'Failed to submit test request.');
    } finally {
      setSubmittingTest(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#0F172A] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#1E293B] border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-teal-400 flex items-center justify-center text-slate-900 font-extrabold shadow-md">
              <User className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wide">
                PATIENT ACCOUNT PORTAL
              </h2>
              <p className="text-xs text-sky-400 font-medium">
                {currentPatient ? `Welcome, ${currentPatient.fullName} (${currentPatient.patientNumber})` : 'Access your appointments, doctor notes & test requests'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {currentPatient && (
              <button
                id="patient-logout-btn"
                onClick={handleLogout}
                className="flex items-center space-x-1.5 text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-950/40 border border-rose-800/60 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
            <button
              id="close-patient-portal-btn"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {!currentPatient ? (
            /* AUTHENTICATION VIEW */
            <div className="max-w-md mx-auto space-y-6">
              <div className="flex rounded-xl bg-[#1E293B] p-1 border border-slate-800">
                <button
                  id="tab-patient-login"
                  type="button"
                  onClick={() => { setAuthMode('login'); setAuthError(''); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    authMode === 'login' ? 'bg-sky-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In to Account
                </button>
                <button
                  id="tab-patient-register"
                  type="button"
                  onClick={() => { setAuthMode('register'); setAuthError(''); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    authMode === 'register' ? 'bg-sky-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Create New Account
                </button>
              </div>

              {authError && (
                <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {authSuccess && (
                <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl text-emerald-200 text-xs flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{authSuccess}</span>
                </div>
              )}

              {authMode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Phone Number, Patient ID (PAT-xxxx), or Appointment Reference (NEH-xxxx)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        id="input-login-identifier"
                        type="text"
                        placeholder="e.g. 0712345678, PAT-000001 or NEH-000001"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        required
                        className="w-full text-xs pl-9 pr-3 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Account Password (Optional if first time setup)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        id="input-login-password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full text-xs pl-9 pr-3 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <button
                    id="submit-patient-login-btn"
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    {authLoading ? 'Signing In...' : 'ACCESS PATIENT PORTAL'}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={onOpenBooking}
                      className="text-xs text-sky-400 hover:underline font-bold cursor-pointer"
                    >
                      Haven't booked an appointment yet? Click here to book
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Full Name</label>
                    <input
                      id="input-reg-fullname"
                      type="text"
                      placeholder="e.g. John Doe"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      required
                      className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Phone Number</label>
                      <input
                        id="input-reg-phone"
                        type="text"
                        placeholder="0712345678"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        required
                        className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Age</label>
                      <input
                        id="input-reg-age"
                        type="number"
                        placeholder="e.g. 30"
                        value={regAge}
                        onChange={(e) => setRegAge(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Gender</label>
                      <select
                        id="select-reg-gender"
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Residence / City</label>
                      <input
                        id="input-reg-address"
                        type="text"
                        placeholder="e.g. Nairobi"
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Create Account Password</label>
                    <input
                      id="input-reg-password"
                      type="password"
                      placeholder="Min 4 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <button
                    id="submit-patient-reg-btn"
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    {authLoading ? 'Creating Account...' : 'CREATE ACCOUNT & ENTER PORTAL'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* LOGGED IN PATIENT DASHBOARD VIEW */
            <div className="space-y-6">
              
              {/* Patient Info Banner */}
              <div className="bg-[#1E293B] p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-white flex items-center space-x-2">
                    <span>{currentPatient.fullName}</span>
                    <span className="text-xs text-sky-400 bg-sky-950/80 border border-sky-800 px-2 py-0.5 rounded-full font-mono">
                      {currentPatient.patientNumber}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 flex items-center space-x-3">
                    <span>Phone: {currentPatient.phone}</span>
                    {currentPatient.gender && <span>Gender: {currentPatient.gender}</span>}
                    {currentPatient.age && <span>Age: {currentPatient.age} yrs</span>}
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    id="refresh-portal-btn"
                    onClick={fetchPortalData}
                    disabled={loadingData}
                    className="flex items-center space-x-1 text-xs text-sky-400 hover:text-white bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>

                  <button
                    id="portal-new-appointment-btn"
                    onClick={onOpenBooking}
                    className="flex items-center space-x-1 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-md"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Book New Clinic Visit</span>
                  </button>
                </div>
              </div>

              {actionMsg && (
                <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl text-emerald-200 text-xs flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{actionMsg}</span>
                </div>
              )}

              {actionErr && (
                <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{actionErr}</span>
                </div>
              )}

              {/* Navigation Tabs */}
              <div className="flex rounded-xl bg-[#1E293B] p-1 border border-slate-800">
                <button
                  id="tab-my-appointments"
                  onClick={() => setActiveTab('appointments')}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    activeTab === 'appointments' ? 'bg-sky-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  <span>Appointments & M-Pesa Codes</span>
                  {portalData?.appointments && (
                    <span className="ml-1 text-[10px] px-1.5 py-0.2 bg-slate-900 text-sky-300 rounded-full font-mono">
                      {portalData.appointments.length}
                    </span>
                  )}
                </button>

                <button
                  id="tab-doctor-instructions"
                  onClick={() => setActiveTab('instructions')}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    activeTab === 'instructions' ? 'bg-sky-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Doctor Instructions & Prescriptions</span>
                  {portalData?.consultations && (
                    <span className="ml-1 text-[10px] px-1.5 py-0.2 bg-slate-900 text-sky-300 rounded-full font-mono">
                      {portalData.consultations.length}
                    </span>
                  )}
                </button>

                <button
                  id="tab-request-tests"
                  onClick={() => setActiveTab('test_requests')}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    activeTab === 'test_requests' ? 'bg-sky-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>Request Medical Tests</span>
                </button>
              </div>

              {/* TAB 1: APPOINTMENTS LIST */}
              {activeTab === 'appointments' && (
                <div className="space-y-4">
                  {loadingData ? (
                    <div className="text-center py-12 text-slate-400 text-xs">Loading your appointments...</div>
                  ) : !portalData?.appointments || portalData.appointments.length === 0 ? (
                    <div className="text-center py-12 bg-[#1E293B]/50 rounded-2xl border border-slate-800 space-y-3">
                      <p className="text-slate-400 text-xs">No clinic appointments recorded for your account yet.</p>
                      <button
                        onClick={onOpenBooking}
                        className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
                      >
                        Book Your First Appointment
                      </button>
                    </div>
                  ) : (
                    portalData.appointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="bg-[#1E293B] p-5 rounded-2xl border border-slate-800 shadow-md space-y-4 hover:border-slate-700 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                          <div>
                            <span className="text-xs font-black text-sky-400 font-mono block">
                              {appt.appointmentNumber}
                            </span>
                            <h4 className="text-sm font-extrabold text-white">{appt.clinicName}</h4>
                          </div>

                          <div className="flex items-center space-x-2">
                            <span
                              className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                                appt.status === 'Completed'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                  : appt.status === 'CANCELLED'
                                  ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                  : 'bg-amber-950 text-amber-300 border border-amber-800'
                              }`}
                            >
                              {appt.status}
                            </span>

                            {appt.status !== 'Completed' && appt.status !== 'In Consultation' && appt.status !== 'CANCELLED' && (
                              <button
                                id={`cancel-appt-${appt.id}`}
                                onClick={() => handleCancelAppointment(appt.id)}
                                disabled={cancellingId === appt.id}
                                className="text-[11px] font-bold text-rose-400 hover:text-rose-300 bg-rose-950/50 border border-rose-800/60 px-2.5 py-1 rounded-lg transition-all cursor-pointer disabled:opacity-50 flex items-center space-x-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{cancellingId === appt.id ? 'Cancelling...' : 'Cancel Appointment'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#0F172A] p-3 rounded-xl border border-slate-800">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Preferred Date</span>
                            <span className="text-white font-medium">{appt.preferredDate}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Preferred Time</span>
                            <span className="text-white font-medium">{appt.preferredTime}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Fee Amount</span>
                            <span className="text-emerald-400 font-bold font-mono">KSh {appt.fee}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Payment Status</span>
                            <span className={appt.paymentStatus === 'PAYMENT CONFIRMED' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                              {appt.paymentStatus}
                            </span>
                          </div>
                        </div>

                        {/* Complaint */}
                        <div className="text-xs">
                          <span className="text-slate-400 font-bold block mb-0.5">Main Health Complaint / Symptoms:</span>
                          <p className="text-slate-200 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                            {appt.mainComplaint}
                          </p>
                        </div>

                        {/* M-Pesa Code Input Section */}
                        <div className="p-3 bg-[#0F172A] rounded-xl border border-emerald-900/60 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center space-x-2">
                            <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                            <div>
                              <span className="text-xs font-bold text-slate-200 block">M-Pesa Reference Code</span>
                              <span className="text-[10px] text-slate-400">
                                Send KSh {appt.fee} to <strong>0798271925</strong> via Send Money and enter code below:
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 w-full sm:w-auto">
                            <input
                              type="text"
                              placeholder="e.g. QFK81239X"
                              value={mpesaInputs[appt.id] || ''}
                              onChange={(e) => setMpesaInputs({ ...mpesaInputs, [appt.id]: e.target.value.toUpperCase() })}
                              className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sky-400 font-mono uppercase focus:ring-2 focus:ring-sky-500 focus:outline-hidden w-36"
                            />
                            <button
                              id={`update-mpesa-btn-${appt.id}`}
                              onClick={() => handleUpdateMpesa(appt.id)}
                              disabled={updatingMpesaId === appt.id}
                              className="text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3 py-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                            >
                              {updatingMpesaId === appt.id ? 'Updating...' : 'Save M-Pesa'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: DOCTOR INSTRUCTIONS & PRESCRIPTIONS */}
              {activeTab === 'instructions' && (
                <div className="space-y-4">
                  {loadingData ? (
                    <div className="text-center py-12 text-slate-400 text-xs">Loading doctor instructions...</div>
                  ) : !portalData?.consultations || portalData.consultations.length === 0 ? (
                    <div className="text-center py-12 bg-[#1E293B]/50 rounded-2xl border border-slate-800">
                      <p className="text-slate-400 text-xs">No doctor instructions or consultation summaries available yet.</p>
                      <p className="text-slate-500 text-[11px] mt-1">
                        Once the lead physician completes your consultation, your medical diagnosis, treatment advice, and prescriptions will appear here.
                      </p>
                    </div>
                  ) : (
                    portalData.consultations.map((c) => (
                      <div
                        key={c.id}
                        className="bg-[#1E293B] p-5 rounded-2xl border border-sky-900/60 shadow-lg space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                          <div>
                            <span className="text-xs font-black text-sky-400 font-mono">{c.appointmentNumber}</span>
                            <h4 className="text-sm font-black text-white">{c.clinicName} Consultation Summary</h4>
                          </div>
                          <span className="text-xs text-slate-400 font-mono">
                            Completed: {c.completedAt ? new Date(c.completedAt).toLocaleDateString() : 'Recent'}
                          </span>
                        </div>

                        {/* Vitals Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-[#0F172A] p-3 rounded-xl border border-slate-800">
                          <div><span className="text-slate-500 block text-[10px] font-bold">BP</span><span className="text-white font-bold">{c.bloodPressure || 'Normal'}</span></div>
                          <div><span className="text-slate-500 block text-[10px] font-bold">TEMP</span><span className="text-white font-bold">{c.temperature ? `${c.temperature} °C` : 'Normal'}</span></div>
                          <div><span className="text-slate-500 block text-[10px] font-bold">PULSE</span><span className="text-white font-bold">{c.pulseRate ? `${c.pulseRate} bpm` : 'Normal'}</span></div>
                          <div><span className="text-slate-500 block text-[10px] font-bold">O2 SAT</span><span className="text-white font-bold">{c.oxygenSaturation ? `${c.oxygenSaturation}%` : 'Normal'}</span></div>
                        </div>

                        {/* Assessment & Diagnosis */}
                        {c.assessmentDiagnosis && (
                          <div className="bg-[#0F172A] p-3.5 rounded-xl border border-slate-800">
                            <span className="text-xs font-extrabold text-sky-400 block mb-1 uppercase tracking-wider">
                              Medical Assessment & Diagnosis
                            </span>
                            <p className="text-xs text-slate-200 leading-relaxed font-medium">
                              {c.assessmentDiagnosis}
                            </p>
                          </div>
                        )}

                        {/* Doctor Instructions & Prescription Advice */}
                        {c.treatmentAdvice && (
                          <div className="bg-emerald-950/40 p-4 rounded-xl border border-emerald-800/80">
                            <span className="text-xs font-extrabold text-emerald-400 block mb-1 uppercase tracking-wider flex items-center space-x-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <span>Doctor Instructions & Prescription Notes</span>
                            </span>
                            <p className="text-xs text-emerald-100 leading-relaxed whitespace-pre-wrap font-sans">
                              {c.treatmentAdvice}
                            </p>
                          </div>
                        )}

                        {/* Recommended Investigations / Tests */}
                        {c.investigations && (
                          <div className="bg-amber-950/40 p-3.5 rounded-xl border border-amber-800/80">
                            <span className="text-xs font-extrabold text-amber-400 block mb-1 uppercase tracking-wider">
                              Recommended Medical / Lab Tests
                            </span>
                            <p className="text-xs text-amber-100 font-medium">{c.investigations}</p>
                          </div>
                        )}

                        {/* Follow up date */}
                        {c.followUpDate && (
                          <div className="text-xs text-sky-300 font-bold bg-sky-950/50 p-2.5 rounded-lg border border-sky-800/60">
                            Next Follow-up Date: <span className="font-mono text-white">{c.followUpDate}</span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: REQUEST MEDICAL TESTS */}
              {activeTab === 'test_requests' && (
                <div className="space-y-6">
                  {/* Test Request Form */}
                  <form onSubmit={handleRequestTest} className="bg-[#1E293B] p-5 rounded-2xl border border-slate-800 space-y-4">
                    <h3 className="text-xs font-extrabold text-sky-400 uppercase tracking-wider flex items-center space-x-2">
                      <FlaskConical className="w-4 h-4" />
                      <span>Submit Request for Medical / Laboratory Test</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">Select Medical Test</label>
                        <select
                          id="select-medical-test"
                          value={testName}
                          onChange={(e) => setTestName(e.target.value)}
                          className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                        >
                          {COMMON_TESTS.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">Urgency Level</label>
                        <select
                          id="select-test-urgency"
                          value={testUrgency}
                          onChange={(e) => setTestUrgency(e.target.value as any)}
                          className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                        >
                          <option value="routine">Routine Checkup</option>
                          <option value="urgent">Urgent Test</option>
                          <option value="emergency">Emergency Priority</option>
                        </select>
                      </div>
                    </div>

                    {testName === 'Other (Specify in notes)' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">Specify Medical Test Name</label>
                        <input
                          id="input-custom-test-name"
                          type="text"
                          placeholder="e.g. Thyroid Stimulating Hormone (TSH)"
                          value={customTestName}
                          onChange={(e) => setCustomTestName(e.target.value)}
                          className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Additional Symptoms / Clinical Notes for Doctor</label>
                      <textarea
                        id="textarea-test-notes"
                        rows={3}
                        placeholder="Describe why you need this test or any symptoms you are experiencing..."
                        value={testNotes}
                        onChange={(e) => setTestNotes(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>

                    <button
                      id="submit-test-request-btn"
                      type="submit"
                      disabled={submittingTest}
                      className="flex items-center space-x-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs px-6 py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>{submittingTest ? 'Submitting Request...' : 'SUBMIT TEST REQUEST TO DOCTOR'}</span>
                    </button>
                  </form>

                  {/* Requested Tests History */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Your Submitted Medical Test Requests</h4>
                    {!portalData?.testRequests || portalData.testRequests.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">No medical test requests submitted yet.</p>
                    ) : (
                      portalData.testRequests.map((tr) => (
                        <div key={tr.id} className="bg-[#1E293B] p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-extrabold text-white block">{tr.testName}</span>
                            <span className="text-[11px] text-slate-400">Urgency: <strong className="text-slate-200 capitalize">{tr.urgency}</strong></span>
                            {tr.notes && <p className="text-[11px] text-slate-300 mt-1">{tr.notes}</p>}
                          </div>
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            tr.status === 'APPROVED' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}>
                            {tr.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
};
