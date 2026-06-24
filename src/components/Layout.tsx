import { ReactNode } from "react";
import Navbar from "./Navbar";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "react-router-dom";

const Layout = ({ children }: { children: ReactNode }) => {
  const { selectedDepartment, profile } = useAuth();
  const location = useLocation();
  
  // Robust department detection: check URL first, then auth state, then user profile
  let activeDept = selectedDepartment || profile?.department;
  const pathParts = location.pathname.split('/');
  if (pathParts[1] === 'admin' && pathParts[2] && pathParts[2] !== 'audit-logs') {
    activeDept = pathParts[2];
  }
  
  // Apply a specific theme class based on department
  const themeClass = activeDept && activeDept !== "superadmin" 
    ? `theme-${activeDept.toLowerCase()}` 
    : activeDept === "superadmin" 
    ? "theme-superadmin" 
    : "";

  return (
    <div className={`min-h-screen bg-background transition-colors duration-500 ${themeClass}`}>
      <Navbar />
      <main>{children}</main>
    </div>
  );
};

export default Layout;
