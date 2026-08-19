import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../features/auth/AuthContext';
import { ThemeProvider } from '../features/theme/ThemeContext';
import { RequireAuth, RequireRole, RequireSchoolContext } from '../features/auth/RouteGuard';
import { PublicLayout } from '../layouts/PublicLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';

// Public Pages
import { LandingPage } from '../features/public/LandingPage';
import { 
  ProductPage, SchoolsPage, TeachersPage, StudentsPage, 
  ParentsPage, AiPage, SecurityPage, PrivacyPage, 
  TermsPage, HelpPage, ContactPage 
} from '../features/public/SecondaryPages';

// Auth Pages
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';

// Dashboard Pages
import { OverviewDashboard } from '../features/dashboard/OverviewDashboard';
import { PlatformSchools } from '../features/platform-admin/PlatformSchools';
import { PlatformSystem } from '../features/platform-admin/PlatformSystem';
import { SchoolStaff } from '../features/school-admin/SchoolStaff';
import { SchoolStudents } from '../features/school-admin/SchoolStudents';
import { SchoolClasses } from '../features/school-admin/SchoolClasses';
import { SchoolParents } from '../features/school-admin/SchoolParents';
import { MessagesPage } from '../features/dashboard/MessagesPage';
import { SettingsPage } from '../features/dashboard/SettingsPage';
import { TeacherClasses } from '../features/teacher/TeacherClasses';
import { TeacherStudents } from '../features/teacher/TeacherStudents';
import { TeacherAiStudio } from '../features/teacher/TeacherAiStudio';
import { StudentAiTutor } from '../features/student/StudentAiTutor';
import { StudentCatchup } from '../features/student/StudentCatchup';
import { StudentConsent } from '../features/student/StudentConsent';
import { StudentRevision } from '../features/student/StudentRevision';
import { ParentNutrition } from '../features/parent/ParentNutrition';
import { ParentAiReport } from '../features/parent/ParentAiReport';
import { TeacherAttendance } from '../features/teacher/TeacherAttendance';
import { TeacherBehavior } from '../features/teacher/TeacherBehavior';
import { TeacherDocuments } from '../features/teacher/TeacherDocuments';
import { TeacherQuestions } from '../features/teacher/TeacherQuestions';
import { TeacherAssignments } from '../features/teacher/TeacherAssignments';
import { StudentAssignments } from '../features/student/StudentAssignments';
import { StudentExams } from '../features/student/StudentExams';
import { StudentToday } from '../features/student/StudentToday';
import { StudentGrades } from '../features/student/StudentGrades';
import { ParentChildren } from '../features/parent/ParentChildren';
import { SchoolSmsSettings } from '../features/school-admin/SchoolSmsSettings';

import { ToastProvider } from '../components/ui/Toast';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter>
            <AuthProvider>
            <Routes>
            {/* Public Layout Routes */}
            <Route path="/" element={<PublicLayout />}>
              <Route index element={<LandingPage />} />
              <Route path="product" element={<ProductPage />} />
              <Route path="schools" element={<SchoolsPage />} />
              <Route path="teachers" element={<TeachersPage />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="parents" element={<ParentsPage />} />
              <Route path="ai" element={<AiPage />} />
              <Route path="security" element={<SecurityPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="help" element={<HelpPage />} />
              <Route path="contact" element={<ContactPage />} />
            </Route>

            {/* Auth Layout Routes */}
            <Route path="/" element={<AuthLayout />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>

            {/* Dashboard Layout Routes */}
            <Route path="/dashboard" element={<RequireAuth><RequireSchoolContext><DashboardLayout /></RequireSchoolContext></RequireAuth>}>
              <Route index element={<Navigate to="/dashboard/overview" replace />} />
              <Route path="overview" element={<OverviewDashboard />} />
              
              {/* Platform Admin */}
              <Route path="platform-admin/schools" element={<RequireRole allowedRoles={['platform_admin']}><PlatformSchools /></RequireRole>} />
              <Route path="platform-admin/system" element={<RequireRole allowedRoles={['platform_admin']}><PlatformSystem /></RequireRole>} />

              {/* School Admin */}
              <Route path="school-admin/staff" element={<RequireRole allowedRoles={['school_admin']}><SchoolStaff /></RequireRole>} />
              <Route path="school-admin/students" element={<RequireRole allowedRoles={['school_admin']}><SchoolStudents /></RequireRole>} />
              <Route path="school-admin/classes" element={<RequireRole allowedRoles={['school_admin']}><SchoolClasses /></RequireRole>} />
              <Route path="school-admin/parents" element={<RequireRole allowedRoles={['school_admin']}><SchoolParents /></RequireRole>} />
              <Route path="school-admin/sms" element={<RequireRole allowedRoles={['school_admin']}><SchoolSmsSettings /></RequireRole>} />

              {/* Teacher */}
              <Route path="teacher/classes" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherClasses /></RequireRole>} />
              <Route path="teacher/students" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherStudents /></RequireRole>} />
              <Route path="teacher/attendance" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherAttendance /></RequireRole>} />
              <Route path="teacher/behavior" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherBehavior /></RequireRole>} />
              <Route path="teacher/documents" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherDocuments /></RequireRole>} />
              <Route path="teacher/questions" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherQuestions /></RequireRole>} />
              <Route path="teacher/assignments" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherAssignments /></RequireRole>} />
              <Route path="teacher/ai-studio" element={<RequireRole allowedRoles={['teacher', 'homeroom_teacher']}><TeacherAiStudio /></RequireRole>} />

              {/* Student */}
              <Route path="student/today" element={<RequireRole allowedRoles={['student']}><StudentToday /></RequireRole>} />
              <Route path="student/assignments" element={<RequireRole allowedRoles={['student']}><StudentAssignments /></RequireRole>} />
              <Route path="student/exams" element={<RequireRole allowedRoles={['student']}><StudentExams /></RequireRole>} />
              <Route path="student/ai-tutor" element={<RequireRole allowedRoles={['student']}><StudentAiTutor /></RequireRole>} />
              <Route path="student/grades" element={<RequireRole allowedRoles={['student']}><StudentGrades /></RequireRole>} />
              <Route path="student/catchup" element={<RequireRole allowedRoles={['student']}><StudentCatchup /></RequireRole>} />
              <Route path="student/consent" element={<RequireRole allowedRoles={['student']}><StudentConsent /></RequireRole>} />
              <Route path="student/revision" element={<RequireRole allowedRoles={['student']}><StudentRevision /></RequireRole>} />

              {/* Parent */}
              <Route path="parent/children" element={<RequireRole allowedRoles={['parent']}><ParentChildren /></RequireRole>} />
              <Route path="parent/nutrition" element={<RequireRole allowedRoles={['parent']}><ParentNutrition /></RequireRole>} />
              <Route path="parent/ai-report" element={<RequireRole allowedRoles={['parent']}><ParentAiReport /></RequireRole>} />

              {/* Shared Dashboard Subpages */}
              <Route path="messages" element={<MessagesPage />} />
              <Route path="settings" element={<SettingsPage />} />

              {/* Redirect fallback inside dashboard */}
              <Route path="*" element={<Navigate to="/dashboard/overview" replace />} />
            </Route>

            {/* Global Redirect fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
      </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
