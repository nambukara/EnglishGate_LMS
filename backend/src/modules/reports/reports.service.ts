import { StudentModel } from '../students/students.model';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { PaymentModel } from '../payments/payments.model';
import { SubscriptionModel } from '../subscriptions/subscriptions.model';
import { AttendanceModel } from '../attendance/attendance.model';
import { UserModel } from '../users/users.model';
import { ApiError } from '../../utils/apiError';

export class ReportsService {
  /**
   * High-level institutional metrics overview
   */
  public async getOverviewReport() {
    const [
      totalStudents,
      onlineRegistrations,
      physicalRegistrations,
      totalCourses,
      activeCourses,
      totalEnrollments,
      activeSubscriptions,
      paymentAggregate,
      attendanceAggregate,
    ] = await Promise.all([
      StudentModel.countDocuments(),
      StudentModel.countDocuments({ registrationType: 'ONLINE' }),
      StudentModel.countDocuments({ registrationType: 'PHYSICAL' }),
      CourseModel.countDocuments(),
      CourseModel.countDocuments({ isActive: true }),
      EnrollmentModel.countDocuments({ status: 'active' }),
      SubscriptionModel.countDocuments({ status: 'active', endDate: { $gte: new Date() } }),
      PaymentModel.aggregate([
        { $match: { status: 'verified' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amountLKR' }, count: { $sum: 1 } } },
      ]),
      AttendanceModel.aggregate([
        {
          $group: {
            _id: null,
            totalRecords: { $sum: 1 },
            presentRecords: {
              $sum: { $cond: [{ $in: ['$status', ['PRESENT', 'LATE']] }, 1, 0] },
            },
            absentRecords: {
              $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const totalRevenueLKR = paymentAggregate[0]?.totalRevenue || 0;
    const verifiedPaymentCount = paymentAggregate[0]?.count || 0;

    const totalAttendance = attendanceAggregate[0]?.totalRecords || 0;
    const presentAttendance = attendanceAggregate[0]?.presentRecords || 0;
    const absentAttendance = attendanceAggregate[0]?.absentRecords || 0;
    const attendanceRate =
      totalAttendance > 0 ? Math.round((presentAttendance / totalAttendance) * 100) : 0;

    return {
      students: {
        total: totalStudents,
        onlineRegistrations,
        physicalRegistrations,
      },
      courses: {
        total: totalCourses,
        active: activeCourses,
      },
      enrollments: {
        totalActive: totalEnrollments,
      },
      subscriptions: {
        activeCount: activeSubscriptions,
      },
      finances: {
        totalRevenueLKR,
        verifiedPaymentCount,
      },
      attendance: {
        totalSessionsMarked: totalAttendance,
        presentRecords: presentAttendance,
        absentRecords: absentAttendance,
        overallRatePercent: attendanceRate,
      },
      generatedAt: new Date(),
    };
  }

  /**
   * Detailed student registration report (online vs physical)
   */
  public async getRegistrationReport() {
    const [byRegistrationType, byLearningMode, recentRegistrations] = await Promise.all([
      StudentModel.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$registrationType', 'ONLINE'] },
            count: { $sum: 1 },
          },
        },
      ]),
      StudentModel.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$learningMode', 'hybrid'] },
            count: { $sum: 1 },
          },
        },
      ]),
      StudentModel.find()
        .sort({ createdAt: -1 })
        .limit(20)
        .populate('userId', 'firstName lastName email phoneNumber userCode status')
        .lean(),
    ]);

    return {
      summary: {
        byRegistrationType: byRegistrationType.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {} as Record<string, number>),
        byLearningMode: byLearningMode.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {} as Record<string, number>),
      },
      recent: recentRegistrations.map((s: any) => ({
        studentId: s._id,
        userCode: s.userId?.userCode || s.studentIdNumber,
        fullName: `${s.userId?.firstName || ''} ${s.userId?.lastName || ''}`.trim(),
        email: s.userId?.email,
        phone: s.userId?.phoneNumber || s.guardianPhone || s.parentPhone,
        registrationType: s.registrationType || 'ONLINE',
        learningMode: s.learningMode || 'hybrid',
        registeredAt: s.createdAt,
      })),
    };
  }

  /**
   * Detailed course enrollment metrics
   */
  public async getEnrollmentReport() {
    const [byCourse, byMode] = await Promise.all([
      EnrollmentModel.aggregate([
        { $match: { status: 'active' } },
        {
          $group: {
            _id: '$courseId',
            enrolledCount: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'courses',
            localField: '_id',
            foreignField: '_id',
            as: 'course',
          },
        },
        { $unwind: '$course' },
        {
          $project: {
            courseId: '$_id',
            title: '$course.title',
            code: '$course.code',
            deliveryMode: '$course.deliveryMode',
            feeLKR: '$course.feeLKR',
            enrolledCount: 1,
          },
        },
        { $sort: { enrolledCount: -1 } },
      ]),
      EnrollmentModel.aggregate([
        { $match: { status: 'active' } },
        {
          $group: {
            _id: '$learningMode',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    return {
      courseBreakdown: byCourse,
      learningModeBreakdown: byMode.reduce((acc, curr) => {
        acc[curr._id || 'unknown'] = curr.count;
        return acc;
      }, {} as Record<string, number>),
    };
  }

  /**
   * Monthly tuition revenue, methods, and transaction breakdown
   */
  public async getPaymentReport() {
    const [byMethod, byStatus, byMonth, recentPayments] = await Promise.all([
      PaymentModel.aggregate([
        {
          $group: {
            _id: '$paymentMethod',
            totalRevenue: {
              $sum: { $cond: [{ $eq: ['$status', 'verified'] }, '$amountLKR', 0] },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      PaymentModel.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            amount: { $sum: '$amountLKR' },
          },
        },
      ]),
      PaymentModel.aggregate([
        { $match: { status: 'verified' } },
        {
          $group: {
            _id: '$billingMonth',
            totalLKR: { $sum: '$amountLKR' },
            count: { $sum: 1 },
            latestDate: { $max: '$createdAt' },
          },
        },
        { $sort: { latestDate: -1 } },
        { $limit: 12 },
        { $project: { _id: 1, totalLKR: 1, count: 1 } },
      ]),
      PaymentModel.find()
        .sort({ createdAt: -1 })
        .limit(20)
        .populate('courseId', 'title code')
        .populate('userId', 'firstName lastName userCode')
        .lean(),
    ]);

    return {
      byPaymentMethod: byMethod,
      byStatus: byStatus,
      monthlyRevenue: byMonth,
      recentTransactions: recentPayments.map((p: any) => ({
        paymentId: p._id,
        receiptNumber: p.receiptNumber,
        amountLKR: p.amountLKR,
        status: p.status,
        method: p.paymentMethod,
        billingMonth: p.billingMonth,
        courseTitle: p.courseId?.title || 'Unknown Course',
        studentName: `${p.userId?.firstName || ''} ${p.userId?.lastName || ''}`.trim() || 'Student',
        studentCode: p.userId?.userCode || 'N/A',
        createdAt: p.createdAt,
      })),
    };
  }

  /**
   * Attendance metrics (physical vs online participation and rates)
   */
  public async getAttendanceReport(courseId?: string) {
    const matchCriteria: any = {};
    if (courseId) {
      if (!CourseModel.base.Types.ObjectId.isValid(courseId)) {
        throw ApiError.badRequest('Invalid courseId format');
      }
      matchCriteria.courseId = new CourseModel.base.Types.ObjectId(courseId);
    }

    const [statusSummary, sessionSummary, perCourseAttendance] = await Promise.all([
      AttendanceModel.aggregate([
        { $match: matchCriteria },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      AttendanceModel.aggregate([
        { $match: matchCriteria },
        {
          $group: {
            _id: '$sessionType',
            count: { $sum: 1 },
            presentCount: {
              $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] },
            },
          },
        },
      ]),
      AttendanceModel.aggregate([
        { $match: matchCriteria },
        {
          $group: {
            _id: '$courseId',
            totalMarked: { $sum: 1 },
            presentMarked: {
              $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] },
            },
            absentMarked: {
              $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: 'courses',
            localField: '_id',
            foreignField: '_id',
            as: 'course',
          },
        },
        { $unwind: '$course' },
        {
          $project: {
            courseId: '$_id',
            title: '$course.title',
            code: '$course.code',
            deliveryMode: '$course.deliveryMode',
            totalMarked: 1,
            presentMarked: 1,
            absentMarked: 1,
            ratePercent: {
              $cond: [
                { $gt: ['$totalMarked', 0] },
                {
                  $multiply: [{ $divide: ['$presentMarked', '$totalMarked'] }, 100],
                },
                0,
              ],
            },
          },
        },
        { $sort: { totalMarked: -1 } },
      ]),
    ]);

    const totalRecords = statusSummary.reduce((sum, curr) => sum + curr.count, 0);
    const presentRecords =
      (statusSummary.find((s) => s._id === 'PRESENT')?.count || 0) +
      (statusSummary.find((s) => s._id === 'LATE')?.count || 0);
    const overallRate =
      totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0;

    return {
      overall: {
        totalRecords,
        presentRecords,
        ratePercent: overallRate,
        byStatus: statusSummary.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {} as Record<string, number>),
      },
      bySessionType: sessionSummary.map((s) => ({
        sessionType: s._id,
        total: s.count,
        present: s.presentCount,
        ratePercent: s.count > 0 ? Math.round((s.presentCount / s.count) * 100) : 0,
      })),
      byCourse: perCourseAttendance,
    };
  }

  /**
   * Faculty and course assignments operational report
   */
  public async getTeacherOperationsReport() {
    const [teachers, assignments, directCourses] = await Promise.all([
      UserModel.find({ role: 'TEACHER', status: 'ACTIVE' })
        .select('firstName lastName email phoneNumber userCode')
        .lean(),
      CourseAssignmentModel.find({ status: 'ACTIVE' })
        .populate('courseId', 'title code deliveryMode feeLKR')
        .lean(),
      CourseModel.find({ teacherId: { $exists: true, $ne: null } })
        .select('title code deliveryMode feeLKR teacherId')
        .lean(),
    ]);

    const teacherMap: Record<string, any> = {};
    const teacherCourseSeen: Record<string, Set<string>> = {};
    for (const t of teachers) {
      const tid = t._id.toString();
      teacherMap[tid] = {
        teacherId: t._id,
        userCode: t.userCode,
        name: `${t.firstName} ${t.lastName}`.trim(),
        email: t.email,
        phone: t.phoneNumber,
        assignedCourses: [],
      };
      teacherCourseSeen[tid] = new Set();
    }

    for (const a of assignments) {
      const tid = a.teacherId?.toString();
      const courseObj = a.courseId as any;
      const cid = courseObj?._id?.toString();
      if (tid && teacherMap[tid] && cid && !teacherCourseSeen[tid].has(cid)) {
        teacherCourseSeen[tid].add(cid);
        teacherMap[tid].assignedCourses.push(courseObj);
      }
    }

    for (const c of directCourses) {
      const tid = (c as any).teacherId?.toString();
      const cid = c._id?.toString();
      if (tid && teacherMap[tid] && cid && !teacherCourseSeen[tid].has(cid)) {
        teacherCourseSeen[tid].add(cid);
        teacherMap[tid].assignedCourses.push({
          _id: c._id,
          title: c.title,
          code: c.code,
          deliveryMode: c.deliveryMode,
          feeLKR: c.feeLKR,
        });
      }
    }

    return {
      totalTeachers: teachers.length,
      roster: Object.values(teacherMap),
    };
  }
}

export const reportsService = new ReportsService();
