import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ServicesGrid } from './components/ServicesGrid';
import { BookConsultationModal } from './components/BookConsultationModal';
import { CheckStatusModal } from './components/CheckStatusModal';
import { PatientPortalModal } from './components/PatientPortalModal';
import { DoctorLoginModal } from './components/DoctorLoginModal';
import { DoctorDashboard } from './components/doctor/DoctorDashboard';
import { PrintModal } from './components/PrintModal';
import { WindowsInstructionsModal } from './components/WindowsInstructionsModal';
import { Service, DoctorSession, Appointment, Consultation, ClinicSettings, ReportData, PatientAccount } from './types';
import { API } from './lib/api';
import { CalendarPlus, Search, Shield, Stethoscope, HeartPulse, CheckCircle2, Phone, Clock, ArrowRight, ShieldCheck, Activity } from 'lucide-react';

export default function App() {
  const [services, setServices] = useState<Service[]>([]);
  const [doctor, setDoctor] = useState<DoctorSession | null>(null);
  const [currentPatient, setCurrentPatient] = useState<PatientAccount | null>(null);
  const [loading, setLoading] = useState(true);

  // View States
  const [activeDoctorTab, setActiveDoctorTab] = useState<string>('dashboard');

  // Modals
  const [showBookModal, setShowBookModal] = useState(false);
  const [selectedServiceForBooking, setSelectedServiceForBooking] = useState<Service | null>(null);

  const [showCheckStatusModal, setShowCheckStatusModal] = useState(false);
  const [showPatientPortalModal, setShowPatientPortalModal] = useState(false);
  const [showDoctorLoginModal, setShowDoctorLoginModal] = useState(false);
  const [showWindowsInstructionsModal, setShowWindowsInstructionsModal] = useState(false);

  // Print Modal state
  const [printState, setPrintState] = useState<{
    open: boolean;
    type: 'appointment_confirmation' | 'consultation_record' | 'patient_feedback' | 'report';
    appointment?: Appointment;
    consultation?: Consultation | null;
    settings?: ClinicSettings;
    report?: ReportData;
  }>({
    open: false,
    type: 'appointment_confirmation'
  });

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    try {
      setLoading(true);
      const svcList = await API.getServices();
      setServices(svcList);

      const docSession = await API.getDoctorMe();
      if (docSession) {
        setDoctor(docSession);
      }

      const patProfile = await API.getPatientProfile();
      if (patProfile) {
        setCurrentPatient(patProfile);
      }
    } catch (err) {
      console.error('Initialization failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookServiceSelect = (service: Service) => {
    setSelectedServiceForBooking(service);
    setShowBookModal(true);
  };

  const handleDoctorLoginSuccess = (docSession: DoctorSession) => {
    setDoctor(docSession);
    setShowDoctorLoginModal(false);
    setActiveDoctorTab('dashboard');
  };

  const handleDoctorLogout = async () => {
    try {
      await API.logoutDoctor();
      setDoctor(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenPrintAppointment = async (appointment: Appointment, settings: ClinicSettings) => {
    setPrintState({
      open: true,
      type: 'appointment_confirmation',
      appointment,
      settings
    });
  };

  const handleOpenPrintConsultation = async (appointment: Appointment, consultation: Consultation | null) => {
    const settings = await API.getPublicSettings();
    setPrintState({
      open: true,
      type: 'consultation_record',
      appointment,
      consultation,
      settings
    });
  };

  const handleOpenPrintPatientFeedback = async (appointment: Appointment, consultation: Consultation | null, settings: ClinicSettings) => {
    setPrintState({
      open: true,
      type: 'patient_feedback',
      appointment,
      consultation,
      settings
    });
  };

  const handleOpenPrintReport = async (report: ReportData) => {
    const settings = await API.getPublicSettings();
    setPrintState({
      open: true,
      type: 'report',
      report,
      settings
    });
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-slate-950">
      {/* Global Navigation Header */}
      <Header
        doctor={doctor}
        currentPatient={currentPatient}
        onBookClick={() => {
          setSelectedServiceForBooking(null);
          setShowBookModal(true);
        }}
        onCheckClick={() => setShowCheckStatusModal(true)}
        onPatientPortalClick={() => setShowPatientPortalModal(true)}
        onDoctorLoginClick={() => setShowDoctorLoginModal(true)}
        onDoctorLogout={handleDoctorLogout}
        activeDoctorTab={activeDoctorTab}
        setActiveDoctorTab={setActiveDoctorTab}
        onOpenWindowsInstructions={() => setShowWindowsInstructionsModal(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {doctor ? (
          /* DOCTOR/ADMIN LOGGED IN VIEW */
          <DoctorDashboard
            doctor={doctor}
            activeTab={activeDoctorTab}
            setActiveTab={setActiveDoctorTab}
            onOpenPrintConsultation={handleOpenPrintConsultation}
            onOpenPrintReport={handleOpenPrintReport}
          />
        ) : (
          /* PUBLIC PATIENT PORTAL HOME VIEW */
          <>
            {/* HERO SECTION */}
            <section className="bg-[#1E293B] text-slate-100 rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-700/60 relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="max-w-3xl space-y-6 relative z-10">
                <div className="inline-flex items-center space-x-2 bg-sky-950/80 border border-sky-800 text-sky-300 px-3.5 py-1.5 rounded-full text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                  <span>LOCAL CLINIC HEALTHCARE SYSTEM</span>
                </div>

                <h1 className="text-4xl md:text-5xl font-black font-sans tracking-tight text-white leading-tight">
                  NOVA <span className="text-sky-400">E-HEALTH</span>
                </h1>

                <p className="text-xl md:text-2xl font-serif text-sky-200 italic">
                  "Your health, our priority."
                </p>

                <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-2xl">
                  Welcome to NOVA E-HEALTH local healthcare consultation system. Easily register and book consultations for Outpatient, Chest, Diabetes, and Hypertension clinics with instant M-Pesa verification and private doctor feedback.
                </p>

                {/* HERO ACTION BUTTONS REQUIRED BY PROMPT */}
                <div className="pt-4 flex flex-wrap items-center gap-4">
                  <button
                    id="hero-book-consultation-btn"
                    onClick={() => {
                      setSelectedServiceForBooking(null);
                      setShowBookModal(true);
                    }}
                    className="flex items-center space-x-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm px-6 py-4 rounded-xl shadow-lg shadow-sky-500/20 transition-all duration-150 active:scale-98 cursor-pointer"
                  >
                    <CalendarPlus className="w-5 h-5" />
                    <span>BOOK CONSULTATION</span>
                  </button>

                  <button
                    id="hero-check-appointment-btn"
                    onClick={() => setShowCheckStatusModal(true)}
                    className="flex items-center space-x-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-sm px-6 py-4 rounded-xl shadow-md transition-all duration-150 active:scale-98 cursor-pointer"
                  >
                    <Search className="w-5 h-5 text-sky-400" />
                    <span>CHECK APPOINTMENT</span>
                  </button>

                  <button
                    id="hero-doctor-login-btn"
                    onClick={() => setShowDoctorLoginModal(true)}
                    className="flex items-center space-x-2 bg-slate-950/80 hover:bg-slate-900 text-sky-300 border border-sky-500/40 font-bold text-sm px-5 py-4 rounded-xl shadow-md transition-all duration-150 active:scale-98 cursor-pointer"
                  >
                    <Shield className="w-5 h-5 text-sky-400" />
                    <span>DOCTOR LOGIN</span>
                  </button>
                </div>
              </div>
            </section>

            {/* SERVICES AND PRICES SECTION */}
            <ServicesGrid
              services={services}
              onSelectService={handleBookServiceSelect}
            />

            {/* HOW IT WORKS / CLINIC STEPS */}
            <section className="bg-[#1E293B] rounded-3xl p-8 border border-slate-700/60 shadow-xl space-y-8">
              <div className="text-center max-w-2xl mx-auto">
                <h3 className="text-2xl font-black text-slate-100 tracking-tight">
                  How Consultation Booking Works
                </h3>
                <p className="text-xs text-slate-400 mt-2">
                  Simple 4-step process for local clinic consultation and doctor feedback
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="p-5 bg-[#0F172A] rounded-2xl border border-slate-800 text-center space-y-2">
                  <div className="w-10 h-10 bg-sky-500 text-slate-950 rounded-xl font-black flex items-center justify-center mx-auto text-sm shadow-md">
                    1
                  </div>
                  <h4 className="font-bold text-xs text-slate-100">Select Clinic & Register</h4>
                  <p className="text-[11px] text-slate-400">Choose Outpatient, Chest, Diabetes, or Hypertension clinic.</p>
                </div>

                <div className="p-5 bg-[#0F172A] rounded-2xl border border-slate-800 text-center space-y-2">
                  <div className="w-10 h-10 bg-sky-500 text-slate-950 rounded-xl font-black flex items-center justify-center mx-auto text-sm shadow-md">
                    2
                  </div>
                  <h4 className="font-bold text-xs text-slate-100">M-Pesa Fee Payment</h4>
                  <p className="text-[11px] text-slate-400">Pay via clinic PayBill or Till number and submit transaction code.</p>
                </div>

                <div className="p-5 bg-[#0F172A] rounded-2xl border border-slate-800 text-center space-y-2">
                  <div className="w-10 h-10 bg-sky-500 text-slate-950 rounded-xl font-black flex items-center justify-center mx-auto text-sm shadow-md">
                    3
                  </div>
                  <h4 className="font-bold text-xs text-slate-100">Payment Verification</h4>
                  <p className="text-[11px] text-slate-400">Doctor reviews payment and confirms appointment status.</p>
                </div>

                <div className="p-5 bg-[#0F172A] rounded-2xl border border-slate-800 text-center space-y-2">
                  <div className="w-10 h-10 bg-sky-500 text-slate-950 rounded-xl font-black flex items-center justify-center mx-auto text-sm shadow-md">
                    4
                  </div>
                  <h4 className="font-bold text-xs text-slate-100">Consultation & Feedback</h4>
                  <p className="text-[11px] text-slate-400">Doctor records clinical notes and provides advice for patient lookup.</p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Global Footer */}
      <Footer
        onOpenWindowsInstructions={() => setShowWindowsInstructionsModal(true)}
        onBookClick={() => {
          setSelectedServiceForBooking(null);
          setShowBookModal(true);
        }}
        onCheckClick={() => setShowCheckStatusModal(true)}
        onDoctorLoginClick={() => setShowDoctorLoginModal(true)}
      />

      {/* MODALS */}
      {showBookModal && (
        <BookConsultationModal
          services={services}
          preselectedService={selectedServiceForBooking}
          currentPatient={currentPatient}
          setCurrentPatient={setCurrentPatient}
          onClose={() => setShowBookModal(false)}
          onOpenPrint={handleOpenPrintAppointment}
          onOpenPatientPortal={() => {
            setShowBookModal(false);
            setShowPatientPortalModal(true);
          }}
        />
      )}

      {showCheckStatusModal && (
        <CheckStatusModal
          onClose={() => setShowCheckStatusModal(false)}
          onOpenPrint={handleOpenPrintPatientFeedback}
        />
      )}

      <PatientPortalModal
        isOpen={showPatientPortalModal}
        onClose={() => setShowPatientPortalModal(false)}
        onOpenBooking={() => {
          setShowPatientPortalModal(false);
          setSelectedServiceForBooking(null);
          setShowBookModal(true);
        }}
        currentPatient={currentPatient}
        setCurrentPatient={setCurrentPatient}
      />

      {showDoctorLoginModal && (
        <DoctorLoginModal
          onClose={() => setShowDoctorLoginModal(false)}
          onLoginSuccess={handleDoctorLoginSuccess}
        />
      )}

      {showWindowsInstructionsModal && (
        <WindowsInstructionsModal
          onClose={() => setShowWindowsInstructionsModal(false)}
        />
      )}

      {printState.open && (
        <PrintModal
          type={printState.type}
          appointment={printState.appointment}
          consultation={printState.consultation}
          settings={printState.settings}
          report={printState.report}
          onClose={() => setPrintState({ ...printState, open: false })}
        />
      )}
    </div>
  );
}
