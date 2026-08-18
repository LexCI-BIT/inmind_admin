import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState } from 'react';
import { Login } from './pages/Login';
import { SchoolDashboard } from './pages/SchoolDashboard';
import { ClassDashboard } from './pages/ClassDashboard';
import { GradeSections } from './pages/GradeSections';
import { SectionDetail } from './pages/SectionDetail';
import { StudentProfile } from './pages/StudentProfile';
import { TeacherManagement } from './pages/TeacherManagement';
import { NotificationsCenter } from './pages/NotificationsCenter';
import { Sidebar } from './components/Sidebar';

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <BrowserRouter>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<SchoolDashboard onMenuClick={() => setSidebarOpen(true)} />} />
        <Route path="/classes" element={<ClassDashboard onMenuClick={() => setSidebarOpen(true)} />} />
        <Route path="/classes/:gradeId" element={<GradeSections onMenuClick={() => setSidebarOpen(true)} />} />
        <Route path="/classes/:gradeId/:sectionId" element={<SectionDetail onMenuClick={() => setSidebarOpen(true)} />} />
        <Route path="/classes/:gradeId/:sectionId/student/:studentId" element={<StudentProfile onMenuClick={() => setSidebarOpen(true)} />} />
        <Route path="/teachers" element={<TeacherManagement onMenuClick={() => setSidebarOpen(true)} />} />
        <Route path="/notifications" element={<NotificationsCenter onMenuClick={() => setSidebarOpen(true)} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
