'use client';

import React, { useRef } from 'react';
import { QRCodeSVG, encodeQRCode } from '@/lib/qr-code';
import { UserRole } from '@/types';
import {
  Printer,
  Download,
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
      parentName?: string;
      parentPhone?: string;
    };
  };
  showActions?: boolean;
  className?: string;
  compact?: boolean;
}

/**
 * Returns role title matching the card design ("Student", "Teacher", "Admin", etc.)
 */
function getDisplayRole(role: UserRole): string {
  switch (role) {
    case 'STUDENT':
      return 'Student';
    case 'TEACHER':
      return 'Teacher';
    case 'ADMIN':
      return 'Admin';
    case 'CENTER_MANAGER':
      return 'Center Manager';
    default:
      return 'Student';
  }
}

export function IDCard({ user, showActions = true, className = '', compact = false }: IDCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Daniel Morton';
  const userCode = user.userCode || (user.profile as any)?.studentIdNumber || 'STU-260001';
  const role = user.role || 'STUDENT';
  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'DM';
  const profileImage = user.profileImage;
  const displayRole = getDisplayRole(role);

  const handlePrint = () => {
    window.print();
  };

  /**
   * Generates a 2x high-resolution vertical ID card PNG matching this exact geometric design
   */
  const handleDownload = () => {
    const canvas = document.createElement('canvas');
    const width = 600;
    const height = 1020;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderCard = (userImg?: HTMLImageElement, logoImg?: HTMLImageElement) => {
      ctx.clearRect(0, 0, width, height);

      // Card outer boundary clip (Rounded rect rx=56)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, 56);
      ctx.clip();

      // 1. Pure White Card Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // 2. Geometric Accents Matching English Gate Branded Design (Image 2)
      // Continuous Navy Arc (swoops down from left edge behind the avatar and up to right edge)
      ctx.fillStyle = '#0c2340';
      ctx.beginPath();
      ctx.moveTo(0, 310);
      ctx.bezierCurveTo(105, 360, 210, 420, 300, 420);
      ctx.bezierCurveTo(390, 420, 495, 360, 600, 310);
      ctx.lineTo(600, 380);
      ctx.bezierCurveTo(495, 435, 390, 490, 300, 490);
      ctx.bezierCurveTo(210, 490, 105, 435, 0, 380);
      ctx.closePath();
      ctx.fill();

      // Left Red Side Wedge
      ctx.fillStyle = '#c9182b';
      ctx.beginPath();
      ctx.moveTo(0, 380);
      ctx.lineTo(32, 405);
      ctx.lineTo(32, 845);
      ctx.lineTo(0, 870);
      ctx.closePath();
      ctx.fill();

      // Right Red Side Wedge
      ctx.beginPath();
      ctx.moveTo(600, 380);
      ctx.lineTo(568, 405);
      ctx.lineTo(568, 845);
      ctx.lineTo(600, 870);
      ctx.closePath();
      ctx.fill();

      // Bottom Left Navy Corner
      ctx.fillStyle = '#0c2340';
      ctx.beginPath();
      ctx.moveTo(0, 870);
      ctx.lineTo(32, 845);
      ctx.bezierCurveTo(38, 940, 52, 990, 115, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Bottom Right Navy Corner
      ctx.beginPath();
      ctx.moveTo(width, 870);
      ctx.lineTo(width - 32, 845);
      ctx.bezierCurveTo(width - 38, 940, width - 52, 990, width - 115, height);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // 3. Official Logo at Top Center
      if (logoImg) {
        try {
          const logoW = 150;
          const logoH = 130;
          ctx.drawImage(logoImg, (width - logoW) / 2, 28, logoW, logoH);
        } catch {
          // fallback
        }
      } else {
        ctx.fillStyle = '#c9182b';
        ctx.font = 'bold 24px Poppins, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('English Gate', width / 2, 100);
      }

      // 4. Centered Circular Avatar
      const avatarCenterX = width / 2;
      const avatarCenterY = 360;
      const avatarRadius = 90;

      // Outer White Border & Soft Halo
      ctx.save();
      ctx.shadowColor = 'rgba(12, 35, 64, 0.2)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.beginPath();
      ctx.arc(avatarCenterX, avatarCenterY, avatarRadius + 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      // Avatar Content (User Image or Initials)
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarCenterX, avatarCenterY, avatarRadius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();

      if (userImg) {
        ctx.drawImage(
          userImg,
          avatarCenterX - avatarRadius,
          avatarCenterY - avatarRadius,
          avatarRadius * 2,
          avatarRadius * 2
        );
      } else {
        const avatarGrad = ctx.createLinearGradient(
          avatarCenterX - avatarRadius,
          avatarCenterY - avatarRadius,
          avatarCenterX + avatarRadius,
          avatarCenterY + avatarRadius
        );
        avatarGrad.addColorStop(0, '#0c2340');
        avatarGrad.addColorStop(1, '#1e3a5f');
        ctx.fillStyle = avatarGrad;
        ctx.fillRect(
          avatarCenterX - avatarRadius,
          avatarCenterY - avatarRadius,
          avatarRadius * 2,
          avatarRadius * 2
        );

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 50px Poppins, system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials, avatarCenterX, avatarCenterY);
      }
      ctx.restore();

      // 5. Name: Bold Navy Blue
      const nameY = 515;
      ctx.fillStyle = '#0c2340';
      ctx.font = 'bold 36px Poppins, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(fullName, width / 2, nameY);

      // 6. Role: "Student" (Navy/Slate)
      const roleY = nameY + 38;
      ctx.fillStyle = '#1e3a5f';
      ctx.font = '500 24px Poppins, system-ui, -apple-system, sans-serif';
      ctx.fillText(displayRole, width / 2, roleY);

      // 7. Large Centered Scannable QR Code
      const qrBoxSize = 250;
      const qrBoxX = (width - qrBoxSize) / 2;
      const qrBoxY = roleY + 30;

      // Draw QR modules directly with pixel precision
      try {
        const matrix = encodeQRCode(userCode);
        const n = matrix.length;
        const margin = 1;
        const totalCells = n + margin * 2;
        const cellSize = qrBoxSize / totalCells;

        ctx.fillStyle = '#000000';
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            if (matrix[r][c]) {
              ctx.fillRect(
                qrBoxX + (c + margin) * cellSize,
                qrBoxY + (r + margin) * cellSize,
                Math.ceil(cellSize),
                Math.ceil(cellSize)
              );
            }
          }
        }
      } catch {
        // Fallback placeholder
      }

      // 8. ID Number: Italic Monospace
      const idY = qrBoxY + qrBoxSize + 48;
      ctx.font = 'italic 600 24px Poppins, monospace, system-ui';
      ctx.fillStyle = '#0c2340';
      ctx.fillText(userCode, width / 2, idY);

      // Card Outline Border
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.roundRect(1, 1, width - 2, height - 2, 56);
      ctx.stroke();

      ctx.restore(); // Restore outer card clip

      // Trigger Download
      const a = document.createElement('a');
      a.download = `${userCode}-EnglishGate-IDCard.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };

    // Preload Logo and Profile Image
    const logoImg = new Image();
    logoImg.src = '/logo.png';

    const loadAndRender = () => {
      if (profileImage && (profileImage.startsWith('data:image') || profileImage.startsWith('http') || profileImage.startsWith('/'))) {
        const userImg = new Image();
        userImg.crossOrigin = 'anonymous';
        userImg.onload = () => renderCard(userImg, logoImg.complete ? logoImg : undefined);
        userImg.onerror = () => renderCard(undefined, logoImg.complete ? logoImg : undefined);
        userImg.src = profileImage;
      } else {
        renderCard(undefined, logoImg.complete ? logoImg : undefined);
      }
    };

    if (logoImg.complete) {
      loadAndRender();
    } else {
      logoImg.onload = loadAndRender;
      logoImg.onerror = loadAndRender;
    }
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Light Theme, Single-Sided Portrait ID Card Matching Reference */}
      <div
        ref={cardRef}
        className={`relative overflow-hidden rounded-[32px] bg-white text-slate-900 shadow-2xl border border-slate-200/90 transition-all duration-300 ${
          compact ? 'w-full max-w-[270px]' : 'w-full max-w-[330px]'
        }`}
        style={{
          aspectRatio: '1 / 1.7', // Standard vertical ID badge ratio
        }}
      >
        {/* GEOMETRIC ACCENTS SVG Matching English Gate Branded Design (Image 2) */}
        <svg
          className="absolute inset-0 h-full w-full pointer-events-none"
          viewBox="0 0 340 580"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Continuous Navy Arc (Curves across behind the avatar) */}
          <path
            d="M 0 175 C 60 205, 120 238, 170 238 C 220 238, 280 205, 340 175 L 340 215 C 280 248, 220 278, 170 278 C 120 278, 60 248, 0 215 Z"
            fill="#0c2340"
          />

          {/* Left Red Side Wedge */}
          <path
            d="M 0 215 L 18 230 L 18 480 L 0 495 Z"
            fill="#c9182b"
          />
          {/* Right Red Side Wedge */}
          <path
            d="M 340 215 L 322 230 L 322 480 L 340 495 Z"
            fill="#c9182b"
          />

          {/* Bottom Left Navy Corner */}
          <path
            d="M 0 495 L 18 480 C 22 535, 30 565, 65 580 L 0 580 Z"
            fill="#0c2340"
          />
          {/* Bottom Right Navy Corner */}
          <path
            d="M 340 495 L 322 480 C 318 535, 310 565, 275 580 L 340 580 Z"
            fill="#0c2340"
          />
        </svg>

        {/* CARD FOREGROUND CONTENT */}
        <div className="relative z-10 flex flex-col items-center h-full px-5 pt-4 pb-3 justify-between">
          {/* 1. Official English Gate Logo */}
          <div className="flex flex-col items-center justify-center pt-2">
            <img
              src="/logo.png"
              alt="English Gate"
              className={`object-contain ${compact ? 'h-13 w-auto' : 'h-16 sm:h-20 w-auto'}`}
            />
          </div>

          {/* 2. Overlapping Circular Avatar */}
          <div className="relative my-auto flex justify-center">
            <div
              className={`rounded-full border-[5px] border-white ring-1 ring-slate-200/60 shadow-xl overflow-hidden bg-slate-100 flex items-center justify-center ${
                compact ? 'h-24 w-24' : 'h-28 w-28 sm:h-32 sm:w-32'
              }`}
            >
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-[#0c2340] to-[#1e3a5f] flex items-center justify-center text-white font-extrabold text-3xl sm:text-4xl">
                  {initials}
                </div>
              )}
            </div>
          </div>

          {/* 3. Member Name & Role */}
          <div className="text-center my-auto">
            <h3 className={`font-bold text-[#0c2340] tracking-tight leading-tight line-clamp-1 ${
              compact ? 'text-lg' : 'text-xl sm:text-2xl'
            }`}>
              {fullName}
            </h3>
            <p className={`font-medium text-[#1e3a5f] mt-0.5 ${
              compact ? 'text-xs' : 'text-sm sm:text-base'
            }`}>
              {displayRole}
            </p>
          </div>

          {/* 4. Large Centered Scannable QR Code */}
          <div className="my-auto flex justify-center">
            <div className="p-2 bg-white rounded-xl shadow-xs flex items-center justify-center">
              <QRCodeSVG
                value={userCode}
                size={compact ? 120 : 155}
                fgColor="#000000"
                bgColor="#ffffff"
                includeMargin={false}
              />
            </div>
          </div>

          {/* 5. ID Number (Italic) */}
          <div className="text-center pb-2">
            <p className={`font-mono italic font-semibold text-[#0c2340] tracking-wider ${
              compact ? 'text-xs' : 'text-sm sm:text-base'
            }`}>
              {userCode}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons (Download PNG, Print Card) */}
      {showActions && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            className="text-xs gap-1.5 h-8 text-blue-900 border-blue-200 hover:bg-blue-50 font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs gap-1.5 h-8 text-slate-700 border-slate-300 hover:bg-slate-50 font-medium"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Card
          </Button>
        </div>
      )}
    </div>
  );
}
