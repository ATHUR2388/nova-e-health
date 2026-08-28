import React from 'react';
import { Service } from '../types';
import { UserCheck, Activity, HeartPulse, Stethoscope, ArrowRight, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';

interface ServicesGridProps {
  services: Service[];
  onSelectService: (service: Service) => void;
}

const serviceIcons: Record<string, React.ReactNode> = {
  'Outpatient Clinic': <Stethoscope className="w-8 h-8 text-sky-400" />,
  'Chest Clinic': <Activity className="w-8 h-8 text-cyan-400" />,
  'Diabetes Clinic': <HeartPulse className="w-8 h-8 text-emerald-400" />,
  'Hypertension Clinic': <UserCheck className="w-8 h-8 text-blue-400" />
};

export const ServicesGrid: React.FC<ServicesGridProps> = ({ services, onSelectService }) => {
  return (
    <section className="py-12 bg-[#0F172A] border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-2 bg-sky-950/80 border border-sky-800 px-3 py-1 rounded-full text-xs font-semibold text-sky-300 mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>LOCAL CLINIC SERVICES</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-100 tracking-tight font-sans">
            Consultation Services & Transparent Fees
          </h2>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed">
            Select a specialized clinic service below to register for an appointment. All consultation fees are displayed in Kenyan Shillings (KSh) with instant M-Pesa payment confirmation.
          </p>
        </div>

        {/* Services Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service) => {
            const icon = serviceIcons[service.name] || <Stethoscope className="w-8 h-8 text-sky-400" />;
            return (
              <div
                key={service.id}
                className="bg-[#1E293B] rounded-2xl p-6 border border-slate-700/60 shadow-xl hover:border-sky-500/50 transition-all duration-200 flex flex-col justify-between group relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-sky-500 group-hover:bg-sky-400 transition-colors" />

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-[#0F172A] rounded-xl group-hover:bg-sky-950/50 border border-slate-800 transition-colors">
                      {icon}
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block">Fee</span>
                      <span className="text-2xl font-black text-sky-400 font-sans">
                        KSh {service.fee}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-100 mb-2 font-sans group-hover:text-sky-300 transition-colors">
                    {service.name}
                  </h3>

                  <p className="text-xs text-slate-400 leading-relaxed mb-6">
                    {service.description}
                  </p>
                </div>

                <div>
                  <div className="flex items-center text-xs text-slate-400 space-x-2 mb-4 bg-[#0F172A] p-2.5 rounded-lg border border-slate-800">
                    <Clock className="w-3.5 h-3.5 text-sky-400" />
                    <span>Mon - Sat: 8:00 AM - 5:00 PM</span>
                  </div>

                  <button
                    id={`book-service-${service.id}-btn`}
                    onClick={() => onSelectService(service)}
                    className="w-full flex items-center justify-center space-x-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs py-3 px-4 rounded-xl transition-all duration-150 cursor-pointer shadow-md shadow-sky-500/10 active:scale-98"
                  >
                    <span>BOOK THIS CLINIC</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Feature badges */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#1E293B] p-6 rounded-2xl border border-slate-700/60 shadow-xl">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 bg-emerald-950/80 border border-emerald-800 rounded-xl text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">M-Pesa Payment Support</h4>
              <p className="text-[11px] text-slate-400">PayBill & Till number manual verification</p>
            </div>
          </div>

          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 bg-sky-950/80 border border-sky-800 rounded-xl text-sky-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">Unique Appointment ID</h4>
              <p className="text-[11px] text-slate-400">Auto-generated format e.g. NEH-000001</p>
            </div>
          </div>

          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 bg-indigo-950/80 border border-indigo-800 rounded-xl text-indigo-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">Private Patient Feedback</h4>
              <p className="text-[11px] text-slate-400">Protected by appointment number & phone</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
