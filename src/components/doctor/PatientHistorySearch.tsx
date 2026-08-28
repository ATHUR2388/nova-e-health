import React, { useState } from 'react';
import { Search, UserCheck, Calendar, Phone, MapPin, FileText, Activity, ChevronRight } from 'lucide-react';
import { Patient, Appointment, Consultation } from '../../types';
import { API } from '../../lib/api';

interface PatientHistorySearchProps {
  onOpenConsultation: (appointmentId: number) => void;
}

export const PatientHistorySearch: React.FC<PatientHistorySearchProps> = ({ onOpenConsultation }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientHistory, setPatientHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    try {
      setLoading(true);
      setSelectedPatient(null);
      const list = await API.searchPatients(query.trim());
      setPatients(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPatient = async (pat: Patient) => {
    try {
      setSelectedPatient(pat);
      setHistoryLoading(true);
      const res = await API.getPatientHistory(pat.id);
      setPatientHistory(res.history || []);
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Search Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Patient Records & Medical History Search</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Search patient records by Patient Name, Phone Number, Patient Number (PAT-XXXXXX), or Appointment Number (NEH-XXXXXX).
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <input
              id="patient-search-input"
              type="text"
              placeholder="Enter Patient Name, Phone, PAT-000001, or NEH-000001..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full text-xs p-3.5 pl-10 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white text-slate-900 placeholder:text-slate-400"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
          </div>
          <button
            id="patient-search-btn"
            type="submit"
            disabled={loading}
            className="bg-slate-900 hover:bg-teal-600 text-white font-bold text-xs px-6 py-3.5 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'SEARCH PATIENT'}
          </button>
        </form>
      </div>

      {/* Main Results Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Search Results List */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b pb-2">
            Matching Patients ({patients.length})
          </h3>

          {patients.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              Enter a search query above to find patient history.
            </p>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {patients.map((p) => (
                <div
                  key={p.id}
                  onClick={() => handleSelectPatient(p)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    selectedPatient?.id === p.id
                      ? 'bg-teal-50 border-teal-500 shadow-2xs'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">{p.full_name}</span>
                    <span className="text-[11px] text-slate-500 block">
                      {p.gender}, {p.age} yrs | {p.phone}
                    </span>
                    <span className="text-[10px] text-teal-700 font-mono font-semibold">
                      {p.patient_number}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Selected Patient Chronological Timeline */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
          {selectedPatient ? (
            <div>
              {/* Selected Patient Header */}
              <div className="bg-slate-900 text-white p-5 rounded-xl mb-6 flex flex-wrap justify-between items-center gap-3">
                <div>
                  <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider block">SELECTED PATIENT</span>
                  <h3 className="text-xl font-extrabold">{selectedPatient.full_name}</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {selectedPatient.gender}, {selectedPatient.age} years | Phone: {selectedPatient.phone}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-teal-300 bg-slate-800 px-3 py-1 rounded-md border border-slate-700">
                    {selectedPatient.patient_number}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-1">{selectedPatient.address}</p>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4 border-b pb-1">
                Consultation Records (Chronological Order)
              </h4>

              {historyLoading ? (
                <p className="text-xs text-slate-500 py-6 text-center">Loading chronological consultation logs...</p>
              ) : patientHistory.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No consultation history records for this patient.</p>
              ) : (
                <div className="space-y-4">
                  {patientHistory.map((item) => (
                    <div key={item.id} className="border border-slate-200 rounded-2xl p-5 hover:border-teal-300 transition-colors bg-slate-50/50 space-y-3">
                      <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-2 text-xs">
                        <div className="flex items-center space-x-2">
                          <span className="font-extrabold text-slate-900">{item.clinic_name}</span>
                          <span className="text-slate-400">|</span>
                          <span className="font-semibold text-teal-800">{item.preferred_date} ({item.preferred_time})</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-slate-500 text-[11px]">{item.appointment_number}</span>
                          <button
                            onClick={() => onOpenConsultation(item.id)}
                            className="bg-slate-900 hover:bg-teal-600 text-white font-bold text-[10px] px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                          >
                            Open Record
                          </button>
                        </div>
                      </div>

                      {/* Vitals summary if consultation completed */}
                      {item.temperature > 0 && (
                        <div className="grid grid-cols-6 gap-2 text-[10px] bg-white p-2 rounded-lg border border-slate-200 text-center font-mono">
                          <div>Temp: <strong>{item.temperature}°C</strong></div>
                          <div>BP: <strong>{item.blood_pressure}</strong></div>
                          <div>Pulse: <strong>{item.pulse_rate}</strong></div>
                          <div>Resp: <strong>{item.respiratory_rate}</strong></div>
                          <div>SpO2: <strong>{item.oxygen_saturation}%</strong></div>
                          <div>Wt: <strong>{item.weight}kg</strong></div>
                        </div>
                      )}

                      <div className="text-xs space-y-1.5 text-slate-700">
                        <p><strong className="text-slate-900">Complaint:</strong> {item.main_complaint}</p>
                        {item.assessment_diagnosis && (
                          <p><strong className="text-slate-900">Diagnosis:</strong> <span className="font-semibold text-teal-900">{item.assessment_diagnosis}</span></p>
                        )}
                        {item.treatment_advice && (
                          <p><strong className="text-slate-900">Treatment:</strong> {item.treatment_advice}</p>
                        )}
                        {item.doctor_feedback && (
                          <p><strong className="text-slate-900">Doctor Feedback:</strong> {item.doctor_feedback}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <UserCheck className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">Select a patient from the search results to view full medical history.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
