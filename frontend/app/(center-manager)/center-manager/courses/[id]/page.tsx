'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { UnifiedCourseManager } from '@/components/courses/unified-course-manager';

export default function CenterManagerCourseDetailPage() {
  const params = useParams();
  const courseId = params?.id as string;

  if (!courseId) return null;

  return <UnifiedCourseManager courseId={courseId} role="CENTER_MANAGER" />;
}

