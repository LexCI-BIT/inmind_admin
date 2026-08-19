import { useState } from 'react';
import { Header } from '../components/Header';
import { 
  Send, Clock, Users, Mail, Bell, MessageSquare, 
  Smartphone, AlertTriangle, Edit3, Calendar, 
  Save, History, ChevronLeft, ChevronRight,
  Trophy, BookOpen, FileText, CheckCircle2,
  Clock4
} from 'lucide-react';

const today = new Date();
const dateStr = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const MOCK_HISTORY = [
  { id: 1, title: 'Term 1 PTM Schedule', audience: 'All Parents', status: 'Sent', date: '11 Aug, 9:00 AM', reach: '1,240', channels: ['Email', 'SMS', 'In-App'], icon: Users, iconColor: 'text-[#2980b9]', iconBg: 'bg-[#e8f4fc]' },
  { id: 2, title: 'Mid-Term Exam', audience: 'Students & Parents', status: 'Sent', date: '09 Aug, 4:30 PM', reach: '980', channels: ['Email', 'In-App'], icon: BookOpen, iconColor: 'text-[#1a5276]', iconBg: 'bg-[#e8f4fc]' },
  { id: 3, title: 'Heavy Rain — Closure', audience: 'All School', status: 'Sent', date: '07 Aug, 6:00 AM', reach: '1,420', channels: ['Email', 'SMS', 'In-App'], icon: AlertTriangle, iconColor: 'text-[#d35400]', iconBg: 'bg-[#fdf2e9]', isAlert: true },
  { id: 4, title: 'Inter-House Sports', audience: 'All School', status: 'Sent', date: '05 Aug, 11:00 AM', reach: '1,180', channels: ['Email', 'In-App'], icon: Trophy, iconColor: 'text-[#2980b9]', iconBg: 'bg-[#e8f4fc]' },
  { id: 5, title: 'Term 2 Fee Due', audience: 'All Parents', status: 'Scheduled', date: '15 Aug, 9:00 AM', reach: '—', channels: ['Email', 'SMS'], icon: FileText, iconColor: 'text-[#f39c12]', iconBg: 'bg-[#fef5e7]', isScheduled: true },
];

