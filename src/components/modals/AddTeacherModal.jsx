import { X, UserPlus, User, Mail, Phone, BookOpen, GraduationCap, Plus } from 'lucide-react';
import { useState } from 'react';

export function AddTeacherModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-[#0e3a56]/80 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />
      
      <div className="fixed inset-x-0 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 w-full md:max-w-[440px] bg-white rounded-t-[24px] md:rounded-[24px] z-50 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-[#2980b9] px-5 py-5 relative overflow-hidden flex items-center justify-between">
          <div className="absolute top-0 right-10 w-32 h-32 bg-white/10 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="size-10 rounded-full bg-white/20 grid place-items-center border border-white/10">
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-white leading-tight">Add a New Teacher</h2>
              <p className="text-[11px] text-blue-100">Register a new faculty member</p>
            </div>
          </div>
          <button onClick={onClose} className="size-8 rounded-lg bg-white/10 hover:bg-white/20 grid place-items-center transition-colors relative z-10">
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Form Body */}
        <div className="px-5 py-5 overflow-y-auto">
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            {/* Full Name */}
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="e.g. Ananya Iyer"
                  className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
                />
              </div>
            </div>

            {/* Experience */}
            <div className="col-span-1">
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">Exp (Yrs)</label>
              <div className="relative">
                <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  defaultValue={8}
                  className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-900 focus:outline-none focus:border-[#2980b9] transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Email */}
            <div>
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                Email <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  placeholder="name@oak.edu"
                  className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">Phone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Subjects */}
          <div className="mb-4">
            <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">Subjects</label>
            <div className="border border-gray-200 rounded-xl p-2 min-h-[50px] flex flex-wrap gap-2 items-center bg-white">
              <span className="flex items-center gap-1.5 bg-[#1a5276] text-white px-2.5 py-1 rounded-lg text-[11px] font-bold">
                Mathematics <X className="w-3 h-3 hover:text-red-300 cursor-pointer" />
              </span>
              <span className="flex items-center gap-1.5 bg-[#1a5276] text-white px-2.5 py-1 rounded-lg text-[11px] font-bold">
                Physics <X className="w-3 h-3 hover:text-red-300 cursor-pointer" />
              </span>
              <button className="flex items-center gap-1 text-[#2980b9] text-[12px] font-bold px-2 py-1 hover:bg-[#2980b9]/10 rounded-lg transition-colors">
                <Plus className="w-3 h-3" /> Add subject
              </button>
            </div>
          </div>

          {/* Assign to Class */}
          <div className="mb-5">
            <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">
              Assign to Class
            </label>
            <div className="relative">
              <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 bg-white appearance-none focus:outline-none focus:border-[#2980b9] transition-colors">
                <option value="">— No class assignment —</option>
                <option value="1">Grade 8 - A</option>
                <option value="2">Grade 9 - A</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className="text-gray-400">
                  <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </div>

          {/* Info banner */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex gap-2.5">
            <div className="size-4 rounded-full border border-gray-400 text-gray-500 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">i</div>
            <p className="text-[11px] text-gray-600 leading-relaxed">
              An activation email will be sent to the teacher. They can set their password.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex gap-3 bg-white">
          <button 
            onClick={onClose}
            className="flex-1 py-3 border border-gray-200 rounded-xl text-[13px] font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={onClose}
            className="flex-1 py-3 bg-[#0e3a56] hover:bg-[#1a5276] text-white rounded-xl text-[13px] font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Add Teacher
          </button>
        </div>

        {/* Branding Footer */}
        <div className="pb-4 pt-1 bg-white text-center">
          <p className="text-[9px] text-gray-400 leading-tight">
            © 2026 Oakridge School - v2.4.1<br/>
            Build 2026.08
          </p>
        </div>
      </div>
    </>
  );
}
