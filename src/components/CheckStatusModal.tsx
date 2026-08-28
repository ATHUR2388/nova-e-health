import React, { useState } from 'react';
import { X, Search, ShieldCheck, Printer, AlertCircle, FileText, CheckCircle2, Clock, DollarSign } from 'lucide-react';
import { Appointment, Consultation, ClinicSettings } from '../types';
import { API } from '../lib/api';

interface CheckStatusModalProps {
  onClose: () => void;
  onOpenPrint: (appointment: Appointment, consultation: Consultation | null, settings: ClinicSettings) => void;
}

export const CheckStatusModal: React.FC<CheckStatusModalProps> = ({ onClose, onOpenPrint }) => {
  const [appointmentNumber, setAppointmentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [result, setResult] = useState<{
    appointment: Appointment;
    consultation: Consultation | null;
    paymentSettings: ClinicSettings;
  } | null>(null);

  const [mpesaInput, setMpesaInput] = useState('');
  const [mpesaUpdating, setMpesaUpdating] = useState(false);
  const [mpesaSuccessMsg, setMpesaSuccessMsg] = useState('');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMpesaSuccessMsg('');

    if (!appointmentNumber.trim() || !phone.trim()) {
      setError('Please enter both the Appointment Number and Phone Number.');
      return;
    }

    try {
      setLoading(true);
      const data = await API.lookupAppointment(appointmentNumber.trim(), phone.trim());
      setResult(data);
      if (data.appointment.mpesa_code) {
        setMpesaInput(data.appointment.mpesa_code);
      }
    } catch (err: any) {
      setResult(null);
      setError(err.message || 'Lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMpesa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mpesaInput.trim() || !result) return;

    try {
      setMpesaUpdating(true);
      await API.updateMpesaCode(result.appointment.appointment_number, phone.trim(), mpesaInput.trim());
      setMpesaSuccessMsg('M-Pesa transaction code updated successfully! The doctor will verify it shortly.');
      // Refresh lookup
      const updated = await API.lookupAppointment(result.appointment.appointment_number, phone.trim());
      setResult(updated);
    } catch (err: any) {
      setError(err.message || 'Failed to update M-Pesa code.');
    } finally {
      setMpesaUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#1E293B] rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-700/60 my-8 text-slate-100">
        {/* Header */}
        <div className="bg-[#111827] text-white p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-sky-500 text-slate-950 p-2 rounded-xl font-bold shadow-md shadow-sky-500/20">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-white font-sans">
                Check Appointment & Patient Feedback
              </h2>
              <p className="text-xs text-slate-400">Secure Consultation Status Portal</p>
            </div>
          </div>
          <button
            id="close-status-modal-btn"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 md:p-8">
          {/* Privacy Security Banner */}
          <div className="mb-6 p-3 bg-sky-950/40 border border-sky-800 rounded-xl flex items-center space-x-2 text-xs text-sky-200">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              <strong>Privacy Protection Active:</strong> For patient confidentiality, both Appointment Number and registered Phone Number are required.
            </span>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Search Form */}
          <form onSubmit={handleLookup} className="space-y-4 mb-6 bg-[#0F172A] p-4 rounded-xl border border-slate-700/60">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Appointment Number *
                </label>
                <input
                  id="lookup-app-no-input"
                  type="text"
                  required
                  placeholder="e.g. NEH-000001"
                  value={appointmentNumber}
                  onChange={(e) => setAppointmentNumber(e.target.value.toUpperCase())}
                  className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-sky-400 focus:ring-2 focus:ring-sky-500 font-mono uppercase focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Registered Phone Number *
                </label>
                <input
                  id="lookup-phone-input"
                  type="tel"
                  required
                  placeholder="e.g. 0712345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>
            </div>

            <button
              id="submit-lookup-btn"
              type="submit"
              disabled={loading}
              className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs py-3 rounded-xl transition-all cursor-pointer shadow-md shadow-sky-500/10 disabled:opacity-50"
            >
              {loading ? 'Verifying Credentials...' : 'VERIFY & VIEW STATUS'}
            </button>
          </form>

          {/* Results Display */}
          {result && (
            <div className="space-y-6 pt-4 border-t border-slate-700/60">
              {/* Patient & Appointment Summary Card */}
              <div className="bg-[#0F172A] text-white p-5 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] text-sky-400 font-bold uppercase tracking-wider block">
                      APPOINTMENT ID
                    </span>
                    <span className="text-xl font-black text-white font-mono">
                      {result.appointment.appointment_number}
                    </span>
                  </div>
                  <div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      result.appointment.status === 'Completed' ? 'bg-emerald-500 text-slate-950' :
                      result.appointment.status === 'In Consultation' ? 'bg-blue-500 text-white' :
                      result.appointment.status === 'Waiting' ? 'bg-indigo-500 text-white' :
                      result.appointment.status === 'Payment Confirmed' ? 'bg-sky-500 text-slate-950' :
                      result.appointment.status === 'CANCELLED' || result.appointment.status === 'Cancelled' ? 'bg-rose-500 text-white' :
                      'bg-amber-500 text-slate-950'
                    }`}>
                      STATUS: {result.appointment.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Cancel Appointment Button in Lookup Result */}
                {result.appointment.status !== 'Completed' && result.appointment.status !== 'In Consultation' && result.appointment.status !== 'CANCELLED' && result.appointment.status !== 'Cancelled' && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
                        try {
                          await API.cancelPublicAppointment(result.appointment.appointment_number, phone.trim());
                          alert('Appointment cancelled successfully.');
                          const updated = await API.lookupAppointment(result.appointment.appointment_number, phone.trim());
                          setResult(updated);
                        } catch (err: any) {
                          alert(err.message || 'Failed to cancel appointment.');
                        }
                      }}
                      className="text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-950/60 border border-rose-800 px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel This Appointment</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div>
                    <span className="text-slate-400 block">Patient Name</span>
                    <span className="font-bold text-white">{result.appointment.full_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Clinic Service</span>
                    <span className="font-bold text-white">{result.appointment.clinic_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Consultation Fee</span>
                    <span className="font-bold text-sky-400">KSh {result.appointment.fee}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Scheduled Date/Time</span>
                    <span className="font-bold text-slate-200">{result.appointment.preferred_date} at {result.appointment.preferred_time}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Payment Verification</span>
                    <span className={`font-bold ${result.appointment.payment_status === 'PAYMENT CONFIRMED' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {result.appointment.payment_status}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">M-Pesa Reference</span>
                    <span className="font-mono text-slate-200">{result.appointment.mpesa_code || 'None'}</span>
                  </div>
                </div>
              </div>

              {/* M-Pesa Code update block if payment is pending */}
              {result.appointment.payment_status === 'PAYMENT PENDING' && (
                <div className="bg-amber-950/60 border border-amber-800 p-4 rounded-xl text-xs space-y-3">
                  <div className="flex items-center space-x-2 text-amber-300 font-bold">
                    <DollarSign className="w-4 h-4 text-amber-400" />
                    <span>Payment Pending - M-Pesa Verification Needed</span>
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    Send Money to M-Pesa Phone Number: <strong className="text-emerald-400 font-mono text-xs">0798271925</strong>
                  </p>
                  {mpesaSuccessMsg && (
                    <div className="p-2.5 bg-emerald-950 text-emerald-200 border border-emerald-800 rounded-lg text-xs">
                      {mpesaSuccessMsg}
                    </div>
                  )}
                  <form onSubmit={handleUpdateMpesa} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter M-Pesa Reference Code"
                      value={mpesaInput}
                      onChange={(e) => setMpesaInput(e.target.value.toUpperCase())}
                      className="flex-1 text-xs p-2.5 rounded-lg border border-slate-700 font-mono uppercase bg-[#0F172A] text-sky-400 focus:outline-hidden"
                    />
                    <button
                      type="submit"
                      disabled={mpesaUpdating}
                      className="bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold px-4 py-2.5 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {mpesaUpdating ? 'Saving...' : 'Submit Code'}
                    </button>
                  </form>
                </div>
              )}

              {/* DOCTOR'S FEEDBACK SECTION (Visible when consultation completed or saved) */}
              {result.consultation ? (
                <div className="bg-emerald-950/40 border border-emerald-800 p-5 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between border-b border-emerald-800/80 pb-3">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-5 h-5 text-emerald-400" />
                      <h3 className="font-extrabold text-slate-100 text-sm">
                        Doctor's Feedback & Medical Advice
                      </h3>
                    </div>
                    <button
                      id="print-patient-feedback-btn"
                      onClick={() => onOpenPrint(result.appointment, result.consultation, result.paymentSettings)}
                      className="flex items-center space-x-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-lg shadow-sm transition-all cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Summary</span>
                    </button>
                  </div>

                  {result.consultation.treatment_advice && (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 block mb-1">
                        Prescribed Treatment & Advice
                      </span>
                      <p className="text-xs text-slate-100 bg-[#0F172A] p-3.5 rounded-xl border border-emerald-800/80 whitespace-pre-wrap leading-relaxed">
                        {result.consultation.treatment_advice}
                      </p>
                    </div>
                  )}

                  {result.consultation.doctor_feedback && (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 block mb-1">
                        Doctor's Clinical Notes & Remarks
                      </span>
                      <p className="text-xs text-slate-200 bg-[#0F172A] p-3.5 rounded-xl border border-emerald-800/80 leading-relaxed">
                        {result.consultation.doctor_feedback}
                      </p>
                    </div>
                  )}

                  {result.consultation.follow_up_date && (
                    <div className="p-3 bg-[#0F172A] border border-emerald-800 rounded-xl flex items-center justify-between text-xs text-emerald-200 font-semibold">
                      <span>Follow-up Appointment Date:</span>
                      <span className="font-black text-sm text-emerald-400">{result.consultation.follow_up_date}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-5 bg-[#0F172A] border border-slate-700/60 rounded-2xl text-center text-xs text-slate-400 space-y-1">
                  <Clock className="w-6 h-6 text-slate-500 mx-auto" />
                  <p className="font-bold text-slate-200">Doctor's Feedback Pending</p>
                  <p className="text-slate-400">
                    {result.appointment.status === 'Completed'
                      ? 'The doctor has marked your consultation complete. Feedback will appear here.'
                      : 'Doctor feedback will be available here after your consultation is complete.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
