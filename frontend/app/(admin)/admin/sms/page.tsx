'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProtectedRoute } from '@/components/common/protected-route';
import { smsApi, SmsGatewayStatus, AudienceCountData, BroadcastHistoryItem } from '@/services/sms';
import { instituteConfig } from '@/config/institute.config';
import { ErrorMessage } from '@/components/common/error-message';
import {
  MessageSquare,
  Send,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Radio,
  Clock,
  Sparkles,
  RefreshCw,
  GraduationCap,
  BookOpen,
  UserCheck,
  History,
  FileText,
} from 'lucide-react';

type TargetRoleType = 'ALL' | 'STUDENT' | 'TEACHER' | 'CENTER_MANAGER';

const QUICK_TEMPLATES = [
  {
    title: '🏫 Holiday Notice',
    text: 'EnglishGate Institute Notice: Please be informed that the institute and lecture classrooms will be closed on [Date] for public holiday. Normal sessions resume on [Date].',
  },
  {
    title: '⚠️ Lecture Reschedule',
    text: 'EnglishGate Alert: Due to unavoidable circumstances, scheduled lectures on [Day] are rescheduled. Please check your student portal for updated timings.',
  },
  {
    title: '💳 Tuition Fee Reminder',
    text: `EnglishGate Reminder: Kindly ensure your monthly course tuition fee is settled to maintain uninterrupted learning portal and classroom access. Inquiries: ${instituteConfig.contact.hotline.trim()}.`,
  },
  {
    title: '📢 Term Exam Schedule',
    text: 'EnglishGate Announcement: Term assessments and oral evaluations will commence from [Date]. Please log in to your portal for the detailed timetable.',
  },
];

