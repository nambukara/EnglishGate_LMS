'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { CourseContentManager } from '@/components/courses/course-content-manager';

export default function AdminCourseContentPage() {
  const params = useParams();
  const courseId = params?.id as string;

  return <CourseContentManager role="ADMIN" courseId={courseId} />;
}

