import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { ProtectedRoute } from './components/ui/ProtectedRoute';
import { adminPath } from './lib/adminConfig';

import { HomePage } from './pages/public/HomePage';
import { PortfolioPage } from './pages/public/PortfolioPage';
import { VideoDetailsPage } from './pages/public/VideoDetailsPage';
import { CoursesPage } from './pages/public/CoursesPage';
import { CourseDetailsPage } from './pages/public/CourseDetailsPage';
import { ServicesPage } from './pages/public/ServicesPage';
import { TeachersPage } from './pages/public/TeachersPage';
import { ContactPage } from './pages/public/ContactPage';
import {
  AboutPage,
  AuthPortalPage,
  FaqPage,
  PrivacyPolicyPage,
  RegisterPage,
  TermsPage,
  TestimonialsPage,
  VerifyCertificatePage,
} from './pages/public/StaticAndAuthPages';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import {
  AdminTeacherCreatePage,
  AdminTeacherDetailPage,
  AdminTeachersPage,
} from './pages/admin/AdminTeachersPages';
import { AdminCoursesPage, AdminPortfolioPage } from './pages/admin/AdminCoursesAndPortfolioPages';
import {
  AdminAssignmentsPage,
  AdminCertificatesPage,
  AdminEnrollmentsPage,
  AdminInquiriesPage,
  AdminPaymentsPage,
  AdminPermissionsPage,
  AdminSettingsPage,
  AdminStudentsPage,
} from './pages/admin/AdminOperationsPages';

import {
  TeacherAssignmentsPage,
  TeacherCourseDetailPage,
  TeacherCoursesPage,
  TeacherDashboardPage,
  TeacherLessonsPage,
  TeacherLiveClassesPage,
  TeacherNotificationsPage,
  TeacherProfilePage,
  TeacherStudentsPage,
} from './pages/teacher/TeacherPages';

import {
  StudentAssignmentsPage,
  StudentCertificatesPage,
  StudentDashboardPage,
  StudentLearnPage,
  StudentLiveClassesPage,
  StudentMyCoursesPage,
  StudentNotificationsPage,
  StudentPaymentsPage,
  StudentProfilePage,
} from './pages/student/StudentPages';

export default function App() {
  const isAdminSubdomain =
    typeof window !== 'undefined' && window.location.hostname.toLowerCase().startsWith('admin.');
  const adminLoginRoute = adminPath('/login');

  return (
    <BrowserRouter>
      <SiteSettingsProvider>
        <AuthProvider>
          <Routes>
            {/* PUBLIC WEBSITE (or Executive Admin when accessed via admin.* subdomain) */}
            <Route path="/" element={isAdminSubdomain ? <AuthPortalPage portalRole="super_admin" /> : <HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/videos" element={<PortfolioPage />} />
            <Route path="/portfolio/:slug" element={<VideoDetailsPage />} />
            <Route path="/videos/:slug" element={<VideoDetailsPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:slug" element={<CourseDetailsPage />} />
            <Route path="/teachers" element={<TeachersPage />} />
            <Route path="/testimonials" element={<TestimonialsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/login" element={<AuthPortalPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-certificate" element={<VerifyCertificatePage />} />
            <Route path="/verify-certificate/:certificateId" element={<VerifyCertificatePage />} />

            {/* SUPER ADMIN PANEL (Separate hidden path: /studio-hq/*) */}
            <Route path="/admin" element={<Navigate to="/" replace />} />
            <Route path="/admin/*" element={<Navigate to="/" replace />} />

            <Route path={adminPath('/login')} element={<AuthPortalPage portalRole="super_admin" />} />
            <Route
              path={adminPath('/dashboard')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/teachers')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminTeachersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/teachers/create')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminTeacherCreatePage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/teachers/:id')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminTeacherDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/students')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/courses')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/portfolio')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminPortfolioPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/assignments')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminAssignmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/enrollments')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminEnrollmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/payments')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/certificates')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminCertificatesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/inquiries')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminInquiriesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/permissions')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminPermissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={adminPath('/settings')}
              element={
                <ProtectedRoute allowedRoles={['super_admin']} loginPath={adminLoginRoute}>
                  <AdminSettingsPage />
                </ProtectedRoute>
              }
            />

            {/* TEACHER PANEL */}
            <Route path="/teacher/login" element={<AuthPortalPage portalRole="teacher" />} />
            <Route
              path="/teacher/dashboard"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/profile"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/my-courses"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/courses/:id"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherCourseDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/lessons"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherLessonsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/students"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/assignments"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherAssignmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/live-classes"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherLiveClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/notifications"
              element={
                <ProtectedRoute allowedRoles={['teacher']} loginPath="/teacher/login">
                  <TeacherNotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* STUDENT PANEL */}
            <Route path="/student/login" element={<AuthPortalPage portalRole="student" />} />
            <Route path="/student/register" element={<RegisterPage />} />
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/my-courses"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentMyCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/learn/:courseId"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentLearnPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/assignments"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentAssignmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/live-classes"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentLiveClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/certificates"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentCertificatesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/payments"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/notifications"
              element={
                <ProtectedRoute allowedRoles={['student']} loginPath="/student/login">
                  <StudentNotificationsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </SiteSettingsProvider>
    </BrowserRouter>
  );
}
