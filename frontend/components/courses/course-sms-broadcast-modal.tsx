'use client';

import React, { useState } from 'react';
import { smsApi } from '@/services/sms';
import { instituteConfig } from '@/config/institute.config';
import {
  MessageSquare,
  Send,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Clock,
  Sparkles,
} from 'lucide-react';

interface CourseSmsBroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  courseCode?: string;
  enrolledCount: number;
  onSuccess?: (sentCount: number) => void;
}

const COURSE_TEMPLATES = [
  {
    title: '📚 New PDF Materials',
    text: (code: string) =>
      `EnglishGate (${code}): New lecture study materials and weekly notes have been published to your course portal. Please log in to download.`,
  },
  {
    title: '⏰ Class Reschedule',
    text: (code: string) =>
      `EnglishGate (${code}) Notice: Upcoming lecture session has been rescheduled. Please review the updated timetable on your student dashboard.`,
  },
  {
    title: '🎥 Live Zoom Classroom',
    text: (code: string) =>
      `EnglishGate (${code}) Alert: Your live Zoom online classroom is now active. Please join via your student portal.`,
  },
  {
    title: '📝 Assessment / Test Due',
    text: (code: string) =>
      `EnglishGate (${code}): Reminder that course assessment / homework submission is due this week. Inquiries: ${instituteConfig.contact.hotline.trim()}.`,
  },
];

export function CourseSmsBroadcastModal({
  isOpen,
  onClose,
  courseId,
  courseTitle,
  courseCode = 'Course',
  enrolledCount,
  onSuccess,
}: CourseSmsBroadcastModalProps) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const charCount = message.length;
  const smsParts = charCount === 0 ? 0 : charCount <= 160 ? 1 : Math.ceil(charCount / 153);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setErrorMessage('Please type a message before sending.');
      return;
    }

    setSending(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await smsApi.broadcastToCourseStudents(courseId, {
        message: message.trim(),
      });

      const sentCount = res.data?.sentCount || 0;
      setSuccessMessage(
        res.message || `Broadcast successfully delivered to ${sentCount} enrolled students!`
      );
      setMessage('');
      if (onSuccess) onSuccess(sentCount);

      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 2500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to dispatch course SMS broadcast.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-[2rem] bg-white p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                Broadcast SMS to Enrolled Students
              </h3>
              <p className="text-xs text-slate-500 line-clamp-1">
                {courseCode} &bull; {courseTitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-3 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-bold">{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSend} className="space-y-4">
          {/* Audience Pill */}
          <div className="rounded-2xl bg-blue-50/60 border border-blue-100 p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Users className="h-4 w-4 text-[#2563eb]" />
              <span>Target: Enrolled Students Only</span>
            </div>
            <span className="font-bold text-[#2563eb] bg-white px-2.5 py-0.5 rounded-full border border-blue-200 text-[11px]">
              {enrolledCount} active students
            </span>
          </div>

          {/* Quick Template Chips */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-500">
              Quick Templates (Click to insert)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COURSE_TEMPLATES.map((tmpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMessage(tmpl.text(courseCode))}
                  className="text-[11px] font-medium px-3 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:text-[#2563eb] transition-all text-slate-700 cursor-pointer"
                >
                  {tmpl.title}
                </button>
              ))}
            </div>
          </div>

          {/* Textarea */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-slate-800">
                Message Content <span className="text-rose-500">*</span>
              </label>
              <div className="text-[11px] font-mono text-slate-500">
                <span className={charCount > 160 ? 'text-amber-600 font-bold' : 'text-slate-700'}>
                  {charCount} chars
                </span>{' '}
                •{' '}
                <span className="font-bold text-[#2563eb]">
                  {smsParts} SMS {smsParts === 1 ? 'part' : 'parts'}
                </span>
              </div>
            </div>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. EnglishGate: Dear students, please note that tomorrow's lecture starts at 10:00 AM..."
              className="w-full text-xs p-3.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563eb] transition-all leading-relaxed"
              required
            />
          </div>

          {/* Notice */}
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Dispatched via oZoneSender SMS gateway to active enrolled student mobiles.</span>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="text-xs font-bold px-4 h-9.5 rounded-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending || !message.trim() || enrolledCount === 0}
              className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending ? 'Sending SMS...' : `Send SMS to ${enrolledCount} Students`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
