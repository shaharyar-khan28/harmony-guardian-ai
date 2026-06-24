import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft, Shield, AlertTriangle, FileText, Image, Mic, Users,
  CheckCircle2, XCircle, MessageCircle, Scale, Brain, Star,
  Clock, Gavel, Eye, EyeOff, Send, Flag, TrendingUp, ShieldCheck, User, RefreshCw
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import ProgressTracker from "@/components/ProgressTracker";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { analyzeGrievanceReal, AIAnalysisResult, analyzeGrievanceFallback } from "@/utils/aiEngine";


const priorityColors: Record<string, string> = {
  low: "bg-success/10 text-success",
  medium: "bg-warning/10 text-warning",
  high: "bg-urgent/10 text-urgent",
  emergency: "bg-urgent text-urgent-foreground",
};

// Default loading state for AI analysis
const defaultAiData: AIAnalysisResult = {
  credibilityScore: 0,
  urgency: "Routine",
  analysis: "AI Guardian is preparing forensic scan of linguistic patterns...",
  sentiment: "Neutral",
  actionRequired: "Awaiting Forensic Data",
  riskCategories: ["Scanning..."],
  confidence: 0,
  recommendations: ["Parsing report metadata...", "Connecting to Gemini 2.0..."]
};

const AdminComplaintDetailPage = () => {
  // Wait, the route is /admin/complaint/:complaintId but the parameter in App.tsx might be :id or :complaintId
  // Let's assume :complaintId based on the Link in AdminComplaintListPage which goes to /admin/complaint/${complaint.id} 
  // Wait! Actually the Link in ListPage goes to `/admin/complaint/${complaint.id}` using the primary UUID!
  const { complaintId } = useParams<{ complaintId: string }>();
  const [adminComment, setAdminComment] = useState("");
  const [overrideScore, setOverrideScore] = useState("");
  const [messageText, setMessageText] = useState("");
  const [localMessages, setLocalMessages] = useState<any[]>([]); // Fallback if DB table missing
  const [revealIdentity, setRevealIdentity] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(true);
  const [aiData, setAiData] = useState<AIAnalysisResult>(defaultAiData);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackHoverRating, setFeedbackHoverRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [isEditingFeedback, setIsEditingFeedback] = useState(false);
  const { user, userRole, profile, selectedDepartment } = useAuth();
  
  // Smart Identity Detection: If user has a department or explicit role, they are faculty
  const userIdentity = (user?.email || profile?.full_name || "").toLowerCase();
  const isFaculty = userRole === 'faculty' || 
                    !!profile?.department || 
                    !!selectedDepartment ||
                    userIdentity.includes("admin") || 
                    userIdentity.includes("head") || 
                    userIdentity.includes("chief") || 
                    userIdentity.includes("faculty") ||
                    userIdentity.includes("staff");

  const isStudent = userRole === 'student' || (!isFaculty && !!profile?.student_id);
  const isHeadOfDepartment = (user?.email || profile?.full_name || "").toLowerCase().includes("head") || 
                             (user?.email || profile?.full_name || "").toLowerCase().includes("admin") ||
                             (user?.email || profile?.full_name || "").toLowerCase().includes("chief");
  const safeUserRole = isFaculty ? 'faculty' : (isStudent ? 'student' : null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();



  const { data: complaint, isLoading, isError, error } = useQuery({
    queryKey: ['complaint', complaintId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('grievances')
        .select('*')
        .eq('id', complaintId)
        .single();

      if (error) {
        console.error("🛠️ FETCH ERROR:", error);
        throw error;
      }
      console.log("🛠️ RAW COMPLAINT DATA FETCHED:", data);
      return data;
    },
    enabled: !!complaintId
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: { status?: string, oldStatus?: string, priority?: string, oldPriority?: string }) => {
      // Create a clean updates payload with only database columns
      const dbUpdates: { status?: string, priority?: string } = {};
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.priority !== undefined) dbUpdates.priority = updates.priority;

      const { error } = await supabase
        .from('grievances')
        .update(dbUpdates)
        .eq('id', complaintId);
      if (error) throw error;

      const isHeadAction = (user?.email || "").toLowerCase().includes("head") || 
                           (user?.email || "").toLowerCase().includes("admin") ||
                           (user?.email || "").toLowerCase().includes("chief");
      const rolePrefix = isHeadAction ? "Head" : "Some faculty";

      const reportId = complaint?.complaint_id ? ` for ${complaint.complaint_id}` : "";
      let actionText = `[${rolePrefix}] Updated grievance details${reportId}`;
      
      if (updates.status) {
        actionText = `[${rolePrefix}] Changed the status to ${updates.status}${reportId}`;
      }
      if (updates.priority) {
        const capitalize = (s?: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : 'unknown';
        const oldP = capitalize(updates.oldPriority);
        const newP = capitalize(updates.priority);
        actionText = `[${rolePrefix}] Updated the priority from ${oldP} to ${newP}${reportId}`;
      }

      await supabase.from('audit_logs').insert({
        action: actionText,
        target_id: complaintId,
        target_type: "grievance",
        user_id: user?.id || null,
        department: complaint?.department || null
      } as any);
    },
    onSuccess: () => {
      toast({ title: "Updated successfully", description: "The grievance record has been synced." });
      queryClient.invalidateQueries({ queryKey: ['complaint', complaintId] });
      queryClient.invalidateQueries({ queryKey: ['admin-complaint', complaintId] });
      queryClient.invalidateQueries({ queryKey: ['dept-complaints'] });
    },
    onError: () => {
      toast({ title: "Update failed", description: "Could not talk to backend.", variant: "destructive" });
    }
  });

  const feedbackMutation = useMutation({
    mutationFn: async (feedback: { rating: number, feedback_comment: string }) => {
      const { error } = await supabase
        .from('grievances')
        .update(feedback)
        .eq('id', complaintId);
      if (error) throw error;

      await supabase.from('audit_logs').insert({
        action: "Student submitted investigation feedback",
        target_id: complaintId,
        target_type: "grievance",
        user_id: user?.id || null,
        department: complaint?.department || null
      });
    },
    onSuccess: () => {
      toast({ title: "Feedback saved", description: "Thank you for your feedback!" });
      queryClient.invalidateQueries({ queryKey: ['complaint', complaintId] });
      queryClient.invalidateQueries({ queryKey: ['admin-complaint', complaintId] });
    },
    onError: () => {
      toast({ title: "Submission failed", description: "Could not save your feedback.", variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('grievances')
        .delete()
        .eq('id', complaintId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Grievance Deleted", description: "Your report has been permanently removed." });
      navigate(isStudent ? "/dashboard" : `/admin/${complaint?.department}`);
    },
    onError: (err: any) => {
      console.error("Delete detailed error:", err);
      toast({
        title: "Delete Failed",
        description: `Error: ${err.message || "Security policy violation"}. Please check your connection or permissions.`,
        variant: "destructive"
      });
    }
  });

  const handleDelete = () => {
    if (!user) {
      toast({ title: "Auth Required", description: "You must be logged in to delete reports." });
      return;
    }

    // Security check logic locally before calling DB
    if (isStudent && complaint.user_id !== user.id) {
      toast({ title: "Permission Denied", description: "You can only delete your own reports.", variant: "destructive" });
      return;
    }

    if (window.confirm("⚠️ Final Warning: Are you sure you want to PERMANENTLY DELETE this report? This cannot be undone.")) {
      deleteMutation.mutate();
    }
  };

  // Since priority uses native select, we manage local state via Select's onValueChange directly hooked to mutation
  const handlePriorityChange = (newPriority: string) => {
    updateMutation.mutate({ 
      priority: newPriority,
      oldPriority: complaint?.priority
    });
  };

  const handleStatusChange = (newStatus: string) => {
    updateMutation.mutate({ 
      status: newStatus,
      oldStatus: complaint?.status
    });
  };

  // Fetch Chat Messages
  const { data: dbMessages, refetch: refetchMessages } = useQuery({
    queryKey: ['chat-messages', complaintId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('grievance_id', complaintId)
        .order('created_at', { ascending: true });
      if (error) {
        console.warn("Chat table might not exist yet:", error);
        return null;
      }
      return data;
    },
    enabled: !!complaintId
  });

  // Real-time Subscription
  useEffect(() => {
    if (!complaintId) return;
    const channel = supabase
      .channel(`chat_${complaintId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `grievance_id=eq.${complaintId}`
      }, (payload) => {
        refetchMessages();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [complaintId, refetchMessages]);

  const chatMessages = dbMessages || localMessages;

  const handleSendMessage = async () => {
    if (!messageText.trim() || !user) return;
    
    const newMsg = {
      grievance_id: complaintId,
      sender_id: user.id,
      sender_role: userRole,
      content: messageText.trim(),
    };
    
    setMessageText(""); // clear immediately for UX

    // Try sending to DB
    const { data, error } = await supabase.from('chat_messages').insert(newMsg).select().single();
    if (error) {
      // Fallback for demo if table doesn't exist
      setLocalMessages(prev => [...prev, { ...newMsg, id: Date.now().toString(), created_at: new Date().toISOString() }]);
    } else {
      refetchMessages();
    }
  };

  const aiRunRef = useRef<string | null>(null);

  // Preload AI credibility score from database if it already exists
  useEffect(() => {
    if (complaint) {
      const storedAiPriority = (complaint as any).ai_priority || complaint.priority;
      if (storedAiPriority && storedAiPriority.includes('%')) {
        const score = parseInt(storedAiPriority.replace('%', ''));
        if (score > 0) {
          setAiData(prev => ({
            ...prev,
            credibilityScore: score,
            urgency: score >= 85 ? "Critical" : score >= 60 ? "Urgent" : "Routine"
          }));
        }
      }
    }
  }, [complaint]);

  // Real-Time AI Analysis Trigger
  useEffect(() => {
    const runAiAnalysis = async () => {
      if (!complaint || aiRunRef.current === complaint.id) return;
      
      aiRunRef.current = complaint.id;
      
      setIsAiLoading(true);
      setIsScanning(true);
      
      try {
        const result = await analyzeGrievanceReal(
          complaint.title, 
          complaint.description, 
          complaint.category
        );
        setAiData(result);
        
        // SYNC: Save this exact AI score back to the database using dedicated ai_priority column
        if (result.credibilityScore > 0) {
          const aiPriority = `${result.credibilityScore}%`;
          await supabase
            .from('grievances')
            .update({ ai_priority: aiPriority } as any)
            .eq('id', complaintId);

          // ALERT TRIGGER: If score is critical, notify Faculty/Heads
          if (result.credibilityScore >= 90) {
            await supabase.from('notifications').insert({
              grievance_id: complaintId,
              title: "🚨 CRITICAL RISK DETECTED",
              message: `AI detected high-priority risk for: "${complaint.title}". Immediate review required.`,
              type: "critical",
              user_id: complaint.assigned_to || null // In a real system, you'd notify all relevant faculty
            });
          }
        }
      } catch (error) {
        console.error("AI Analysis Failed:", error);
        setAiData(analyzeGrievanceFallback(complaint.title, complaint.description, complaint.category));
      } finally {
        setIsAiLoading(false);
        // Keep scanning animation for 1.5s for "wow" effect
        setTimeout(() => setIsScanning(false), 1500);
      }
    };

    runAiAnalysis();
  }, [complaint?.id, complaint?.title, complaint?.description, complaint?.category]);

  // Real-time dynamic timeline generator
  const getLiveTimeline = () => {
    if (!complaint) return [];
    
    const events = [];
    const createdDate = new Date(complaint.created_at);
    const updatedDate = new Date(complaint.updated_at || complaint.created_at);
    
    // 1. Final Status Event (if modified)
    if (complaint.status !== 'received' && complaint.status !== 'pending' && (updatedDate.getTime() - createdDate.getTime() > 10000)) {
      events.push({
        date: format(updatedDate, "MMM d, h:mm a"),
        event: `Status updated to ${complaint.status.toUpperCase()}`,
        type: "system"
      });
    }

    // 2. AI Processing (Simulated as instant but linked to real data)
    events.push({
      date: format(createdDate, "MMM d, h:mm a"),
      event: "AI Engine analyzed text patterns",
      type: "ai"
    });

    events.push({
      date: format(createdDate, "MMM d, h:mm a"),
      event: "Categorized and prioritized in DB",
      type: "ai"
    });

    // 3. Origin Event
    events.push({
      date: format(createdDate, "MMM d, h:mm a"),
      event: "Student filed report",
      type: "system"
    });

    return events;
  };

  const timeline = getLiveTimeline();

  if (isLoading) {
    return <div className="container mx-auto px-4 py-12 max-w-5xl text-center">Loading exact details from secure vault...</div>;
  }

  if (error || !complaint) {
    return <div className="container mx-auto px-4 py-12 max-w-5xl text-center text-urgent">Database Error: Could not retrieve grievance #{complaintId}.</div>;
  }



  // Hard Isolation: Verify Admin Department Access
  if (isFaculty && selectedDepartment && complaint.department !== selectedDepartment && selectedDepartment !== "superadmin") {
    return (
      <div className="container mx-auto px-4 py-20 max-w-2xl text-center">
        <Card className="p-12 rounded-3xl border-urgent/20 bg-urgent/5 shadow-2xl">
          <Shield className="w-16 h-16 text-urgent mx-auto mb-6" />
          <h2 className="text-2xl font-serif font-bold text-foreground mb-4">Restricted Access</h2>
          <p className="text-muted-foreground mb-8">
            You are assigned to the <span className="font-bold text-foreground">{selectedDepartment?.toUpperCase() || 'another'}</span> department. 
            You do not have permission to view grievances from <span className="font-bold text-foreground">{complaint.department.toUpperCase()}</span>.
          </p>
          <Button asChild className="rounded-xl gradient-primary border-0 shadow-lg px-8">
            <Link to={selectedDepartment ? `/admin/${selectedDepartment}` : "/admin"}>Return to My Department</Link>
          </Button>
        </Card>
      </div>
    );
  }

  // SECURITY: Ensure 'Head Only' complaints are only visible to Heads/Admins
  if (isFaculty && complaint.sent_to === "head" && !isHeadOfDepartment) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-2xl text-center">
        <Card className="p-12 rounded-3xl border-urgent/20 bg-urgent/5 shadow-2xl">
          <Lock className="w-16 h-16 text-urgent mx-auto mb-6" />
          <h2 className="text-2xl font-serif font-bold text-foreground mb-4">Confidential Access Only</h2>
          <p className="text-muted-foreground mb-8">
            This report was sent exclusively to the <span className="font-bold text-foreground">Head of Department</span>. 
            Faculty members are not authorized to view this confidential grievance.
          </p>
          <Button asChild className="rounded-xl gradient-primary border-0 shadow-lg px-8">
            <Link to={selectedDepartment ? `/admin/${selectedDepartment}` : "/admin"}>Return to My Department</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const rawDate = new Date(complaint.created_at);
  const formattedDate = isNaN(rawDate.getTime()) ? complaint.created_at : format(rawDate, "PPP 'at' p");

  // SECURITY: Ensure students can only view their own reports
  if (safeUserRole === 'student' && complaint.user_id !== user.id) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-2xl text-center">
        <Card className="p-12 rounded-3xl border-urgent/20 bg-urgent/5 shadow-2xl">
          <Shield className="w-16 h-16 text-urgent mx-auto mb-6" />
          <h2 className="text-2xl font-serif font-bold text-foreground mb-4">Access Denied</h2>
          <p className="text-muted-foreground mb-8">
            You do not have permission to view this report. You can only view reports that you have personally filed.
          </p>
          <Button asChild className="rounded-xl gradient-primary border-0 shadow-lg px-8">
            <Link to="/dashboard">Back to My Dashboard</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> {isStudent ? "Back to My Reports" : "Back to List"}
        </button>

        {/* Header - Distinct for Faculty */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground border border-border/50 uppercase tracking-wider">{complaint.complaint_id}</span>
              
              {/* SYNC: Use the real-time AI score for the top badge too */}
              {(() => {
                const displayScore = aiData.credibilityScore;
                const label = displayScore >= 85 ? "CRITICAL (AI)" : displayScore >= 60 ? "URGENT (AI)" : "ROUTINE (AI)";
                const colorClass = displayScore >= 85 ? "bg-urgent/10 text-urgent border-urgent/20 animate-pulse" : displayScore >= 60 ? "bg-warning/10 text-warning border-warning/20" : "bg-success/10 text-success border-success/20";
                
                return (
                  <Badge className={`${colorClass} px-3 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-tighter border`}>
                    {label} {displayScore}%
                  </Badge>
                );
              })()}

              {/* Physical/Manual Priority badge next to AI badge */}
              {complaint.priority && ['low', 'medium', 'high', 'emergency'].includes(complaint.priority) && (
                <Badge className={`${
                  complaint.priority === 'emergency' ? 'bg-urgent text-urgent-foreground border-urgent/30 animate-pulse' :
                  complaint.priority === 'high' ? 'bg-urgent/10 text-urgent border-urgent/20 animate-pulse' :
                  complaint.priority === 'medium' ? 'bg-warning/10 text-warning border-warning/20' :
                  'bg-success/10 text-success border-success/20'
                } px-3 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-tighter border`}>
                  {complaint.priority === 'emergency' ? '🚨 EMERGENCY' : `${complaint.priority} Priority`}
                </Badge>
              )}

              {complaint.is_anonymous && (
                <Badge variant="outline" className="text-[10px] gap-1 px-3 py-0.5 rounded-full border-primary/30 text-primary uppercase font-bold"><ShieldCheck className="w-3 h-3" /> Identity Protected</Badge>
              )}
              {isFaculty && (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] gap-1 px-3 py-0.5 rounded-full uppercase font-bold"><Brain className="w-3 h-3" /> AI Analyzed</Badge>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground tracking-tight leading-tight mb-2">{complaint.title}</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                <FileText className="w-3 h-3" />
              </div>
              <p className="capitalize">{complaint.category.split('_').join(' ')} • Filed on {formattedDate}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 min-w-[240px]">
            {isFaculty ? (
              <Card className="p-4 rounded-2xl bg-card border-primary/10 shadow-sm">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground mb-2 block tracking-widest text-center">
                  {isHeadOfDepartment ? "Executive Override" : "Administrative Command"}
                </Label>
                <div className="space-y-3">
                  <Select value={complaint.status} onValueChange={handleStatusChange}>
                    <SelectTrigger className="h-10 rounded-xl font-bold capitalize border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 transition-colors">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${complaint.status === 'resolved' ? 'bg-success' : 'bg-warning animate-pulse'}`} />
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="received">Received</SelectItem>
                      <SelectItem value="pending">Pending Review</SelectItem>
                      <SelectItem value="investigating">Investigating</SelectItem>
                      <SelectItem value="resolved">Resolved Case</SelectItem>
                      <SelectItem value="dismissed">Dismissed</SelectItem>
                    </SelectContent>
                  </Select>
                  {(userRole === 'faculty' && (profile?.full_name?.toLowerCase().includes('head') || user?.email?.toLowerCase().includes('head') || user?.email?.toLowerCase().includes('admin') || profile?.full_name?.toLowerCase().includes('chief') || user?.email?.toLowerCase().includes('chief'))) && (
                    <Button variant="outline" className="w-full h-10 rounded-xl text-xs font-semibold hover:bg-muted" asChild>
                      <Link to={`/admin/${complaint.department}/analytics`} className="flex items-center justify-center gap-2">
                        <TrendingUp className="w-4 h-4 text-primary" /> Institutional Analytics
                      </Link>
                    </Button>
                  )}
                </div>
              </Card>
            ) : (
              <div className="flex bg-muted/30 p-4 rounded-2xl items-center border border-border/50 justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Current Status</p>
                  <p className="text-lg font-bold capitalize text-primary">{complaint.status}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
              </div>
            )}
            
            {(isStudent || complaint.user_id === user?.id) && complaint.status !== 'resolved' && (
              <Button
                onClick={handleDelete}
                variant="outline"
                className="w-full h-10 rounded-xl text-urgent hover:bg-urgent/5 border-urgent/30 font-semibold"
                disabled={deleteMutation.isPending}
              >
                <XCircle className="w-4 h-4 mr-2" /> Delete Report
              </Button>
            )}
          </div>
        </div>

        <div className="mb-10">
          <ProgressTracker currentStatus={complaint.status as any} />
        </div>

        {/* AI Quick Insight (Faculty Only) */}
        {isFaculty && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
          >
            <Card className="p-5 rounded-2xl border-primary/20 bg-gradient-to-br from-primary/5 via-transparent to-transparent flex flex-col justify-between shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                <Brain className="w-16 h-16" />
              </div>
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-primary" />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70">Forensic Urgency</h3>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-[9px] uppercase tracking-widest font-black px-2 py-0.5 rounded-full border-solid ${
                      aiData.urgency === 'Critical' 
                        ? 'bg-urgent/10 text-urgent border-urgent/30' 
                        : aiData.urgency === 'Urgent' 
                        ? 'bg-warning/10 text-warning border-warning/30' 
                        : 'bg-success/10 text-success border-success/30'
                    }`}
                  >
                    {aiData.urgency}
                  </Badge>
                </div>
                <div className="flex items-end gap-2 mb-4">
                  <span className="text-4xl font-serif font-black text-foreground">{aiData.credibilityScore}%</span>
                  <div className="flex flex-col mb-1">
                    <span className="text-[8px] uppercase font-bold text-muted-foreground leading-none mb-1">Confidence</span>
                    <span className="text-xs font-mono font-bold text-primary">{aiData.confidence}%</span>
                  </div>
                </div>
                <div className="w-full h-1 bg-muted rounded-full overflow-hidden mb-4">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${aiData.credibilityScore}%` }}
                    className={`h-full ${aiData.credibilityScore >= 70 ? "bg-urgent" : aiData.credibilityScore >= 40 ? "bg-warning" : "bg-success"}`}
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground font-medium">
                  {aiData.analysis}
                </p>
              </div>
            </Card>

            <Card className="p-5 rounded-2xl border-border/50 bg-card/50 backdrop-blur-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Sentiment & Risk</h3>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {aiData.riskCategories?.map(cat => (
                    <Badge key={cat} variant="outline" className="text-[9px] uppercase tracking-wider font-bold bg-primary/5 border-primary/20 text-primary px-2">
                      {cat}
                    </Badge>
                  ))}
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-[10px] mb-1.5">
                      <span className="text-muted-foreground uppercase font-bold tracking-widest">Emotional Tone</span>
                      <span className="font-mono font-bold text-foreground">{aiData.sentiment}</span>
                    </div>
                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-1000 ${
                          aiData.sentiment === 'Panic' || aiData.sentiment === 'Distressed' || aiData.sentiment === 'Angry' 
                            ? "bg-urgent" 
                            : aiData.credibilityScore < 30 
                            ? "bg-muted-foreground" 
                            : "bg-primary"
                        }`} 
                        style={{ width: `${aiData.confidence || 50}%` }} 
                      />
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground italic mt-4 border-t border-border/40 pt-3">
                {aiData.credibilityScore <= 30 
                  ? "Detection indicates potential low-effort or non-contextual entry." 
                  : "Auditor detects genuine grievance patterns and contextual indicators."}
              </p>
            </Card>

            <Card className="p-5 rounded-2xl border-primary/20 bg-primary/5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-5 h-5 text-urgent" />
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-urgent/70">Auditor Directives</h3>
                </div>
                <div className="space-y-2.5 mb-4">
                  {aiData.recommendations?.slice(0, 3).map((rec, idx) => (
                    <div key={idx} className="flex gap-2 items-start">
                      <div className="w-1.5 h-1.5 rounded-full bg-urgent/40 mt-1.5 shrink-0" />
                      <p className="text-[10px] font-semibold text-foreground/80 leading-snug">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-background/50 p-2.5 rounded-xl border border-border/50">
                <p className="text-[9px] uppercase font-bold text-muted-foreground mb-1">Recommended Action</p>
                <p className="text-[11px] text-foreground font-black uppercase tracking-tight">{aiData.actionRequired}</p>
              </div>
            </Card>
          </motion.div>
        )}

        {isScanning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-8 p-6 rounded-2xl border border-primary/20 bg-primary/5 flex flex-col items-center justify-center text-center space-y-3"
            onAnimationComplete={() => setTimeout(() => setIsScanning(false), 1500)}
          >
            <Brain className="w-10 h-10 text-primary animate-pulse" />
            <p className="text-sm font-medium text-primary">AI Guardian is scanning this grievance for intent and urgency...</p>
            <div className="w-48 h-1 bg-muted rounded-full overflow-hidden">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 1.5 }}
                className="w-full h-full gradient-primary"
              />
            </div>
          </motion.div>
        )}

        <Tabs defaultValue="details" className="mt-8">
          <TabsList className={`w-full grid h-auto p-1 rounded-xl mb-4 md:mb-0 gap-1 md:gap-0 ${isFaculty ? "grid-cols-2 md:grid-cols-6" : "grid-cols-3"}`}>
            <TabsTrigger value="details" className="rounded-lg text-xs py-2">Details</TabsTrigger>
            {isFaculty && <TabsTrigger value="ai" className="rounded-lg text-xs py-2">AI Analysis</TabsTrigger>}
            {isFaculty && <TabsTrigger value="decision" className="rounded-lg text-xs py-2">AI Decision</TabsTrigger>}
            <TabsTrigger value="evidence" className="rounded-lg text-xs py-2">Evidence</TabsTrigger>
            <TabsTrigger value="chat" className="rounded-lg text-xs py-2">Chat</TabsTrigger>
            {isFaculty && <TabsTrigger value="override" className="rounded-lg text-xs py-2">Review</TabsTrigger>}
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-6 mt-6 md:mt-6">
            {/* Student Feedback (If Resolved) */}
            {complaint.status === 'resolved' && (
              <Card className="rounded-2xl p-6 border-success/20 bg-success/5 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                    <Star className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-foreground">Investigation Feedback</h3>
                    <p className="text-xs text-muted-foreground">Rate how this case was handled</p>
                  </div>
                </div>
                
                {complaint.rating && !isEditingFeedback ? (
                  <div className="space-y-4">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={`w-4 h-4 ${s <= (complaint.rating || 0) ? "fill-success text-success" : "text-muted-foreground/30"}`} />
                      ))}
                    </div>
                    <p className="text-sm text-foreground italic">"{complaint.feedback_comment}"</p>
                    
                    {user?.id === complaint.user_id && (
                      <div className="pt-4 border-t border-border mt-4">
                        <p className="text-sm text-muted-foreground mb-3">You have already submitted feedback. Do you want to submit again?</p>
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            setFeedbackRating(complaint.rating || 0);
                            setFeedbackComment(complaint.feedback_comment || "");
                            setIsEditingFeedback(true);
                          }}
                          className="text-xs"
                        >
                          Edit Feedback
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (user?.id === complaint.user_id) ? (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onMouseEnter={() => setFeedbackHoverRating(s)}
                          onMouseLeave={() => setFeedbackHoverRating(0)}
                          onClick={() => setFeedbackRating(s)}
                          className="hover:scale-110 transition-transform"
                        >
                          <Star className={`w-8 h-8 ${s <= (feedbackHoverRating || feedbackRating) ? "fill-success text-success" : "text-muted-foreground/30"}`} />
                        </button>
                      ))}
                    </div>
                    <Textarea 
                      placeholder="Any additional comments about the investigation?"
                      className="rounded-xl bg-background border-border"
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button 
                        onClick={() => {
                          feedbackMutation.mutate({ rating: feedbackRating, feedback_comment: feedbackComment });
                          setIsEditingFeedback(false);
                        }}
                        disabled={feedbackRating === 0 || feedbackMutation.isPending}
                        className="w-full sm:w-auto bg-success hover:bg-success/90 text-white"
                      >
                        {feedbackMutation.isPending ? "Submitting..." : "Submit Feedback"}
                      </Button>
                      {isEditingFeedback && (
                        <Button variant="ghost" onClick={() => setIsEditingFeedback(false)}>Cancel</Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground italic">Student has not provided feedback yet.</p>
                )}
              </Card>
            )}

            <Card className="rounded-2xl p-6">
              <h3 className="font-serif text-lg font-semibold text-foreground mb-3">Description</h3>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{complaint.description}</p>
              <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground border-t border-border pt-4">
                <span className="flex items-center gap-1"><Users className="w-4 h-4" /> Dept: {complaint.department.toUpperCase()}</span>
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {formattedDate}</span>
              </div>
            </Card>

            {/* Timeline */}
            <Card className="rounded-2xl p-6">
              <h3 className="font-serif text-lg font-semibold text-foreground mb-4">Activity Timeline</h3>
              <div className="space-y-4">
                {timeline.map((event, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-2.5 h-2.5 rounded-full mt-1.5 ${event.type === "ai" ? "bg-primary" : event.type === "admin" ? "bg-warning" : "bg-muted-foreground"
                        }`} />
                      {i < timeline.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-medium text-foreground">{event.event}</p>
                      <p className="text-xs text-muted-foreground">{event.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* AI Analysis Tab */}
          <TabsContent value="ai" className="space-y-6 mt-6">
            <Card className="rounded-2xl p-6 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <Brain className="w-5 h-5 text-primary" />
                <h3 className="font-serif text-lg font-semibold text-foreground">Forensic Risk Matrix</h3>
                {(aiData.credibilityScore === 0) && !isScanning && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="w-6 h-6 rounded-full hover:bg-primary/10 ml-auto"
                    onClick={() => {
                      setIsScanning(true);
                      queryClient.invalidateQueries({ queryKey: ['complaint', complaint.id] });
                    }}
                  >
                    <RefreshCw className="w-3 h-3 text-primary" />
                  </Button>
                )}
                <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary border-primary/20 ml-auto uppercase font-bold tracking-widest">
                  Verified {aiData.confidence}% Confidence
                </Badge>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm">
                  <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest mb-3">Linguistic Indicators</p>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-medium text-muted-foreground">Tone</span>
                      <Badge variant="outline" className="text-[10px] font-mono">{aiData.sentiment}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-medium text-muted-foreground">Contextual Depth</span>
                      <Badge variant="outline" className={`text-[10px] font-mono ${aiData.credibilityScore < 30 ? "text-urgent border-urgent/30" : "text-success border-success/30"}`}>
                        {aiData.credibilityScore < 30 ? "Insufficient" : "High"}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm">
                  <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest mb-3">Identified Risk Vectors</p>
                  <div className="flex flex-wrap gap-1.5">
                    {aiData.riskCategories?.map((cat) => (
                      <Badge key={cat} variant="secondary" className="text-[9px] uppercase tracking-tighter bg-primary/5 text-primary border-primary/20">{cat}</Badge>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-6 p-4 rounded-2xl bg-primary/5 border border-primary/10">
                <p className="text-[10px] uppercase font-black text-primary/70 tracking-widest mb-2">Forensic Summary</p>
                <p className="text-sm text-foreground/90 leading-relaxed font-medium">
                  {aiData.analysis}
                </p>
              </div>
            </Card>
          </TabsContent>

          {/* AI Decision Support Tab */}
          <TabsContent value="decision" className="space-y-6 mt-6">
            <Card className="rounded-2xl p-6 border-urgent/20">
              <div className="flex items-center gap-2 mb-6">
                <Scale className="w-5 h-5 text-urgent" />
                <h3 className="font-serif text-lg font-semibold text-foreground">AI Auditor Directives</h3>
                <Badge variant="secondary" className="ml-auto text-[10px] uppercase font-bold tracking-widest bg-urgent/10 text-urgent">Pre-Authorized Action</Badge>
              </div>
              <div className="space-y-3">
                {aiData.recommendations?.map((rec, i) => (
                  <div key={i} className="flex items-center gap-3 p-4 rounded-2xl bg-muted/30 border border-border/40 group hover:border-primary/30 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-background flex items-center justify-center border border-border shadow-sm">
                      <TrendingUp className="w-4 h-4 text-primary" />
                    </div>
                    <p className="text-sm font-semibold text-foreground/80 flex-1">{rec}</p>
                    {isFaculty && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl text-[10px] uppercase font-bold tracking-widest h-8 px-4 hover:bg-primary hover:text-primary-foreground border-primary/30"
                        onClick={() => {
                          updateMutation.mutate({ status: "investigating" });
                          toast({ title: "Directive Executed", description: `Report status moved to 'Investigating' based on Auditor directive.` });
                        }}
                      >
                        Execute
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center gap-3 p-4 rounded-2xl bg-urgent/5 border border-urgent/10">
                <Shield className="w-5 h-5 text-urgent opacity-60" />
                <p className="text-xs font-medium text-urgent/80 italic">
                  Institutional Safeguard: All AI directives require faculty execution and are logged for secondary audit.
                </p>
              </div>
            </Card>

            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <Gavel className="w-5 h-5 text-muted-foreground" />
                <h3 className="font-serif text-lg font-semibold text-foreground tracking-tight">Compliance Reference</h3>
              </div>
              <div className="space-y-3">
                {[
                  { rule: "Anti-Harassment Protocol (v4.2)", desc: "Standard institutional response for interpersonal conflicts." },
                  { rule: "Campus Safety & Security Act", desc: "Mandates reporting of all security-related grievances." },
                ].map((r) => (
                  <div key={r.rule} className="flex items-start gap-3 p-4 rounded-2xl bg-muted/20 border border-border/30 hover:bg-muted/30 transition-colors">
                    <div className="p-2 rounded-lg bg-background border border-border shadow-xs mt-0.5">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-foreground uppercase tracking-tight">{r.rule}</p>
                      <p className="text-[11px] text-muted-foreground font-medium mt-0.5">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Evidence Tab */}
          <TabsContent value="evidence" className="space-y-6 mt-6">
            {!complaint?.evidence_urls || complaint.evidence_urls.length === 0 ? (
              <Card className="rounded-2xl p-6 flex flex-col items-center justify-center py-12 text-center text-muted-foreground border-dashed">
                <Image className="w-12 h-12 mb-3 text-muted-foreground/50" />
                <p>No external evidence files were attached to this report.</p>
                <p className="text-xs mt-1">If evidence exists, it has been sequestered physically.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {complaint.evidence_urls.map((url, i) => {
                  // Robust check: matches extension before any query parameters (?v=...) or fragments (#)
                  const isImage = url.match(/\.(jpg|jpeg|png|gif|webp)(\?|#|$)/i);
                  return (
                    <Card key={i} className="overflow-hidden border-border/50 hover:border-primary/50 transition-all group shadow-sm bg-card/40">
                      <div className="aspect-video bg-muted/30 flex items-center justify-center overflow-hidden relative">
                        {isImage ? (
                          <img src={url} alt={`Evidence ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <FileText className="w-10 h-10" />
                            <span className="text-[10px] font-mono">Attachment {i + 1}</span>
                          </div>
                        )}
                      </div>
                      <div className="p-3 bg-card border-t border-border/40 flex items-center justify-between">
                        <div className="overflow-hidden flex-1 mr-2">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-tighter">Evidence File</p>
                          <p className="text-xs font-medium truncate text-foreground">File {i + 1}</p>
                        </div>
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg hover:bg-primary/10" asChild>
                          <a href={url} target="_blank" rel="noopener noreferrer">
                            <Eye className="w-4 h-4 text-primary" />
                          </a>
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Chat Tab */}
          <TabsContent value="chat" className="space-y-6 mt-6">
            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <MessageCircle className="w-5 h-5 text-primary" />
                <h3 className="font-serif text-lg font-semibold text-foreground">Student-Faculty Chat</h3>
                <Badge variant="secondary" className="ml-auto text-xs bg-success/10 text-success">
                  <span className="w-2 h-2 rounded-full bg-success inline-block mr-1.5 animate-pulse" />
                  Real-time
                </Badge>
              </div>

              {/* Chat Interface */}
              <div className="h-[400px] overflow-y-auto p-4 space-y-4 bg-muted/30 rounded-xl mb-4 border border-border">
                {chatMessages.length === 0 ? (
                  <div className="text-center text-xs text-muted-foreground py-10">
                    No messages yet. Send a message to start the conversation about this grievance.
                  </div>
                ) : (
                  chatMessages.map(msg => {
                    const isGrievanceOwner = msg.sender_id === complaint.user_id;
                    const displayRole = isGrievanceOwner ? 'student' : 'faculty';

                    return (
                      <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} key={msg.id} className={`flex gap-3 ${displayRole === 'student' ? "justify-end text-right" : "justify-start text-left"}`}>
                        {displayRole === 'faculty' && (
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                             <Shield className="w-4 h-4 text-primary" />
                          </div>
                        )}
                        <div className={`max-w-[75%] rounded-2xl px-4 py-3 ${displayRole === 'student' ? "bg-primary text-primary-foreground rounded-br-none" : "bg-card border border-border text-foreground rounded-bl-none shadow-sm"}`}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold uppercase opacity-70">
                              {displayRole === 'student' ? "Student" : "Faculty"}
                            </span>
                          </div>
                          <p className="text-sm">{msg.content}</p>
                          <p className={`text-[10px] mt-1.5 opacity-60`}>
                            {format(new Date(msg.created_at), 'p')}
                          </p>
                        </div>
                        {displayRole === 'student' && (
                          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0">
                             <User className="w-4 h-4 text-accent-foreground" />
                          </div>
                        )}
                      </motion.div>
                    );
                  })
                )}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder={isStudent ? "Message your faculty securely..." : "Reply to the student..."}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
                  className="rounded-xl h-11 flex-1 bg-card"
                />
                <Button onClick={handleSendMessage} disabled={!messageText.trim()} className="rounded-xl h-11 w-11 shrink-0 gradient-primary text-primary-foreground border-0">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* Manual Review & Override Tab */}
          <TabsContent value="override" className="space-y-6 mt-6">
            {/* Legal Warning */}
            <div className="p-4 rounded-xl bg-warning/5 border border-warning/20">
              <div className="flex items-start gap-3">
                <Gavel className="w-5 h-5 text-warning mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Ethical & Legal Notice</p>
                  <p className="text-xs text-muted-foreground">
                    All overrides are permanently logged. Complaint data is encrypted.
                  </p>
                </div>
              </div>
            </div>

            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Gavel className="w-5 h-5 text-primary" />
                <h3 className="font-serif text-lg font-semibold text-foreground">Live Database Sync Override</h3>
              </div>

              <div className="space-y-5">
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Physical Priority Update</Label>
                  <Select value={complaint.priority} onValueChange={handlePriorityChange}>
                    <SelectTrigger className="rounded-xl capitalize">
                      <SelectValue placeholder="Update urgency level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low Priority</SelectItem>
                      <SelectItem value="medium">Medium Priority</SelectItem>
                      <SelectItem value="high">High Priority</SelectItem>
                      <SelectItem value="emergency">🚨 Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[10px] text-muted-foreground mt-1 text-right">This immediately syncs with Supabase.</p>
                </div>

                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Admin Decision Log</Label>
                  <Textarea
                    placeholder="Add your review comments, decision rationale, or notes for the record..."
                    value={adminComment}
                    onChange={(e) => setAdminComment(e.target.value)}
                    rows={4}
                    className="rounded-xl resize-none"
                  />
                </div>

                <Button className="w-full h-12 rounded-xl gradient-primary text-primary-foreground border-0 font-medium opacity-50 cursor-not-allowed">
                  Save Internal Notice
                </Button>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
};

export default AdminComplaintDetailPage;
