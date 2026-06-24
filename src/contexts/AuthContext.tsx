import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "student" | "faculty" | "admin" | null;
type FacultyLoginType = "faculty" | "head" | null;

interface AuthContextType {
  session: Session | null;
  user: User | null;
  userRole: AppRole;
  facultyLoginType: FacultyLoginType;
  setFacultyLoginType: (type: FacultyLoginType) => void;
  selectedDepartment: string | null;
  setSelectedDepartment: (dept: string | null) => void;
  profile: { student_id?: string; college_id?: string; department?: string; full_name?: string } | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  userRole: null,
  facultyLoginType: null,
  setFacultyLoginType: () => {},
  selectedDepartment: null,
  setSelectedDepartment: () => {},
  profile: null,
  isLoading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<AppRole>(null);
  const [facultyLoginType, setFacultyLoginTypeState] = useState<FacultyLoginType>(() => {
    if (typeof window !== "undefined") {
      return (sessionStorage.getItem("facultyLoginType") as FacultyLoginType) || null;
    }
    return null;
  });
  const [selectedDepartment, setSelectedDepartmentState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("selectedDepartment") || null;
    }
    return null;
  });

  const setSelectedDepartment = (dept: string | null) => {
    setSelectedDepartmentState(dept);
    if (typeof window !== "undefined") {
      if (dept) sessionStorage.setItem("selectedDepartment", dept);
      else sessionStorage.removeItem("selectedDepartment");
    }
  };
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setFacultyLoginType = (type: FacultyLoginType) => {
    setFacultyLoginTypeState(type);
    if (typeof window !== "undefined") {
      if (type) sessionStorage.setItem("facultyLoginType", type);
      else sessionStorage.removeItem("facultyLoginType");
    }
  };

  const fetchUserData = async (userId: string) => {
    try {
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();
      
      // Fallback to metadata if DB record is not yet created
      const metadataRole = user?.user_metadata?.role;
      setUserRole((roleData?.role as AppRole) ?? (metadataRole as AppRole) ?? null);

      let profileData = null;
      const { data } = await supabase
        .from("profiles")
        .select("student_id, college_id, department, full_name")
        .eq("user_id", userId)
        .maybeSingle();
      
      profileData = data;

      // Auto-heal missing profile (e.g. if database was cleared)
      if (!profileData && user) {
        const metadata = user.user_metadata;
        const nameFallback = metadata?.full_name || metadata?.name || user.email?.split("@")[0] || "Student";
        
        const { data: newProfile, error } = await supabase.from("profiles").insert({
          user_id: userId,
          full_name: nameFallback,
          role: metadata?.role || "student",
          email: user.email,
          department: metadata?.department || null,
        }).select("student_id, college_id, department, full_name").maybeSingle();

        if (!error && newProfile) {
          profileData = newProfile;
        }
      } else if (profileData && user && !profileData.department && user.user_metadata?.department) {
        // Auto-heal missing department field in database profile
        const { data: updatedProfile } = await supabase
          .from("profiles")
          .update({ department: user.user_metadata.department })
          .eq("user_id", userId)
          .select("student_id, college_id, department, full_name")
          .maybeSingle();

        if (updatedProfile) {
          profileData = updatedProfile;
        }
      }

      setProfile(profileData ?? null);
    } catch {
      setUserRole(null);
      setProfile(null);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_, session) => {
        if (!isMounted) return;
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          setIsLoading(true);
          fetchUserData(session.user.id).finally(() => {
            if (isMounted) setIsLoading(false);
          });
        } else {
          setUserRole(null);
          setProfile(null);
          setFacultyLoginType(null);
        }
      }
    );

    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!isMounted) return;

        if (session) {
          // Verify user still exists in the database
          const { data: { user }, error } = await supabase.auth.getUser();
          
          if (error || !user) {
            // User was deleted but session is still in local storage
            await supabase.auth.signOut();
            setSession(null);
            setUser(null);
            return;
          }

          setSession(session);
          setUser(user);
          await fetchUserData(user.id);
        } else {
          setSession(null);
          setUser(null);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    initializeAuth();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setUserRole(null);
    setProfile(null);
    setFacultyLoginType(null);
    setSelectedDepartment(null);
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchUserData(user.id);
    }
  };

  return (
    <AuthContext.Provider value={{ session, user, userRole, facultyLoginType, setFacultyLoginType, selectedDepartment, setSelectedDepartment, profile, isLoading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
