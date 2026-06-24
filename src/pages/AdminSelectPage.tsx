import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { adminDepartments } from "@/config/adminDepartments";

const AdminSelectPage = () => {
  const navigate = useNavigate();
  const { profile, isLoading, user, setSelectedDepartment, setFacultyLoginType } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    const userEmail = user?.email?.toLowerCase() || "";
    const userFullName = profile?.full_name?.toLowerCase() || "";
    const userDept = profile?.department?.toLowerCase();

    // Shadow Role Detection: If ID or Email contains "HEAD" or "CHIEF", elevate to head role automatically
    if (userEmail.includes("head") || userFullName.includes("head") || userEmail.includes("chief") || userFullName.includes("chief")) {
      setFacultyLoginType("head");
    }

    // 1. Try to find department by profile field
    let matchedDept = adminDepartments.find(
      (d) => d.id === userDept || 
             d.name.toLowerCase() === userDept || 
             d.shortName.toLowerCase() === userDept ||
             (d.id === "extc" && userDept === "entc")
    );

    // 2. Fallback: Smart Keyword Analysis for Auto-Detection
    if (!matchedDept) {
      // Define specialized mapping for fuzzy keywords
      const keywordMap: Record<string, string[]> = {
        chem: ["chemical", "chem"],
        extc: ["electronics", "extc", "telecommunication", "entc"],
        mech: ["mechanical", "mech"],
        civil: ["civil"],
        textile: ["textile"],
        ee: ["electrical", "ee"],
        cse: ["computer", "cse", "it"],
        hostel: ["hostel", "mess", "warden", "chief"],
        firstyear: ["first year", "fy"],
        antiragging: ["ragging", "antiragging", "antiraaging"],
        security: ["security", "guard"],
      };

      // Normalize string for clean word boundary comparisons, splitting compound words like "headtextile", "csehead", or "chiefhostel"
      const cleanString = (str: string) => {
        let s = str.toLowerCase();
        s = s.replace(/(head|admin|faculty|dean|officer|dept|chief|warden)/g, " $1 ");
        return s.replace(/[^a-z0-9]/g, " ");
      };

      const cleanEmail = cleanString(userEmail);
      const cleanName = cleanString(userFullName);

      matchedDept = adminDepartments.find((d) => {
        const id = d.id.toLowerCase();
        // Skip superadmin for auto-detection
        if (id === "superadmin") return false;
        
        // Check keywords from our map first
        const keywords = keywordMap[id] || [id, d.shortName.toLowerCase()];
        const matchFound = keywords.some(k => {
          const cleanKeyword = k.toLowerCase().replace(/[^a-z0-9]/g, " ");
          const regex = new RegExp(`\\b${cleanKeyword}\\b`, "i");
          return regex.test(cleanEmail) || regex.test(cleanName);
        });

        return matchFound;
      });
    }

    if (matchedDept) {
      setSelectedDepartment(matchedDept.id);
      navigate(`/admin/${matchedDept.id}`, { replace: true });
      return;
    }

    // Fallback to superadmin only if no identity match found
    navigate("/admin/superadmin", { replace: true });
  }, [profile, user, isLoading, navigate, setSelectedDepartment, setFacultyLoginType]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
};

export default AdminSelectPage;
