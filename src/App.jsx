import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './lib/AuthContext';
import { RequireAdmin } from './components/RequireAdmin';
import { AdminShell } from './components/AdminShell';
import { Login } from './pages/Login';
import { ChangePassword } from './pages/ChangePassword';
import { SchoolDashboard } from './pages/SchoolDashboard';
import { ClassDashboard } from './pages/ClassDashboard';
import { GradeSections } from './pages/GradeSections';
import { SectionDetail } from './pages/SectionDetail';
import { StudentProfile } from './pages/StudentProfile';
import { TeacherManagement } from './pages/TeacherManagement';
import { NotificationsCenter } from './pages/NotificationsCenter';
import { ImportFlow } from './pages/ImportFlow';
import { ImportHistory } from './pages/ImportHistory';
import { AuditLog } from './pages/AuditLog';
import { Support } from './pages/Support';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/change-password"
            element={
              <RequireAdmin allowPasswordChange>
                <ChangePassword />
              </RequireAdmin>
            }
          />

          {/* Everything below requires a session AND an admin/superadmin role.
              Previously these were reachable by typing the URL. */}
          <Route
            element={
              <RequireAdmin>
                <AdminShell />
              </RequireAdmin>
            }
          >
            <Route path="/dashboard" element={<SchoolDashboard />} />
            <Route path="/classes" element={<ClassDashboard />} />
            <Route path="/classes/:gradeId" element={<GradeSections />} />
            <Route path="/classes/:gradeId/:sectionId" element={<SectionDetail />} />
            <Route path="/classes/:gradeId/:sectionId/student/:studentId" element={<StudentProfile />} />
            <Route path="/teachers" element={<TeacherManagement />} />
            <Route path="/notifications" element={<NotificationsCenter />} />
            {/* Imports start where their context is; /import is history only. */}
            <Route path="/classes/:gradeId/import" element={<ImportFlow scope="grade" />} />
            <Route path="/classes/:gradeId/:sectionId/import" element={<ImportFlow scope="section" />} />
            <Route path="/teachers/import" element={<ImportFlow scope="teachers" />} />
            <Route path="/import" element={<ImportHistory />} />
            <Route path="/audit" element={<AuditLog />} />
            <Route path="/support" element={<Support />} />
          </Route>

          {/* Unknown paths land on the dashboard; the guard sends signed-out
              visitors on to /login from there. */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
