'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { enrollmentsApi } from '@/services/enrollments';
import { paymentsApi, PaymentRecord } from '@/services/payments';
import { Course } from '@/types';
import { formatLKR } from '@/lib/currency';
import { sanitizeUrl } from '@/lib/utils';
import {
  CreditCard,
  Banknote,
  Search,
  RefreshCw,
  CheckCircle,
  Clock,
  Plus,
  Receipt,
  Printer,
  Copy,
  Check,
  X,
  FileText,
  Sparkles,
  GraduationCap,
  Upload,
  AlertCircle,
  Image as ImageIcon,
  BookOpen,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function StudentPaymentsPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals state
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [selectedReceiptPayment, setSelectedReceiptPayment] = useState<PaymentRecord | null>(null);
  const [previewSlipPayment, setPreviewSlipPayment] = useState<PaymentRecord | null>(null);

  // Submit Bank Slip Form state
  const [formCourseId, setFormCourseId] = useState('');
  const [formAmount, setFormAmount] = useState<number>(0);
  const [formBillingMonth, setFormBillingMonth] = useState('');
  const [formSlipUrl, setFormSlipUrl] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Billing months list (includes cross-year boundary)
  const currentYear = new Date().getFullYear();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const billingMonthsList: string[] = [
    `December ${currentYear - 1}`,
    ...monthNames.map((name) => `${name} ${currentYear}`),
    `January ${currentYear + 1}`,
  ];
  const currentBillingMonth = `${monthNames[new Date().getMonth()]} ${currentYear}`;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [paymentsRes, enrolledRes] = await Promise.allSettled([
        paymentsApi.getPayments(),
        enrollmentsApi.getMyEnrolledCourses(),
      ]);

      if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
        setPayments(paymentsRes.value.data);
      } else if (paymentsRes.status === 'rejected') {
        const reason = paymentsRes.reason as Error | undefined;
        setError(reason?.message || 'Failed to load tuition payments history.');
      }
      if (enrolledRes.status === 'fulfilled' && enrolledRes.value?.data) {
        setEnrolledCourses(enrolledRes.value.data.map((item) => item.course));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load tuition payments history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Open Submit Slip Modal
  const handleOpenSubmitModal = () => {
    setFormError(null);
    const initialCourse = enrolledCourses[0];
    setFormCourseId(initialCourse ? initialCourse.id : '');
    setFormAmount(initialCourse ? initialCourse.feeLKR || 0 : 0);
    setFormBillingMonth(currentBillingMonth);
    setFormSlipUrl('');
    setFormNotes('');
    setIsSubmitModalOpen(true);
  };

  const handleCourseSelectionChange = (courseId: string) => {
    setFormCourseId(courseId);
    const found = enrolledCourses.find((c) => c.id === courseId);
    if (found && found.feeLKR !== undefined) {
      setFormAmount(found.feeLKR);
    }
  };

  const handleSlipFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setFormError('Invalid slip format. Only PNG, JPEG, WebP images or PDF documents are permitted.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError('Slip file size exceeds 5MB limit. Please upload a compressed image or PDF.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const result = uploadEvent.target?.result as string;
      if (result) {
        setFormSlipUrl(result);
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const existingPaymentForSelected = useMemo(() => {
    if (!formCourseId || !formBillingMonth) return null;
    const targetMonth = formBillingMonth.trim().toLowerCase();
    return payments.find((p) => {
      const pCourseId =
        typeof p.courseId === 'object' && p.courseId
          ? (p.courseId as any)._id || (p.courseId as any).id
          : p.courseId;
      const pMonth = (p.billingMonth || '').trim().toLowerCase();
      return (
        pCourseId === formCourseId &&
        pMonth === targetMonth &&
        (p.status === 'verified' || p.status === 'pending')
      );
    });
  }, [payments, formCourseId, formBillingMonth]);

  const handleSubmitSlip = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formCourseId) {
      setFormError('Please select a course for tuition payment.');
      return;
    }
    if (formAmount <= 0) {
      setFormError('Tuition fee amount must be a positive number.');
      return;
    }
    if (!formSlipUrl) {
      setFormError('Please upload or attach your bank deposit slip.');
      return;
    }

    if (existingPaymentForSelected) {
      if (existingPaymentForSelected.status === 'verified') {
        setFormError(
          `Tuition fee for this course for ${formBillingMonth} has already been paid and verified (Receipt #${existingPaymentForSelected.receiptNumber}). Each course can only be paid once per month.`
        );
      } else {
        setFormError(
          `A payment for this course for ${formBillingMonth} has already been submitted and is pending verification (Receipt #${existingPaymentForSelected.receiptNumber}). Each course can only be paid once per month.`
        );
      }
      return;
    }

    setFormLoading(true);
    try {
      await paymentsApi.recordTuitionPayment({
        courseId: formCourseId,
        amountLKR: Number(formAmount),
        paymentMethod: 'bank_transfer',
        billingMonth: formBillingMonth || currentBillingMonth,
        slipUrl: formSlipUrl,
        notes: formNotes.trim() || undefined,
      });

      setSuccessMessage('Bank deposit slip submitted successfully! Awaiting center manager verification.');
      setTimeout(() => setSuccessMessage(null), 5000);
      setIsSubmitModalOpen(false);
      await loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to submit bank deposit slip');
    } finally {
      setFormLoading(false);
    }
  };

  const totalVerifiedLKR = payments
    .filter((p) => p.status === 'verified')
    .reduce((acc, curr) => acc + (curr.amountLKR || 0), 0);

  const pendingCount = payments.filter((p) => p.status === 'pending').length;
  const verifiedCount = payments.filter((p) => p.status === 'verified').length;

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <DashboardLayout
        currentRole="STUDENT"
        title="My Tuition Fees & Official Receipts"
        subtitle="Access your verified payment receipts, track monthly subscription status, and submit bank transfer deposit slips."
        breadcrumbs={[
          { label: 'Student Hub', href: '/student/dashboard' },
          { label: 'Tuition & Receipts' },
        ]}
        isLoading={loading}
        loadingMessage="Loading student tuition receipts from database..."
        action={
          <button
            onClick={handleOpenSubmitModal}
            className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-10 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Submit Bank Deposit Slip</span>
          </button>
        }
      >
        <div className="space-y-6">
          {successMessage && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2.5 shadow-xs">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{successMessage}</span>
            </div>
          )}

          {error && <ErrorMessage message={error} />}

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[1.75rem] border border-slate-200/80 bg-gradient-to-br from-white to-emerald-50/40 p-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Total Tuition Paid
                </p>
                <h3 className="mt-1 text-2xl font-black text-slate-900 font-mono">
                  {formatLKR(totalVerifiedLKR)}
                </h3>
                <p className="mt-1 text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  {verifiedCount} verified payments
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shrink-0 shadow-xs">
                <Banknote className="h-6 w-6" />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200/80 bg-gradient-to-br from-white to-amber-50/40 p-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Pending Verification
                </p>
                <h3 className="mt-1 text-2xl font-black text-amber-900 font-mono">
                  {pendingCount}
                </h3>
                <p className="mt-1 text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Awaiting manager approval
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 shrink-0 shadow-xs">
                <Clock className="h-6 w-6" />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200/80 bg-gradient-to-br from-white to-blue-50/40 p-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Enrolled Courses
                </p>
                <h3 className="mt-1 text-2xl font-black text-[#2563eb] font-mono">
                  {enrolledCourses.length}
                </h3>
                <p className="mt-1 text-[11px] text-[#2563eb] font-semibold flex items-center gap-1">
                  <GraduationCap className="h-3 w-3" />
                  Active courses in LMS
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-[#2563eb] shrink-0 shadow-xs">
                <BookOpen className="h-6 w-6" />
              </div>
            </div>
          </div>

          {/* Payments History Table Card */}
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <span>Payment History & Receipts</span>
                  <span className="font-mono text-xs font-bold text-[#2563eb] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/70">
                    {payments.length} Transactions
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official database receipts for tuition fees paid in Sri Lankan Rupees (LKR)
                </p>
              </div>

              <button
                onClick={handleOpenSubmitModal}
                className="h-9 px-4 gap-1.5 text-xs bg-blue-50 hover:bg-blue-100/70 text-[#2563eb] font-bold rounded-full border border-blue-200 transition-all flex items-center cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Submit New Slip</span>
              </button>
            </div>

            <div className="pt-4">
              {payments.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <Receipt className="mx-auto h-12 w-12 text-blue-200" />
                  <h3 className="text-base font-bold text-slate-800">No payment records yet</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    You have no recorded tuition payments yet. You can submit a bank deposit slip or visit your center counter to make a payment.
                  </p>
                  <button
                    onClick={handleOpenSubmitModal}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-9 shadow-md shadow-blue-500/20 hover:scale-105 transition-all inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Submit Bank Deposit Slip</span>
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50/80">
                      <TableRow>
                        <TableHead className="w-36 rounded-l-xl">Receipt #</TableHead>
                        <TableHead>Course</TableHead>
                        <TableHead>Billing Month</TableHead>
                        <TableHead>Amount (LKR)</TableHead>
                        <TableHead>Payment Method</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right rounded-r-xl">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((p, idx) => {
                        const course = p.courseId as any;

                        return (
                          <TableRow key={p.id || `pmt-${idx}`} className="hover:bg-blue-50/20 transition-colors">
                            {/* Receipt Number */}
                            <TableCell>
                              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-900">
                                <span>{p.receiptNumber}</span>
                                <button
                                  onClick={() => handleCopy(p.receiptNumber, p.id)}
                                  className="text-slate-400 hover:text-[#2563eb] p-1 rounded-full transition-colors cursor-pointer"
                                  title="Copy Receipt Number"
                                >
                                  {copiedId === p.id ? (
                                    <Check className="h-3 w-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              </div>
                            </TableCell>

                            {/* Course */}
                            <TableCell>
                              <div>
                                <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/70">
                                  {course?.code || 'CRS'}
                                </span>
                                <p className="font-semibold text-xs text-slate-900 truncate mt-1">
                                  {course?.title || 'Academic Course'}
                                </p>
                              </div>
                            </TableCell>

                            {/* Billing Month */}
                            <TableCell>
                              <span className="text-xs font-semibold text-slate-800">
                                {p.billingMonth || 'Monthly'}
                              </span>
                            </TableCell>

                            {/* Amount in LKR */}
                            <TableCell className="font-mono font-bold text-xs text-slate-900">
                              {formatLKR(p.amountLKR || 0)}
                            </TableCell>

                            {/* Payment Method */}
                            <TableCell>
                              <div className="flex flex-col items-start gap-1">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                                    p.paymentMethod === 'cash_at_center'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : p.paymentMethod === 'bank_transfer'
                                      ? 'bg-blue-50 text-[#2563eb] border-blue-200'
                                      : 'bg-purple-50 text-purple-700 border-purple-200'
                                  }`}
                                >
                                  {p.paymentMethod === 'cash_at_center' ? (
                                    <Banknote className="h-3 w-3" />
                                  ) : (
                                    <CreditCard className="h-3 w-3" />
                                  )}
                                  {p.paymentMethod === 'cash_at_center'
                                    ? 'Cash at Center'
                                    : p.paymentMethod === 'bank_transfer'
                                    ? 'Bank Transfer'
                                    : 'Card Online'}
                                </span>

                                {p.slipUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewSlipPayment(p)}
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2563eb] hover:underline cursor-pointer"
                                    title="View Attached Bank Deposit Slip"
                                  >
                                    <FileText className="h-3 w-3" />
                                    <span>View Slip</span>
                                  </button>
                                )}
                              </div>
                            </TableCell>

                            {/* Status */}
                            <TableCell>
                              <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                  p.status === 'verified'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : p.status === 'pending'
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {p.status?.toUpperCase() || 'UNKNOWN'}
                              </span>
                            </TableCell>

                            {/* Date */}
                            <TableCell className="text-xs text-slate-500 whitespace-nowrap font-medium">
                              {new Date(p.createdAt).toLocaleDateString('en-GB')}
                            </TableCell>

                            {/* Action Buttons */}
                            <TableCell className="text-right">
                              <button
                                onClick={() => setSelectedReceiptPayment(p)}
                                className="h-7 px-3 text-[11px] font-bold text-[#2563eb] border border-slate-200 rounded-full hover:bg-blue-50 hover:border-blue-200 transition-all flex items-center gap-1 ml-auto cursor-pointer"
                                title="View Official Printable Receipt"
                              >
                                <Receipt className="h-3 w-3" />
                                <span>Receipt</span>
                              </button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SUBMIT BANK DEPOSIT SLIP MODAL */}
        {isSubmitModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="relative w-full max-w-lg rounded-[2rem] bg-white shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">Submit Bank Deposit Slip</h3>
                    <p className="text-xs text-slate-500">Attach bank deposit slip for monthly tuition payment</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitSlip} className="p-6 space-y-4">
                {formError && <ErrorMessage message={formError} />}

                {/* Course Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select Enrolled Course <span className="text-rose-500">*</span>
                  </label>
                  <Select
                    value={formCourseId}
                    onChange={(e) => handleCourseSelectionChange(e.target.value)}
                    className="text-xs h-10 rounded-xl"
                    required
                  >
                    <option value="">-- Choose Course --</option>
                    {enrolledCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.title} ({formatLKR(c.feeLKR || 0)} / mo)
                      </option>
                    ))}
                  </Select>
                </div>

                {/* Billing Month & Tuition Amount */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Billing Month <span className="text-rose-500">*</span>
                    </label>
                    <Select
                      value={formBillingMonth}
                      onChange={(e) => setFormBillingMonth(e.target.value)}
                      className="text-xs h-10 rounded-xl"
                      required
                    >
                      {billingMonthsList.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Paid Amount (LKR) <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      step="50"
                      value={formAmount}
                      onChange={(e) => setFormAmount(Number(e.target.value))}
                      className="text-xs h-10 font-mono rounded-xl"
                      required
                    />
                  </div>
                </div>

                {existingPaymentForSelected && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900 flex items-start gap-2 shadow-2xs">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="leading-relaxed">
                      <strong className="font-bold">Payment Already Recorded:</strong> You already have a{' '}
                      <span className="font-semibold underline">
                        {existingPaymentForSelected.status === 'verified' ? 'verified payment' : 'pending slip'}
                      </span>{' '}
                      for this course for {formBillingMonth} (Receipt #{existingPaymentForSelected.receiptNumber}).
                      Each course can only be paid once per month.
                    </div>
                  </div>
                )}

                {/* Slip File Upload / URL */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-[#2563eb]" />
                      <span>Bank Deposit Slip (Photo or PDF) <span className="text-rose-500">*</span></span>
                    </label>
                    {formSlipUrl && (
                      <button
                        type="button"
                        onClick={() => setFormSlipUrl('')}
                        className="text-[10px] font-bold text-rose-600 hover:underline"
                      >
                        Remove file
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      onChange={handleSlipFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-bold h-9 px-4 gap-1.5 bg-white border border-slate-200 text-[#2563eb] rounded-full hover:bg-blue-50 transition-all flex items-center shrink-0 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{formSlipUrl ? 'Change File' : 'Upload Slip'}</span>
                    </button>
                    <Input
                      type="text"
                      placeholder="Or enter deposit reference..."
                      value={formSlipUrl.startsWith('data:') ? 'Attached Slip Image File' : formSlipUrl}
                      onChange={(e) => setFormSlipUrl(e.target.value)}
                      disabled={formSlipUrl.startsWith('data:')}
                      className="text-xs h-9 bg-white rounded-xl"
                    />
                  </div>

                  {formSlipUrl && formSlipUrl.startsWith('data:image') && (
                    <div className="mt-2 h-24 w-36 rounded-xl border border-slate-200 overflow-hidden bg-white shadow-xs">
                      <img src={formSlipUrl} alt="Slip preview" className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Student Remarks / Reference (Optional)
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Bank branch, depositor name, or transaction code..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="text-xs h-10 rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsSubmitModalOpen(false)}
                    className="text-xs font-bold px-4 h-9.5 rounded-full text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading || Boolean(existingPaymentForSelected)}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {formLoading ? 'Submitting Slip...' : 'Submit Deposit Slip'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* OFFICIAL PRINTABLE RECEIPT MODAL */}
        {selectedReceiptPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="relative w-full max-w-lg rounded-[2rem] bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
              {/* Actions Header (Not for print) */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-6 py-3.5 print:hidden">
                <span className="text-xs font-bold text-slate-700">Official Student Tuition Receipt</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold h-8 px-3.5 text-xs rounded-full shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print Receipt</span>
                  </button>
                  <button
                    onClick={() => setSelectedReceiptPayment(null)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Receipt Body */}
              <div className="p-8 space-y-6 text-slate-900 bg-white" id="printable-receipt">
                {/* Brand Header */}
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-slate-200 shadow-xs shrink-0 overflow-hidden">
                      <img
                        src="/images/logo.png"
                        alt="EnglishGate Logo"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <h2 className="text-lg font-black tracking-tight text-slate-900">EnglishGate</h2>
                      <p className="text-[10px] font-bold text-[#2563eb] uppercase tracking-widest">
                        Institute of English Language & LMS
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Tuition Receipt
                    </span>
                    <span className="font-mono text-sm font-extrabold text-[#2563eb]">
                      {selectedReceiptPayment.receiptNumber}
                    </span>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {new Date(selectedReceiptPayment.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                {/* Student & Course Details */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Student Information
                    </span>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">
                      {user ? `${user.firstName} ${user.lastName}` : 'Student'}
                    </p>
                    <p className="font-mono text-[11px] text-[#2563eb] font-semibold mt-0.5">
                      {user?.userCode || '—'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {user?.email}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Enrolled Academic Course
                    </span>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">
                      {selectedReceiptPayment.courseId?.title || 'Academic Course'}
                    </p>
                    <p className="font-mono text-[11px] text-slate-700 font-semibold mt-0.5">
                      Code: {selectedReceiptPayment.courseId?.code}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Delivery: {selectedReceiptPayment.courseId?.deliveryMode || 'Hybrid'}
                    </p>
                  </div>
                </div>

                {/* Line Item Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-3">Billing Cycle</th>
                        <th className="py-2.5 px-3 text-right">Amount (LKR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900">Monthly Tuition Fee Access</p>
                          <p className="text-[10px] text-slate-500">
                            Classroom access, study materials, and Zoom lectures
                          </p>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-800">
                          {selectedReceiptPayment.billingMonth || 'Current Month'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {formatLKR(selectedReceiptPayment.amountLKR)}
                        </td>
                      </tr>
                    </tbody>
                    <tfoot className="bg-slate-50 border-t border-slate-200">
                      <tr>
                        <td colSpan={2} className="py-2.5 px-3 font-extrabold text-slate-800 text-right">
                          Total Paid Amount:
                        </td>
                        <td className="py-2.5 px-3 font-mono font-black text-right text-base text-[#2563eb]">
                          {formatLKR(selectedReceiptPayment.amountLKR)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Payment Meta Information */}
                <div className="grid grid-cols-2 gap-4 text-xs border-t border-slate-100 pt-3 text-slate-600">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Payment Mode
                    </span>
                    <span className="font-semibold text-slate-800">
                      {selectedReceiptPayment.paymentMethod === 'cash_at_center'
                        ? 'Cash Paid at Center'
                        : selectedReceiptPayment.paymentMethod === 'bank_transfer'
                        ? 'Bank Deposit Transfer'
                        : 'Online Debit/Credit Card'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Verification Status
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        selectedReceiptPayment.status === 'verified'
                          ? 'text-emerald-700'
                          : selectedReceiptPayment.status === 'pending'
                            ? 'text-amber-700'
                            : selectedReceiptPayment.status === 'refunded'
                              ? 'text-slate-600'
                              : 'text-rose-700'
                      }`}
                    >
                      {selectedReceiptPayment.status === 'verified' ? (
                        <>
                          <CheckCircle className="h-3.5 w-3.5" />
                          OFFICIALLY VERIFIED &amp; ACTIVE
                        </>
                      ) : selectedReceiptPayment.status === 'pending' ? (
                        <>
                          <Clock className="h-3.5 w-3.5" />
                          PENDING VERIFICATION
                        </>
                      ) : selectedReceiptPayment.status === 'refunded' ? (
                        <>REFUNDED</>
                      ) : (
                        <>FAILED / REJECTED</>
                      )}
                    </span>
                  </div>
                </div>

                {selectedReceiptPayment.notes && (
                  <div className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600 border border-slate-200/60">
                    <strong className="text-slate-700">Remarks:</strong> {selectedReceiptPayment.notes}
                  </div>
                )}

                {/* Signature and Stamp Footer */}
                <div className="pt-6 border-t border-dashed border-slate-300 flex items-end justify-between text-xs">
                  <div>
                    <p className="text-[10px] text-slate-400">Issued by EnglishGate Center Management</p>
                    <p className="text-[10px] text-slate-400">Keep this official receipt for batch verification</p>
                  </div>
                  <div className="text-center">
                    <div className="h-10 border-b border-slate-400 w-36 mb-1" />
                    <span className="text-[10px] text-slate-600 uppercase font-semibold">
                      Authorized Signature & Stamp
                    </span>
                  </div>
                </div>
              </div>

              {/* Close Button Footer */}
              <div className="border-t border-slate-100 bg-slate-50 px-6 py-3.5 flex items-center justify-between print:hidden">
                <span className="text-[11px] text-slate-500 font-medium">
                  EnglishGate LMS Automated Receipt Generation
                </span>
                <button
                  onClick={() => setSelectedReceiptPayment(null)}
                  className="text-xs font-bold px-4 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-100 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* BANK DEPOSIT SLIP PREVIEW MODAL */}
        {previewSlipPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="relative w-full max-w-2xl rounded-[2rem] bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">Attached Bank Deposit Slip</h3>
                    <p className="text-xs text-slate-500">
                      Receipt #{previewSlipPayment.receiptNumber} &bull; {formatLKR(previewSlipPayment.amountLKR)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setPreviewSlipPayment(null)}
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 bg-slate-50/50 flex flex-col items-center justify-center min-h-[300px]">
                {previewSlipPayment.slipUrl ? (
                  /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(previewSlipPayment.slipUrl) ? (
                    <iframe
                      src={previewSlipPayment.slipUrl}
                      sandbox=""
                      className="w-full h-96 rounded-2xl border border-slate-200 shadow-xs"
                      title="Bank Deposit Slip PDF"
                    />
                  ) : sanitizeUrl(previewSlipPayment.slipUrl, { allowRelative: true, allowDataImage: true }) ? (
                    <div className="max-h-[500px] overflow-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                      <img
                        src={sanitizeUrl(previewSlipPayment.slipUrl, { allowRelative: true, allowDataImage: true })!}
                        alt="Bank Deposit Slip"
                        className="max-w-full h-auto object-contain rounded-xl"
                      />
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 max-w-md">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Deposit Reference Number
                      </p>
                      <p className="font-mono text-sm font-bold text-slate-900 break-all">
                        {previewSlipPayment.slipUrl}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="text-center py-12 text-slate-400 text-xs font-medium">
                    No slip document attached for this payment record.
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 bg-white px-6 py-3.5 flex items-center justify-end">
                <button
                  onClick={() => setPreviewSlipPayment(null)}
                  className="text-xs font-bold px-4 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-100 transition-colors"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
