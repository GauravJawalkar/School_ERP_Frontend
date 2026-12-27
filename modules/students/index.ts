// Public Barrel Export for Students Module

// Pages
export { default as StudentsDashboard } from "./pages/StudentsDashboard";
export { default as AddStudentPage } from "./pages/AddStudentPage";
export { default as StudentProfilePage } from "./pages/StudentProfilePage";
export { default as PromoteStudentsPage } from "./pages/PromoteStudentsPage";
export { default as BulkImportStudentsPage } from "./pages/BulkImportStudentsPage";

// Components
export { default as StudentsTable } from "./components/StudentsTable";
export { default as CreateStudentForm } from "./components/CreateStudentForm";
export { default as EditStudentDrawer } from "./components/EditStudentDrawer";
export { default as TransferStudentDrawer } from "./components/TransferStudentDrawer";
export { default as PromoteStudentDrawer } from "./components/PromoteStudentDrawer";
export { default as StudentProfileView } from "./components/StudentProfileView";
export { default as BulkPromotePanel } from "./components/BulkPromotePanel";
export { default as BulkImportPanel } from "./components/BulkImportPanel";

// Hooks & API
export { useStudentsList, useStudentProfile, useStudentMutations } from "./hooks/useStudents";
export { useStudentSchoolContext } from "./hooks/useStudentSchoolContext";
export { studentsService } from "./api/students.service";

// Types, Constants & Utils
export * from "./types/students.types";
export * from "./constants/students.constants";
export * from "./lib/students.utils";
