'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ProfilePictureUploader } from '@/components/common/profile-picture-uploader';
import { useAuth } from '@/hooks/use-auth';
import {
  Camera,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Upload,
  Sparkles,
} from 'lucide-react';

interface UpdateProfilePictureModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentImage?: string;
  userName?: string;
}

export function UpdateProfilePictureModal({
  isOpen,
  onClose,
  currentImage = '',
  userName = 'Member',
}: UpdateProfilePictureModalProps) {
  const { updateProfilePicture } = useAuth();
  const [selectedImage, setSelectedImage] = useState<string>(currentImage);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setSelectedImage(currentImage || '');
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [isOpen, currentImage]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await updateProfilePicture(selectedImage);
      setSuccessMessage('Profile picture updated successfully!');
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to update profile picture. Please verify the PNG format.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#3b82f6] text-white shadow-sm">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Update Profile Picture</h3>
              <p className="text-[11px] text-slate-500">Upload your verified PNG photo for {userName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {successMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-4">
            <ProfilePictureUploader
              currentImage={selectedImage}
              onImageChange={(img) => setSelectedImage(img)}
              disabled={isSaving}
            />

            <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-3 text-[11px] text-[#2563eb] leading-relaxed">
              <p className="font-semibold mb-1 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-blue-700" /> Photo Guidelines:
              </p>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                <li>Format: <strong>PNG (.png) only</strong></li>
                <li>Maximum file size: <strong>5 MB</strong></li>
                <li>This picture will appear on your account avatar and dashboard header.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSaving}
            className="text-xs"
          >
            Cancel
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white rounded-full shadow-md shadow-blue-500/20 text-xs font-bold gap-1.5 h-9 px-4"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving Photo...</span>
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" />
                <span>Save Profile Picture</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

