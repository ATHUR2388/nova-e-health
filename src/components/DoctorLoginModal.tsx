import React, { useState } from 'react';
import { X, UserCheck, Key, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';
import { DoctorSession } from '../types';
import { API } from '../lib/api';

interface DoctorLoginModalProps {
  onClose: () => void;
  onLoginSuccess: (doctor: DoctorSession) => void;
}

export const DoctorLoginModal: React.FC<DoctorLoginModalProps> = ({ onClose, onLoginSuccess }) => {
  const [username, setUsername] = useState('doctor');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await API.loginDoctor(username.trim(), password);
      onLoginSuccess(res.doctor);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#1E293B] rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-700/60 my-8 text-slate-100">
        {/* Header */}
        <div className="bg-[#111827] text-white p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-sky-500 text-slate-950 p-2 rounded-xl font-bold shadow-md shadow-sky-500/20">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-white font-sans">
                Doctor / Admin Portal
              </h2>
              <p className="text-xs text-slate-400">Secure Clinic Management Access</p>
            </div>
          </div>
          <button
            id="close-login-modal-btn"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 md:p-8 space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Initial Setup Credentials Notice */}
          <div className="p-3.5 bg-sky-950/40 border border-sky-800 rounded-xl text-xs text-sky-200 space-y-1">
            <div className="font-bold flex items-center space-x-1.5 text-sky-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Local Clinic Doctor Account</span>
            </div>
            <p className="text-[11px] text-slate-300">
              Default Username: <strong className="font-mono text-white">doctor</strong> | Default Password: <strong className="font-mono text-white">doctor123</strong>
            </p>
            <p className="text-[10px] text-sky-400 italic">
              (You can change your password anytime inside the Doctor Settings tab)
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Doctor Username
              </label>
              <div className="relative">
                <input
                  id="doctor-login-username"
                  type="text"
                  required
                  placeholder="doctor"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full text-xs p-3 pl-9 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                />
                <UserCheck className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="doctor-login-password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs p-3 pl-9 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden"
                />
                <Key className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
              </div>
            </div>

            <button
              id="submit-doctor-login-btn"
              type="submit"
              disabled={loading}
              className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs py-3.5 rounded-xl transition-all shadow-md shadow-sky-500/10 active:scale-98 cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading ? 'Authenticating Doctor Session...' : 'LOG IN TO DOCTOR DASHBOARD'}
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center">
            Session activity is monitored and automatically logged out after 30 minutes of inactivity.
          </p>
        </div>
      </div>
    </div>
  );
};
