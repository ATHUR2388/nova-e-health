import React from 'react';
import { Stethoscope, CalendarPlus, Search, UserCheck, LogOut, ShieldAlert, MonitorCheck, User } from 'lucide-react';
import { DoctorSession, PatientAccount } from '../types';

interface HeaderProps {
  doctor: DoctorSession | null;
  currentPatient?: PatientAccount | null;
  onBookClick: () => void;
  onCheckClick: () => void;
  onPatientPortalClick: () => void;
  onDoctorLoginClick: () => void;
  onDoctorLogout: () => void;
  activeDoctorTab?: string;
  setActiveDoctorTab?: (tab: string) => void;
  onOpenWindowsInstructions: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  doctor,
  currentPatient,
  onBookClick,
  onCheckClick,
  onPatientPortalClick,
  onDoctorLoginClick,
  onDoctorLogout,
  activeDoctorTab,
  setActiveDoctorTab,
  onOpenWindowsInstructions
}) => {
  return (
    <header className="bg-[#1E293B] text-slate-100 border-b border-slate-700/60 sticky top-0 z-40 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Clinic Identity & Title */}
        <div className="flex items-center space-x-3.5">
          <div className="bg-sky-500 p-2.5 rounded-xl text-slate-950 font-black shadow-md shadow-sky-500/20 flex items-center justify-center">
            <Stethoscope className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-black tracking-tight text-white font-sans">
                NOVA <span className="text-sky-400">E-HEALTH</span>
              </h1>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-sky-950 text-sky-300 border border-sky-800 rounded-md">
                Local Clinic
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium italic mt-0.5">
              "Your health, our priority."
            </p>
          </div>
        </div>

        {/* Action Buttons & Navigation */}
        <div className="flex items-center flex-wrap gap-2.5">
          <button
            id="nav-book-consultation-btn"
            onClick={onBookClick}
            className="flex items-center space-x-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-lg shadow-md shadow-sky-500/10 transition-all duration-150 active:scale-95 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>BOOK CONSULTATION</span>
          </button>

          <button
            id="nav-check-appointment-btn"
            onClick={onCheckClick}
            className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs sm:text-sm px-3.5 py-2.5 rounded-lg shadow-sm transition-all duration-150 active:scale-95 cursor-pointer"
          >
            <Search className="w-4 h-4 text-sky-400" />
            <span>CHECK APPOINTMENT</span>
          </button>

          <button
            id="nav-patient-portal-btn"
            onClick={onPatientPortalClick}
            className="flex items-center space-x-2 bg-[#0F172A] hover:bg-slate-900 text-teal-300 border border-teal-500/50 font-extrabold text-xs sm:text-sm px-3.5 py-2.5 rounded-lg shadow-sm transition-all duration-150 active:scale-95 cursor-pointer"
          >
            <User className="w-4 h-4 text-teal-400" />
            <span>{currentPatient ? `ACCOUNT (${currentPatient.patientNumber})` : 'PATIENT PORTAL'}</span>
          </button>

          <button
            id="nav-windows-local-btn"
            onClick={onOpenWindowsInstructions}
            className="hidden lg:flex items-center space-x-1.5 text-xs text-slate-400 hover:text-sky-300 px-2.5 py-2 rounded-md hover:bg-slate-800 transition-colors"
            title="Windows & Local Network Setup Guide"
          >
            <MonitorCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>Local Setup Guide</span>
          </button>

          {doctor ? (
            <div className="flex items-center space-x-2 border-l border-slate-700/60 pl-3 ml-1">
              <button
                id="nav-doctor-portal-btn"
                onClick={() => setActiveDoctorTab && setActiveDoctorTab('dashboard')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeDoctorTab === 'dashboard'
                    ? 'bg-sky-950/80 text-sky-200 border border-sky-700'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <UserCheck className="w-4 h-4 text-sky-400" />
                <span className="hidden sm:inline">{doctor.fullName}</span>
                <span className="sm:hidden">Doctor</span>
              </button>

              <button
                id="nav-doctor-logout-btn"
                onClick={onDoctorLogout}
                className="flex items-center space-x-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-800/80 text-xs px-3 py-2 rounded-lg transition-colors cursor-pointer"
                title="Log Out Doctor Session"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <button
              id="nav-doctor-login-btn"
              onClick={onDoctorLoginClick}
              className="flex items-center space-x-2 bg-slate-950 hover:bg-slate-900 text-sky-300 border border-sky-500/40 font-semibold text-xs sm:text-sm px-3.5 py-2.5 rounded-lg transition-all duration-150 active:scale-95 cursor-pointer ml-1"
            >
              <UserCheck className="w-4 h-4 text-sky-400" />
              <span>DOCTOR LOGIN</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
