'use client';

import React from 'react';
import { IDCard } from '@/components/common/id-card';
import { User } from '@/types';
import { X, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface UserIDCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
}

export function UserIDCardModal({ isOpen, onClose, user }: UserIDCardModalProps) {
  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-md max-h-[95vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0c2340] text-white shadow-xs">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Official English Gate ID Card</h3>
              <p className="text-[10px] text-slate-500">English Gate LMS • Single-sided credential</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Card Display */}
        <div className="p-4 sm:p-6 bg-slate-50/40 flex-1 overflow-y-auto flex flex-col items-center">
          <IDCard user={user} showActions={true} />
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 px-5 py-2.5 bg-white">
          <Button variant="outline" size="sm" onClick={onClose} className="h-8 text-xs">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

