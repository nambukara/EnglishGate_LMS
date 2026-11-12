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
import { usersApi } from '@/services/users';
import { User, UserRole, AccountStatus } from '@/types';
import {
  Search,
  UserPlus,
  RefreshCw,
  CheckCircle,
  Ban,
  PauseCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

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
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const activeLayoutRole = layoutRole || 'ADMIN';

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await usersApi.getUsers({
        page,
        limit: 10,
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
  }, [page, search, selectedRole, selectedStatus, fixedRole]);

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
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update user status');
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
      action={
        <Link href="/admin/users/create">
          <Button size="sm">
            <UserPlus className="h-4 w-4 mr-1.5" />
            Create Account
          </Button>
        </Link>
      }
    >
      {actionSuccess && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 font-medium flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-emerald-600" />
          {actionSuccess}
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={fetchUsers} />}

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>User Directory</CardTitle>
              <CardDescription>
                Showing {users.length} of {totalCount} registered accounts
              </CardDescription>
            </div>

            {/* Quick role tabs */}
            {!fixedRole && (
              <div className="flex items-center gap-1 text-xs bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 shadow-inner">
                <button
                  onClick={() => { setSelectedRole(''); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by name, email, or mobile..."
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
                className="w-full"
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
          {loading ? (
            <LoadingIndicator label="Loading user directory..." />
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p className="text-sm font-medium">No accounts found matching your filters.</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting your search query or creating a new user.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User ID</TableHead>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Mobile (SL)</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Account Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-mono text-xs font-bold text-blue-900">
                        {u.userCode || '-'}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-slate-900">{u.firstName} {u.lastName}</p>
                        <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                      </TableCell>
                      <TableCell className="text-xs font-mono">{u.phoneNumber}</TableCell>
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
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {u.status !== 'ACTIVE' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-emerald-700 hover:bg-emerald-50"
                              onClick={() => handleStatusChange(u.id, 'ACTIVE')}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Activate
                            </Button>
                          )}
                          {u.status === 'ACTIVE' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-slate-600 hover:bg-slate-100"
                              onClick={() => handleStatusChange(u.id, 'INACTIVE')}
                            >
                              <PauseCircle className="h-3 w-3 mr-1" />
                              Deactivate
                            </Button>
                          )}
                          {u.status !== 'SUSPENDED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-red-600 hover:bg-red-50"
                              onClick={() => handleStatusChange(u.id, 'SUSPENDED')}
                            >
                              <Ban className="h-3 w-3 mr-1" />
                              Suspend
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination controls */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
                <span>
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                </span>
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
    </DashboardLayout>
  );
}
