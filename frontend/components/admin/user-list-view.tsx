'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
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
import { usersApi, UpdateUserPayload } from '@/services/users';
import { User, UserRole, AccountStatus, Gender } from '@/types';
import {
  Search,
  UserPlus,
  RefreshCw,
  CheckCircle,
  Ban,
  PauseCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit,
  X,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Shield,
  BookOpen,
  Building,
  Briefcase,
  AlertCircle,
  Save,
  CheckCircle2,
  Printer,
  Camera,
  ShieldCheck,
  Download,
  ExternalLink,
  Copy,
  Check,
  Users,
  Trash2,
  Loader2,
  Globe,
} from 'lucide-react';
import { calculateAge, isUnder18 } from '@/lib/age';
import { csvEscapeCell } from '@/lib/utils';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { ProfilePictureUploader } from '@/components/common/profile-picture-uploader';
import { TeacherProfileModal } from '@/components/admin/teacher-profile-modal';

interface UserListViewProps {
  fixedRole?: UserRole;
  title: string;
  subtitle: string;
  layoutRole?: UserRole;
}

export function UserListView({ fixedRole, title, subtitle, layoutRole }: UserListViewProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>(fixedRole || '');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // View User Modal State
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [loadingViewUser, setLoadingViewUser] = useState(false);

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState<UpdateUserPayload>({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string>>({});

  // Delete User Modal State
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Teacher Public Profile Modal State
  const [teacherProfileModalUser, setTeacherProfileModalUser] = useState<User | null>(null);

  const activeLayoutRole = layoutRole || 'ADMIN';

  const handleCopy = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const exportUsersToCsv = () => {
    if (!users.length) return;
    const csvRows: string[] = [];

    // Header row with every single database field
    const headers = [
      'Database ID',
      'User Code',
      'First Name',
      'Last Name',
      'Role',
      'Account Status',
      'Email',
      'Mobile Phone (SL)',
      'Gender',
      'Date of Birth',
      'Age',
      'Minor Status',
      'Address',
      'Student ISID Number',
      'Student Learning Mode',
      'Student Registration Type',
      'Parent / Guardian Name',
      'Parent / Guardian Phone',
      'Teacher ID',
      'Teacher Specializations',
      'Created At',
      'Last Login At',
    ];
    csvRows.push(headers.join(','));

    for (const u of users) {
      const prof = (u.profile as any) || {};
      const age = calculateAge(u.birthday);
      const isMinor = isUnder18(u.birthday);

      const row = [
        csvEscapeCell(u.id || (u as any)._id || ''),
        csvEscapeCell(u.userCode || ''),
        csvEscapeCell(u.firstName || ''),
        csvEscapeCell(u.lastName || ''),
        csvEscapeCell(u.role || ''),
        csvEscapeCell(u.status || ''),
        csvEscapeCell(u.email || ''),
        csvEscapeCell(u.phoneNumber || ''),
        csvEscapeCell(u.gender || ''),
        csvEscapeCell(u.birthday ? new Date(u.birthday).toISOString().split('T')[0] : ''),
        csvEscapeCell(age !== null ? String(age) : ''),
        csvEscapeCell(isMinor ? 'Minor (<18)' : 'Adult (18+)'),
        csvEscapeCell(u.address || ''),
        csvEscapeCell(prof.isidNumber || prof.studentIdNumber || ''),
        csvEscapeCell(prof.learningMode || ''),
        csvEscapeCell(prof.registrationType || ''),
        csvEscapeCell(prof.parentName || prof.guardianName || ''),
        csvEscapeCell(prof.parentPhone || prof.guardianPhone || ''),
        csvEscapeCell(prof.teacherIdNumber || ''),
        csvEscapeCell(Array.isArray(prof.specialization) ? prof.specialization.join('; ') : ''),
        csvEscapeCell(u.createdAt ? new Date(u.createdAt).toISOString() : ''),
        csvEscapeCell(u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : ''),
      ];
      csvRows.push(row.join(','));
    }

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `englishgate_users_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await usersApi.getUsers({
        page,
        limit: pageSize,
        search: search.trim() || undefined,
        role: (fixedRole || (selectedRole as UserRole)) || undefined,
        status: (selectedStatus as AccountStatus) || undefined,
      });

      setUsers(res.data || []);
      if (res.meta) {
        setTotalPages(res.meta.totalPages || 1);
        setTotalCount(res.meta.total || 0);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve users');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, selectedRole, selectedStatus, fixedRole]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleStatusChange = async (userId: string, newStatus: AccountStatus) => {
    const confirmMessage = `Are you sure you want to set this user's account to ${newStatus}?`;
    if (!window.confirm(confirmMessage)) return;

    try {
      await usersApi.updateUserStatus(userId, newStatus);
      setActionSuccess(`Account status updated to ${newStatus}`);
      setTimeout(() => setActionSuccess(null), 3000);
      fetchUsers();
      if (viewingUser && viewingUser.id === userId) {
        setViewingUser({ ...viewingUser, status: newStatus });
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update user status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const userId = userToDelete.id || (userToDelete as any)._id;
      await usersApi.deleteUser(userId);
      setActionSuccess(
        `User account ${userToDelete.firstName} ${userToDelete.lastName} (${userToDelete.userCode || ''}) has been permanently deleted.`
      );
      setTimeout(() => setActionSuccess(null), 3500);
      setUserToDelete(null);
      fetchUsers();
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete user account');
    } finally {
      setIsDeleting(false);
    }
  };

  // Open View User Details Modal
  const handleOpenViewModal = async (u: User) => {
    setViewingUser(u);
    setLoadingViewUser(true);
    try {
      const res = await usersApi.getUserById(u.id);
      if (res.data) {
        setViewingUser(res.data);
      }
    } catch {
      // Use existing user data if fetch fails
    } finally {
      setLoadingViewUser(false);
    }
  };

  // Open Edit User Modal
  const handleOpenEditModal = async (u: User) => {
    setEditError(null);
    setEditFieldErrors({});
    setEditingUser(u);

    // Initial prefill
    let fullUser = u;
    try {
      const res = await usersApi.getUserById(u.id);
      if (res.data) {
        fullUser = res.data;
        setEditingUser(fullUser);
      }
    } catch {
      // Fallback to table data
    }

    const prof = (fullUser.profile as any) || {};

    setEditFormData({
      firstName: fullUser.firstName || '',
      lastName: fullUser.lastName || '',
      email: fullUser.email || '',
      phoneNumber: fullUser.phoneNumber || '',
      role: fullUser.role || 'STUDENT',
      status: fullUser.status || 'ACTIVE',
      gender: fullUser.gender,
      address: fullUser.address || '',
      birthday: fullUser.birthday ? new Date(fullUser.birthday).toISOString().split('T')[0] : '',
      profileImage: fullUser.profileImage || '',
      studentProfile: {
        isidNumber: prof.isidNumber || '',
        learningMode: prof.learningMode || 'online',
        registrationType: prof.registrationType || 'PHYSICAL',
        parentName: prof.parentName || prof.guardianName || '',
        parentPhone: prof.parentPhone || prof.guardianPhone || '',
      },
      teacherProfile: {
        specialization: prof.specialization || [],
        bio: prof.bio || '',
      },
    });
  };

  // Helper to update edit form data and automatically clear field-level error
  const handleEditFieldChange = (field: string, value: any) => {
    setEditFormData((prev) => ({ ...prev, [field]: value }));
    if (editFieldErrors[field]) {
      setEditFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleEditStudentProfileChange = (field: string, value: any) => {
    setEditFormData((prev) => ({
      ...prev,
      studentProfile: {
        ...prev.studentProfile,
        [field]: value,
      },
    }));
    if (editFieldErrors[field]) {
      setEditFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Form Validation with user friendly messages
  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!editFormData.firstName?.trim()) {
      errors.firstName = 'First name is required.';
    } else if (editFormData.firstName.trim().length < 2) {
      errors.firstName = 'First name must be at least 2 characters.';
    }

    if (!editFormData.lastName?.trim()) {
      errors.lastName = 'Last name is required.';
    } else if (editFormData.lastName.trim().length < 2) {
      errors.lastName = 'Last name must be at least 2 characters.';
    }

    if (!editFormData.email?.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^\S+@\S+\.\S+$/.test(editFormData.email.trim())) {
      errors.email = 'Please provide a valid email address (e.g. name@example.com).';
    }

    const cleanPhone = (editFormData.phoneNumber || '').trim().replace(/[\s\-()]/g, '');
    const isSLPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanPhone);
    if (!cleanPhone) {
      errors.phoneNumber = 'Mobile phone number is required.';
    } else if (!isSLPhone && cleanPhone.length < 9) {
      errors.phoneNumber = 'Please enter a valid Sri Lankan mobile number (e.g. 077 123 4567).';
    }

    if (!editFormData.role) {
      errors.role = 'System role is required.';
    }

    if (!editFormData.status) {
      errors.status = 'Account status is required.';
    }

    if (editFormData.birthday) {
      const bDate = new Date(editFormData.birthday);
      if (isNaN(bDate.getTime()) || bDate >= new Date()) {
        errors.birthday = 'Please select a valid date of birth in the past.';
      }
    }

    // Under-18 Student requirements
    if (editFormData.role === 'STUDENT' && editFormData.birthday && isUnder18(editFormData.birthday)) {
      if (!editFormData.studentProfile?.parentName?.trim()) {
        errors.parentName = 'Parent or guardian name is required for minor students under 18 years.';
      } else if (editFormData.studentProfile.parentName.trim().length < 2) {
        errors.parentName = 'Parent name must be at least 2 characters.';
      }

      const cleanParentPhone = (editFormData.studentProfile?.parentPhone || '').trim().replace(/[\s\-()]/g, '');
      const isSLParentPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanParentPhone);
      if (!cleanParentPhone) {
        errors.parentPhone = 'Parent contact number is required for students under 18 years.';
      } else if (!isSLParentPhone && cleanParentPhone.length < 9) {
        errors.parentPhone = 'Please provide a valid Sri Lankan contact number for parent (e.g. 077 123 4567).';
      }
    }

    setEditFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Edit User Form Submission
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (!validateEditForm()) {
      setEditError('Please review and correct the highlighted fields before saving.');
      return;
    }

    setEditSubmitting(true);
    setEditError(null);

    try {
      const payload: UpdateUserPayload = {
        firstName: editFormData.firstName?.trim(),
        lastName: editFormData.lastName?.trim(),
        email: editFormData.email?.trim(),
        phoneNumber: editFormData.phoneNumber?.trim(),
        role: editFormData.role,
        status: editFormData.status,
        gender: editFormData.gender,
        address: editFormData.address?.trim() || undefined,
        birthday: editFormData.birthday || undefined,
        profileImage: editFormData.profileImage,
      };

      if (editFormData.role === 'STUDENT') {
        payload.studentProfile = {
          isidNumber: editFormData.studentProfile?.isidNumber?.trim() || undefined,
          learningMode: editFormData.studentProfile?.learningMode || undefined,
          registrationType: editFormData.studentProfile?.registrationType || undefined,
          parentName: editFormData.studentProfile?.parentName?.trim() || undefined,
          parentPhone: editFormData.studentProfile?.parentPhone?.trim() || undefined,
        };
      } else if (editFormData.role === 'TEACHER') {
        payload.teacherProfile = {
          specialization: Array.isArray(editFormData.teacherProfile?.specialization)
            ? editFormData.teacherProfile?.specialization
            : [],
          bio: editFormData.teacherProfile?.bio?.trim() || '',
        };
      }

      await usersApi.updateUser(editingUser.id, payload);
      setActionSuccess(`User ${editFormData.firstName} ${editFormData.lastName} updated successfully.`);
      setTimeout(() => setActionSuccess(null), 3500);
      setEditingUser(null);
      fetchUsers();
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : 'Failed to update user. Please verify input data.');
    } finally {
      setEditSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      currentRole={activeLayoutRole}
      breadcrumbs={[
        {
          label: activeLayoutRole === 'CENTER_MANAGER' ? 'Branch Operations' : 'Admin Dashboard',
          href: activeLayoutRole === 'CENTER_MANAGER' ? '/center-manager/dashboard' : '/admin/dashboard',
        },
        { label: title },
      ]}
      title={title}
      subtitle={subtitle}
      isLoading={loading && users.length === 0 && !search && !selectedRole && !selectedStatus}
      loadingMessage="Loading user directory from database..."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={exportUsersToCsv}
            disabled={users.length === 0}
            className="text-xs text-slate-700 border-slate-200 hover:bg-slate-50 gap-1.5"
            title="Export all currently displayed database user records to CSV"
          >
            <Download className="h-4 w-4 text-emerald-700" />
            <span>Export CSV</span>
          </Button>

          {(activeLayoutRole === 'ADMIN' || activeLayoutRole === 'CENTER_MANAGER') && (
            <Link href="/admin/users/create">
              <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-9 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer">
                <UserPlus className="h-4 w-4" />
                <span>{activeLayoutRole === 'CENTER_MANAGER' ? 'Register Student' : 'Create Account'}</span>
              </button>
            </Link>
          )}
        </div>
      }
    >
      {actionSuccess && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 font-medium flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={fetchUsers} />}

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>User Directory</CardTitle>
              <CardDescription>
                Showing {users.length} of {totalCount} registered accounts across the institute
              </CardDescription>
            </div>

            {/* Quick role tabs */}
            {!fixedRole && (
              <div className="flex overflow-x-auto max-w-full items-center gap-1 text-xs bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 shadow-inner">
                <button
                  onClick={() => { setSelectedRole(''); setPage(1); }}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    !selectedRole
                      ? 'bg-white shadow-sm text-blue-950 font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Users
                </button>
                <button
                  onClick={() => { setSelectedRole('STUDENT'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedRole === 'STUDENT'
                      ? 'bg-white shadow-sm text-blue-950 font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Students
                </button>
                <button
                  onClick={() => { setSelectedRole('TEACHER'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedRole === 'TEACHER'
                      ? 'bg-white shadow-sm text-blue-950 font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Teachers
                </button>
                <button
                  onClick={() => { setSelectedRole('CENTER_MANAGER'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedRole === 'CENTER_MANAGER'
                      ? 'bg-white shadow-sm text-blue-950 font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Managers
                </button>
                <button
                  onClick={() => { setSelectedRole('ADMIN'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedRole === 'ADMIN'
                      ? 'bg-white shadow-sm text-blue-950 font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Admins
                </button>
              </div>
            )}
          </div>

          {/* Search and Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by User Code, Name, Email, Mobile, or Address..."
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15 transition-all shadow-sm"
              />
            </div>

            <Select
              value={selectedStatus}
              onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
              placeholder="All Account Statuses"
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'ACTIVE', label: 'Active' },
                { value: 'INACTIVE', label: 'Inactive' },
                { value: 'SUSPENDED', label: 'Suspended' },
                { value: 'PENDING_VERIFICATION', label: 'Pending Verification' },
              ]}
            />

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="w-full text-xs font-semibold text-slate-700"
                onClick={() => {
                  setSearch('');
                  setSelectedStatus('');
                  if (!fixedRole) setSelectedRole('');
                  setPage(1);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Reset Filters
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {users.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p className="text-sm font-medium">No accounts found matching your filters.</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting your search query or creating a new user.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200/80 overflow-x-auto shadow-2xs">
                <Table>
                  <TableHeader className="bg-slate-50/80">
                    <TableRow>
                      <TableHead className="font-bold text-slate-700">User ID</TableHead>
                      <TableHead className="font-bold text-slate-700">Name</TableHead>
                      <TableHead className="font-bold text-slate-700">Role</TableHead>
                      <TableHead className="font-bold text-slate-700">Status</TableHead>
                      <TableHead className="text-right font-bold text-slate-700">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u, idx) => {
                      return (
                        <TableRow key={u.id || (u as any)._id || `user-row-${idx}`} className="hover:bg-slate-50/70">
                          {/* User ID */}
                          <TableCell className="font-mono text-xs font-bold text-blue-900 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleOpenViewModal(u)}
                                className="hover:underline text-blue-900 font-bold"
                                title="Click to view all database data"
                              >
                                {u.userCode || '-'}
                              </button>
                              {u.userCode && (
                                <button
                                  type="button"
                                  onClick={() => handleCopy(u.userCode!)}
                                  className="text-slate-400 hover:text-blue-900 transition-colors cursor-pointer"
                                  title="Copy User Code"
                                >
                                  {copiedText === u.userCode ? (
                                    <Check className="h-3 w-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono block truncate max-w-[85px]" title={u.id || (u as any)._id}>
                              {u.id || (u as any)._id}
                            </span>
                          </TableCell>

                          {/* Name */}
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <div className="h-9 w-9 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-bold text-xs text-slate-700 shadow-2xs">
                                {u.profileImage ? (
                                  <img src={u.profileImage} alt={u.firstName} className="h-full w-full object-cover" />
                                ) : (
                                  <span>{(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}</span>
                                )}
                              </div>
                              <div>
                                <button
                                  onClick={() => handleOpenViewModal(u)}
                                  className="text-left font-bold text-slate-900 hover:text-blue-900 hover:underline block text-xs"
                                >
                                  {u.firstName} {u.lastName}
                                </button>
                                <div className="space-y-0.5 mt-0.5 text-[11px]">
                                  <p className="text-slate-500 font-mono flex items-center gap-1">
                                    <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                                    <span className="truncate max-w-[190px]" title={u.email}>{u.email}</span>
                                  </p>
                                  {u.phoneNumber && (
                                    <p className="text-slate-700 font-mono font-medium flex items-center gap-1">
                                      <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                                      <span>{u.phoneNumber}</span>
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          </TableCell>

                          {/* Role */}
                          <TableCell>
                            <Badge
                              variant={
                                u.role === 'ADMIN'
                                  ? 'default'
                                  : u.role === 'TEACHER'
                                  ? 'secondary'
                                  : u.role === 'STUDENT'
                                  ? 'success'
                                  : 'warning'
                              }
                            >
                              {u.role}
                            </Badge>
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            <Badge
                              variant={
                                u.status === 'ACTIVE'
                                  ? 'success'
                                  : u.status === 'SUSPENDED'
                                  ? 'destructive'
                                  : 'secondary'
                              }
                            >
                              {u.status}
                            </Badge>
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* View All User Data Option */}
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs text-blue-900 border-blue-200 hover:bg-blue-50 px-2"
                                onClick={() => handleOpenViewModal(u)}
                                title="View all user database data"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" />
                                View
                              </Button>

                              {/* Update User Data Option */}
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs text-slate-700 hover:bg-slate-100 px-2"
                                onClick={() => handleOpenEditModal(u)}
                                title="Edit user profile data"
                              >
                                <Edit className="h-3.5 w-3.5 mr-1" />
                                Edit
                              </Button>

                              {/* Teacher Public Profile Management */}
                              {(u.role === 'TEACHER' || fixedRole === 'TEACHER') && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-indigo-700 border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100/80 px-2 font-bold gap-1"
                                  onClick={() => setTeacherProfileModalUser(u)}
                                  title="Manage teacher public profile on website"
                                >
                                  <Globe className="h-3 w-3 text-indigo-600" />
                                  <span>Public Profile</span>
                                </Button>
                              )}

                              {/* Direct Detail Page */}
                              <Link href={`/admin/users/${u.id || (u as any)._id}`}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 px-1.5"
                                  title="Go to full user profile page"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                              </Link>

                              {/* Status Actions */}
                              {u.status !== 'ACTIVE' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-emerald-700 hover:bg-emerald-50 px-2"
                                  onClick={() => handleStatusChange(u.id, 'ACTIVE')}
                                  title="Activate account"
                                >
                                  <CheckCircle className="h-3 w-3" />
                                </Button>
                              )}
                              {u.status === 'ACTIVE' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-slate-600 hover:bg-slate-100 px-2"
                                  onClick={() => handleStatusChange(u.id, 'INACTIVE')}
                                  title="Deactivate account"
                                >
                                  <PauseCircle className="h-3 w-3" />
                                </Button>
                              )}
                              {u.status !== 'SUSPENDED' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-red-600 hover:bg-red-50 px-2"
                                  onClick={() => handleStatusChange(u.id, 'SUSPENDED')}
                                  title="Suspend account"
                                >
                                  <Ban className="h-3 w-3" />
                                </Button>
                              )}
                              {u.status === 'SUSPENDED' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 px-2 font-medium"
                                  onClick={() => {
                                    setUserToDelete(u);
                                    setDeleteError(null);
                                  }}
                                  title="Permanently delete this suspended account"
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Delete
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

              {/* Pagination & Display Controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600 gap-3">
                <div className="flex items-center gap-2">
                  <span>
                    Showing <strong>{users.length}</strong> of <strong>{totalCount}</strong> users (Page {page} of {totalPages})
                  </span>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center gap-1.5">
                    <span>Rows per page:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(1);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ========================================================
          MODAL 1: VIEW ALL USER DATA MODAL
      ======================================================== */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-900 to-indigo-900 text-white font-bold text-base shadow-sm overflow-hidden shrink-0">
                  {viewingUser.profileImage ? (
                    <img src={viewingUser.profileImage} alt={viewingUser.firstName} className="h-full w-full object-cover" />
                  ) : (
                    <span>{(viewingUser.firstName?.[0] || '') + (viewingUser.lastName?.[0] || '')}</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {viewingUser.firstName} {viewingUser.lastName}
                    </h3>
                    <Badge
                      variant={
                        viewingUser.role === 'ADMIN'
                          ? 'default'
                          : viewingUser.role === 'TEACHER'
                          ? 'secondary'
                          : viewingUser.role === 'STUDENT'
                          ? 'success'
                          : 'warning'
                      }
                      className="text-[10px]"
                    >
                      {viewingUser.role}
                    </Badge>
                    <Badge
                      variant={
                        viewingUser.status === 'ACTIVE'
                          ? 'success'
                          : viewingUser.status === 'SUSPENDED'
                          ? 'destructive'
                          : 'secondary'
                      }
                      className="text-[10px]"
                    >
                      {viewingUser.status}
                    </Badge>
                  </div>
                  <span className="font-mono text-xs font-bold text-blue-900">
                    ID: {viewingUser.userCode || 'Pending Assignment'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setViewingUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {loadingViewUser && (
                <div className="py-4 text-center text-xs text-slate-500 font-medium flex items-center justify-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
                  <span>Loading full user profile details from database...</span>
                </div>
              )}

              {/* SECTION 1: SYSTEM & DATABASE IDENTIFIERS */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-900" />
                  Database Identifiers & Account Status
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 font-medium text-[10px] block">Database ID (_id)</span>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold text-slate-800 truncate" title={viewingUser.id || (viewingUser as any)._id}>
                        {viewingUser.id || (viewingUser as any)._id}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(viewingUser.id || (viewingUser as any)._id)}
                        className="text-slate-400 hover:text-blue-900 transition-colors p-1"
                        title="Copy Database ID"
                      >
                        {copiedText === (viewingUser.id || (viewingUser as any)._id) ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 font-medium text-[10px] block">Institute User Code</span>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-bold text-blue-900">
                        {viewingUser.userCode || 'Pending'}
                      </span>
                      {viewingUser.userCode && (
                        <button
                          type="button"
                          onClick={() => handleCopy(viewingUser.userCode!)}
                          className="text-slate-400 hover:text-blue-900 transition-colors p-1"
                          title="Copy User Code"
                        >
                          {copiedText === viewingUser.userCode ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 font-medium text-[10px] block">Role Permission</span>
                    <Badge
                      variant={
                        viewingUser.role === 'ADMIN'
                          ? 'default'
                          : viewingUser.role === 'TEACHER'
                          ? 'secondary'
                          : viewingUser.role === 'STUDENT'
                          ? 'success'
                          : 'warning'
                      }
                      className="text-[10px] font-bold"
                    >
                      {viewingUser.role}
                    </Badge>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 font-medium text-[10px] block">Account Status</span>
                    <Badge
                      variant={
                        viewingUser.status === 'ACTIVE'
                          ? 'success'
                          : viewingUser.status === 'SUSPENDED'
                          ? 'destructive'
                          : 'secondary'
                      }
                      className="text-[10px] font-bold"
                    >
                      {viewingUser.status}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* SECTION 2: PERSONAL IDENTITY & CONTACT */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <UserPlus className="h-3.5 w-3.5 text-blue-900" />
                  Personal Information & Contact Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                    <span className="text-slate-400 font-medium text-[10px] block">First Name</span>
                    <span className="font-bold text-slate-900 text-sm">{viewingUser.firstName}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                    <span className="text-slate-400 font-medium text-[10px] block">Last Name</span>
                    <span className="font-bold text-slate-900 text-sm">{viewingUser.lastName}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                    <span className="text-slate-400 font-medium text-[10px] block">Gender</span>
                    <span className="font-bold text-slate-900 capitalize">
                      {viewingUser.gender ? viewingUser.gender.toLowerCase() : 'Not specified'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                    <span className="text-slate-400 font-medium text-[10px] flex items-center gap-1">
                      <Mail className="h-3 w-3 text-slate-400" /> Primary Email
                    </span>
                    <span className="font-mono font-semibold text-slate-900 block truncate" title={viewingUser.email}>
                      {viewingUser.email}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                    <span className="text-slate-400 font-medium text-[10px] flex items-center gap-1">
                      <Phone className="h-3 w-3 text-slate-400" /> Mobile Phone (Sri Lanka)
                    </span>
                    <span className="font-mono font-bold text-slate-900 block">
                      {viewingUser.phoneNumber}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                    <span className="text-slate-400 font-medium text-[10px] flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-slate-400" /> Birthday & Age
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-slate-900">
                        {viewingUser.birthday
                          ? `${new Date(viewingUser.birthday).toISOString().split('T')[0]}`
                          : 'Not recorded'}
                      </span>
                      {calculateAge(viewingUser.birthday) !== null && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            isUnder18(viewingUser.birthday)
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          Age {calculateAge(viewingUser.birthday)} {isUnder18(viewingUser.birthday) ? '(Minor)' : '(Adult)'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                    <span className="text-slate-400 font-medium text-[10px] flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-400" /> Residential Address
                    </span>
                    <span className="font-medium text-slate-900 block">
                      {viewingUser.address || 'No residential address entered in database'}
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION 3: ROLE-SPECIFIC DATABASE PROFILE RECORD */}
              {viewingUser.role === 'STUDENT' && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" /> Student Profile Details (Database Record)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">Student ID Number</span>
                      <span className="font-bold text-slate-900 block font-mono">
                        {(viewingUser.profile as any)?.studentIdNumber || viewingUser.userCode || 'Not registered'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">ISID Number</span>
                      <span className="font-bold text-blue-950 block font-mono">
                        {(viewingUser.profile as any)?.isidNumber || 'Not registered'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">Learning Mode</span>
                      <span className="font-bold text-slate-900 block uppercase">
                        {(viewingUser.profile as any)?.learningMode || 'hybrid'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">Registration Type</span>
                      <span className="font-bold text-slate-900 block">
                        {(viewingUser.profile as any)?.registrationType || 'ONLINE'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">Parent / Guardian Name</span>
                      <span className="font-bold text-slate-900 block">
                        {(viewingUser.profile as any)?.parentName || (viewingUser.profile as any)?.guardianName || 'None'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">Parent / Guardian Phone</span>
                      <span className="font-bold text-slate-900 block font-mono">
                        {(viewingUser.profile as any)?.parentPhone || (viewingUser.profile as any)?.guardianPhone || 'None'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {viewingUser.role === 'TEACHER' && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5" /> Faculty Teacher Profile (Database Record)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">Teacher ID Number</span>
                      <span className="font-bold text-slate-900 block font-mono">
                        {(viewingUser.profile as any)?.teacherIdNumber || viewingUser.userCode || 'Assigned'}
                      </span>
                    </div>

                    <div className="sm:col-span-2 p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-1">
                      <span className="text-slate-500 font-medium text-[10px]">Subject Specializations</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {Array.isArray((viewingUser.profile as any)?.specialization) &&
                        (viewingUser.profile as any).specialization.length > 0 ? (
                          (viewingUser.profile as any).specialization.map((s: string, sIdx: number) => (
                            <span
                              key={sIdx}
                              className="bg-white text-emerald-800 px-2.5 py-0.5 rounded-md border border-emerald-200 text-xs font-bold"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 italic">None registered</span>
                        )}
                      </div>
                    </div>

                    <div className="sm:col-span-2 p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-0.5">
                      <span className="text-slate-500 font-medium text-[10px]">Academic Biography</span>
                      <p className="text-slate-700 italic">
                        {(viewingUser.profile as any)?.bio || 'No biography recorded in database'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {viewingUser.role === 'CENTER_MANAGER' && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <Building className="h-3.5 w-3.5" /> Center Branch Manager Profile
                  </h4>
                  <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-950 space-y-1">
                    <p className="font-semibold text-slate-900">Branch Operations & Physical Student Management</p>
                    <p className="text-slate-600 text-[11px]">
                      Authorized to register and enroll on-premise physical students, record class attendance, and coordinate branch activities.
                    </p>
                  </div>
                </div>
              )}

              {viewingUser.role === 'ADMIN' && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-blue-900" /> Administrative Security & System Privileges
                  </h4>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                    <p className="font-semibold text-slate-900">Full System Administrator Privileges</p>
                    <p className="text-slate-500 text-[11px]">
                      Access to institutional user management, course curriculum, payment gateway records, audit logging, and global platform configuration.
                    </p>
                  </div>
                </div>
              )}

              {/* SECTION 4: SYSTEM AUDIT & TIMESTAMPS */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  System Audit Timestamps
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 font-mono">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-400 block text-[10px]">Account Created At</span>
                    <span className="font-bold text-slate-800 text-[11px] block mt-0.5">
                      {viewingUser.createdAt
                        ? new Date(viewingUser.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })
                        : 'Initial'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-400 block text-[10px]">Profile Last Updated At</span>
                    <span className="font-bold text-slate-800 text-[11px] block mt-0.5">
                      {viewingUser.updatedAt
                        ? new Date(viewingUser.updatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })
                        : 'Unchanged'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-400 block text-[10px]">Last System Login</span>
                    <span className="font-bold text-slate-800 text-[11px] block mt-0.5">
                      {viewingUser.lastLoginAt
                        ? new Date(viewingUser.lastLoginAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })
                        : 'Never logged in'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 p-4">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setViewingUser(null)}
              >
                Close View
              </Button>

              <div className="flex items-center gap-2">
                <Link href={`/admin/users/${viewingUser.id || (viewingUser as any)._id}`}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs font-semibold gap-1.5 text-slate-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open User Page</span>
                  </Button>
                </Link>

                <Button
                  size="sm"
                  className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-1.5"
                  onClick={() => {
                    const u = viewingUser;
                    setViewingUser(null);
                    handleOpenEditModal(u);
                  }}
                >
                  <Edit className="h-3.5 w-3.5" />
                  <span>Edit This User</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: UPDATE USER DATA MODAL
      ======================================================== */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 p-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Update User: {editingUser.firstName} {editingUser.lastName}
                </h3>
                <span className="font-mono text-xs font-bold text-blue-900">
                  User ID: {editingUser.userCode || editingUser.id}
                </span>
              </div>

              <button
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSaveEdit}>
              <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
                {editError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 font-medium flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                    <span>{editError}</span>
                  </div>
                )}

                {/* Section 1: Basic Information */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Basic Identity & Authentication
                  </h4>

                  {/* Profile Picture Upload (PNG) */}
                  <ProfilePictureUploader
                    currentImage={editFormData.profileImage}
                    onImageChange={(img) => setEditFormData({ ...editFormData, profileImage: img })}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        First Name <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                      <Input
                        value={editFormData.firstName || ''}
                        onChange={(e) => handleEditFieldChange('firstName', e.target.value)}
                        className={`text-xs h-10 ${
                          editFieldErrors.firstName
                            ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                            : ''
                        }`}
                      />
                      {editFieldErrors.firstName && (
                        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{editFieldErrors.firstName}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Last Name <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                      <Input
                        value={editFormData.lastName || ''}
                        onChange={(e) => handleEditFieldChange('lastName', e.target.value)}
                        className={`text-xs h-10 ${
                          editFieldErrors.lastName
                            ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                            : ''
                        }`}
                      />
                      {editFieldErrors.lastName && (
                        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{editFieldErrors.lastName}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Email Address <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                      <Input
                        type="email"
                        value={editFormData.email || ''}
                        onChange={(e) => handleEditFieldChange('email', e.target.value)}
                        className={`text-xs h-10 font-mono ${
                          editFieldErrors.email
                            ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                            : ''
                        }`}
                      />
                      {editFieldErrors.email && (
                        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{editFieldErrors.email}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Mobile Phone (Sri Lanka) <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                      <Input
                        value={editFormData.phoneNumber || ''}
                        onChange={(e) => handleEditFieldChange('phoneNumber', e.target.value)}
                        placeholder="0771234567"
                        className={`text-xs h-10 font-mono ${
                          editFieldErrors.phoneNumber
                            ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                            : ''
                        }`}
                      />
                      {editFieldErrors.phoneNumber && (
                        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{editFieldErrors.phoneNumber}</span>
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700">Residential Address</label>
                      <Input
                        value={editFormData.address || ''}
                        onChange={(e) => handleEditFieldChange('address', e.target.value)}
                        placeholder="e.g. No. 124/B, Galle Road, Colombo 03"
                        className="text-xs h-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Role, Status, and Demographics */}
                <div className="space-y-4 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Role, Status & Demographics
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        System Role <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                      {activeLayoutRole === 'CENTER_MANAGER' ? (
                        <div>
                          <input
                            disabled
                            value="STUDENT (Locked)"
                            className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-blue-950 cursor-not-allowed"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">Center managers manage student learners.</p>
                        </div>
                      ) : (
                        <select
                          value={editFormData.role || 'STUDENT'}
                          onChange={(e) => handleEditFieldChange('role', e.target.value as UserRole)}
                          className={`flex h-10 w-full rounded-md border bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900 ${
                            editFieldErrors.role ? 'border-rose-400 ring-2 ring-rose-500/20' : 'border-slate-300'
                          }`}
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="TEACHER">TEACHER</option>
                          <option value="CENTER_MANAGER">CENTER_MANAGER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      )}
                      {editFieldErrors.role && (
                        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{editFieldErrors.role}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Account Status <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                      <select
                        value={editFormData.status || 'ACTIVE'}
                        onChange={(e) => handleEditFieldChange('status', e.target.value as AccountStatus)}
                        className={`flex h-10 w-full rounded-md border bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900 ${
                          editFieldErrors.status ? 'border-rose-400 ring-2 ring-rose-500/20' : 'border-slate-300'
                        }`}
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                      </select>
                      {editFieldErrors.status && (
                        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{editFieldErrors.status}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Gender</label>
                      <select
                        value={editFormData.gender || ''}
                        onChange={(e) =>
                          handleEditFieldChange('gender', (e.target.value as Gender) || undefined)
                        }
                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900"
                      >
                        <option value="">-- Select --</option>
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700">Date of Birth</label>
                        {calculateAge(editFormData.birthday) !== null && (
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${
                              isUnder18(editFormData.birthday)
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            }`}
                          >
                            {calculateAge(editFormData.birthday)} yrs
                          </span>
                        )}
                      </div>
                      <Input
                        type="date"
                        value={editFormData.birthday || ''}
                        onChange={(e) => handleEditFieldChange('birthday', e.target.value)}
                        className={`text-xs h-10 ${
                          editFieldErrors.birthday
                            ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                            : ''
                        }`}
                      />
                      {editFieldErrors.birthday && (
                        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>{editFieldErrors.birthday}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 3: Dynamic Role Profile Fields */}
                {editFormData.role === 'STUDENT' && (
                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">
                        Student Profile Details
                      </h4>
                      {isUnder18(editFormData.birthday) && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3" />
                          Minor Student (&lt; 18) — Parent Info Required
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">ISID Number (Optional)</label>
                        <Input
                          value={editFormData.studentProfile?.isidNumber || ''}
                          onChange={(e) =>
                            handleEditStudentProfileChange('isidNumber', e.target.value)
                          }
                          placeholder="e.g. ISID-2026-001"
                          className="text-xs h-10 font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Learning Mode</label>
                        <select
                          value={editFormData.studentProfile?.learningMode || 'online'}
                          onChange={(e) =>
                            handleEditStudentProfileChange('learningMode', e.target.value)
                          }
                          className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900"
                        >
                          <option value="online">Online</option>
                          <option value="physical">Physical</option>
                          <option value="hybrid">Hybrid</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Registration Type</label>
                        <select
                          value={editFormData.studentProfile?.registrationType || 'PHYSICAL'}
                          onChange={(e) =>
                            handleEditStudentProfileChange('registrationType', e.target.value)
                          }
                          className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900"
                        >
                          <option value="ONLINE">ONLINE</option>
                          <option value="PHYSICAL">PHYSICAL</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Parent / Guardian Name{' '}
                          {isUnder18(editFormData.birthday) && (
                            <span className="text-rose-500 font-bold ml-1">*</span>
                          )}
                        </label>
                        <Input
                          value={editFormData.studentProfile?.parentName || ''}
                          onChange={(e) =>
                            handleEditStudentProfileChange('parentName', e.target.value)
                          }
                          placeholder="e.g. Sunil Silva"
                          className={`text-xs h-10 ${
                            editFieldErrors.parentName
                              ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                              : ''
                          }`}
                        />
                        {editFieldErrors.parentName && (
                          <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span>{editFieldErrors.parentName}</span>
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <label className="text-xs font-bold text-slate-700">
                          Parent Contact Number{' '}
                          {isUnder18(editFormData.birthday) && (
                            <span className="text-rose-500 font-bold ml-1">*</span>
                          )}
                        </label>
                        <Input
                          value={editFormData.studentProfile?.parentPhone || ''}
                          onChange={(e) =>
                            handleEditStudentProfileChange('parentPhone', e.target.value)
                          }
                          placeholder="0771234567"
                          className={`text-xs h-10 font-mono ${
                            editFieldErrors.parentPhone
                              ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20'
                              : ''
                          }`}
                        />
                        {editFieldErrors.parentPhone && (
                          <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span>{editFieldErrors.parentPhone}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {editFormData.role === 'TEACHER' && (
                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Teacher Faculty Profile Details
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5 sm:col-span-2">
                        <label className="text-xs font-bold text-slate-700">Specializations (comma-separated)</label>
                        <Input
                          value={
                            Array.isArray(editFormData.teacherProfile?.specialization)
                              ? editFormData.teacherProfile?.specialization.join(', ')
                              : ''
                          }
                          onChange={(e) =>
                            setEditFormData({
                              ...editFormData,
                              teacherProfile: {
                                ...editFormData.teacherProfile,
                                specialization: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                              },
                            })
                          }
                          placeholder="Spoken English, IELTS, Grammar"
                          className="text-xs h-10"
                        />
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <label className="text-xs font-bold text-slate-700">Academic Bio</label>
                        <textarea
                          rows={3}
                          value={editFormData.teacherProfile?.bio || ''}
                          onChange={(e) =>
                            setEditFormData({
                              ...editFormData,
                              teacherProfile: {
                                ...editFormData.teacherProfile,
                                bio: e.target.value,
                              },
                            })
                          }
                          placeholder="Enter teacher qualifications and academic background..."
                          className="flex w-full rounded-md border border-slate-300 bg-white p-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingUser(null)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  {editingUser.status === 'SUSPENDED' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const target = editingUser;
                        setEditingUser(null);
                        setUserToDelete(target);
                        setDeleteError(null);
                      }}
                      className="text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 font-bold gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Suspended Account</span>
                    </Button>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={editSubmitting}
                  size="sm"
                  className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-1.5 h-9 px-4"
                >
                  <Save className="h-4 w-4" />
                  <span>{editSubmitting ? 'Saving Changes...' : 'Save User Data'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 3: DELETE CONFIRMATION MODAL */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-red-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 px-6 py-4 text-white flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-white/20">
                  <Trash2 className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm leading-tight">Delete Suspended User</h3>
                  <p className="text-[11px] text-white/80">Permanent removal from institute database</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUserToDelete(null);
                  setDeleteError(null);
                }}
                className="text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {deleteError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 font-medium flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete this suspended user account? All linked database records (including student/teacher profile records, enrollments, and attendance logs) will be removed. <strong className="text-red-700">This action cannot be reversed.</strong>
              </p>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Full Name:</span>
                  <span className="font-bold text-slate-900">{userToDelete.firstName} {userToDelete.lastName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">User Code:</span>
                  <span className="font-mono font-bold text-blue-900">{userToDelete.userCode || '-'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">System Role:</span>
                  <Badge variant="secondary" className="text-[10px]">{userToDelete.role}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Email:</span>
                  <span className="font-mono text-slate-800 text-[11px] truncate max-w-[200px]" title={userToDelete.email}>{userToDelete.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Account Status:</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200 uppercase">
                    {userToDelete.status}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  disabled={isDeleting}
                  onClick={() => {
                    setUserToDelete(null);
                    setDeleteError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold gap-1.5 shadow-sm"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Deleting Account...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Confirm Permanent Delete</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4: TEACHER PUBLIC PROFILE MANAGEMENT MODAL
      ======================================================== */}
      {teacherProfileModalUser && (
        <TeacherProfileModal
          isOpen={!!teacherProfileModalUser}
          onClose={() => setTeacherProfileModalUser(null)}
          teacherUserId={teacherProfileModalUser.id || (teacherProfileModalUser as any)._id}
          teacherName={`${teacherProfileModalUser.firstName} ${teacherProfileModalUser.lastName}`}
          onSuccess={() => {
            fetchUsers();
          }}
        />
      )}
    </DashboardLayout>
  );
}
