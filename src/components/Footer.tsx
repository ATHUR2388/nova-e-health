import React from 'react';
import { Stethoscope, Phone, MapPin, Clock, ShieldCheck, Monitor } from 'lucide-react';

interface FooterProps {
  onOpenWindowsInstructions: () => void;
  onBookClick: () => void;
  onCheckClick: () => void;
  onDoctorLoginClick: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenWindowsInstructions,
  onBookClick,
  onCheckClick,
  onDoctorLoginClick
}) => {
  return (
    <footer className="bg-[#111827] text-slate-400 text-xs border-t border-slate-800 py-12 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Brand Column */}
        <div className="space-y-3 md:col-span-1">
          <div className="flex items-center space-x-2">
            <div className="bg-sky-500 p-1.5 rounded-lg text-slate-950 font-black">
              <Stethoscope className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-black text-white tracking-tight">
              NOVA <span className="text-sky-400">E-HEALTH</span>
            </h3>
          </div>
          <p className="text-slate-400 text-[11px] leading-relaxed">
            "Your health, our priority." Complete local healthcare consultation-booking and clinical management system for local medical clinics.
          </p>
          <div className="pt-2">
            <button
              onClick={onOpenWindowsInstructions}
              className="inline-flex items-center space-x-1.5 text-sky-400 hover:text-sky-300 font-bold text-[11px] bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Windows Local Setup Instructions</span>
            </button>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Quick Navigation</h4>
          <ul className="space-y-2">
            <li>
              <button onClick={onBookClick} className="hover:text-sky-300 transition-colors cursor-pointer">
                Book Consultation
              </button>
            </li>
            <li>
              <button onClick={onCheckClick} className="hover:text-sky-300 transition-colors cursor-pointer">
                Check Appointment Status & Feedback
              </button>
            </li>
            <li>
              <button onClick={onDoctorLoginClick} className="hover:text-sky-300 transition-colors cursor-pointer">
                Doctor / Admin Portal
              </button>
            </li>
          </ul>
        </div>

        {/* Services & Fees */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Clinic Services & Prices</h4>
          <ul className="space-y-1.5 text-slate-400">
            <li>Outpatient Clinic — <strong className="text-white">KSh 150</strong></li>
            <li>Chest Clinic — <strong className="text-white">KSh 200</strong></li>
            <li>Diabetes Clinic — <strong className="text-white">KSh 250</strong></li>
            <li>Hypertension Clinic — <strong className="text-white">KSh 250</strong></li>
          </ul>
        </div>

        {/* Contact & Local Network Info */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Clinic Location & Hours</h4>
          <p className="flex items-center space-x-2">
            <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Hospital Road, Medical Plaza, Nairobi</span>
          </p>
          <p className="flex items-center space-x-2">
            <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>0798271925</span>
          </p>
          <p className="flex items-center space-x-2">
            <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Mon - Sat: 8:00 AM - 5:00 PM</span>
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-900 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-500">
        <p>© {new Date().getFullYear()} NOVA E-HEALTH. Local SQLite Healthcare Database Engine.</p>
        <p className="mt-2 sm:mt-0 flex items-center space-x-1">
          <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
          <span>Parameterized SQL & Session Security Active</span>
        </p>
      </div>
    </footer>
  );
};
