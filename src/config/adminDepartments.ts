import {
  Monitor,
  Zap,
  Radio,
  FlaskConical,
  Scissors,
  Cog,
  Building2,
  Briefcase,
  Lightbulb,
  ShieldAlert,
  Home,
  GraduationCap,
  HeartHandshake,
  Crown,
  Shield,
  type LucideIcon,
} from "lucide-react";

export interface AdminDepartment {
  id: string;
  name: string;
  shortName: string;
  icon: LucideIcon;
  color: string;
}

export const adminDepartments: AdminDepartment[] = [
  { id: "cse", name: "Computer Science & Engineering", shortName: "CSE", icon: Monitor, color: "hsl(197, 95%, 43%)" },
  { id: "ee", name: "Electrical Engineering", shortName: "EE", icon: Zap, color: "hsl(45, 100%, 50%)" },
  { id: "extc", name: "Electronics & Telecommunication Engineering", shortName: "EXTC", icon: Radio, color: "hsl(185, 80%, 40%)" },
  { id: "chem", name: "Chemical Engineering", shortName: "Chem", icon: FlaskConical, color: "hsl(340, 70%, 50%)" },
  { id: "textile", name: "Textile Engineering", shortName: "Textile", icon: Scissors, color: "hsl(280, 65%, 55%)" },
  { id: "mech", name: "Mechanical Engineering", shortName: "Mech", icon: Cog, color: "hsl(220, 20%, 30%)" },
  { id: "civil", name: "Civil Engineering", shortName: "Civil", icon: Building2, color: "hsl(150, 65%, 35%)" },
  { id: "antiragging", name: "Anti-Ragging Committee", shortName: "Anti-Ragging", icon: ShieldAlert, color: "hsl(0, 85%, 55%)" },
  { id: "hostel", name: "Hostel & Mess", shortName: "Hostel/Mess", icon: Home, color: "hsl(24, 90%, 55%)" },
  { id: "security", name: "Campus Security", shortName: "Security", icon: Shield, color: "hsl(220, 80%, 40%)" },
  { id: "superadmin", name: "Admin", shortName: "Admin", icon: Crown, color: "hsl(263, 70%, 50%)" },
];
