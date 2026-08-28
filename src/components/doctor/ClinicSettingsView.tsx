import React, { useState, useEffect } from 'react';
import { Settings, Save, Key, CheckCircle2, AlertCircle, ShieldCheck, Smartphone } from 'lucide-react';
import { ClinicSettings } from '../../types';
import { API } from '../../lib/api';

export const ClinicSettingsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [settingsMsg, setSettingsMsg] = useState('');
  const [settingsErr, setSettingsErr] = useState('');

  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  // Settings State
  const [mpesaPhone, setMpesaPhone] = useState('0798271925');
  const [paybillNumber, setPaybillNumber] = useState('');
  const [tillNumber, setTillNumber] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');

  // Password State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await API.getPublicSettings();
      setMpesaPhone(data.mpesa_phone || '0798271925');
      setPaybillNumber(data.paybill_number || '');
      setTillNumber(data.till_number || '');
      setPaymentInstructions(data.payment_instructions || '');
      setClinicName(data.clinic_name || 'NOVA E-HEALTH CLINIC');
      setClinicPhone(data.clinic_phone || '0798271925');
      setClinicAddress(data.clinic_address || '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMsg('');
    setSettingsErr('');

    try {
      setSavingSettings(true);
      await API.updateSettings({
        mpesa_phone: mpesaPhone,
        paybill_number: paybillNumber,
        till_number: tillNumber,
        payment_instructions: paymentInstructions,
        clinic_name: clinicName,
        clinic_phone: clinicPhone,
        clinic_address: clinicAddress,
      });
      setSettingsMsg('Clinic & M-Pesa payment settings saved successfully!');
    } catch (err: any) {
      setSettingsErr(err.message || 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordErr('');

    if (!oldPassword || !newPassword) {
      setPasswordErr('Both current and new password are required.');
      return;
    }

    try {
      setSavingPassword(true);
      await API.changePassword(oldPassword, newPassword);
      setPasswordMsg('Doctor password changed successfully!');
      setOldPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPasswordErr(err.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400 font-medium">Loading clinic configuration settings...</div>;
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto text-slate-100">
      {/* Page Header */}
      <div className="bg-[#1E293B] p-6 rounded-2xl border border-slate-700/60 shadow-xl">
        <h2 className="text-xl font-bold text-white">Clinic & Payment Settings Configuration</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Configure M-Pesa Send Money Phone Number (+254745139054), payment instructions, and doctor security credentials.
        </p>
      </div>

      {/* SECTION 1: M-Pesa & Clinic Settings */}
      <form onSubmit={handleSaveSettings} className="bg-[#1E293B] p-6 rounded-2xl border border-slate-700/60 shadow-xl space-y-5">
        <h3 className="text-sm font-extrabold text-white uppercase tracking-wider border-b border-slate-700/60 pb-3 flex items-center space-x-2">
          <Settings className="w-4 h-4 text-sky-400" />
          <span>1. M-Pesa Payment Settings & Clinic Details</span>
        </h3>

        {settingsErr && (
          <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{settingsErr}</span>
          </div>
        )}

        {settingsMsg && (
          <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl text-emerald-200 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{settingsMsg}</span>
          </div>
        )}

        <div className="p-4 bg-[#0F172A] border border-sky-800/80 rounded-xl flex items-center space-x-3">
          <div className="p-2.5 bg-sky-500/20 text-sky-400 rounded-lg">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-sky-400 block uppercase tracking-wider">Active M-Pesa Send Money Target</span>
            <span className="text-base font-black text-white font-mono">{mpesaPhone || '0798271925'}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              M-Pesa Phone Number (Send Money) *
            </label>
            <input
              id="settings-mpesa-phone-input"
              type="text"
              placeholder="0798271925"
              value={mpesaPhone}
              onChange={(e) => setMpesaPhone(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-sky-400 focus:ring-2 focus:ring-sky-500 font-mono font-bold focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Clinic Phone Number
            </label>
            <input
              type="text"
              value={clinicPhone}
              onChange={(e) => setClinicPhone(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Clinic Name
            </label>
            <input
              type="text"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-white focus:ring-2 focus:ring-sky-500 font-bold focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Clinic Address / Location
            </label>
            <input
              type="text"
              value={clinicAddress}
              onChange={(e) => setClinicAddress(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1">
            Patient Payment Instructions (Displayed on Booking & Status Pages)
          </label>
          <textarea
            rows={4}
            value={paymentInstructions}
            onChange={(e) => setPaymentInstructions(e.target.value)}
            className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-200 focus:ring-2 focus:ring-sky-500 font-sans focus:outline-hidden"
          />
        </div>

        <button
          id="save-clinic-settings-btn"
          type="submit"
          disabled={savingSettings}
          className="flex items-center space-x-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs px-6 py-3 rounded-xl transition-all shadow-md shadow-sky-500/10 active:scale-98 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{savingSettings ? 'Saving Settings...' : 'SAVE CLINIC SETTINGS'}</span>
        </button>
      </form>

      {/* SECTION 2: Change Doctor Password */}
      <form onSubmit={handleChangePassword} className="bg-[#1E293B] p-6 rounded-2xl border border-slate-700/60 shadow-xl space-y-4">
        <h3 className="text-sm font-extrabold text-white uppercase tracking-wider border-b border-slate-700/60 pb-3 flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <span>2. Change Doctor Security Password</span>
        </h3>

        {passwordErr && (
          <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{passwordErr}</span>
          </div>
        )}

        {passwordMsg && (
          <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl text-emerald-200 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{passwordMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Current Password
            </label>
            <input
              id="change-password-old"
              type="password"
              placeholder="••••••••"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              New Password (Min 6 chars)
            </label>
            <input
              id="change-password-new"
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-[#0F172A] border border-slate-700 text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
            />
          </div>
        </div>

        <button
          id="change-doctor-password-btn"
          type="submit"
          disabled={savingPassword}
          className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-6 py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50"
        >
          <Key className="w-4 h-4" />
          <span>{savingPassword ? 'Updating Password...' : 'UPDATE DOCTOR PASSWORD'}</span>
        </button>
      </form>
    </div>
  );
};
