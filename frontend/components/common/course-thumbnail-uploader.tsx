'use client';

import React, { useState, useRef } from 'react';
import { Image as ImageIcon, Upload, X, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CourseThumbnailUploaderProps {
  currentImage?: string;
  onImageChange: (imageDataUrl: string) => void;
  className?: string;
  disabled?: boolean;
}

export function CourseThumbnailUploader({
  currentImage,
  onImageChange,
  className = '',
  disabled = false,
}: CourseThumbnailUploaderProps) {
  const [preview, setPreview] = useState<string | null>(currentImage || null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setPreview(currentImage || null);
  }, [currentImage]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Strictly validate PNG MIME type and extension
    const isPng = file.type === 'image/png' && file.name.toLowerCase().endsWith('.png');
    if (!isPng) {
      setError('Invalid format: Only PNG image files (.png) are supported for course thumbnails.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Maximum 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5 MB limit. Please select a smaller PNG cover image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const rawResult = reader.result as string;
      // Optimize image dimensions on the client via canvas to prevent MongoNetworkTimeoutError
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1000;
        const maxHeight = 600;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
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
        setError('Invalid or corrupted PNG image file. Please select a valid PNG cover image.');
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
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700 block">
          Course Thumbnail / Cover Image{' '}
          <span className="text-slate-400 font-normal">(Optional • PNG format only)</span>
        </label>
        {preview && !disabled && (
          <button
            type="button"
            onClick={handleRemove}
            className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
          >
            <X className="h-3 w-3" /> Remove Cover Image
          </button>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 transition-all hover:border-blue-400 hover:bg-slate-50">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,.png"
          onChange={handleFileSelect}
          disabled={disabled}
          className="hidden"
          id="course-cover-input"
        />

        {preview ? (
          <div className="relative group rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
            <div className="aspect-[16/9] w-full max-h-56 flex items-center justify-center overflow-hidden">
              <img
                src={preview}
                alt="Course cover preview"
                className="h-full w-full object-cover"
              />
            </div>
            {!disabled && (
              <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs bg-white text-slate-900 border-white"
                >
                  Change PNG Image
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={handleRemove}
                  className="text-xs"
                >
                  Remove
                </Button>
              </div>
            )}
          </div>
        ) : (
          <label
            htmlFor="course-cover-input"
            className="flex flex-col items-center justify-center py-6 text-center cursor-pointer space-y-2"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb] shadow-xs border border-blue-100">
              <ImageIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                Click to upload course cover image <span className="text-[#2563eb] font-semibold">(PNG)</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Recommended 16:9 ratio (e.g. 1280x720) • Max 5 MB
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563eb] bg-white border border-slate-200 px-3 py-1 rounded-md shadow-2xs hover:bg-slate-100">
              <Upload className="h-3 w-3" /> Choose PNG File
            </span>
          </label>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-rose-600 font-medium">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

