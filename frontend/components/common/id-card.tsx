'use client';

import React, { useState, useRef } from 'react';
import { QRCodeSVG } from '@/lib/qr-code';
import { UserRole } from '@/types';
import {
  Printer,
  Download,
  RotateCw,
  GraduationCap,
  ShieldCheck,
  Building,
  Briefcase,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface IDCardProps {
  user: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    role: UserRole;
    userCode?: string;
    birthday?: string;
    profileImage?: string;
    status?: string;
    gender?: string;
    profile?: {
      isidNumber?: string;
      studentIdNumber?: string;
      specialization?: string[];
      bio?: string;
    };
  };
  showActions?: boolean;
  className?: string;
  compact?: boolean;
}

export function IDCard({ user, showActions = true, className = '', compact = false }: IDCardProps) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  const cardRef = useRef<HTMLDivElement>(null);

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Institute Member';
  const userCode = user.userCode || (user.profile as any)?.studentIdNumber || 'EG-USER';
  const role = user.role || 'STUDENT';
  const isidNumber = user.profile?.isidNumber;
  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'EG';
  const profileImage = user.profileImage;

  // Role color accents
  const roleThemes: Record<
    UserRole,
    {
      gradient: string;
      border: string;
      accentBg: string;
      accentText: string;
      tag: string;
      icon: React.ComponentType<{ className?: string }>;
    }
  > = {
    STUDENT: {
      gradient: 'from-slate-950 via-blue-950 to-indigo-950',
      border: 'border-blue-500/30',
      accentBg: 'bg-blue-500/15 text-blue-200 border-blue-400/30',
      accentText: 'text-blue-300',
      tag: 'STUDENT IDENTITY CARD',
      icon: GraduationCap,
    },
    TEACHER: {
      gradient: 'from-slate-950 via-emerald-950 to-teal-950',
      border: 'border-emerald-500/30',
      accentBg: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
      accentText: 'text-emerald-300',
      tag: 'FACULTY INSTRUCTOR CREDENTIAL',
      icon: Briefcase,
    },
    CENTER_MANAGER: {
      gradient: 'from-slate-950 via-amber-950 to-slate-900',
      border: 'border-amber-500/30',
      accentBg: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
      accentText: 'text-amber-300',
      tag: 'BRANCH OPERATIONS CREDENTIAL',
      icon: Building,
    },
    ADMIN: {
      gradient: 'from-slate-950 via-indigo-950 to-purple-950',
      border: 'border-indigo-500/30',
      accentBg: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/30',
      accentText: 'text-indigo-300',
      tag: 'EXECUTIVE ADMINISTRATOR PASS',
      icon: ShieldCheck,
    },
  };

  const currentTheme = roleThemes[role] || roleThemes.STUDENT;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const cardEl = cardRef.current;
    if (!cardEl) return;

    const canvas = document.createElement('canvas');
    const width = 720;
    const height = 450;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    if (role === 'TEACHER') {
      gradient.addColorStop(0, '#022c22');
      gradient.addColorStop(1, '#064e3b');
    } else if (role === 'CENTER_MANAGER') {
      gradient.addColorStop(0, '#451a03');
      gradient.addColorStop(1, '#1e293b');
    } else if (role === 'ADMIN') {
      gradient.addColorStop(0, '#1e1b4b');
      gradient.addColorStop(1, '#0f172a');
    } else {
      gradient.addColorStop(0, '#0f172a');
      gradient.addColorStop(0.5, '#172554');
      gradient.addColorStop(1, '#1e1b4b');
    }
    ctx.fillStyle = gradient;
    ctx.roundRect(0, 0, width, height, 24);
    ctx.fill();

    // Border
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.roundRect(0, 0, width, height, 24);
    ctx.stroke();

    // Institute Header Banner
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('ENGLISHGATE LMS', 40, 52);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Sri Lanka Hybrid Institute • Official Academic Credential', 40, 74);

    // Role Tag Badge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.roundRect(40, 95, 230, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#60a5fa';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(currentTheme.tag, 52, 114);

    // Profile photo placeholder / avatar on canvas
    if (profileImage && profileImage.startsWith('data:image')) {
      const userImg = new Image();
      userImg.src = profileImage;
      try {
        ctx.save();
        ctx.beginPath();
        ctx.arc(85, 185, 45, 0, Math.PI * 2, true);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(userImg, 40, 140, 90, 90);
        ctx.restore();
      } catch {
        // fallback
      }
    }

    // User Details
    const textStartX = profileImage ? 150 : 40;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(fullName, textStartX, 175);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '11px monospace';
    ctx.fillText('UNIQUE USER ID', textStartX, 205);

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(userCode, textStartX, 230);

    // ISID
    if (isidNumber) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText('ISID NUMBER', 40, 275);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(isidNumber, 40, 298);
    }

    // Email & Phone
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(user.email, 40, 345);
    if (user.phoneNumber) {
      ctx.fillText(user.phoneNumber, 40, 368);
    }

    // QR Container
    ctx.fillStyle = '#ffffff';
    ctx.roundRect(width - 220, 110, 180, 180, 16);
    ctx.fill();

    const svgEl = cardEl.querySelector('svg');
    if (svgEl) {
      const svgData = new XMLSerializer().serializeToString(svgEl);
      const img = new Image();
      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
      img.onload = () => {
        ctx.drawImage(img, width - 205, 125, 150, 150);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('SCAN TO VERIFY CREDENTIAL', width - 215, 315);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '10px system-ui, sans-serif';
        ctx.fillText('Valid Academic Session 2026/27', width - 210, 335);

        // Security Strip
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(0, height - 36, width, 36);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '10px monospace';
        ctx.fillText(`VERIFIED SECURE CREDENTIAL • ID: ${userCode} • ENGLISHGATE SRI LANKA`, 40, height - 14);

        const a = document.createElement('a');
        a.download = `${userCode}-EnglishGate-IDCard.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
      };
      return;
    }

    const a = document.createElement('a');
    a.download = `${userCode}-EnglishGate-IDCard.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Printable ID Card */}
      <div
        ref={cardRef}
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${currentTheme.gradient} text-white shadow-xl ${currentTheme.border} border p-5 sm:p-6 transition-all duration-300 ${compact ? 'w-full max-w-sm text-xs' : 'w-full max-w-md'
          }`}
        style={{
          aspectRatio: '1.586 / 1', // ISO/IEC 7810 ID-1 standard ratio
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] opacity-5 pointer-events-none" />

        {side === 'front' ? (
          /* FRONT SIDE */
          <div className="relative flex flex-col justify-between h-full z-10">
            {/* Header: Official Website Logo & Institute Brand */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 border border-white/20 shadow-sm overflow-hidden shrink-0">
                  <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
                </div>
                <div>
                  <h4 className="text-xs font-black tracking-wider uppercase text-white leading-none">EnglishGate LMS</h4>
                  <p className="text-[9px] text-white/70 font-medium">Sri Lanka Hybrid Institute</p>
                </div>
              </div>

              <div className={`px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wider uppercase border ${currentTheme.accentBg}`}>
                {role}
              </div>
            </div>

            {/* Middle: Profile Image, Details & QR Code */}
            <div className="grid grid-cols-12 gap-3 items-center my-auto py-2">
              {/* Left Side: Avatar / Photo & Details */}
              <div className="col-span-7 sm:col-span-8 flex items-start gap-3">
                {/* Profile Picture */}
                <div className="shrink-0">
                  <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-white/10 border-2 border-white/30 shadow-md overflow-hidden flex items-center justify-center">
                    {profileImage ? (
                      <img src={profileImage} alt={fullName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex items-center justify-center font-bold text-white text-lg">
                        {initials}
                      </div>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-1 min-w-0 flex-1">
                  <div>
                    <span className="text-[8px] font-semibold text-white/60 uppercase tracking-wider block">Full Name</span>
                    <p className="text-xs sm:text-sm font-extrabold text-white tracking-tight line-clamp-1">{fullName}</p>
                  </div>

                  <div>
                    <span className="text-[8px] font-semibold text-white/60 uppercase tracking-wider block">Unique User ID</span>
                    <span className={`font-mono text-xs sm:text-sm font-black tracking-wider ${currentTheme.accentText}`}>
                      {userCode}
                    </span>
                  </div>

                  {isidNumber && (
                    <div>
                      <span className="text-[8px] font-semibold text-white/60 uppercase tracking-wider block">ISID Number</span>
                      <span className="font-mono text-[10px] font-bold text-white tracking-wide">
                        {isidNumber}
                      </span>
                    </div>
                  )}

                  <div className="pt-0.5 text-[9px] text-white/70 truncate font-sans">
                    {user.email}
                  </div>
                </div>
              </div>

              {/* Right Side: QR Code */}
              <div className="col-span-5 sm:col-span-4 flex flex-col items-center justify-center">
                <div className="p-1.5 rounded-xl bg-white shadow-lg border border-white/20 flex flex-col items-center">
                  <QRCodeSVG value={userCode} size={compact ? 76 : 88} />
                  <span className="text-[7px] font-mono font-bold text-slate-800 mt-0.5 uppercase tracking-wider">
                    SCAN TO VERIFY
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[8px] text-white/60 font-mono">
                  <Sparkles className="h-2.5 w-2.5 text-amber-300" />
                  <span>2026/27 Verified</span>
                </div>
              </div>
            </div>

            {/* Bottom Security Strip */}
            <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[8px] text-white/60 font-mono">
              <span className="truncate">AUTH ID: {userCode}</span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-2.5 w-2.5 text-emerald-400" />
                OFFICIAL CREDENTIAL
              </span>
            </div>
          </div>
        ) : (
          /* BACK SIDE */
          <div className="relative flex flex-col justify-between h-full z-10 text-[10px] text-white/80">
            <div className="border-b border-white/10 pb-2 flex items-center justify-between">
              <span className="font-bold text-white text-xs">Credential Terms & Usage</span>
              <span className="font-mono text-[9px] text-white/60">ID: {userCode}</span>
            </div>

            <div className="space-y-2 text-[10px] text-white/70 my-auto py-2 leading-relaxed">
              <p>
                1. This identification card is issued by EnglishGate LMS Sri Lanka and is mandatory for attending on-premise classes, branch facilities, and examination halls.
              </p>
              <p>
                2. The QR code on this card encodes the verified unique student ID used for automated barcode attendance and portal access.
              </p>
              <p>
                3. If found, please return to EnglishGate Academic Headquarters: 100 Galle Road, Colombo 03 or contact <span className="text-white font-mono">+94 11 234 5678</span>.
              </p>
            </div>

            <div className="border-t border-white/10 pt-2 flex items-center justify-between text-[9px]">
              <div>
                <span className="text-white/50 block text-[8px]">Authorized Signatory</span>
                <span className="font-serif italic text-white/80">Registrar Office</span>
              </div>
              <div className="text-right">
                <span className="text-white/50 block text-[8px]">Issue Year</span>
                <span className="font-mono text-white/90">2026/2027</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Control Buttons */}
      {showActions && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSide(side === 'front' ? 'back' : 'front')}
            className="text-xs gap-1.5 h-8 border-slate-300"
          >
            <RotateCw className="h-3.5 w-3.5" />
            {side === 'front' ? 'View Back' : 'View Front'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            className="text-xs gap-1.5 h-8 text-blue-900 border-blue-200 hover:bg-blue-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs gap-1.5 h-8 text-slate-700 border-slate-300 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Card
          </Button>
        </div>
      )}
    </div>
  );
}

