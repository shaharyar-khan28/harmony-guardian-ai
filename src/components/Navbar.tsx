import { Link, useLocation, useNavigate } from "react-router-dom";
import { Shield, FileText, BarChart3, AlertTriangle, Menu, X, Heart, LogIn, LogOut, Home, Moon, Sun, User } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { adminDepartments } from "@/config/adminDepartments";

const studentNavItems = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/report", label: "File Report", icon: FileText },
  { to: "/dashboard", label: "My Reports", icon: BarChart3 },
  { to: "/support", label: "Support", icon: Heart },
];

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains("dark"));
  const { user, userRole, selectedDepartment, facultyLoginType, signOut, profile } = useAuth();
  const menuRef = useRef<HTMLDivElement>(null);

  const isLoggedIn = !!user;
  const isLoginPage = location.pathname === "/login";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Build faculty nav items dynamically
  const pathSegments = location.pathname.split("/");
  const urlDeptId = pathSegments[1] === "admin" && pathSegments[2] ? pathSegments[2] : null;
  const currentDept = urlDeptId || selectedDepartment;

  const facultyNavItems = currentDept
    ? [
        { to: `/admin/${currentDept}`, label: "Dashboard", icon: Home },
        { to: "/admin", label: "Switch Dept", icon: Shield }
      ]
    : [{ to: "/admin", label: "Admin Portal", icon: Shield }];

  // Force-detect role from metadata if context hasn't loaded it yet
  const effectiveRole = userRole || user?.user_metadata?.role;
  
  const navItems = effectiveRole === "faculty"
    ? facultyNavItems
    : (effectiveRole === "student" || isLoggedIn) // Fallback to student items if logged in
    ? studentNavItems
    : [];

  const activeDeptObj = adminDepartments.find(d => d.id === currentDept);
  const logoBgStyle = activeDeptObj && effectiveRole === "faculty"
    ? { backgroundColor: activeDeptObj.color }
    : undefined;

  const getUserLabel = () => {
    if (userRole === "faculty") {
      const pathSegments = location.pathname.split("/");
      const urlDeptId = pathSegments[1] === "admin" && pathSegments[2] ? pathSegments[2] : null;
      const deptId = urlDeptId || selectedDepartment;

      if (deptId === "security") return "Campus Security Officer";
      if (deptId === "antiragging") return "Anti-Ragging Officer";
      if (deptId === "superadmin") return "Admin";

      const dept = adminDepartments.find(d => d.id === deptId);
      const deptName = dept?.shortName || "Admin";

      // Special case for Hostel & Mess roles
      if (deptId === "hostel") {
        const prefix = facultyLoginType === "head" ? "Chief Hostel Warden" : "Warden";
        return `${prefix} — ${deptName}`;
      }

      const prefix = facultyLoginType === "head" ? "Head" : "Faculty";
      return !deptId || deptName === "Admin" ? "Admin" : `${prefix} — ${deptName} Department`;
    }
    const rawName = profile?.full_name || user?.user_metadata?.full_name || user?.email || "User";
    const nameBase = rawName.split("@")[0].split(" ")[0].toLowerCase();
    return nameBase.charAt(0).toUpperCase() + nameBase.slice(1);
  };

  const toggleDarkMode = () => {
    document.documentElement.classList.toggle("dark");
    setDarkMode(!darkMode);
  };

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    navigate("/login");
  };

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50 shadow-sm relative">
      <div className="container mx-auto flex items-center justify-between h-16 px-6">
        {/* Left Side - Logo */}
        <Link to={isLoggedIn ? (userRole === "faculty" ? "/admin" : "/home") : "/login"} className="flex items-center gap-3 group">
          <div 
            className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-105 ${!logoBgStyle ? 'gradient-primary shadow-primary/20' : ''}`}
            style={logoBgStyle}
          >
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-serif text-xl font-bold text-foreground tracking-tight">CampusGuard</span>
        </Link>

        {/* Right Side - Actions */}
        <div className="flex items-center gap-3 relative" ref={menuRef}>
          {/* Dark mode toggle */}
          <button
            onClick={toggleDarkMode}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* User Badge (Visible on Desktop if logged in) */}
          {isLoggedIn && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-accent/50 text-accent-foreground border border-accent">
              <User className="w-4 h-4" />
              <span className="text-sm font-semibold truncate max-w-[150px]">{getUserLabel()}</span>
            </div>
          )}

          {/* Universal Hamburger Menu */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${menuOpen ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-muted/50 text-foreground hover:bg-muted'}`}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Floating Slide-out Drawer Panel */}
          <AnimatePresence>
            {menuOpen && (
              <>
                {/* Backdrop Blur Overlay */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 h-screen w-screen bg-background/60 backdrop-blur-sm dark:bg-background/80 z-[40]"
                  style={{ position: "fixed", top: 0, left: 0 }}
                />

                {/* Sidebar Panel */}
                <motion.div
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className="fixed top-0 right-0 h-screen w-72 sm:w-80 bg-card/95 backdrop-blur-xl border-l shadow-2xl z-[45] flex flex-col pt-20 pb-6 shadow-primary/10"
                >
                  <div className="flex-1 overflow-y-auto px-4 flex flex-col space-y-2">
                    <h3 className="px-3 mb-2 text-xs font-bold text-muted-foreground uppercase tracking-widest">Main Menu</h3>
                    
                    {/* Mobile User Info directly inside menu */}
                    {isLoggedIn && (
                      <div className="sm:hidden mb-4 p-4 rounded-2xl bg-accent/40 border border-border/50 text-accent-foreground flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <User className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Logged in as</p>
                          <p className="text-sm font-bold truncate">{getUserLabel()}</p>
                        </div>
                      </div>
                    )}

                    {/* Nav Links */}
                    {!isLoginPage && navItems.map((item) => {
                      const isActive = location.pathname === item.to || (item.to !== "/" && item.to !== "/home" && location.pathname.startsWith(item.to));
                      const isEmergency = item.to === "/emergency";
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-semibold transition-all ${
                            isEmergency
                              ? "bg-urgent/10 text-urgent border border-urgent/20 hover:bg-urgent hover:text-urgent-foreground"
                              : isActive
                              ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]"
                              : "text-muted-foreground hover:bg-muted/80 hover:text-foreground hover:scale-[1.02] border border-transparent"
                          }`}
                        >
                          <item.icon className="w-5 h-5" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>

                  {/* Login / Logout Action heavily pronounced at bottom */}
                  <div className="mt-auto px-4 pt-4">
                    {isLoggedIn ? (
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center justify-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold bg-urgent/10 text-urgent border border-urgent/20 hover:bg-urgent hover:text-urgent-foreground transition-all group"
                      >
                        <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        Secure Sign Out
                      </button>
                    ) : (
                      !isLoginPage && (
                        <Link
                          to="/login"
                          onClick={() => setMenuOpen(false)}
                          className="w-full flex items-center justify-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold gradient-primary text-primary-foreground shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-1"
                        >
                          <LogIn className="w-5 h-5" />
                          Access Portal
                        </Link>
                      )
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;;
