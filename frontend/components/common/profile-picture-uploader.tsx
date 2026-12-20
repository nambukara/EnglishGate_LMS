'use client';

import React, { useState, useRef } from 'react';
import { Camera, Upload, X, AlertCircle, CheckCircle2, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProfilePictureUploaderProps {
  currentImage?: string;
  onImageChange: (imageDataUrl: string) => void;
  className?: string;
  disabled?: boolean;
}

export function ProfilePictureUploader({
  currentImage,
  onImageChange,
  className = '',
  disabled = false,
}: ProfilePictureUploaderProps) {
  const [preview, setPreview] = useState<string | null>(currentImage || null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync if currentImage changes externally
  React.useEffect(() => {
    setPreview(currentImage || null);
  }, [currentImage]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate strictly PNG MIME type
    const isPng = file.type === 'image/png' && file.name.toLowerCase().endsWith('.png');
    if (!isPng) {
      setError('Invalid file format: Please select a valid PNG image (.png) only.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Limit to 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5 MB. Please choose a smaller PNG image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const rawResult = reader.result as string;
      // Optimize avatar dimensions on the client via canvas
      const img = new Image();
      img.onload = () => {
        const maxSize = 400;
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const optimizedDataUrl = canvas.toDataURL('image/png');
          setPreview(optimizedDataUrl);
          onImageChange(optimizedDataUrl);
        } else {
          setPreview(rawResult);
          onImageChange(rawResult);
        }
      };
      img.onerror = () => {
        setError('Invalid or corrupted PNG image file. Please select a valid PNG.');
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      img.src = rawResult;
    };
    reader.onerror = () => {
      setError('Failed to read image file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    onImageChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <label className="text-xs font-semibold text-slate-700 block">
        Profile Picture <span className="text-slate-400 font-normal">(PNG format only)</span>
      </label>

      <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
        {/* Avatar Preview */}
        <div className="relative group shrink-0">
          <div className="h-16 w-16 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center overflow-hidden">
            {preview ? (
              <img src={preview} alt="Profile Preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400">
                <UserIcon className="h-8 w-8 text-slate-300" />
              </div>
            )}
          </div>

          {preview && !disabled && (
            <button
              type="button"
              onClick={handleRemove}
              className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-sm hover:bg-rose-700 transition-colors"
              title="Remove profile picture"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Upload Controls */}
        <div className="flex-1 space-y-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,.png"
            onChange={handleFileSelect}
            disabled={disabled}
            className="hidden"
            id="profile-png-upload"
          />

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="h-8 text-xs font-semibold gap-1.5 border-slate-300 hover:bg-white"
            >
              <Upload className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>{preview ? 'Change PNG' : 'Upload PNG'}</span>
            </Button>

            {preview && (
              <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                PNG Selected
              </span>
            )}
          </div>

          <p className="text-[10px] text-slate-500">
            Select a square or portrait PNG image. Maximum size: 5 MB.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-rose-600 animate-in fade-in">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

