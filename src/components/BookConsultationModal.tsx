import React, { useState } from 'react';
import { X, CalendarPlus, CheckCircle2, Copy, Printer, AlertCircle, ShieldCheck, Smartphone, UserPlus, LogIn, Lock, User } from 'lucide-react';
import { Service, Appointment, ClinicSettings, PatientAccount } from '../types';
import { API } from '../lib/api';

interface BookConsultationModalProps {
  services: Service[];
  preselectedService?: Service | null;
  currentPatient?: PatientAccount | null;
  setCurrentPatient?: (patient: PatientAccount | null) => void;
  onClose: () => void;
  onOpenPrint: (appointment: Appointment, settings: ClinicSettings) => void;
  onOpenPatientPortal?: () => void;
}

export const BookConsultationModal: React.FC<BookConsultationModalProps> = ({
  services,
  preselectedService,
  currentPatient,
  setCurrentPatient,
  onClose,
  onOpenPrint,
  onOpenPatientPortal
}) => {
  const [selectedServiceId, setSelectedServiceId] = useState<number>(
    preselectedService ? preselectedService.id : (services[0]?.id || 1)
  );

  const selectedService = services.find(s => s.id === Number(selectedServiceId)) || services[0];

  // Auth & Mode state
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');

  // Patient Info fields
  const [fullName, setFullName] = useState(currentPatient?.fullName || '');
  const [age, setAge] = useState(currentPatient?.age ? String(currentPatient.age) : '');
  const [gender, setGender] = useState(currentPatient?.gender || 'Male');
  const [phone, setPhone] = useState(currentPatient?.phone || '');
  const [address, setAddress] = useState(currentPatient?.address || '');
  const [accountPassword, setAccountPassword] = useState('');

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Appointment schedule fields
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [preferredTime, setPreferredTime] = useState('09:00 AM');
  const [mainComplaint, setMainComplaint] = useState('');
  const [mpesaCode, setMpesaCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<{ appointment: Appointment; paymentSettings: ClinicSettings } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Handle direct patient login inside modal
  const handleLoginFirst = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!loginIdentifier.trim() || !loginPassword) {
      setError('Please enter your Phone/Patient ID and password.');
      return;
    }

    try {
      setLoginLoading(true);
      const res = await API.loginPatient({ identifier: loginIdentifier.trim(), password: loginPassword });
      if (setCurrentPatient) {
        setCurrentPatient(res.patient);
      }
      // Populate fields from logged in patient
      setFullName(res.patient.fullName);
      setPhone(res.patient.phone);
      if (res.patient.age) setAge(String(res.patient.age));
      if (res.patient.gender) setGender(res.patient.gender);
      if (res.patient.address) setAddress(res.patient.address);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !age || !phone.trim() || !address.trim() || !mainComplaint.trim()) {
      setError('Please fill in all required patient fields.');
      return;
    }

    // Require account password if not logged in
    if (!currentPatient && !accountPassword) {
      setError('Please create an account password to complete registration before booking.');
      return;
    }

    if (!currentPatient && accountPassword.length < 4) {
      setError('Account password must be at least 4 characters long.');
      return;
    }

    try {
      setLoading(true);

      // Step 1: Register or authenticate patient if not currently logged in
      let activePatient = currentPatient;
      if (!activePatient && accountPassword) {
        const regRes = await API.registerPatient({
          fullName: fullName.trim(),
          phone: phone.trim(),
          age: parseInt(age, 10) || 25,
          gender,
          address: address.trim(),
          password: accountPassword
        });
        activePatient = regRes.patient;
        if (setCurrentPatient) {
          setCurrentPatient(regRes.patient);
        }
      }

      // Step 2: Book appointment
      const res = await API.bookAppointment({
        fullName: fullName.trim(),
        age: parseInt(age, 10),
        gender,
        phone: phone.trim(),
        address: address.trim(),
        serviceId: selectedService.id,
        clinicName: selectedService.name,
        preferredDate,
        preferredTime,
        mainComplaint: mainComplaint.trim(),
        mpesaCode: mpesaCode.trim().toUpperCase()
      });

      setBookingSuccess(res);
    } catch (err: any) {
      setError(err.message || 'Failed to submit booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyAppointmentNumber = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#1E293B] rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-700/60 my-8 text-slate-100">
        {/* Header */}
        <div className="bg-[#111827] text-white p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-sky-500 text-slate-950 p-2 rounded-xl font-bold shadow-md shadow-sky-500/20">
              <CalendarPlus className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black font-sans tracking-tight text-white">
                Register & Book Consultation
              </h2>
              <p className="text-xs text-slate-400">NOVA E-HEALTH Local Clinics & Specialized Services</p>
            </div>
          </div>
          <button
            id="close-booking-modal-btn"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 md:p-8">
          {/* Logged in patient badge */}
          {currentPatient && (
            <div className="mb-6 p-4 bg-sky-950/60 border border-sky-800 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-sky-500/20 rounded-lg text-sky-400">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-sky-400 font-bold uppercase block tracking-wider">
                    REGISTERED PATIENT ACCOUNT
                  </span>
                  <span className="text-sm font-bold text-white">
                    {currentPatient.fullName} <span className="text-xs font-mono text-sky-300">({currentPatient.patientNumber})</span>
                  </span>
                  <span className="text-xs text-slate-400 block">Phone: {currentPatient.phone}</span>
                </div>
              </div>
              {onOpenPatientPortal && (
                <button
                  type="button"
                  onClick={onOpenPatientPortal}
                  className="px-3 py-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-800 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  My Portal
                </button>
              )}
            </div>
          )}

          {/* Registration Notice for unauthenticated patients */}
          {!currentPatient && !bookingSuccess && (
            <div className="mb-6 p-4 bg-amber-950/50 border border-amber-800/80 rounded-xl space-y-3">
              <div className="flex items-center space-x-2 text-amber-300">
                <ShieldCheck className="w-5 h-5 shrink-0 text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Patient Registration Required
                </h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                To book an appointment for our available clinics, you must register a patient account first (or sign in if already registered). This ensures your consultation records and prescriptions are safely stored in your account portal.
              </p>

              {/* Tabs for Register vs Login */}
              <div className="flex border-b border-amber-800/60 pt-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setAuthTab('register'); setError(''); }}
                  className={`pb-2 px-3 text-xs font-bold flex items-center space-x-1.5 border-b-2 transition-colors cursor-pointer ${
                    authTab === 'register'
                      ? 'border-sky-400 text-sky-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>1. New Patient Registration</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthTab('login'); setError(''); }}
                  className={`pb-2 px-3 text-xs font-bold flex items-center space-x-1.5 border-b-2 transition-colors cursor-pointer ${
                    authTab === 'login'
                      ? 'border-sky-400 text-sky-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>2. Existing Patient Sign In</span>
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* View 1: Existing Patient Login View */}
          {!currentPatient && authTab === 'login' && !bookingSuccess ? (
            <form onSubmit={handleLoginFirst} className="space-y-4 bg-[#0F172A] p-5 rounded-xl border border-slate-700/80">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2 flex items-center space-x-2">
                <Lock className="w-4 h-4 text-sky-400" />
                <span>Sign In to Your Registered Account</span>
              </h3>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Phone Number or Patient ID *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 0712345678 or PAT-000001"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl bg-[#1E293B] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Account Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl bg-[#1E293B] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setAuthTab('register')}
                  className="text-xs text-sky-400 hover:underline cursor-pointer"
                >
                  Need to register a new account?
                </button>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {loginLoading ? 'Authenticating...' : 'SIGN IN & PROCEED TO CLINICS'}
                </button>
              </div>
            </form>
          ) : bookingSuccess ? (
            /* Booking Confirmation View */
            <div className="space-y-6">
              <div className="text-center bg-sky-950/40 border border-sky-800 p-6 rounded-2xl">
                <div className="w-12 h-12 bg-sky-500 text-slate-950 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg shadow-sky-500/20">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-slate-100">Consultation Booked Successfully!</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Your appointment request has been recorded in the local clinic database under your patient account.
                </p>

                {/* Appointment Number Display */}
                <div className="mt-4 p-4 bg-[#0F172A] rounded-xl border border-sky-800 inline-block text-center shadow-md">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    YOUR APPOINTMENT NUMBER
                  </span>
                  <div className="flex items-center justify-center space-x-2 mt-1">
                    <span className="text-2xl font-black text-sky-400 tracking-tight">
                      {bookingSuccess.appointment.appointment_number || (bookingSuccess.appointment as any).appointmentNumber}
                    </span>
                    <button
                      id="copy-app-no-btn"
                      onClick={() => copyAppointmentNumber(bookingSuccess.appointment.appointment_number || (bookingSuccess.appointment as any).appointmentNumber)}
                      className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-100 transition-colors"
                      title="Copy Appointment Number"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  {copiedCode && <span className="text-[10px] text-sky-400 font-bold block mt-1">Copied to clipboard!</span>}
                </div>
              </div>

              {/* Status & Fee info */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-amber-950/60 border border-amber-800 rounded-xl">
                  <span className="text-[10px] text-amber-400 uppercase font-bold block">Status</span>
                  <span className="text-slate-200 font-bold text-sm">
                    {bookingSuccess.appointment.status}
                  </span>
                </div>
                <div className="p-4 bg-sky-950/60 border border-sky-800 rounded-xl">
                  <span className="text-[10px] text-sky-400 uppercase font-bold block">Clinic & Fee</span>
                  <span className="text-slate-200 font-bold text-sm">
                    {bookingSuccess.appointment.clinic_name || (bookingSuccess.appointment as any).clinicName} - KSh {bookingSuccess.appointment.fee}
                  </span>
                </div>
              </div>

              {/* Payment instructions */}
              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    M-Pesa Payment Instructions
                  </span>
                </div>
                <p className="text-slate-300 whitespace-pre-wrap leading-relaxed bg-[#1E293B] p-3 rounded-lg text-[11px] border border-slate-800">
                  {bookingSuccess.paymentSettings.payment_instructions}
                </p>
              </div>

              {/* Print Action */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  id="print-booking-confirmation-btn"
                  onClick={() => onOpenPrint(bookingSuccess.appointment, bookingSuccess.paymentSettings)}
                  className="flex-1 flex items-center justify-center space-x-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs py-3 rounded-xl transition-all shadow-md cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>PRINT APPOINTMENT SLIP</span>
                </button>
                <button
                  id="done-booking-modal-btn"
                  onClick={onClose}
                  className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer border border-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            /* Registration & Booking Form */
            <form onSubmit={handleSubmitBooking} className="space-y-5">
              {/* Step 1: Patient Registration Details */}
              <div className="border-b border-slate-700/60 pb-5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center space-x-2">
                  <UserPlus className="w-4 h-4 text-sky-400" />
                  <span>1. Patient Registration Information *</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Full Name *</label>
                    <input
                      id="input-patient-fullname"
                      type="text"
                      required
                      placeholder="e.g. Mary Wanjiku"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Age *</label>
                      <input
                        id="input-patient-age"
                        type="number"
                        min="0"
                        max="120"
                        required
                        placeholder="e.g. 34"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Gender *</label>
                      <select
                        id="input-patient-gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                      >
                        <option value="Male" className="bg-slate-900 text-slate-100">Male</option>
                        <option value="Female" className="bg-slate-900 text-slate-100">Female</option>
                        <option value="Other" className="bg-slate-900 text-slate-100">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Phone Number *</label>
                    <input
                      id="input-patient-phone"
                      type="tel"
                      required
                      placeholder="e.g. 0712345678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Address / Location *</label>
                    <input
                      id="input-patient-address"
                      type="text"
                      required
                      placeholder="e.g. Nairobi, Kilimani"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                    />
                  </div>

                  {/* Create Password field if unauthenticated */}
                  {!currentPatient && (
                    <div className="sm:col-span-2 bg-[#0F172A] p-3.5 rounded-xl border border-sky-800/80">
                      <label className="block text-xs font-bold text-sky-300 mb-1 flex items-center space-x-1.5">
                        <Lock className="w-3.5 h-3.5 text-sky-400" />
                        <span>Create Patient Account Password *</span>
                      </label>
                      <p className="text-[11px] text-slate-400 mb-2">
                        Set a password to create your account. You will use your Phone + Password to log into your Patient Portal anytime.
                      </p>
                      <input
                        id="input-patient-password"
                        type="password"
                        required
                        placeholder="Create a secure password (min 4 characters)"
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl bg-[#1E293B] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Clinic & Service Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  2. Select Available Clinic / Service *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {services.map((svc) => (
                    <label
                      key={svc.id}
                      className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                        Number(selectedServiceId) === svc.id
                          ? 'border-sky-500 bg-sky-950/40 shadow-xs ring-1 ring-sky-500'
                          : 'border-slate-700/60 bg-[#0F172A] hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          type="radio"
                          name="service"
                          value={svc.id}
                          checked={Number(selectedServiceId) === svc.id}
                          onChange={() => setSelectedServiceId(svc.id)}
                          className="text-sky-500 focus:ring-sky-500"
                        />
                        <div>
                          <span className="block text-xs font-bold text-slate-100">{svc.name}</span>
                          <span className="text-[10px] text-slate-400">Consultation Fee</span>
                        </div>
                      </div>
                      <span className="text-sm font-black text-sky-400 font-sans">
                        KSh {svc.fee}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Fee Banner */}
              {selectedService && (
                <div className="p-3 bg-sky-950/40 border border-sky-800 rounded-xl flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-sky-400" />
                    <span className="font-semibold text-slate-200">
                      Selected: <strong className="text-sky-300">{selectedService.name}</strong>
                    </span>
                  </div>
                  <span className="font-black text-sky-400 text-sm">
                    Consultation Fee: KSh {selectedService.fee}
                  </span>
                </div>
              )}

              {/* Step 3: Appointment Date & Time Schedule */}
              <div className="border-t border-slate-700/60 pt-4">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                  3. Appointment Schedule *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Preferred Date *</label>
                    <input
                      id="input-patient-date"
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Preferred Time *</label>
                    <select
                      id="input-patient-time"
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 font-sans"
                    >
                      <option value="08:00 AM" className="bg-slate-900 text-slate-100">08:00 AM - Morning Slot</option>
                      <option value="09:00 AM" className="bg-slate-900 text-slate-100">09:00 AM - Morning Slot</option>
                      <option value="10:00 AM" className="bg-slate-900 text-slate-100">10:00 AM - Morning Slot</option>
                      <option value="11:00 AM" className="bg-slate-900 text-slate-100">11:00 AM - Morning Slot</option>
                      <option value="02:00 PM" className="bg-slate-900 text-slate-100">02:00 PM - Afternoon Slot</option>
                      <option value="03:00 PM" className="bg-slate-900 text-slate-100">03:00 PM - Afternoon Slot</option>
                      <option value="04:00 PM" className="bg-slate-900 text-slate-100">04:00 PM - Afternoon Slot</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Main Complaint */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Main Complaint / Reason for Consultation *
                </label>
                <textarea
                  id="input-patient-complaint"
                  rows={2}
                  required
                  placeholder="Describe your current symptoms or reason for visiting this clinic..."
                  value={mainComplaint}
                  onChange={(e) => setMainComplaint(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                />
              </div>

              {/* M-Pesa Payment Info */}
              <div className="bg-[#0F172A] p-4 rounded-xl border border-emerald-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">M-Pesa Payment Details</span>
                  </div>
                  <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">
                    SEND MONEY
                  </span>
                </div>

                <div className="p-3 bg-emerald-950/70 border border-emerald-800 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-300 uppercase font-bold block">M-Pesa Phone Number</span>
                    <span className="text-lg font-black text-white font-mono tracking-wide">0798271925</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-300 uppercase font-bold block">Consultation Fee</span>
                    <span className="text-base font-black text-emerald-400 font-mono">
                      KSh {selectedService ? selectedService.fee : '---'}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    M-Pesa Transaction Code (Optional now or enter after payment)
                  </label>
                  <p className="text-[11px] text-slate-400 mb-2">
                    Send consultation fee to <strong>0798271925</strong> via M-Pesa Send Money, then enter your code below (e.g. QFK81239X).
                  </p>
                  <input
                    id="input-patient-mpesa"
                    type="text"
                    placeholder="e.g. QFK81239X"
                    value={mpesaCode}
                    onChange={(e) => setMpesaCode(e.target.value.toUpperCase())}
                    className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-sky-400 placeholder-slate-600 focus:ring-2 focus:ring-sky-500 font-mono uppercase"
                  />
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-700/60">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="submit-booking-btn"
                  type="submit"
                  disabled={loading}
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs px-6 py-3 rounded-xl transition-all shadow-md shadow-sky-500/10 active:scale-98 cursor-pointer disabled:opacity-50"
                >
                  {loading
                    ? 'Registering & Booking...'
                    : !currentPatient
                    ? `REGISTER ACCOUNT & BOOK CLINIC (KSh ${selectedService.fee})`
                    : `SUBMIT & BOOK CLINIC (KSh ${selectedService.fee})`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
