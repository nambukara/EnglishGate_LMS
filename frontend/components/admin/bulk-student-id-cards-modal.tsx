'use client';

import React, { useState, useEffect } from 'react';
import { IDCard } from '@/components/common/id-card';
import { User } from '@/types';
import { usersApi } from '@/services/users';
import {
  X,
  Printer,
  Search,
  Download,
  Loader2,
  Users,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface BulkStudentIDCardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStudents?: User[];
}

export function BulkStudentIDCardsModal({
  isOpen,
  onClose,
  initialStudents,
}: BulkStudentIDCardsModalProps) {
  const [students, setStudents] = useState<User[]>(initialStudents || []);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialStudents && initialStudents.length > 0) {
        setStudents(initialStudents.filter((u) => u.role === 'STUDENT'));
      } else {
        fetchStudents();
      }
    }
  }, [isOpen, initialStudents]);

  const fetchStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch all students (up to 100 per sheet)
      const res = await usersApi.getUsers({
        role: 'STUDENT',
        limit: 100,
      });
      setStudents(res.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load students for ID card printing');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const filteredStudents = students.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const name = `${s.firstName || ''} ${s.lastName || ''}`.toLowerCase();
    const code = (s.userCode || '').toLowerCase();
    const isid = ((s.profile as any)?.isidNumber || '').toLowerCase();
    const email = (s.email || '').toLowerCase();
    const phone = (s.phoneNumber || '').toLowerCase();
    return name.includes(q) || code.includes(q) || isid.includes(q) || email.includes(q) || phone.includes(q);
  });

  const handlePrintAll = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200/90 px-6 py-4 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-900 text-white shadow-sm shadow-blue-900/30">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Student ID Cards Batch & Print Center</h3>
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-900">
                  {filteredStudents.length} {filteredStudents.length === 1 ? 'Student' : 'Students'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Official EnglishGate student ID credentials with encoded QR codes. Print or export printable sheets.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handlePrintAll}
              disabled={filteredStudents.length === 0}
              className="gap-2 bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold h-9 px-4 rounded-xl shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              Print All Cards Sheet
            </Button>

            <button
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="px-6 py-3 border-b border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student ID, name, or ISID..."
              className="pl-9 text-xs h-9"
            />
          </div>

          <p className="text-xs text-slate-500 font-medium">
            Standard ISO/IEC 7810 ID-1 card dimensions with high-density QR verification.
          </p>
        </div>

        {/* Modal Body - Cards Grid */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-blue-900 mb-3" />
              <p className="text-sm font-semibold text-slate-700">Loading student directory & generating QR cards...</p>
            </div>
          ) : error ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-900 max-w-lg mx-auto my-10">
              <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Unable to load students</p>
                <p className="mt-0.5 text-rose-700">{error}</p>
                <Button variant="outline" size="sm" onClick={fetchStudents} className="mt-3 text-xs">
                  Retry
                </Button>
              </div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <Users className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No student records found</p>
              <p className="text-xs text-slate-400 mt-0.5">Try adjusting your search criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-3 print:gap-4">
              {filteredStudents.map((s, idx) => (
                <div
                  key={s.id || (s as any)._id || `student-card-${idx}`}
                  className="bg-white rounded-3xl p-3 border border-slate-200/80 shadow-xs flex flex-col items-center print:border-none print:shadow-none print:p-0 print:break-inside-avoid"
                >
                  <IDCard user={s} compact showActions={true} className="w-full" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-200/90 px-6 py-3 bg-white text-xs text-slate-500">
          <span>Showing {filteredStudents.length} verified student credentials</span>
          <Button variant="outline" size="sm" onClick={onClose} className="h-8 text-xs">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

