import React, { useState, useEffect } from 'react';
import { FileText, Printer, Calendar, DollarSign, Activity, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { ReportData } from '../../types';
import { API } from '../../lib/api';

interface ReportsViewProps {
  onOpenPrintReport: (report: ReportData) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ onOpenPrintReport }) => {
  const [reportType, setReportType] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<ReportData | null>(null);

  useEffect(() => {
    loadReport();
  }, [reportType, selectedDate]);

  const loadReport = async () => {
    try {
      setLoading(true);
      const data = await API.getReport(reportType, selectedDate);
      setReport(data);
    } catch (err) {
      console.error('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Healthcare Financial & Clinical Reports</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daily, Monthly, and Yearly revenue breakdown and consultation statistics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Report Type Selector */}
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setReportType('daily')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                reportType === 'daily' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daily Report
            </button>
            <button
              onClick={() => setReportType('monthly')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                reportType === 'monthly' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Report
            </button>
            <button
              onClick={() => setReportType('yearly')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                reportType === 'yearly' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Yearly Report
            </button>
          </div>

          {/* Date Picker */}
          <input
            type={reportType === 'daily' ? 'date' : reportType === 'monthly' ? 'month' : 'number'}
            value={reportType === 'yearly' ? selectedDate.substring(0, 4) : selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white"
          />

          {report && (
            <button
              id="print-current-report-btn"
              onClick={() => onOpenPrintReport(report)}
              className="flex items-center space-x-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>PRINT REPORT</span>
            </button>
          )}
        </div>
      </div>

      {loading || !report ? (
        <div className="p-12 text-center text-slate-500 font-medium">Generating report calculations...</div>
      ) : (
        <div className="space-y-6">
          {/* Main Revenue Header Card */}
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-800 flex flex-wrap justify-between items-center gap-4">
            <div>
              <span className="text-xs text-teal-400 font-bold uppercase tracking-wider block">
                {report.reportType} REVENUE SUMMARY
              </span>
              <h3 className="text-3xl font-black font-sans text-white mt-1">
                KSh {report.metrics.totalRevenue.toLocaleString()}
              </h3>
              <p className="text-xs text-slate-400 mt-1">Report Period Date: {report.reportDate}</p>
            </div>

            <div className="text-right">
              <span className="text-xs font-semibold text-slate-400 block">Total Appointments</span>
              <span className="text-2xl font-black text-teal-300">{report.metrics.numberAppointments}</span>
            </div>
          </div>

          {/* Consultation Status Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Appointments</span>
              <span className="text-2xl font-black text-slate-900">{report.metrics.numberAppointments}</span>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-emerald-800 uppercase font-bold block mb-1">Completed</span>
              <span className="text-2xl font-black text-emerald-950">{report.metrics.completedConsultations}</span>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-amber-800 uppercase font-bold block mb-1">Pending Payments</span>
              <span className="text-2xl font-black text-amber-950">{report.metrics.pendingPayments}</span>
            </div>

            <div className="bg-teal-50 border border-teal-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-teal-800 uppercase font-bold block mb-1">Confirmed Payments</span>
              <span className="text-2xl font-black text-teal-950">{report.metrics.confirmedPayments}</span>
            </div>

            <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl shadow-2xs">
              <span className="text-[10px] text-rose-800 uppercase font-bold block mb-1">Cancelled</span>
              <span className="text-2xl font-black text-rose-950">{report.metrics.cancelledAppointments}</span>
            </div>
          </div>

          {/* Revenue Breakdown by Clinic (KSh) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b pb-2">
              Clinic Service Revenue Breakdown (Kenyan Shillings - KSh)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 block">Outpatient Clinic</span>
                <span className="text-xl font-black text-slate-900 font-sans mt-1 block">
                  KSh {report.metrics.revenueOutpatient.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 mt-1 block">Fee: KSh 150</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 block">Chest Clinic</span>
                <span className="text-xl font-black text-slate-900 font-sans mt-1 block">
                  KSh {report.metrics.revenueChest.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 mt-1 block">Fee: KSh 200</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 block">Diabetes Clinic</span>
                <span className="text-xl font-black text-slate-900 font-sans mt-1 block">
                  KSh {report.metrics.revenueDiabetes.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 mt-1 block">Fee: KSh 250</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 block">Hypertension Clinic</span>
                <span className="text-xl font-black text-slate-900 font-sans mt-1 block">
                  KSh {report.metrics.revenueHypertension.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 mt-1 block">Fee: KSh 250</span>
              </div>
            </div>
          </div>

          {/* Appointments Detail Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Appointments Log for {report.reportDate} ({report.appointments.length})
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Appt No</th>
                    <th className="p-3">Patient Name</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Clinic</th>
                    <th className="p-3">Fee</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.appointments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-teal-800">{a.appointment_number}</td>
                      <td className="p-3 font-medium text-slate-900">{a.full_name}</td>
                      <td className="p-3 text-slate-600">{a.phone}</td>
                      <td className="p-3 text-slate-800">{a.clinic_name}</td>
                      <td className="p-3 font-bold text-slate-900">KSh {a.fee}</td>
                      <td className="p-3">{a.status}</td>
                      <td className="p-3 font-semibold">{a.payment_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
