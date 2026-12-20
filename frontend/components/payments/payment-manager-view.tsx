'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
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
import { coursesApi } from '@/services/courses';
import { usersApi } from '@/services/users';
import {
  paymentsApi,
  PaymentRecord,
  PaymentStats,
  PaymentMethodType,
  PaymentStatusType,
} from '@/services/payments';
import { Course, User } from '@/types';
import { formatLKR } from '@/lib/currency';
import { sanitizeUrl } from '@/lib/utils';
import {
  CreditCard,
  Banknote,
  Search,
  RefreshCw,
  Building,
  CheckCircle,
  Clock,
  AlertTriangle,
  Plus,
  Receipt,
  Printer,
  Copy,
  Check,
  X,
  FileText,
  RotateCcw,
  Sparkles,
  GraduationCap,
  ExternalLink,
  Upload,
  Image as ImageIcon,
  ShieldCheck,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export interface PaymentManagerViewProps {
  role: 'ADMIN' | 'CENTER_MANAGER';
}

export function PaymentManagerView({ role }: PaymentManagerViewProps) {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [availableStudents, setAvailableStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');

  // Modals state
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedReceiptPayment, setSelectedReceiptPayment] = useState<PaymentRecord | null>(null);
  const [previewSlipPayment, setPreviewSlipPayment] = useState<PaymentRecord | null>(null);
  const [paymentToVerify, setPaymentToVerify] = useState<PaymentRecord | null>(null);
  const [paymentToRefund, setPaymentToRefund] = useState<PaymentRecord | null>(null);

  // Record Form state
  const [formCourseId, setFormCourseId] = useState('');
  const [formStudentId, setFormStudentId] = useState('');
  const [formAmount, setFormAmount] = useState<number>(0);
  const [formMethod, setFormMethod] = useState<PaymentMethodType>('cash_at_center');
  const [formBillingMonth, setFormBillingMonth] = useState('');
  const [formReceiptNumber, setFormReceiptNumber] = useState('');
  const [formStatus, setFormStatus] = useState<PaymentStatusType>('verified');
  const [formSlipUrl, setFormSlipUrl] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Action Loading
  const [actionLoading, setActionLoading] = useState(false);

  // Deep-linking from Attendance / Student views
  const searchParams = useSearchParams();
  const paramAction = searchParams?.get('action');
  const paramStudentId = searchParams?.get('studentId');
  const paramStudentCode = searchParams?.get('studentCode');
  const paramCourseId = searchParams?.get('courseId');
  const hasInitializedFromParams = useRef(false);

  // Generate billing months list (Dec of previous year, all 12 months of current year, Jan of next year)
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

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [paymentsRes, statsRes, coursesRes, studentsRes] = await Promise.allSettled([
        paymentsApi.getPayments({
          status: statusFilter || undefined,
          paymentMethod: methodFilter || undefined,
          courseId: courseFilter || undefined,
          search: search.trim() || undefined,
        }),
        paymentsApi.getStats(),
        coursesApi.getCourses({ limit: 100 }),
        usersApi.getUsers({ role: 'STUDENT', limit: 200 }),
      ]);

      if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
        setPayments(paymentsRes.value.data);
      } else if (paymentsRes.status === 'rejected') {
        const reason = paymentsRes.reason as Error | undefined;
        setError(reason?.message || 'Failed to load tuition payments ledger from database.');
      }
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
      if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
        setCourses(coursesRes.value.data);
      }
      if (studentsRes.status === 'fulfilled' && studentsRes.value?.data) {
        setAvailableStudents(studentsRes.value.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load tuition payments ledger');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, methodFilter, courseFilter, search]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Pre-fill payment recording modal if deep-linked with ?action=record
  useEffect(() => {
    if (!loading && courses.length > 0 && !hasInitializedFromParams.current) {
      if (paramAction === 'record') {
        hasInitializedFromParams.current = true;
        setFormError(null);
        const targetCourse = courses.find((c) => c.id === paramCourseId) || courses[0];
        setFormCourseId(targetCourse ? targetCourse.id : '');
        setFormAmount(targetCourse && targetCourse.feeLKR ? targetCourse.feeLKR : 0);
        if (paramStudentId) {
          setFormStudentId(paramStudentId);
        }
        if (paramStudentCode) {
          setStudentSearchQuery(paramStudentCode);
          setSearch(paramStudentCode);
        }
        setFormMethod('cash_at_center');
        setFormBillingMonth(currentBillingMonth);
        setFormReceiptNumber('');
        setFormStatus('verified');
        setFormSlipUrl('');
        setFormNotes('');
        setIsRecordModalOpen(true);
      } else if (paramStudentCode) {
        hasInitializedFromParams.current = true;
        setSearch(paramStudentCode);
      }
    }
  }, [loading, courses, paramAction, paramStudentId, paramStudentCode, paramCourseId, currentBillingMonth]);

  // Open Record Modal
  const handleOpenRecordModal = () => {
    setFormError(null);
    const initialCourse = courses[0];
    setFormCourseId(initialCourse ? initialCourse.id : '');
    setFormAmount(initialCourse ? initialCourse.feeLKR || 0 : 0);
    setFormStudentId('');
    setFormMethod('cash_at_center');
    setFormBillingMonth(currentBillingMonth);
    setFormReceiptNumber('');
    setFormStatus('verified');
    setFormSlipUrl('');
    setFormNotes('');
    setStudentSearchQuery('');
    setIsRecordModalOpen(true);
  };

  // When course changes in form, auto-fill fee
  const handleCourseSelectionChange = (courseId: string) => {
    setFormCourseId(courseId);
    const found = courses.find((c) => c.id === courseId);
    if (found && found.feeLKR) {
      setFormAmount(found.feeLKR);
    }
  };

  // Slip file upload handler (converts image/pdf to base64 data url)
  const handleSlipFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Submit Tuition Payment
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formCourseId) {
      setFormError('Please select a course for tuition payment.');
      return;
    }
    if (!formStudentId) {
      setFormError('Please select a registered student.');
      return;
    }
    if (formAmount <= 0) {
      setFormError('Tuition fee amount must be a positive number.');
      return;
    }

    // Check if student already has a verified or pending payment for this course and month
    const targetMonth = (formBillingMonth || currentBillingMonth).trim().toLowerCase();
    const existing = payments.find((p) => {
      const pCourseId =
        typeof p.courseId === 'object' && p.courseId
          ? (p.courseId as any)._id || (p.courseId as any).id
          : p.courseId;
      const pStudentId =
        typeof p.studentId === 'object' && p.studentId
          ? (p.studentId as any)._id || (p.studentId as any).id
          : p.studentId;
      const pUserId =
        typeof p.userId === 'object' && p.userId
          ? (p.userId as any)._id || (p.userId as any).id
          : p.userId;
      const pMonth = (p.billingMonth || '').trim().toLowerCase();
      const matchesStudent = pStudentId === formStudentId || pUserId === formStudentId;
      return (
        matchesStudent &&
        pCourseId === formCourseId &&
        pMonth === targetMonth &&
        (p.status === 'verified' || p.status === 'pending')
      );
    });

    if (existing) {
      if (existing.status === 'verified') {
        setFormError(
          `A verified payment for this student and course for "${formBillingMonth || currentBillingMonth}" already exists (Receipt #${existing.receiptNumber}). Each course can only be paid once per month.`
        );
      } else {
        setFormError(
          `A pending payment for this student and course for "${formBillingMonth || currentBillingMonth}" already exists (Receipt #${existing.receiptNumber}). Each course can only be paid once per month.`
        );
      }
      return;
    }

    setFormLoading(true);
    try {
      await paymentsApi.recordTuitionPayment({
        courseId: formCourseId,
        userId: formStudentId,
        amountLKR: Number(formAmount),
        paymentMethod: formMethod,
        billingMonth: formBillingMonth || currentBillingMonth,
        receiptNumber: formReceiptNumber.trim() || undefined,
        status: formStatus,
        slipUrl: formSlipUrl || undefined,
        notes: formNotes.trim() || undefined,
      });

      setSuccessMessage('Tuition payment recorded successfully! Monthly subscription activated.');
      setTimeout(() => setSuccessMessage(null), 4000);
      setIsRecordModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to record payment. Please review inputs.');
    } finally {
      setFormLoading(false);
    }
  };

  // Verify pending payment
  const handleConfirmVerify = async () => {
    if (!paymentToVerify) return;
    setActionLoading(true);
    try {
      await paymentsApi.verifyPayment(paymentToVerify.id);
      setSuccessMessage(`Payment ${paymentToVerify.receiptNumber} verified! Student subscription active.`);
      setTimeout(() => setSuccessMessage(null), 4000);
      setPaymentToVerify(null);
      await loadAllData();
    } catch (err: any) {
      setError(err.message || 'Failed to verify payment');
    } finally {
      setActionLoading(false);
    }
  };

  // Refund payment
  const handleConfirmRefund = async () => {
    if (!paymentToRefund) return;
    setActionLoading(true);
    try {
      await paymentsApi.refundPayment(
        paymentToRefund.id,
        role === 'ADMIN' ? 'Admin requested refund' : 'Center Manager requested refund at branch'
      );
      setSuccessMessage(`Payment ${paymentToRefund.receiptNumber} marked as refunded. Subscription cancelled.`);
      setTimeout(() => setSuccessMessage(null), 4000);
      setPaymentToRefund(null);
      await loadAllData();
    } catch (err: any) {
      setError(err.message || 'Failed to refund payment');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter available students for search dropdown in record modal
  const filteredStudents = availableStudents.filter((s) => {
    if (!studentSearchQuery.trim()) return true;
    const q = studentSearchQuery.toLowerCase();
    const fullName = `${s.firstName} ${s.lastName}`.toLowerCase();
    const code = (s.userCode || '').toLowerCase();
    const email = (s.email || '').toLowerCase();
    return fullName.includes(q) || code.includes(q) || email.includes(q);
  });

  // Print helper
  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <DashboardLayout
      currentRole={role}
      title={role === 'ADMIN' ? 'Institute Tuition & Financial Management' : 'Branch Tuition & Payment Management'}
      subtitle={
        role === 'ADMIN'
          ? 'Institute-wide tuition fee collections, student subscription activations, bank deposit slip verifications, and official receipts.'
          : 'Collect branch tuition fees, issue official printed receipts, verify bank deposit slips, and manage active student course subscriptions.'
      }
      isLoading={loading && payments.length === 0 && !search && !statusFilter && !methodFilter && !courseFilter}
      loadingMessage="Loading tuition fees ledger from database..."
      breadcrumbs={[
        {
          label: role === 'ADMIN' ? 'Admin Dashboard' : 'Manager Dashboard',
          href: role === 'ADMIN' ? '/admin/dashboard' : '/center-manager/dashboard',
        },
        { label: 'Tuition & Payments' },
      ]}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleOpenRecordModal}
            className="flex items-center gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Record Tuition Payment</span>
          </Button>
          <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
            {role === 'ADMIN' ? (
              <ShieldCheck className="h-4 w-4 text-blue-900" />
            ) : (
              <Building className="h-4 w-4 text-slate-600" />
            )}
            <span>{role === 'ADMIN' ? 'Institute Finance Ledger' : 'Branch Cashier Access'}</span>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {successMessage && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2 shadow-xs">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {error && <ErrorMessage message={error} />}

        {/* Metric KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-slate-200 shadow-xs overflow-hidden bg-gradient-to-br from-white to-emerald-50/40">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Total Tuition Collected
                </p>
                <h3 className="mt-1 text-2xl font-black text-slate-900 font-mono">
                  {stats ? formatLKR(stats.totalRevenueLKR) : 'Rs. 0'}
                </h3>
                <p className="mt-1 text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  {stats?.totalVerifiedCount ?? 0} verified transactions
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0 shadow-2xs">
                <Banknote className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-xs overflow-hidden bg-gradient-to-br from-white to-blue-50/40">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Cash at Center
                </p>
                <h3 className="mt-1 text-2xl font-black text-blue-950 font-mono">
                  {stats ? formatLKR(stats.cashCollectedLKR) : 'Rs. 0'}
                </h3>
                <p className="mt-1 text-[11px] text-blue-600 font-semibold">
                  Direct counter receipts
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-[#2563eb] shrink-0 shadow-2xs">
                <Building className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-xs overflow-hidden bg-gradient-to-br from-white to-indigo-50/40">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Bank Transfers / Slips
                </p>
                <h3 className="mt-1 text-2xl font-black text-indigo-950 font-mono">
                  {stats ? formatLKR(stats.bankTransferLKR) : 'Rs. 0'}
                </h3>
                <p className="mt-1 text-[11px] text-indigo-600 font-semibold">
                  Deposit slips verified
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800 shrink-0 shadow-2xs">
                <CreditCard className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-xs overflow-hidden bg-gradient-to-br from-white to-purple-50/40">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Active Subscriptions
                </p>
                <h3 className="mt-1 text-2xl font-black text-purple-950">
                  {stats?.activeSubscriptionsCount ?? 0}
                </h3>
                <p className="mt-1 text-[11px] text-purple-600 font-semibold flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Students with course access
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-800 shrink-0 shadow-2xs">
                <GraduationCap className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-5">
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Search by student, STU code, receipt #, or course..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 text-xs h-9"
                />
              </div>

              <Select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="text-xs h-9"
              >
                <option value="">All Academic Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.title}
                  </option>
                ))}
              </Select>

              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs h-9"
              >
                <option value="">All Statuses</option>
                <option value="verified">Verified (Active)</option>
                <option value="pending">Pending Verification</option>
                <option value="refunded">Refunded</option>
              </Select>

              <Select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="text-xs h-9"
              >
                <option value="">All Payment Methods</option>
                <option value="cash_at_center">Cash at Center</option>
                <option value="bank_transfer">Bank Transfer / Deposit</option>
                <option value="card_online">Online Card Payment</option>
              </Select>
            </div>

            {(search || statusFilter || methodFilter || courseFilter) && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>Active filters applied</span>
                <button
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                    setMethodFilter('');
                    setCourseFilter('');
                  }}
                  className="flex items-center gap-1 text-[#c9182b] font-semibold hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  Reset all filters
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payments Ledger Table */}
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="border-b border-slate-100 bg-slate-50/60 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>Tuition Payment Ledger & Receipts</span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {payments.length} Records
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Official financial records of tuition fees collected and student subscriptions activated
                </CardDescription>
              </div>
              <Button
                size="sm"
                onClick={handleOpenRecordModal}
                className="h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Record New Payment
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {payments.length === 0 ? (
              <div className="py-16 text-center">
                <Receipt className="mx-auto h-12 w-12 text-slate-300" />
                <h3 className="mt-2 text-sm font-semibold text-slate-900">No payment records found</h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {search || statusFilter || methodFilter || courseFilter
                    ? 'No tuition payment records match your active search or filters.'
                    : 'No tuition payments recorded yet. Click "Record Tuition Payment" to collect fees and issue official receipts.'}
                </p>
                <Button
                  size="sm"
                  onClick={handleOpenRecordModal}
                  className="mt-4 h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Record First Payment
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50/75">
                    <TableRow>
                      <TableHead className="w-36">Receipt #</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Course</TableHead>
                      <TableHead>Billing Month</TableHead>
                      <TableHead>Amount (LKR)</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date Recorded</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((p, idx) => {
                      const student = (p.studentId as any) || (p.userId as any);
                      const user = (student?.userId as any) || (p.userId as any) || student;
                      const studentName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Student';
                      const studentCode = user?.userCode || student?.studentIdNumber || '—';
                      const course = p.courseId as any;

                      return (
                        <TableRow key={p.id || `pmt-${idx}`} className="hover:bg-slate-50/75">
                          {/* Receipt Number */}
                          <TableCell>
                            <div className="flex items-center gap-1 font-mono text-xs font-bold text-[#2563eb]">
                              <span>{p.receiptNumber}</span>
                              <button
                                onClick={() => handleCopy(p.receiptNumber, p.id)}
                                className="text-slate-400 hover:text-blue-900 p-0.5 rounded transition-colors"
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

                          {/* Student */}
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center font-bold text-xs text-[#2563eb] border border-blue-200 shrink-0 overflow-hidden">
                                {user?.profileImage ? (
                                  <img
                                    src={user.profileImage}
                                    alt={studentName}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  `${user?.firstName?.[0] || 'S'}${user?.lastName?.[0] || ''}`
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-xs text-slate-900">{studentName}</p>
                                <p className="font-mono text-[10px] text-slate-500">{studentCode}</p>
                              </div>
                            </div>
                          </TableCell>

                          {/* Course */}
                          <TableCell>
                            <div className="max-w-xs">
                              <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                {course?.code || 'CRS'}
                              </span>
                              <p className="font-medium text-xs text-slate-900 truncate mt-0.5">
                                {course?.title || 'Course'}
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
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold border ${
                                  p.paymentMethod === 'cash_at_center'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : p.paymentMethod === 'bank_transfer'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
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

                              {/* Bank Deposit Slip button if attached */}
                              {p.slipUrl && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewSlipPayment(p)}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-blue-900 hover:underline"
                                  title="View Bank Deposit Slip"
                                >
                                  <FileText className="h-3 w-3" />
                                  <span>View Slip</span>
                                </button>
                              )}
                            </div>
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            <Badge
                              variant={
                                p.status === 'verified'
                                  ? 'success'
                                  : p.status === 'pending'
                                  ? 'warning'
                                  : 'destructive'
                              }
                              className="text-[10px]"
                            >
                              {p.status?.toUpperCase() || 'VERIFIED'}
                            </Badge>
                          </TableCell>

                          {/* Date */}
                          <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                            {new Date(p.createdAt).toLocaleDateString('en-GB')}
                          </TableCell>

                          {/* Action Buttons */}
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedReceiptPayment(p)}
                                className="h-7 gap-1 px-2 text-[11px] border-slate-200 text-slate-700 hover:bg-slate-100"
                                title="View Official Printable Receipt"
                              >
                                <Receipt className="h-3.5 w-3.5 text-[#2563eb]" />
                                <span>Receipt</span>
                              </Button>

                              {p.status === 'pending' && (
                                <Button
                                  size="sm"
                                  onClick={() => setPaymentToVerify(p)}
                                  className="h-7 gap-1 px-2 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Verify</span>
                                </Button>
                              )}

                              {p.status === 'verified' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setPaymentToRefund(p)}
                                  className="h-7 px-1.5 text-[11px] text-slate-400 hover:text-red-600 hover:bg-red-50 border-transparent"
                                  title="Mark Refunded"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ==================================================== */}
      {/* RECORD TUITION PAYMENT MODAL                         */}
      {/* ==================================================== */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-[#2563eb]">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Record Tuition Payment</h3>
                  <p className="text-xs text-slate-500">Collect tuition, issue receipt & activate subscription</p>
                </div>
              </div>
              <button
                onClick={() => setIsRecordModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="p-6 space-y-4">
              {formError && <ErrorMessage message={formError} />}

              {/* Course Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Course <span className="text-red-500">*</span>
                </label>
                <Select
                  value={formCourseId}
                  onChange={(e) => handleCourseSelectionChange(e.target.value)}
                  className="text-xs h-9"
                  required
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.title} ({formatLKR(c.feeLKR || 0)} / mo)
                    </option>
                  ))}
                </Select>
              </div>

              {/* Student Selection with Search Filter */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Registered Student <span className="text-red-500">*</span>
                </label>
                <div className="mb-2">
                  <Input
                    type="text"
                    placeholder="Search student by name, email, or STU code..."
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    className="text-xs h-8"
                  />
                </div>
                <Select
                  value={formStudentId}
                  onChange={(e) => setFormStudentId(e.target.value)}
                  className="text-xs h-9"
                  required
                >
                  <option value="">-- Choose Student ({filteredStudents.length} available) --</option>
                  {filteredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.userCode || 'STU'} &bull; {s.firstName} {s.lastName} ({s.email})
                    </option>
                  ))}
                </Select>
              </div>

              {/* Billing Month & Tuition Amount */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Billing Month <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={formBillingMonth}
                    onChange={(e) => setFormBillingMonth(e.target.value)}
                    className="text-xs h-9"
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tuition Fee (LKR) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    min="0"
                    step="50"
                    value={formAmount}
                    onChange={(e) => setFormAmount(Number(e.target.value))}
                    className="text-xs h-9 font-mono"
                    required
                  />
                </div>
              </div>

              {/* Payment Method & Status */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Method <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={formMethod}
                    onChange={(e) => {
                      const m = e.target.value as PaymentMethodType;
                      setFormMethod(m);
                      if (m === 'cash_at_center') setFormStatus('verified');
                    }}
                    className="text-xs h-9"
                  >
                    <option value="cash_at_center">Cash at Center</option>
                    <option value="bank_transfer">Bank Transfer / Deposit Slip</option>
                    <option value="card_online">Online Card Payment</option>
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Verification Status
                  </label>
                  <Select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as PaymentStatusType)}
                    className="text-xs h-9"
                  >
                    <option value="verified">Verified (Activate Subscription Now)</option>
                    <option value="pending">Pending Verification</option>
                  </Select>
                </div>
              </div>

              {/* Slip Attachment / URL (For Bank Transfer) */}
              {formMethod === 'bank_transfer' && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-blue-700" />
                      <span>Bank Deposit Slip (Image / Document)</span>
                    </label>
                    {formSlipUrl && (
                      <button
                        type="button"
                        onClick={() => setFormSlipUrl('')}
                        className="text-[10px] text-red-600 hover:underline"
                      >
                        Remove slip
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleSlipFileUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs h-8 gap-1.5 bg-white border-blue-200 text-blue-900"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{formSlipUrl ? 'Change Slip File' : 'Upload Slip Image/PDF'}</span>
                    </Button>
                    <Input
                      type="text"
                      placeholder="Or paste external slip URL / reference..."
                      value={formSlipUrl.startsWith('data:') ? 'Attached Image File (Base64)' : formSlipUrl}
                      onChange={(e) => setFormSlipUrl(e.target.value)}
                      disabled={formSlipUrl.startsWith('data:')}
                      className="text-xs h-8 bg-white"
                    />
                  </div>

                  {formSlipUrl && formSlipUrl.startsWith('data:image') && (
                    <div className="mt-2 h-20 w-32 rounded-lg border border-slate-200 overflow-hidden bg-white shadow-2xs">
                      <img src={formSlipUrl} alt="Slip preview" className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
              )}

              {/* Receipt Number (Optional override) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Custom Receipt / Slip Reference (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="Leave blank for auto-generated official RCP-XXXX number"
                  value={formReceiptNumber}
                  onChange={(e) => setFormReceiptNumber(e.target.value)}
                  className="text-xs h-9"
                />
                <p className="mt-1 text-[10px] text-slate-400">
                  If blank, system will generate official receipt code like RCP-202611-XXXX
                </p>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cashier Remarks / Notes (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Paid at branch counter, fee concession applied..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={formLoading}
                  className="text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white font-semibold"
                >
                  {formLoading ? 'Recording Payment...' : 'Confirm & Issue Receipt'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* OFFICIAL PRINTABLE RECEIPT MODAL                     */}
      {/* ==================================================== */}
      {selectedReceiptPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            {/* Actions Header (Not for print) */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3 print:hidden">
              <span className="text-xs font-bold text-slate-700">Official Student Tuition Receipt</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handlePrintReceipt}
                  className="h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white font-semibold shadow-xs"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Receipt
                </Button>
                <button
                  onClick={() => setSelectedReceiptPayment(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Receipt Body (Rendered for both display and printing) */}
            <div className="p-8 space-y-6 text-slate-900 bg-white" id="printable-receipt">
              {/* Institute Brand Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 border border-slate-200 shadow-xs shrink-0 overflow-hidden">
                    <img
                      src="/images/logo.png"
                      alt="EnglishGate Logo"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="text-lg font-black tracking-tight text-slate-900">EnglishGate</h2>
                    <p className="text-[10px] font-bold text-[#c9182b] uppercase tracking-widest">
                      Institute of English Language & LMS
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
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
                    {(() => {
                      const s = (selectedReceiptPayment.studentId as any) || (selectedReceiptPayment.userId as any);
                      const u = (s?.userId as any) || (selectedReceiptPayment.userId as any) || s;
                      return `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || 'Student';
                    })()}
                  </p>
                  <p className="font-mono text-[11px] text-[#2563eb] font-semibold mt-0.5">
                    {(() => {
                      const s = (selectedReceiptPayment.studentId as any) || (selectedReceiptPayment.userId as any);
                      const u = (s?.userId as any) || (selectedReceiptPayment.userId as any) || s;
                      return u?.userCode || s?.studentIdNumber || '—';
                    })()}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {(() => {
                      const s = (selectedReceiptPayment.studentId as any) || (selectedReceiptPayment.userId as any);
                      const u = (s?.userId as any) || (selectedReceiptPayment.userId as any) || s;
                      return u?.email || '';
                    })()}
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
              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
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
                  {selectedReceiptPayment.status === 'verified' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                      <CheckCircle className="h-3.5 w-3.5" />
                      OFFICIALLY VERIFIED &amp; ACTIVE
                    </span>
                  ) : selectedReceiptPayment.status === 'pending' ? (
                    <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                      PENDING VERIFICATION
                    </span>
                  ) : selectedReceiptPayment.status === 'refunded' ? (
                    <span className="inline-flex items-center gap-1 text-slate-600 font-bold">
                      REFUNDED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                      FAILED / REJECTED
                    </span>
                  )}
                </div>
              </div>

              {selectedReceiptPayment.notes && (
                <div className="rounded-md bg-slate-50 p-2.5 text-[11px] text-slate-600 border border-slate-200/60">
                  <strong className="text-slate-700">Remarks:</strong> {selectedReceiptPayment.notes}
                </div>
              )}

              {/* Bank Deposit Slip Link if attached */}
              {selectedReceiptPayment.slipUrl && (
                <div className="rounded-lg bg-blue-50/70 p-2.5 text-xs border border-blue-200/70 flex items-center justify-between print:hidden">
                  <div className="flex items-center gap-2 text-blue-900">
                    <FileText className="h-4 w-4" />
                    <span className="font-semibold">Bank Deposit Slip Attached</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setPreviewSlipPayment(selectedReceiptPayment);
                    }}
                    className="h-7 text-[11px] gap-1 bg-white text-blue-900 border-blue-200"
                  >
                    <ImageIcon className="h-3 w-3" />
                    <span>View Deposit Slip</span>
                  </Button>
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
            <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex items-center justify-between print:hidden">
              <span className="text-[11px] text-slate-500">
                EnglishGate LMS Automated Receipt Generation
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedReceiptPayment(null)}
                className="text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* BANK DEPOSIT SLIP PREVIEW MODAL                      */}
      {/* ==================================================== */}
      {previewSlipPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-[#2563eb]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Bank Deposit Slip Document</h3>
                  <p className="text-xs text-slate-500">
                    Receipt #{previewSlipPayment.receiptNumber} &bull; {formatLKR(previewSlipPayment.amountLKR)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewSlipPayment(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 bg-slate-50/50 flex flex-col items-center justify-center min-h-[300px]">
              {previewSlipPayment.slipUrl ? (
                previewSlipPayment.slipUrl.startsWith('data:application/pdf') ? (
                  <iframe
                    src={previewSlipPayment.slipUrl}
                    className="w-full h-96 rounded-xl border border-slate-200 shadow-xs"
                    title="Bank Deposit Slip PDF"
                  />
                ) : (
                  <div className="max-h-[500px] overflow-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
                    <img
                      src={previewSlipPayment.slipUrl}
                      alt="Bank Deposit Slip"
                      className="max-w-full h-auto object-contain rounded-lg"
                    />
                  </div>
                )
              ) : (
                <div className="text-center py-12 text-slate-400 text-xs">
                  No slip document attached for this payment record.
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 bg-white px-6 py-3 flex items-center justify-between">
              {previewSlipPayment.slipUrl &&
              !previewSlipPayment.slipUrl.startsWith('data:') &&
              sanitizeUrl(previewSlipPayment.slipUrl) ? (
                <a
                  href={sanitizeUrl(previewSlipPayment.slipUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-900 font-semibold hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open in new window</span>
                </a>
              ) : <div />}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewSlipPayment(null)}
                className="text-xs"
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* VERIFY CONFIRMATION MODAL                            */}
      {/* ==================================================== */}
      {paymentToVerify && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Verify Tuition Payment</h3>
                <p className="text-xs text-slate-500">
                  Confirm receipt of payment and activate student course access
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
              <p>
                <strong className="text-slate-700">Receipt:</strong> {paymentToVerify.receiptNumber}
              </p>
              <p>
                <strong className="text-slate-700">Amount:</strong> {formatLKR(paymentToVerify.amountLKR)}
              </p>
              <p>
                <strong className="text-slate-700">Method:</strong>{' '}
                {paymentToVerify.paymentMethod === 'bank_transfer'
                  ? 'Bank Transfer Slip'
                  : paymentToVerify.paymentMethod}
              </p>
              {paymentToVerify.slipUrl && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setPreviewSlipPayment(paymentToVerify)}
                    className="text-blue-900 font-bold hover:underline flex items-center gap-1"
                  >
                    <FileText className="h-3 w-3" />
                    <span>View Deposit Slip before verifying</span>
                  </button>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Verifying this payment will immediately activate a 30-day course subscription for the student, unlock their digital classroom modules, and send a confirmation SMS.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaymentToVerify(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmVerify}
                className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                {actionLoading ? 'Verifying...' : 'Confirm Verification & Activate'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* REFUND CONFIRMATION MODAL                            */}
      {/* ==================================================== */}
      {paymentToRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Mark Payment as Refunded</h3>
                <p className="text-xs text-slate-500">
                  Reverse tuition fee payment and cancel subscription
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
              <p>
                <strong className="text-slate-700">Receipt:</strong> {paymentToRefund.receiptNumber}
              </p>
              <p>
                <strong className="text-slate-700">Amount:</strong> {formatLKR(paymentToRefund.amountLKR)}
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This will mark the receipt as refunded and revoke active monthly course subscription access.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaymentToRefund(null)}
                className="text-xs"
              >
                Keep Active
              </Button>
              <Button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmRefund}
                className="text-xs bg-red-600 hover:bg-red-700 text-white"
              >
                {actionLoading ? 'Processing...' : 'Confirm Refund'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