export function NotificationsCenter({ onMenuClick }) {
  const [channels, setChannels] = useState({ email: true, sms: true, push: false, inApp: true });
  const [scheduleForLater, setScheduleForLater] = useState(true);

  const toggleChannel = (key) => {
    setChannels(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-20">
      <Header title="Notifications Center" subtitle={dateStr} onMenuClick={onMenuClick} />
      
      <div className="px-4 pt-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 mb-3">
          <span className="text-[10px] text-gray-400">Operations</span>
          <span className="text-[10px] text-gray-300">›</span>
          <span className="text-[10px] font-bold text-[#1a5276]">Notifications</span>
        </div>

        {/* Title */}
        <div className="mb-5">
          <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight mb-1">Notifications Center</h2>
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Compose, schedule, and track school-wide announcements.
          </p>
        </div>

        <div className="mb-5 flex items-start gap-2 rounded-[14px] border border-[#f8c471] bg-[#fef5e7] px-3.5 py-2.5">
          <Clock4 className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
          <div>
            <p className="text-[11.5px] font-bold text-[#8a6116] leading-tight mb-0.5">
              Coming soon
            </p>
            <p className="text-[10.5px] text-[#8a6116]/85 leading-snug">
              Sending is not wired up yet, and the figures and history below are
              placeholders rather than real delivery data.
            </p>
          </div>
        </div>

        {/* Dynamic Stats Cards Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {/* SENT Card */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 relative overflow-hidden flex flex-col justify-between min-h-[110px]">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#e8f4fc] rounded-full blur-[2px]" />
            <div className="relative z-10 flex justify-between items-start mb-2">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Sent</p>
                <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">42</h3>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="size-8 rounded-xl bg-[#1a5276] grid place-items-center shadow-sm">
                  <Send className="w-4 h-4 text-white" />
                </div>
                <span className="text-[9px] font-bold text-[#27ae60] bg-[#eafaf1] px-1.5 py-0.5 rounded">↑ 12%</span>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] text-gray-400 mb-2">Last 30 days</p>
              <div className="h-1 bg-gray-100 rounded-full w-full overflow-hidden">
                <div className="h-full bg-[#1a5276] rounded-full w-[80%]" />
              </div>
            </div>
          </div>

          {/* SCHEDULED Card */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-orange-100/50 relative overflow-hidden flex flex-col justify-between min-h-[110px]">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#fef5e7] rounded-full blur-[2px]" />
            <div className="relative z-10 flex justify-between items-start mb-2">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Scheduled</p>
                <h3 className="text-[28px] font-bold text-[#f39c12] leading-none">1</h3>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="size-8 rounded-xl bg-[#f39c12] grid place-items-center shadow-sm">
                  <Clock4 className="w-4 h-4 text-white" />
                </div>
                <span className="text-[9px] font-bold text-[#f39c12] bg-[#fef5e7] px-1.5 py-0.5 rounded flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-[#f39c12]" /> 1 queued
                </span>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] text-gray-400 mb-2">Pending send</p>
              <div className="h-1 bg-gray-100 rounded-full w-full overflow-hidden">
                <div className="h-full bg-[#f39c12] rounded-full w-[10%]" />
              </div>
            </div>
          </div>

          {/* AVG REACH Card */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 relative overflow-hidden flex flex-col justify-between min-h-[110px]">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#e8f4fc] rounded-full blur-[2px]" />
            <div className="relative z-10 flex justify-between items-start mb-2">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Avg Reach</p>
                <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">1.2<span className="text-[14px]">k</span></h3>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="size-8 rounded-xl bg-[#2980b9] grid place-items-center shadow-sm">
                  <Users className="w-4 h-4 text-white" />
                </div>
                <span className="text-[9px] font-bold text-[#27ae60] bg-[#eafaf1] px-1.5 py-0.5 rounded">↑ 4.8%</span>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] text-gray-400 mb-2">Per notification</p>
              <div className="h-1 bg-gray-100 rounded-full w-full overflow-hidden">
                <div className="h-full bg-[#2980b9] rounded-full w-[85%]" />
              </div>
            </div>
          </div>

          {/* AVG READ Card */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 relative overflow-hidden flex flex-col justify-between min-h-[110px]">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#e8f4fc] rounded-full blur-[2px]" />
            <div className="relative z-10 flex justify-between items-start mb-2">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Avg Read</p>
                <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">71<span className="text-[14px]">%</span></h3>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="size-8 rounded-xl bg-[#1a5276] grid place-items-center shadow-sm">
                  <Mail className="w-4 h-4 text-white" />
                </div>
                <span className="text-[9px] font-bold text-[#27ae60] bg-[#eafaf1] px-1.5 py-0.5 rounded">↑ 2.3%</span>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] text-gray-400 mb-2">Read rate</p>
              <div className="h-1 bg-gray-100 rounded-full w-full overflow-hidden">
                <div className="h-full bg-[#1a5276] rounded-full w-[71%]" />
              </div>
            </div>
          </div>
        </div>

        {/* Compose Notification Section */}
        <div className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden mb-6">
          <div className="px-4 py-4 flex items-start gap-3">
            <div className="size-8 rounded-lg bg-[#e8f4fc] grid place-items-center shrink-0">
              <Edit3 className="w-4 h-4 text-[#1a5276]" />
            </div>
            <div>
              <h3 className="text-[13px] font-bold text-[#1a2b3c] leading-tight">Compose Notification</h3>
              <p className="text-[10px] text-gray-500 mt-0.5">Create a new announcement</p>
            </div>
          </div>

          <div className="px-4 pb-4 flex flex-col gap-4">
            {/* Title Input */}
            <div>
              <label className="block text-[9px] font-bold text-[#1a2b3c] uppercase tracking-wider mb-1.5">Title</label>
              <input 
                type="text" 
                defaultValue="Term 1 Parent-Teacher Meeting"
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-[12px] font-medium text-gray-900 focus:outline-none focus:border-[#1a5276]"
              />
            </div>

            {/* Audience Dropdown */}
            <div>
              <label className="block text-[9px] font-bold text-[#1a2b3c] uppercase tracking-wider mb-1.5">Audience</label>
              <select className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-[12px] font-medium text-gray-900 focus:outline-none focus:border-[#1a5276] appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2220%22%20height%3D%2220%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M5%207.5L10%2012.5L15%207.5%22%20stroke%3D%22%236b7280%22%20stroke-width%3D%221.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20fill%3D%22none%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[position:right_12px_center]">
                <option>All School (Parents, Students, Staff)</option>
                <option>All Parents</option>
                <option>All Students</option>
                <option>All Staff</option>
              </select>
            </div>

            {/* Delivery Channels */}
            <div>
              <label className="block text-[9px] font-bold text-[#1a2b3c] uppercase tracking-wider mb-1.5">Delivery Channels</label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => toggleChannel('email')}
                  className={`py-2 rounded-lg text-[11px] font-bold flex justify-center items-center gap-1.5 transition-colors border ${
                    channels.email ? 'bg-[#0e3a56] border-[#0e3a56] text-white' : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </button>
                <button 
                  onClick={() => toggleChannel('sms')}
                  className={`py-2 rounded-lg text-[11px] font-bold flex justify-center items-center gap-1.5 transition-colors border ${
                    channels.sms ? 'bg-[#0e3a56] border-[#0e3a56] text-white' : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" /> SMS
                </button>
                <button 
                  onClick={() => toggleChannel('push')}
                  className={`py-2 rounded-lg text-[11px] font-bold flex justify-center items-center gap-1.5 transition-colors border ${
                    channels.push ? 'bg-[#0e3a56] border-[#0e3a56] text-white' : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" /> Push
                </button>
                <button 
                  onClick={() => toggleChannel('inApp')}
                  className={`py-2 rounded-lg text-[11px] font-bold flex justify-center items-center gap-1.5 transition-colors border ${
                    channels.inApp ? 'bg-[#0e3a56] border-[#0e3a56] text-white' : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" /> In-App
                </button>
              </div>
            </div>

            {/* Message Box */}
            <div>
              <label className="block text-[9px] font-bold text-[#1a2b3c] uppercase tracking-wider mb-1.5">Message</label>
              <textarea 
                rows="6"
                defaultValue="Dear Parents, we are pleased to invite you to the Term 1 Parent-Teacher Meeting on Saturday, 16 August 2026 from 9:00 AM to 12:30 PM. Please confirm your attendance."
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-3 text-[12px] text-gray-800 focus:outline-none focus:border-[#1a5276] leading-relaxed resize-none"
              />
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[9px] text-gray-400">Plain text - No HTML</span>
                <span className="text-[9px] text-gray-400">218 / 500</span>
              </div>
            </div>

            {/* Schedule Section */}
            <div className="bg-gray-50/50 rounded-xl border border-gray-100 p-3 mt-2">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <Clock4 className="w-3.5 h-3.5 text-[#1a5276]" />
                  <span className="text-[11px] font-bold text-[#1a2b3c]">Schedule for later</span>
                </div>
                {/* Toggle */}
                <button 
                  onClick={() => setScheduleForLater(!scheduleForLater)}
                  className={`w-9 h-5 rounded-full relative transition-colors ${scheduleForLater ? 'bg-[#1a5276]' : 'bg-gray-300'}`}
                >
                  <div className={`size-4 bg-white rounded-full absolute top-[2px] transition-all shadow-sm ${scheduleForLater ? 'left-[18px]' : 'left-[2px]'}`} />
                </button>
              </div>

              {scheduleForLater && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-1">Date</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        defaultValue="08/15/2026"
                        className="w-full bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-[11px] font-medium text-gray-900 focus:outline-none focus:border-[#1a5276]"
                      />
                      <Calendar className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-[9px]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-1">Time</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        defaultValue="09:00 AM"
                        className="w-full bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-[11px] font-medium text-gray-900 focus:outline-none focus:border-[#1a5276]"
                      />
                      <Clock4 className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-[9px]" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 mt-2">
              {/* Nothing behind these yet — there is no notifications
                  backend. Disabled with an explanation beats a button that
                  silently does nothing. */}
              <button
                disabled
                title="Notification delivery is not built yet"
                className="flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 rounded-lg text-[11px] font-bold text-gray-400 cursor-not-allowed shadow-sm"
              >
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button
                disabled
                title="Notification delivery is not built yet"
                className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 border border-gray-200 text-gray-400 rounded-lg text-[11px] font-bold cursor-not-allowed shadow-sm"
              >
                <Send className="w-3.5 h-3.5" /> Send Now
              </button>
            </div>
          </div>
        </div>

        {/* Notification History */}
        <div>
          <div className="mb-4">
            <h3 className="text-[14px] font-bold text-[#1a2b3c] leading-tight">Notification History</h3>
            <p className="text-[10px] text-gray-500 mt-0.5">Recent sent and scheduled</p>
          </div>

          <div className="flex flex-col gap-3">
            {MOCK_HISTORY.map((item, idx) => (
              <div 
                key={item.id} 
                className={`bg-white rounded-[16px] shadow-sm border border-gray-100/50 p-4 relative overflow-hidden ${
                  item.isAlert ? 'border-l-4 border-l-[#d35400]' : item.isScheduled ? 'border-l-4 border-l-[#f39c12]' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`size-10 rounded-xl grid place-items-center ${item.iconBg}`}>
                      <item.icon className={`w-5 h-5 ${item.iconColor}`} />
                    </div>
                    <div>
                      <h4 className="text-[13px] font-bold text-[#1a2b3c] leading-tight flex items-center gap-2">
                        {item.title}
                      </h4>
                      <p className="text-[10px] text-gray-500 mt-0.5">{item.audience}</p>
                    </div>
                  </div>
                  
                  {item.isScheduled ? (
                    <span className="text-[9px] font-bold text-[#f39c12] bg-[#fef5e7] px-2 py-1 rounded-full flex items-center gap-1">
                      <Clock4 className="w-3 h-3" /> Scheduled
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold text-[#27ae60] bg-[#eafaf1] px-2 py-1 rounded-full flex items-center gap-1">
                      <div className="size-1.5 rounded-full bg-[#27ae60]" /> Sent
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-gray-50/50 rounded-lg p-2.5">
                    <p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                      {item.isScheduled ? 'Scheduled' : 'Sent'}
                    </p>
                    <p className="text-[11px] font-bold text-gray-900">{item.date}</p>
                  </div>
                  <div className="bg-gray-50/50 rounded-lg p-2.5">
                    <p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider mb-1">Reach</p>
                    <p className="text-[11px] font-bold text-[#1a5276]">{item.reach}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <p className="text-[9px] text-gray-400">Channels:</p>
                  <div className="flex items-center gap-1.5">
                    {item.channels.map(ch => (
                      <div key={ch} title={ch}>
                        {ch === 'Email' && <Mail className="w-3 h-3 text-[#1a5276]" />}
                        {ch === 'SMS' && <MessageSquare className="w-3 h-3 text-[#1a5276]" />}
                        {ch === 'In-App' && <Bell className="w-3 h-3 text-[#1a5276]" />}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="py-4 flex items-center justify-between">
            <p className="text-[10px] text-gray-500 font-medium">Showing 5 of 5</p>
            <div className="flex items-center gap-1">
              <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-400 hover:bg-gray-100 transition-colors">
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button className="size-6 rounded bg-[#0e3a56] text-white text-[10px] font-bold grid place-items-center">
                1
              </button>
              <button className="size-6 rounded bg-white text-gray-600 border border-gray-200 text-[10px] font-bold grid place-items-center hover:bg-gray-50 transition-colors">
                2
              </button>
              <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-600 hover:bg-gray-100 transition-colors">
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
