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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/90 px-6 py-4 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-900 text-white shadow-sm">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Official Institute ID Card</h3>
              <p className="text-[11px] text-slate-500">QR-verified academic identification pass</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Card Display */}
        <div className="p-6 bg-slate-50/50 flex flex-col items-center">
          <IDCard user={user} showActions={true} />
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200/90 px-6 py-3 bg-white">
          <Button variant="outline" size="sm" onClick={onClose} className="h-8 text-xs">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