export default function AdminSmsBroadcastPage() {
  const [gatewayStatus, setGatewayStatus] = useState<SmsGatewayStatus | null>(null);
  const [selectedRole, setSelectedRole] = useState<TargetRoleType>('ALL');
  const [audienceCount, setAudienceCount] = useState<AudienceCountData | null>(null);
  const [history, setHistory] = useState<BroadcastHistoryItem[]>([]);
  const [message, setMessage] = useState('');
  const [senderId, setSenderId] = useState('');

  // States
  const [loading, setLoading] = useState(true);
  const [audienceLoading, setAudienceLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Load gateway status & history
  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [statusRes, historyRes] = await Promise.allSettled([
        smsApi.getStatus(),
        smsApi.getBroadcastHistory(),
      ]);

      if (statusRes.status === 'fulfilled' && statusRes.value?.data) {
        setGatewayStatus(statusRes.value.data);
      }
      if (historyRes.status === 'fulfilled' && historyRes.value?.data) {
        setHistory(historyRes.value.data);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to initialize SMS broadcast center.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch audience count when selected role changes
  const fetchAudienceCount = useCallback(async (role: TargetRoleType) => {
    setAudienceLoading(true);
    try {
      const res = await smsApi.getAudienceCount(role);
      if (res?.data) {
        setAudienceCount(res.data);
      }
    } catch {
      // fallback
    } finally {
      setAudienceLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    fetchAudienceCount(selectedRole);
  }, [selectedRole, fetchAudienceCount]);

  // Character calculations
  const charCount = message.length;
  const smsParts = charCount === 0 ? 0 : charCount <= 160 ? 1 : Math.ceil(charCount / 153);

  // Handle Send Broadcast
  const handleSendBroadcast = async () => {
    if (!message.trim()) {
      setErrorMessage('SMS message content cannot be empty.');
      return;
    }

    setSending(true);
    setErrorMessage(null);
    setShowConfirmModal(false);

    try {
      const res = await smsApi.broadcastToUsers({
        message: message.trim(),
        targetRole: selectedRole,
        senderId: senderId.trim() || undefined,
      });

      setSuccessMessage(
        res.message ||
          `Broadcast sent successfully to ${res.data?.sentCount || 0} mobile contacts!`
      );
      setMessage('');
      setTimeout(() => setSuccessMessage(null), 6000);

      // Refresh history & audience
      const hRes = await smsApi.getBroadcastHistory();
      if (hRes?.data) setHistory(hRes.data);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to dispatch SMS broadcast.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['ADMIN', 'CENTER_MANAGER']}>
      <DashboardLayout
        currentRole="ADMIN"
        breadcrumbs={[{ label: 'Communications', href: '/admin/dashboard' }, { label: 'SMS Broadcast' }]}
        title="SMS Broadcast Center"
        subtitle="Send instant bulk custom SMS announcements to all registered users or targeted roles via oZoneSender gateway."
        isLoading={loading}
        loadingMessage="Connecting to SMS gateway..."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                loadData();
                fetchAudienceCount(selectedRole);
              }}
              className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] rounded-full px-4 h-9.5 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>Refresh Gateway</span>
            </button>
          </div>
        }
      >
        <div className="space-y-6">
          {errorMessage && <ErrorMessage message={errorMessage} />}
          {successMessage && (
            <div className="rounded-[1.75rem] border border-emerald-200 bg-emerald-50/90 p-4 text-xs text-emerald-900 flex items-center gap-2.5 shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-bold">{successMessage}</span>
            </div>
          )}

          {/* TOP METRICS & GATEWAY STATUS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Gateway Status Card */}
            <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  SMS Gateway
                </span>
                <div
                  className={`h-2.5 w-2.5 rounded-full ${
                    gatewayStatus?.configured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                  }`}
                />
              </div>
              <div className="mt-3">
                <div className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                  <span>oZoneSender</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      gatewayStatus?.configured
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {gatewayStatus?.configured ? 'Operational' : 'Mock Dev Mode'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1 font-mono">
                  Sender: {gatewayStatus?.senderId || 'oZone Demo'}
                </div>
              </div>
            </div>

            {/* Target Mobile Contacts */}
            <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Target Mobile Contacts
                </span>
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-slate-900 tracking-tight">
                  {audienceLoading ? '...' : audienceCount?.validPhonesCount ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Verified Sri Lankan numbers ({selectedRole})
                </div>
              </div>
            </div>

            {/* Total Registered Accounts */}
            <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Registered Accounts
                </span>
                <div className="h-8 w-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <UserCheck className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-slate-900 tracking-tight">
                  {audienceLoading ? '...' : audienceCount?.totalUsers ?? 0}
                </div>
                <div className="text-[11px] text-purple-700 mt-0.5 font-medium">
                  {selectedRole === 'ALL' ? 'Total Platform Users' : `${selectedRole} Accounts`}
                </div>
              </div>
            </div>

            {/* Recent Broadcasts Count */}
            <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Broadcasts Dispatched
                </span>
                <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Radio className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-slate-900 tracking-tight">
                  {history.length}
                </div>
                <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
                  Recorded in Audit Trail
                </div>
              </div>
            </div>
          </div>

          {/* MAIN BROADCAST COMPOSER & HISTORY */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* COMPOSER CARD (7 COLS) */}
            <div className="lg:col-span-7 rounded-[2rem] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Compose Bulk SMS
                    </h3>
                    <p className="text-xs text-slate-500">
                      Craft and dispatch SMS broadcasts to institutional contacts.
                    </p>
                  </div>
                </div>
              </div>

              {/* 1. Target Audience Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-800">
                  Target Audience Group <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { role: 'ALL' as TargetRoleType, label: 'All Users', desc: 'Everyone' },
                    { role: 'STUDENT' as TargetRoleType, label: 'Students', desc: 'Student body' },
                    { role: 'TEACHER' as TargetRoleType, label: 'Teachers', desc: 'Faculty staff' },
                    { role: 'CENTER_MANAGER' as TargetRoleType, label: 'Managers', desc: 'Branch team' },
                  ].map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => setSelectedRole(item.role)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        selectedRole === item.role
                          ? 'border-[#2563eb] bg-blue-50/50 shadow-2xs'
                          : 'border-slate-200/80 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div
                        className={`text-xs font-bold ${
                          selectedRole === item.role ? 'text-[#2563eb]' : 'text-slate-800'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Quick Templates */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-500">
                  Quick Message Templates (Click to insert)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TEMPLATES.map((tmpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setMessage(tmpl.text)}
                      className="text-[11px] font-medium px-3 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:text-[#2563eb] transition-all text-slate-700 cursor-pointer"
                    >
                      {tmpl.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Message Textarea */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    SMS Message Content <span className="text-rose-500">*</span>
                  </label>
                  <div className="text-[11px] font-mono font-medium text-slate-500">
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
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type your official announcement or message here... (e.g. EnglishGate: Dear students, please note that...)"
                  className="w-full text-xs p-3.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563eb] transition-all leading-relaxed"
                />
              </div>

              {/* 4. Action row */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    Will be sent to <strong>{audienceCount?.validPhonesCount ?? 0}</strong> unique mobile numbers.
                  </span>
                </div>

                <button
                  type="button"
                  disabled={sending || !message.trim() || (audienceCount?.validPhonesCount ?? 0) === 0}
                  onClick={() => setShowConfirmModal(true)}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-6 h-10 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{sending ? 'Dispatching Broadcast...' : 'Review & Send Broadcast'}</span>
                </button>
              </div>
            </div>

            {/* BROADCAST AUDIT HISTORY (5 COLS) */}
            <div className="lg:col-span-5 rounded-[2rem] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <History className="h-3.5 w-3.5" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    Recent Broadcasts
                  </h3>
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Audit History
                </span>
              </div>

              {history.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No previous broadcast records logged.
                </div>
              ) : (
                <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1">
                  {history.map((h) => {
                    const isCourse = h.type === 'COURSE_BULK_SMS';
                    return (
                      <div
                        key={h.id}
                        className="rounded-2xl border border-slate-200/80 p-3.5 hover:border-blue-200 transition-all bg-slate-50/40 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                              isCourse
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-blue-50 text-[#2563eb] border-blue-200'
                            }`}
                          >
                            {isCourse ? `Course: ${h.courseCode || 'Class'}` : `Audience: ${h.targetRole || 'ALL'}`}
                          </span>
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>
                              {h.timestamp
                                ? new Date(h.timestamp).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </span>
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-700 font-medium line-clamp-2 leading-relaxed">
                          &ldquo;{h.messagePreview}&rdquo;
                        </p>

                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-[10px] text-slate-500">
                          <span>
                            Sent: <strong className="text-emerald-700 font-bold">{h.sentCount}</strong> /{' '}
                            {h.totalTargeted}
                          </span>
                          <span>By: {h.sender?.name || 'Admin Staff'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CONFIRMATION MODAL */}
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-[2rem] bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                  <Send className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Confirm SMS Broadcast
                  </h3>
                  <p className="text-xs text-slate-500">
                    Please review message parameters before sending.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Target Group:</span>
                  <span className="font-bold text-slate-800">{selectedRole}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Recipients Count:</span>
                  <span className="font-bold text-[#2563eb]">{audienceCount?.validPhonesCount ?? 0} mobile phones</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">SMS Parts per Recipient:</span>
                  <span className="font-mono font-bold text-slate-800">{smsParts} part ({charCount} chars)</span>
                </div>
                <div className="pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Message Preview
                  </span>
                  <p className="text-[11px] text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200 leading-relaxed max-h-32 overflow-y-auto">
                    {message}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="text-xs font-bold px-4 h-9.5 rounded-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendBroadcast}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all cursor-pointer"
                >
                  Confirm & Dispatch Now
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
