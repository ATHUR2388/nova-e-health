import React from 'react';
import { Printer, X, Stethoscope, ShieldCheck, Calendar, User, Phone, MapPin, FileText, CheckCircle2 } from 'lucide-react';
import { Appointment, Consultation, ClinicSettings, ReportData } from '../types';

interface PrintModalProps {
  type: 'appointment_confirmation' | 'consultation_record' | 'patient_feedback' | 'report';
  appointment?: Appointment;
  consultation?: Consultation | null;
  settings?: ClinicSettings;
  report?: ReportData;
  onClose: () => void;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  type,
  appointment,
  consultation,
  settings,
  report,
  onClose
}) => {
  const handlePrint = () => {
    window.print();
  };

  const clinicName = settings?.clinic_name || 'NOVA E-HEALTH CLINIC';
  const clinicPhone = settings?.clinic_phone || '0798271925';
  const clinicAddress = settings?.clinic_address || 'Medical Plaza, Nairobi, Kenya';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden border border-slate-200 my-8">
        {/* Modal Toolbar (hidden during print) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <Printer className="w-5 h-5 text-teal-400" />
            <h3 className="font-bold text-sm text-slate-100">
              Printable Document Preview
            </h3>
          </div>
          <div className="flex items-center space-x-3">
            <button
              id="print-document-action-btn"
              onClick={handlePrint}
              className="flex items-center space-x-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>PRINT NOW</span>
            </button>
            <button
              id="close-print-modal-btn"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Canvas */}
        <div id="printable-document-content" className="p-8 md:p-10 bg-white text-slate-900 font-sans print:p-0">
          {/* Header Branding */}
          <div className="border-b-2 border-slate-900 pb-6 mb-6 flex justify-between items-start">
            <div>
              <div className="flex items-center space-x-2">
                <Stethoscope className="w-6 h-6 text-teal-700" />
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {clinicName}
                </h1>
              </div>
              <p className="text-xs text-slate-600 mt-1">{clinicAddress} | Phone: {clinicPhone}</p>
              <p className="text-xs text-teal-700 font-semibold mt-0.5">"Your health, our priority."</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">Document Date</span>
              <span className="text-xs font-bold text-slate-800">
                {new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>

          {/* TYPE 1: APPOINTMENT CONFIRMATION */}
          {type === 'appointment_confirmation' && appointment && (
            <div>
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-6 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider block">APPOINTMENT NUMBER</span>
                  <span className="text-2xl font-black text-teal-950">{appointment.appointment_number}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-700 block">Status: {appointment.status}</span>
                  <span className="text-xs text-slate-600">Payment: {appointment.payment_status}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-6 text-xs">
                <div className="space-y-2 border-r border-slate-200 pr-4">
                  <h4 className="font-bold text-slate-900 border-b pb-1 text-sm">Patient Details</h4>
                  <p><span className="font-semibold text-slate-600">Patient No:</span> {appointment.patient_number || 'N/A'}</p>
                  <p><span className="font-semibold text-slate-600">Full Name:</span> {appointment.full_name}</p>
                  <p><span className="font-semibold text-slate-600">Age / Gender:</span> {appointment.age} yrs / {appointment.gender}</p>
                  <p><span className="font-semibold text-slate-600">Phone:</span> {appointment.phone}</p>
                  <p><span className="font-semibold text-slate-600">Address:</span> {appointment.address}</p>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 border-b pb-1 text-sm">Consultation Details</h4>
                  <p><span className="font-semibold text-slate-600">Clinic:</span> {appointment.clinic_name}</p>
                  <p><span className="font-semibold text-slate-600">Consultation Fee:</span> KSh {appointment.fee}</p>
                  <p><span className="font-semibold text-slate-600">Preferred Date:</span> {appointment.preferred_date}</p>
                  <p><span className="font-semibold text-slate-600">Preferred Time:</span> {appointment.preferred_time}</p>
                  <p><span className="font-semibold text-slate-600">M-Pesa Ref:</span> {appointment.mpesa_code || 'Pending'}</p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
                <h4 className="text-xs font-bold text-slate-900 mb-1">Reason for Consultation / Main Complaint</h4>
                <p className="text-xs text-slate-700 italic">{appointment.main_complaint}</p>
              </div>

              <div className="border-t pt-4 text-xs text-slate-500 flex justify-between items-center">
                <p>Present this appointment slip at the clinic reception on your appointment day.</p>
                <p className="font-bold">NOVA E-HEALTH</p>
              </div>
            </div>
          )}

          {/* TYPE 2: CONSULTATION RECORD */}
          {type === 'consultation_record' && appointment && (
            <div>
              <div className="bg-slate-900 text-white rounded-xl p-4 mb-6 flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold">OFFICIAL CLINICAL CONSULTATION RECORD</h2>
                  <p className="text-xs text-teal-300">Appointment No: {appointment.appointment_number}</p>
                </div>
                <div className="text-right text-xs">
                  <p>Clinic: <span className="font-bold">{appointment.clinic_name}</span></p>
                  <p>Date: {appointment.preferred_date}</p>
                </div>
              </div>

              {/* Patient Header */}
              <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6 text-xs">
                <div>
                  <p className="font-semibold text-slate-500">Patient Name</p>
                  <p className="font-bold text-slate-900 text-sm">{appointment.full_name}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500">Age / Gender</p>
                  <p className="font-bold text-slate-900">{appointment.age} yrs / {appointment.gender}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500">Phone & Patient No</p>
                  <p className="font-bold text-slate-900">{appointment.phone} ({appointment.patient_number})</p>
                </div>
              </div>

              {/* Vitals Grid */}
              <div className="mb-6">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 border-b pb-1">Clinical Vitals</h3>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 text-center text-xs">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <span className="text-[10px] text-slate-500 block">Temp</span>
                    <span className="font-bold">{consultation?.temperature || '--'} °C</span>
                  </div>
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <span className="text-[10px] text-slate-500 block">BP</span>
                    <span className="font-bold">{consultation?.blood_pressure || '--'}</span>
                  </div>
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <span className="text-[10px] text-slate-500 block">Pulse</span>
                    <span className="font-bold">{consultation?.pulse_rate || '--'} bpm</span>
                  </div>
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <span className="text-[10px] text-slate-500 block">Resp Rate</span>
                    <span className="font-bold">{consultation?.respiratory_rate || '--'} /min</span>
                  </div>
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <span className="text-[10px] text-slate-500 block">SpO2</span>
                    <span className="font-bold">{consultation?.oxygen_saturation || '--'} %</span>
                  </div>
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <span className="text-[10px] text-slate-500 block">Weight</span>
                    <span className="font-bold">{consultation?.weight || '--'} kg</span>
                  </div>
                </div>
              </div>

              {/* Notes & Diagnosis */}
              <div className="space-y-4 text-xs mb-8">
                <div>
                  <h4 className="font-bold text-slate-900 border-b pb-1">Clinical History / Complaint</h4>
                  <p className="text-slate-700 mt-1">{consultation?.history_notes || appointment.main_complaint}</p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 border-b pb-1">Clinical Findings</h4>
                  <p className="text-slate-700 mt-1">{consultation?.clinical_findings || 'N/A'}</p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 border-b pb-1">Assessment / Diagnosis</h4>
                  <p className="text-slate-900 font-semibold mt-1 bg-teal-50/50 p-2 rounded border border-teal-100">
                    {consultation?.assessment_diagnosis || 'Under Evaluation'}
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 border-b pb-1">Treatment & Medical Advice</h4>
                  <p className="text-slate-800 font-medium mt-1 whitespace-pre-wrap">{consultation?.treatment_advice || 'None specified'}</p>
                </div>
                {consultation?.doctor_feedback && (
                  <div>
                    <h4 className="font-bold text-slate-900 border-b pb-1">Doctor's Feedback</h4>
                    <p className="text-slate-700 mt-1">{consultation.doctor_feedback}</p>
                  </div>
                )}
                {consultation?.follow_up_date && (
                  <div>
                    <h4 className="font-bold text-slate-900 border-b pb-1">Follow-up Date</h4>
                    <p className="text-teal-800 font-bold mt-1">{consultation.follow_up_date}</p>
                  </div>
                )}
              </div>

              <div className="border-t pt-8 flex justify-between items-end text-xs">
                <div>
                  <p className="text-slate-500">Record Generated on {new Date().toLocaleDateString()}</p>
                  <p className="text-[10px] text-slate-400">NOVA E-HEALTH LOCAL CLINIC SYSTEM</p>
                </div>
                <div className="text-center border-t border-slate-400 pt-2 px-8">
                  <p className="font-bold text-slate-900">Attending Physician Signature</p>
                  <p className="text-[10px] text-slate-500">Dr. Nova (Lead Physician)</p>
                </div>
              </div>
            </div>
          )}

          {/* TYPE 3: PATIENT FEEDBACK SUMMARY */}
          {type === 'patient_feedback' && appointment && (
            <div>
              <div className="bg-teal-900 text-white rounded-xl p-5 mb-6">
                <h2 className="text-xl font-black">PATIENT CONSULTATION FEEDBACK & ADVICE</h2>
                <p className="text-xs text-teal-200 mt-0.5">Appointment Number: {appointment.appointment_number}</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6 text-xs grid grid-cols-2 gap-4">
                <div>
                  <p><span className="font-bold">Patient Name:</span> {appointment.full_name}</p>
                  <p><span className="font-bold">Clinic:</span> {appointment.clinic_name}</p>
                </div>
                <div>
                  <p><span className="font-bold">Date:</span> {appointment.preferred_date}</p>
                  <p><span className="font-bold">Consultation Fee:</span> Paid (KSh {appointment.fee})</p>
                </div>
              </div>

              <div className="space-y-5 text-xs mb-8">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <h3 className="font-bold text-slate-900 text-sm border-b pb-1.5 mb-2 text-teal-800">
                    Doctor's Advice & Treatment Plan
                  </h3>
                  <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {consultation?.treatment_advice || 'No treatment instructions specified.'}
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <h3 className="font-bold text-slate-900 text-sm border-b pb-1.5 mb-2 text-slate-800">
                    Doctor's Feedback
                  </h3>
                  <p className="text-slate-700 leading-relaxed">
                    {consultation?.doctor_feedback || 'No additional feedback recorded.'}
                  </p>
                </div>

                {consultation?.follow_up_date && (
                  <div className="bg-teal-50 border border-teal-200 p-3.5 rounded-xl text-teal-900">
                    <span className="font-bold block text-xs">Recommended Follow-up Date:</span>
                    <span className="text-sm font-black">{consultation.follow_up_date}</span>
                  </div>
                )}
              </div>

              <div className="border-t pt-4 text-xs text-slate-500 text-center">
                <p>Thank you for visiting {clinicName}. Please follow the doctor's recommendations.</p>
              </div>
            </div>
          )}

          {/* TYPE 4: CLINIC REPORTS */}
          {type === 'report' && report && (
            <div>
              <div className="bg-slate-900 text-white rounded-xl p-5 mb-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-xl font-black uppercase tracking-tight">
                      {report.reportType} CLINICAL REPORT
                    </h2>
                    <p className="text-xs text-teal-300">Period Date: {report.reportDate}</p>
                  </div>
                  <div className="bg-teal-500 text-slate-950 font-black text-sm px-3.5 py-1.5 rounded-lg">
                    TOTAL REVENUE: KSh {report.metrics.totalRevenue.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6 text-center text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase block font-semibold">Total Appointments</span>
                  <span className="text-lg font-black text-slate-900">{report.metrics.numberAppointments}</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900">
                  <span className="text-[10px] uppercase block font-semibold">Completed</span>
                  <span className="text-lg font-black">{report.metrics.completedConsultations}</span>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900">
                  <span className="text-[10px] uppercase block font-semibold">Pending Pay</span>
                  <span className="text-lg font-black">{report.metrics.pendingPayments}</span>
                </div>
                <div className="p-3 bg-teal-50 rounded-xl border border-teal-200 text-teal-900">
                  <span className="text-[10px] uppercase block font-semibold">Confirmed Pay</span>
                  <span className="text-lg font-black">{report.metrics.confirmedPayments}</span>
                </div>
                <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900">
                  <span className="text-[10px] uppercase block font-semibold">Cancelled</span>
                  <span className="text-lg font-black">{report.metrics.cancelledAppointments}</span>
                </div>
              </div>

              {/* Clinic Revenue Breakdown */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 border-b pb-1">
                  Revenue Breakdown by Clinic (KSh)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Outpatient Clinic</span>
                    <span className="font-bold text-slate-900">KSh {report.metrics.revenueOutpatient.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Chest Clinic</span>
                    <span className="font-bold text-slate-900">KSh {report.metrics.revenueChest.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Diabetes Clinic</span>
                    <span className="font-bold text-slate-900">KSh {report.metrics.revenueDiabetes.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Hypertension Clinic</span>
                    <span className="font-bold text-slate-900">KSh {report.metrics.revenueHypertension.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Appointments Summary Table */}
              <div className="mb-6">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 border-b pb-1">
                  Appointments List ({report.appointments.length})
                </h3>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300">
                      <th className="p-2 font-bold">Appt #</th>
                      <th className="p-2 font-bold">Patient</th>
                      <th className="p-2 font-bold">Clinic</th>
                      <th className="p-2 font-bold">Fee</th>
                      <th className="p-2 font-bold">Status</th>
                      <th className="p-2 font-bold">Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.appointments.map((a) => (
                      <tr key={a.id} className="border-b border-slate-200">
                        <td className="p-2 font-bold">{a.appointment_number}</td>
                        <td className="p-2">{a.full_name}</td>
                        <td className="p-2">{a.clinic_name}</td>
                        <td className="p-2 font-semibold">KSh {a.fee}</td>
                        <td className="p-2">{a.status}</td>
                        <td className="p-2">{a.payment_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t pt-4 text-xs text-slate-500 flex justify-between items-center">
                <p>Report generated by Doctor/Administrator</p>
                <p className="font-bold">NOVA E-HEALTH LOCAL SYSTEM</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
