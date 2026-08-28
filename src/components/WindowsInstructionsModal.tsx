import React from 'react';
import { X, Monitor, Terminal, CheckCircle2, Copy } from 'lucide-react';

interface WindowsInstructionsModalProps {
  onClose: () => void;
}

export const WindowsInstructionsModal: React.FC<WindowsInstructionsModalProps> = ({ onClose }) => {
  const [copiedStep, setCopiedStep] = React.useState<string | null>(null);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStep(label);
    setTimeout(() => setCopiedStep(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#1E293B] rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-700/60 my-8 text-slate-100">
        {/* Header */}
        <div className="bg-[#111827] text-white p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-sky-500 text-slate-950 p-2 rounded-xl font-bold shadow-md shadow-sky-500/20">
              <Monitor className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-white font-sans">
                Windows & Local Network Setup Instructions
              </h2>
              <p className="text-xs text-slate-400">NOVA E-HEALTH Deployment Guide for Local Clinic</p>
            </div>
          </div>
          <button
            id="close-windows-modal-btn"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 space-y-6 text-xs text-slate-300">
          <p className="leading-relaxed">
            Follow these straightforward steps to run <strong className="text-white">NOVA E-HEALTH</strong> on any Windows computer or local clinic network without cloud dependencies.
          </p>

          {/* STEP 1 */}
          <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-700/60 space-y-2">
            <h3 className="font-bold text-white text-sm flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-bold text-xs flex items-center justify-center">1</span>
              <span>Prerequisites (Node.js for Windows)</span>
            </h3>
            <p className="text-slate-300">
              Ensure <strong>Node.js (v18 or higher)</strong> is installed on the local Windows computer. Download it from <a href="https://nodejs.org" target="_blank" rel="noreferrer" className="text-sky-400 underline font-semibold">https://nodejs.org</a>.
            </p>
          </div>

          {/* STEP 2 */}
          <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-700/60 space-y-2">
            <h3 className="font-bold text-white text-sm flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-bold text-xs flex items-center justify-center">2</span>
              <span>Open Command Prompt / PowerShell in Project Folder</span>
            </h3>
            <p className="text-slate-300">
              Extract the exported application folder onto your Windows PC (e.g. <code className="bg-slate-800 text-sky-300 px-1.5 py-0.5 rounded font-mono">C:\NovaEHealth</code>), then open Command Prompt (cmd) or PowerShell inside that folder.
            </p>
          </div>

          {/* STEP 3 */}
          <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-700/60 space-y-2">
            <h3 className="font-bold text-white text-sm flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-bold text-xs flex items-center justify-center">3</span>
              <span>Install Project Dependencies</span>
            </h3>
            <div className="bg-slate-950 text-sky-400 p-3 rounded-lg font-mono flex justify-between items-center border border-slate-800">
              <span>npm install</span>
              <button
                onClick={() => copyToClipboard('npm install', 'step3')}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
                title="Copy Command"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
            {copiedStep === 'step3' && <span className="text-[10px] text-sky-400 font-bold">Copied!</span>}
          </div>

          {/* STEP 4 */}
          <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-700/60 space-y-2">
            <h3 className="font-bold text-white text-sm flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-bold text-xs flex items-center justify-center">4</span>
              <span>Start the Local Clinic Server</span>
            </h3>
            <div className="bg-slate-950 text-sky-400 p-3 rounded-lg font-mono flex justify-between items-center border border-slate-800">
              <span>npm run dev</span>
              <button
                onClick={() => copyToClipboard('npm run dev', 'step4')}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
                title="Copy Command"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
            {copiedStep === 'step4' && <span className="text-[10px] text-sky-400 font-bold">Copied!</span>}
          </div>

          {/* STEP 5 */}
          <div className="bg-sky-950/40 p-4 rounded-xl border border-sky-800 space-y-2 text-sky-100">
            <h3 className="font-bold text-sm flex items-center space-x-2 text-sky-300">
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
              <span>Accessing on Local Network / Windows PC</span>
            </h3>
            <p className="leading-relaxed text-slate-300">
              - On the host Windows PC: Open browser to <strong className="font-mono text-sky-400">http://localhost:3000</strong>
            </p>
            <p className="leading-relaxed text-slate-300">
              - On other phones or computers connected to the local clinic Wi-Fi: Open browser to <strong className="font-mono text-sky-400">http://&lt;WINDOWS_IP&gt;:3000</strong> (e.g. <strong className="font-mono text-sky-300">http://192.168.1.100:3000</strong>).
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl cursor-pointer shadow-md shadow-sky-500/10"
            >
              Close Setup Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
