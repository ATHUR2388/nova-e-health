import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, CheckCircle2, Printer, History, AlertCircle, Stethoscope, User, Calendar, Activity, Thermometer, Heart, Weight } from 'lucide-react';
import { Appointment, Consultation } from '../../types';
import { API } from '../../lib/api';

interface ConsultationRoomProps {
  appointmentId: number;
  onBack: () => void;
  onOpenPrint: (appointment: Appointment, consultation: Consultation | null) => void;
}

export const ConsultationRoom: React.FC<ConsultationRoomProps> = ({
  appointmentId,
  onBack,
  onOpenPrint
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [pastConsultations, setPastConsultations] = useState<Consultation[]>([]);
  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current');

  // Vitals & Notes State
  const [temperature, setTemperature] = useState<string>('36.6');
  const [bloodPressure, setBloodPressure] = useState<string>('120/80');
  const [pulseRate, setPulseRate] = useState<string>('72');
  const [respiratoryRate, setRespiratoryRate] = useState<string>('18');
  const [oxygenSaturation, setOxygenSaturation] = useState<string>('98');
  const [weight, setWeight] = useState<string>('70');

  const [historyNotes, setHistoryNotes] = useState<string>('');
  const [clinicalFindings, setClinicalFindings] = useState<string>('');
  const [assessmentDiagnosis, setAssessmentDiagnosis] = useState<string>('');
  const [investigations, setInvestigations] = useState<string>('');
  const [treatmentAdvice, setTreatmentAdvice] = useState<string>('');
  const [followUpDate, setFollowUpDate] = useState<string>('');
  const [doctorFeedback, setDoctorFeedback] = useState<string>('');

  useEffect(() => {
    loadAppointmentDetails();
  }, [appointmentId]);

  const loadAppointmentDetails = async () => {
    try {
      setLoading(true);
      const data = await API.getAppointmentDetails(appointmentId);
      setAppointment(data.appointment);
      setPastConsultations(data.pastConsultations || []);

      if (data.consultation) {
        const c = data.consultation;
        setTemperature(String(c.temperature || '36.6'));
        setBloodPressure(c.blood_pressure || '120/80');
        setPulseRate(String(c.pulse_rate || '72'));
        setRespiratoryRate(String(c.respiratory_rate || '18'));
        setOxygenSaturation(String(c.oxygen_saturation || '98'));
        setWeight(String(c.weight || '70'));

        setHistoryNotes(c.history_notes || '');
        setClinicalFindings(c.clinical_findings || '');
        setAssessmentDiagnosis(c.assessment_diagnosis || '');
        setInvestigations(c.investigations || '');
        setTreatmentAdvice(c.treatment_advice || '');
        setFollowUpDate(c.follow_up_date || '');
        setDoctorFeedback(c.doctor_feedback || '');
      } else {
        setHistoryNotes(data.appointment.main_complaint || '');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load consultation details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (complete: boolean) => {
    if (!appointment) return;
    setError('');
    setSuccessMsg('');

    try {
      setSaving(true);
      const res = await API.saveConsultation(appointment.id, {
        temperature: parseFloat(temperature) || 0,
        bloodPressure,
        pulseRate: parseInt(pulseRate, 10) || 0,
        respiratoryRate: parseInt(respiratoryRate, 10) || 0,
        oxygenSaturation: parseFloat(oxygenSaturation) || 0,
        weight: parseFloat(weight) || 0,
        historyNotes,
        clinicalFindings,
        assessmentDiagnosis,
        investigations,
        treatmentAdvice,
        followUpDate,
        doctorFeedback,
        complete
      });

      setSuccessMsg(res.message);
      // Reload appointment state
      loadAppointmentDetails();
    } catch (err: any) {
      setError(err.message || 'Failed to save consultation.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 font-medium">
        Loading patient clinical consultation record...
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="p-8 text-center text-rose-600">
        Appointment not found. <button onClick={onBack} className="underline font-bold">Return to Dashboard</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <button
          id="consultation-back-btn"
          onClick={onBack}
          className="flex items-center space-x-2 text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-slate-500">Status:</span>
          <span className={`text-xs px-3 py-1 rounded-full font-bold ${
            appointment.status === 'Completed' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' :
            'bg-blue-100 text-blue-900 border border-blue-300'
          }`}>
            {appointment.status}
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <button
            id="consultation-print-btn"
            onClick={() => onOpenPrint(appointment, {
              appointment_id: appointment.id,
              patient_id: appointment.patient_id,
              temperature: parseFloat(temperature) || 0,
              blood_pressure: bloodPressure,
              pulse_rate: parseInt(pulseRate, 10) || 0,
              respiratory_rate: parseInt(respiratoryRate, 10) || 0,
              oxygen_saturation: parseFloat(oxygenSaturation) || 0,
              weight: parseFloat(weight) || 0,
              history_notes: historyNotes,
              clinical_findings: clinicalFindings,
              assessment_diagnosis: assessmentDiagnosis,
              investigations,
              treatment_advice: treatmentAdvice,
              follow_up_date: followUpDate,
              doctor_feedback: doctorFeedback
            })}
            className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Clinical Record</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Patient Demographic Profile Card */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
          <div>
            <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider block">PATIENT CLINICAL RECORD</span>
            <h2 className="text-2xl font-black text-white">{appointment.full_name}</h2>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">APPOINTMENT NO</span>
            <span className="text-lg font-black text-teal-300 font-mono">{appointment.appointment_number}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block">Age / Gender</span>
            <span className="font-bold text-white">{appointment.age} yrs / {appointment.gender}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Phone Number</span>
            <span className="font-bold text-white">{appointment.phone}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Patient No</span>
            <span className="font-bold text-teal-300 font-mono">{appointment.patient_number || 'N/A'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Clinic Service</span>
            <span className="font-bold text-white">{appointment.clinic_name}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Consultation Fee</span>
            <span className="font-bold text-emerald-400">KSh {appointment.fee} (Paid)</span>
          </div>
          <div>
            <span className="text-slate-400 block">Address</span>
            <span className="font-bold text-slate-300 truncate block">{appointment.address}</span>
          </div>
        </div>

        <div className="mt-4 p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs">
          <span className="font-bold text-teal-400 uppercase tracking-wider text-[10px] block mb-0.5">
            Main Complaint / Reason for Visit
          </span>
          <p className="text-slate-200 italic">{appointment.main_complaint}</p>
        </div>
      </div>

      {/* Tabs: Active Consultation Form vs Medical History */}
      <div className="flex border-b border-slate-200 space-x-4">
        <button
          onClick={() => setActiveTab('current')}
          className={`pb-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'current'
              ? 'border-teal-500 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Active Clinical Form
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center space-x-1.5 ${
            activeTab === 'history'
              ? 'border-teal-500 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Patient Previous History ({pastConsultations.length})</span>
        </button>
      </div>

      {activeTab === 'current' ? (
        /* Clinical Consultation Form */
        <div className="space-y-6">
          {/* Section 1: Patient Vitals */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b pb-2 flex items-center space-x-2">
              <Activity className="w-4 h-4 text-teal-600" />
              <span>1. Patient Vital Signs</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <Thermometer className="w-3 h-3 text-rose-500" />
                  <span>Temp (°C)</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <Heart className="w-3 h-3 text-red-500" />
                  <span>BP (mmHg)</span>
                </label>
                <input
                  type="text"
                  value={bloodPressure}
                  onChange={(e) => setBloodPressure(e.target.value)}
                  placeholder="120/80"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Pulse (bpm)
                </label>
                <input
                  type="number"
                  value={pulseRate}
                  onChange={(e) => setPulseRate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Resp Rate (/min)
                </label>
                <input
                  type="number"
                  value={respiratoryRate}
                  onChange={(e) => setRespiratoryRate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  SpO2 (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={oxygenSaturation}
                  onChange={(e) => setOxygenSaturation(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center space-x-1">
                  <Weight className="w-3 h-3 text-slate-500" />
                  <span>Weight (kg)</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-slate-900 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Clinical Assessment & Notes */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b pb-2 flex items-center space-x-2">
              <Stethoscope className="w-4 h-4 text-teal-600" />
              <span>2. Clinical Notes & Assessment</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  History / Clinical Notes
                </label>
                <textarea
                  rows={3}
                  value={historyNotes}
                  onChange={(e) => setHistoryNotes(e.target.value)}
                  placeholder="Detailed patient medical history and current presentation..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Clinical Findings
                </label>
                <textarea
                  rows={3}
                  value={clinicalFindings}
                  onChange={(e) => setClinicalFindings(e.target.value)}
                  placeholder="Physical examination findings, chest auscultation, abdominal palpation, etc..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Assessment / Diagnosis *
                </label>
                <textarea
                  rows={3}
                  value={assessmentDiagnosis}
                  onChange={(e) => setAssessmentDiagnosis(e.target.value)}
                  placeholder="Primary clinical diagnosis or differential diagnosis..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-semibold text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Investigations Requested
                </label>
                <textarea
                  rows={3}
                  value={investigations}
                  onChange={(e) => setInvestigations(e.target.value)}
                  placeholder="Lab tests, blood sugar, chest X-ray, ECG requested..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Treatment & Patient Feedback */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b pb-2 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>3. Treatment Plan & Patient Feedback</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Treatment / Advice / Prescription *
                </label>
                <textarea
                  rows={3}
                  value={treatmentAdvice}
                  onChange={(e) => setTreatmentAdvice(e.target.value)}
                  placeholder="Prescribed medications, dosage instructions, and patient care advice..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Doctor's Feedback (Visible to Patient)
                </label>
                <textarea
                  rows={3}
                  value={doctorFeedback}
                  onChange={(e) => setDoctorFeedback(e.target.value)}
                  placeholder="Clear feedback instructions that the patient will see on their check status page..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-teal-50 text-slate-900 placeholder:text-slate-400 font-medium"
                />
              </div>
            </div>

            <div className="max-w-xs">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Follow-up Appointment Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 text-slate-900 bg-white"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 bg-white p-4 rounded-2xl border border-slate-200">
            <button
              id="save-draft-consultation-btn"
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="flex items-center space-x-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs px-5 py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>SAVE AS DRAFT</span>
            </button>

            <button
              id="complete-consultation-btn"
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="flex items-center space-x-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-xs px-6 py-3 rounded-xl transition-all shadow-sm active:scale-98 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>COMPLETE CONSULTATION</span>
            </button>
          </div>
        </div>
      ) : (
        /* Patient Past Medical History Tab */
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Previous Consultation Records for {appointment.full_name}
          </h3>

          {pastConsultations.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No previous consultation records found for this patient.
            </div>
          ) : (
            pastConsultations.map((c: any) => (
              <div key={c.id} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center border-b pb-2 text-xs">
                  <span className="font-bold text-teal-800">
                    {c.clinic_name} ({c.preferred_date})
                  </span>
                  <span className="font-mono text-slate-500">Appt: {c.appointment_number}</span>
                </div>

                <div className="grid grid-cols-6 gap-2 text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg text-center">
                  <div>Temp: <strong>{c.temperature}°C</strong></div>
                  <div>BP: <strong>{c.blood_pressure}</strong></div>
                  <div>Pulse: <strong>{c.pulse_rate}</strong></div>
                  <div>Resp: <strong>{c.respiratory_rate}</strong></div>
                  <div>SpO2: <strong>{c.oxygen_saturation}%</strong></div>
                  <div>Wt: <strong>{c.weight}kg</strong></div>
                </div>

                <div className="text-xs space-y-1.5">
                  <p><strong className="text-slate-800">Diagnosis:</strong> {c.assessment_diagnosis || 'N/A'}</p>
                  <p><strong className="text-slate-800">Treatment:</strong> {c.treatment_advice || 'N/A'}</p>
                  {c.doctor_feedback && (
                    <p><strong className="text-slate-800">Feedback:</strong> {c.doctor_feedback}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
