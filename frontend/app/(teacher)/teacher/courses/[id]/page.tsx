import { redirect } from 'next/navigation';

export default function TeacherCourseRootPage({ params }: { params: { id: string } }) {
  redirect(`/teacher/courses/${params.id}/content`);
}

