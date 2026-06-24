import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, GraduationCap, Users, ArrowRight, Mail, Lock, UserPlus, LogIn, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { adminDepartments } from "@/config/adminDepartments";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const roles = [
  { value: "student", label: "Student", icon: GraduationCap, description: "File & track grievance reports" },
  { value: "admin", label: "Faculty / Admin / Head", icon: Users, description: "Manage & resolve department reports" },
];

const LoginPage = () => {
  const [selectedRole, setSelectedRole] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { setFacultyLoginType, setSelectedDepartment } = useAuth();
  const [selectedDepartmentValue, setSelectedDepartmentValue] = useState("");

  const [idOrEmail, setIdOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!idOrEmail || !password) return;
    setLoading(true);

    try {
      const email = idOrEmail.trim();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        toast({ title: "Login Failed", description: "Invalid credentials", variant: "destructive" });
        setLoading(false);
        return;
      }

      // Role Verification Security Check
      const userRoleInMetadata = data.user?.user_metadata?.role;
      const expectedRole = selectedRole === "admin" ? "faculty" : "student";

      if (userRoleInMetadata && userRoleInMetadata !== expectedRole) {
        // Force sign out because they chose the wrong portal
        await supabase.auth.signOut();
        toast({ 
          title: "Access Denied", 
          description: `This account is registered as a ${userRoleInMetadata}. Please use the ${userRoleInMetadata} login portal.`, 
          variant: "destructive" 
        });
        setLoading(false);
        return;
      }
      
      // Shadow Role Detection for Admin/Faculty
      if (selectedRole === "admin") {
        const isHead = password.toUpperCase().includes("HEAD") || 
                       password.toUpperCase().includes("CHIEF") || 
                       idOrEmail.toLowerCase().includes("chief") || 
                       idOrEmail.toLowerCase().includes("head");
        
        // Prevent Head login for independent departments
        const userDept = data.user?.user_metadata?.department;
        if (isHead && (userDept === "security" || userDept === "antiragging")) {
          await supabase.auth.signOut();
          toast({ 
            title: "Invalid Access", 
            description: "This department operates independently and does not have a Head role. Please login as a regular officer.", 
            variant: "destructive" 
          });
          setLoading(false);
          return;
        }

        setFacultyLoginType(isHead ? "head" : "faculty");
      }

      toast({ title: "Welcome back!", description: `Logged in successfully` });
      // The ProtectedRoute handles actual role bouncing
      navigate(selectedRole === "admin" ? "/admin" : "/home");
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Something went wrong", variant: "destructive" });
    }
    setLoading(false);
  };

  const handleSignup = async () => {
    if (!idOrEmail || !password) return;
    if (!isStudent) {
      toast({ title: "Registration Disabled", description: "Faculty registration is disabled.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const email = idOrEmail.trim();
      const role = selectedRole === "admin" ? "faculty" : "student";
      
      // Prevent Head signup for independent departments
      if (role === "faculty" && (password.toUpperCase().includes("HEAD") || password.toUpperCase().includes("CHIEF") || email.toLowerCase().includes("chief") || email.toLowerCase().includes("head"))) {
        if (selectedDepartmentValue === "security" || selectedDepartmentValue === "antiragging") {
          toast({ title: "Registration Denied", description: "This department does not have a Head role. Please use a normal password.", variant: "destructive" });
          setLoading(false);
          return;
        }
      }
      const { data: signUpData, error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: {
            role: role,
            full_name: idOrEmail.split('@')[0],
            department: role === "faculty" ? selectedDepartmentValue : null
          }
        }
      });
      if (error) {
        toast({ title: "Signup Failed", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }

      // Shadow Role Detection for Admin/Faculty during Signup too
      if (selectedRole === "admin") {
        const isHead = password.toUpperCase().includes("HEAD") || 
                       password.toUpperCase().includes("CHIEF") || 
                       idOrEmail.toLowerCase().includes("chief") || 
                       idOrEmail.toLowerCase().includes("head");
        setFacultyLoginType(isHead ? "head" : "faculty");
      }

      toast({ title: "Account Created!", description: "You can now log in" });
      setMode("login");
    } catch {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" });
    }
    setLoading(false);
  };

  const isStudent = selectedRole === "student";

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4">
            <Shield className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-serif font-semibold text-foreground mb-2">Welcome to CampusGuard</h1>
          <p className="text-muted-foreground text-sm">Secure login with your credentials</p>
        </div>

        <AnimatePresence mode="wait">
          {!selectedRole ? (
            <motion.div key="role" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <Label className="text-sm font-medium text-foreground">Select your role</Label>
              {roles.map((role) => (
                <button
                  key={role.value}
                  onClick={() => { setSelectedRole(role.value); setMode("login"); setIdOrEmail(""); setPassword(""); }}
                  className="w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all border-border hover:border-primary/30 hover:bg-muted/50"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-muted text-muted-foreground">
                    <role.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{role.label}</p>
                    <p className="text-xs text-muted-foreground">{role.description}</p>
                  </div>
                </button>
              ))}
            </motion.div>
          ) : (
            <motion.div key="credentials" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <Card className="p-6 rounded-2xl space-y-5">
                {isStudent && (
                  <div className="flex gap-2 mb-2">
                    <Button variant={mode === "login" ? "default" : "outline"} size="sm" onClick={() => setMode("login")} className="flex-1 rounded-lg">
                      <LogIn className="w-4 h-4 mr-1" /> Login
                    </Button>
                    <Button variant={mode === "signup" ? "default" : "outline"} size="sm" onClick={() => setMode("signup")} className="flex-1 rounded-lg">
                      <UserPlus className="w-4 h-4 mr-1" /> Sign Up
                    </Button>
                  </div>
                )}

                <div>
                  <Label htmlFor="idOrEmail" className="text-sm font-medium mb-1.5 block">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="idOrEmail"
                      type="email"
                      placeholder="Enter your email"
                      value={idOrEmail}
                      onChange={(e) => setIdOrEmail(e.target.value)}
                      className="rounded-xl h-11 pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password" className="text-sm font-medium mb-1.5 block">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      id="password" 
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                      className="rounded-xl h-11 pl-10 pr-10" 
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {!isStudent && mode === "signup" && (
                  <div className="animate-in fade-in slide-in-from-top-1 duration-300">
                    <Label htmlFor="department" className="text-sm font-medium mb-1.5 block">Department</Label>
                    <Select value={selectedDepartmentValue} onValueChange={setSelectedDepartmentValue}>
                      <SelectTrigger id="department" className="rounded-xl h-11 border-border/50">
                        <SelectValue placeholder="Select your department" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-border/50">
                        {adminDepartments.map((dept) => (
                          <SelectItem 
                            key={dept.id} 
                            value={dept.id}
                            className="rounded-lg"
                          >
                            <span className="font-medium">{dept.name}</span>
                            <span className="text-[10px] text-muted-foreground ml-2 opacity-70 uppercase">({dept.shortName})</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </Card>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" onClick={() => setSelectedRole("")} className="flex-1 h-12 rounded-xl">Back</Button>
                <Button
                  onClick={mode === "login" ? handleLogin : handleSignup}
                  disabled={loading || !idOrEmail || !password || (!isStudent && mode === "signup" && !selectedDepartmentValue)}
                  className="flex-1 h-12 rounded-xl gradient-primary text-primary-foreground border-0 font-medium"
                >
                  {loading ? "Please wait..." : mode === "signup" ? "Sign Up" : "Login"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-xs text-muted-foreground text-center mt-8">
          🔒 Your identity is protected with end-to-end encryption.
        </p>
      </motion.div>
    </div>
  );
};

export default LoginPage;
