import React, { useState, useEffect } from 'react';
import {
  Calendar, CheckCircle2, Clock, DollarSign, UserCheck, Search, Filter,
  Stethoscope, AlertCircle, RefreshCw, ChevronRight, Settings, FileText,
  ShieldCheck, XCircle, ArrowUpRight
} from 'lucide-react';
import { DashboardMetrics, Appointment, DoctorSession, ReportData } from '../../types';
import { API } from '../../lib/api';
import { ConsultationRoom } from './ConsultationRoom';
import { PatientHistorySearch } from './PatientHistorySearch';
import { ReportsView } from './ReportsView';
import { ClinicSettingsView } from './ClinicSettingsView';

interface DoctorDashboardProps {
  doctor: DoctorSession;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenPrintConsultation: (appointment: Appointment, consultation: any) => void;
  onOpenPrintReport: (report: ReportData) => void;
}

export const DoctorDashboard: React.FC<DoctorDashboardProps> = ({
  doctor,
  activeTab,
  setActiveTab,
  onOpenPrintConsultation,
  onOpenPrintReport
}) => {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    todayAppointments: 0,
    pendingPayments: 0,
    confirmedAppointments: 0,
    patientsWaiting: 0,
    completedConsultations: 0,
    todayRevenue: 0,
  });

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Active consultation selection
  const [activeConsultationId, setActiveConsultationId] = useState<number | null>(null);

  // Payment Verification Modal State
  const [verifyingAppt, setVerifyingAppt] = useState<Appointment | null>(null);
  const [mpesaInput, setMpesaInput] = useState<string>('');
  const [verifyingLoading, setVerifyingLoading] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, [statusFilter, dateFilter]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const dash = await API.getDashboardMetrics();
      setMetrics(dash.metrics);

      const appts = await API.getAppointments(statusFilter, dateFilter, searchTerm);
      setAppointments(appts);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const appts = await API.getAppointments(statusFilter, dateFilter, searchTerm);
      setAppointments(appts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPayment = async (paymentStatus: 'PAYMENT CONFIRMED' | 'PAYMENT PENDING') => {
    if (!verifyingAppt) return;
    try {
      setVerifyingLoading(true);
      await API.updatePaymentStatus(verifyingAppt.id, paymentStatus, mpesaInput.trim());
      setVerifyingAppt(null);
      loadDashboardData();
    } catch (err: any) {
      alert(err.message || 'Payment verification failed');
    } finally {
      setVerifyingLoading(false);
    }
  };

  const handleQuickStatusChange = async (apptId: number, newStatus: string) => {
    try {
      await API.updateAppointmentStatus(apptId, newStatus);
      loadDashboardData();
    } catch (err: any) {
      alert(err.message || 'Status change failed');
    }
  };

  if (activeConsultationId) {
    return (
      <ConsultationRoom
        appointmentId={activeConsultationId}
        onBack={() => {
          setActiveConsultationId(null);
          loadDashboardData();
        }}
        onOpenPrint={(appointment, consultation) => onOpenPrintConsultation(appointment, consultation)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Doctor Portal Navigation Bar */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-md border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-teal-500 text-slate-950 rounded-xl font-bold">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">Doctor Consultation Management Portal</h2>
            <p className="text-xs text-slate-400">Attending Doctor: <span className="text-teal-300 font-bold">{doctor.fullName}</span></p>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div className="flex bg-slate-950 p-1 rounded-xl text-xs font-bold border border-slate-800 overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer ${
              activeTab === 'dashboard' ? 'bg-teal-500 text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            Appointments & Dashboard
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer ${
              activeTab === 'history' ? 'bg-teal-500 text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            Patient Medical Records
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer ${
              activeTab === 'reports' ? 'bg-teal-500 text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            Reports & Financials
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer ${
              activeTab === 'settings' ? 'bg-teal-500 text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            Clinic Settings
          </button>
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <>
          {/* Metrics Overview Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* Today's Appointments */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Today's Appts</span>
              <span className="text-2xl font-black text-slate-900">{metrics.todayAppointments}</span>
            </div>

            {/* Pending Payments */}
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-amber-800 uppercase font-bold block mb-1">Pending Payments</span>
              <span className="text-2xl font-black text-amber-950">{metrics.pendingPayments}</span>
            </div>

            {/* Confirmed Appointments */}
            <div className="bg-teal-50 border border-teal-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-teal-800 uppercase font-bold block mb-1">Confirmed</span>
              <span className="text-2xl font-black text-teal-950">{metrics.confirmedAppointments}</span>
            </div>

            {/* Patients Waiting */}
            <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-indigo-800 uppercase font-bold block mb-1">Patients Waiting</span>
              <span className="text-2xl font-black text-indigo-950">{metrics.patientsWaiting}</span>
            </div>

            {/* Completed Consultations */}
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-emerald-800 uppercase font-bold block mb-1">Completed</span>
              <span className="text-2xl font-black text-emerald-950">{metrics.completedConsultations}</span>
            </div>

            {/* Today's Revenue */}
            <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-teal-400 uppercase font-bold block mb-1">Today's Revenue</span>
              <span className="text-xl font-black font-sans text-white">
                KSh {metrics.todayRevenue.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Appointments Filtering & Search Header */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900">Appointments Filter & Management</h3>
              </div>

              <button
                onClick={loadDashboardData}
                className="flex items-center space-x-1.5 text-xs text-slate-600 hover:text-slate-900 font-medium"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh List</span>
              </button>
            </div>

            {/* Status Filter Tabs Required by Prompt */}
            <div className="flex flex-wrap gap-2">
              {['All', 'Pending Payment', 'Confirmed', 'Waiting', 'In Consultation', 'Completed', 'Cancelled'].map((st) => (
                <button
                  key={st}
                  id={`filter-status-${st.toLowerCase().replace(/\s+/g, '-')}-btn`}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Date Picker & Search Input */}
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Filter Date</label>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white text-slate-900"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Search Appointments</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Search by Patient Name, Phone, Appointment No..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    className="bg-slate-900 hover:bg-teal-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    Search
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Appointments Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Appointments List ({appointments.length})
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-500 font-medium text-xs">
                Loading clinic appointments...
              </div>
            ) : appointments.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                No appointments found matching the selected filter criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Appt No</th>
                      <th className="p-3">Patient Name</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Clinic Service</th>
                      <th className="p-3">Fee</th>
                      <th className="p-3">Payment Status</th>
                      <th className="p-3">Appointment Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {appointments.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-mono font-bold text-teal-800">
                          {a.appointment_number}
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-slate-900 block">{a.full_name}</span>
                          <span className="text-[10px] text-slate-500">{a.gender}, {a.age} yrs</span>
                        </td>
                        <td className="p-3 text-slate-600">{a.phone}</td>
                        <td className="p-3 font-medium text-slate-800">{a.clinic_name}</td>
                        <td className="p-3 font-bold text-slate-900">KSh {a.fee}</td>
                        <td className="p-3">
                          <button
                            onClick={() => {
                              setVerifyingAppt(a);
                              setMpesaInput(a.mpesa_code || '');
                            }}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase cursor-pointer ${
                              a.payment_status === 'PAYMENT CONFIRMED'
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse'
                            }`}
                            title="Click to Verify/Change Payment"
                          >
                            {a.payment_status}
                          </button>
                        </td>
                        <td className="p-3">
                          <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                            a.status === 'Completed' ? 'bg-emerald-900 text-emerald-100' :
                            a.status === 'In Consultation' ? 'bg-blue-900 text-blue-100' :
                            a.status === 'Waiting' ? 'bg-indigo-900 text-indigo-100' :
                            a.status === 'Payment Confirmed' ? 'bg-teal-900 text-teal-100' :
                            a.status === 'Cancelled' ? 'bg-rose-900 text-rose-100' :
                            'bg-amber-900 text-amber-100'
                          }`}>
                            {a.status}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-1.5">
                          {/* Doctor Start Consultation Action */}
                          {a.payment_status === 'PAYMENT CONFIRMED' ? (
                            <button
                              id={`open-consultation-${a.id}-btn`}
                              onClick={() => setActiveConsultationId(a.id)}
                              className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-2xs"
                            >
                              Start Consultation
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setVerifyingAppt(a);
                                setMpesaInput(a.mpesa_code || '');
                              }}
                              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-2xs"
                            >
                              Verify Payment
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'history' && <PatientHistorySearch onOpenConsultation={(id) => setActiveConsultationId(id)} />}
      {activeTab === 'reports' && <ReportsView onOpenPrintReport={onOpenPrintReport} />}
      {activeTab === 'settings' && <ClinicSettingsView />}

      {/* Manual Payment Verification Modal */}
      {verifyingAppt && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-sm text-slate-900">Verify & Review Patient Payment</h3>
              <button onClick={() => setVerifyingAppt(null)} className="text-slate-400 hover:text-slate-800">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1">
              <p><strong className="text-slate-800">Patient:</strong> {verifyingAppt.full_name} ({verifyingAppt.phone})</p>
              <p><strong className="text-slate-800">Appointment No:</strong> {verifyingAppt.appointment_number}</p>
              <p><strong className="text-slate-800">Clinic Fee:</strong> KSh {verifyingAppt.fee} ({verifyingAppt.clinic_name})</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">M-Pesa Reference Code</label>
              <input
                type="text"
                placeholder="e.g. QFK81239X"
                value={mpesaInput}
                onChange={(e) => setMpesaInput(e.target.value.toUpperCase())}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 font-mono uppercase text-slate-900 bg-white placeholder:text-slate-400"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                disabled={verifyingLoading}
                onClick={() => handleVerifyPayment('PAYMENT CONFIRMED')}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 rounded-xl cursor-pointer disabled:opacity-50"
              >
                CONFIRM PAYMENT
              </button>
              <button
                disabled={verifyingLoading}
                onClick={() => handleVerifyPayment('PAYMENT PENDING')}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs py-3 rounded-xl cursor-pointer disabled:opacity-50"
              >
                MARK PENDING
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
