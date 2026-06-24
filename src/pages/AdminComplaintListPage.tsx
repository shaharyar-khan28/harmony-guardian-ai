import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, FileText, CheckCircle2, Clock, AlertTriangle, Bell, BellDot, RefreshCw, Star } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { adminDepartments } from "@/config/adminDepartments";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { Lock } from "lucide-react";
import { calculateRiskScore } from "@/utils/aiEngine";

const getRiskLabel = (score: number) => {
  if (score >= 85) return "CRITICAL (AI)";
  if (score >= 60) return "URGENT (AI)";
  return "ROUTINE (AI)";
};

const getRiskColor = (score: number) => {
  if (score >= 85) return "bg-urgent/10 text-urgent border-urgent/30 animate-pulse";
  if (score >= 60) return "bg-warning/10 text-warning border-warning/30";
  return "bg-success/10 text-success border-success/30";
};

const AdminComplaintListPage = () => {
  const { deptId } = useParams<{ deptId: string }>();
  const [searchParams] = useSearchParams();
  const filter = searchParams.get("filter");
  const [searchQuery, setSearchQuery] = useState("");
  const { facultyLoginType } = useAuth();
  const dept = adminDepartments.find((d) => d.id === deptId);

  const { data: complaints, isLoading } = useQuery({
    queryKey: ['dept-complaints', deptId],
    queryFn: async () => {
      let query = supabase.from('grievances').select('*').order('created_at', { ascending: false });
      if (deptId !== "superadmin") {
        // BULLETPROOF QUERY: Matches ID, Uppercase, or full department names
        query = query.or(`department.ilike.${deptId},department.ilike.${deptId.replace('_', ' ')}`);
      }
      const { data, error } = await query;
      if (error) {
        console.error("Supabase Query Error:", error);
        throw error;
      }
      console.log("🔍 DIAGNOSTIC: Found", data.length, "reports for", deptId);
      console.log("📋 RAW DATA SAMPLE:", data.slice(0, 2));
      return data;
    },
  });

  const { data: notifications, refetch: refetchNotifications } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  // Real-time notification listener
  useEffect(() => {
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'notifications' }, 
        () => {
          refetchNotifications();
          // Logic for sound or toast could go here
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetchNotifications]);

  if (!dept) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-serif font-semibold mb-4">Department not found</h1>
        <Link to="/admin" className="text-primary underline">Back to Admin Portal</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex justify-between items-center mb-6">
          <Link to={`/admin/${deptId}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          
          {/* Notification Command Center */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="relative rounded-full border-border/40 hover:bg-primary/5 transition-all">
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-urgent rounded-full border-2 border-background animate-pulse" />
              </Button>
            </SheetTrigger>
            <SheetContent className="w-[400px] sm:w-[540px] border-l border-border/40 bg-card/95 backdrop-blur-xl">
              <SheetHeader className="mb-6">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-primary/10">
                    <Bell className="w-5 h-5 text-primary" />
                  </div>
                  <SheetTitle className="font-serif text-xl">Command Center Alerts</SheetTitle>
                </div>
              </SheetHeader>
              <div className="space-y-4">
                <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest border-b border-border pb-2">Recent Intelligence</p>
                <div className="space-y-3">
                  {!notifications || notifications.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-xs text-muted-foreground italic">No recent alerts detected.</p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <Link 
                        key={notif.id} 
                        to={`/view-report/${notif.grievance_id}`}
                        className={`block p-4 rounded-2xl border transition-all ${
                          notif.type === 'critical' 
                            ? "bg-urgent/5 border-urgent/20 hover:bg-urgent/10" 
                            : "bg-muted/30 border-border/40 hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          {notif.type === 'critical' ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-urgent" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-primary" />
                          )}
                          <span className={`text-[10px] font-bold uppercase ${notif.type === 'critical' ? "text-urgent" : "text-primary"}`}>
                            {notif.type === 'critical' ? "Critical Alert" : "System Update"}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-foreground">{notif.title}</p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{notif.message}</p>
                        <p className="text-[10px] text-muted-foreground mt-3 font-medium">
                          {format(new Date(notif.created_at), 'p')}
                        </p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-serif font-semibold text-foreground mb-2">
              {filter === "head" ? "Confidential Head-Only" : dept.shortName} Grievances
            </h1>
            <p className="text-muted-foreground">Manage and resolve reported issues in your department.</p>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <Input 
              placeholder="Search complaints..." 
              className="rounded-xl w-full md:w-64" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="rounded-2xl p-6 border-border/50">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="h-5 w-24 skeleton" />
                    <div className="h-6 w-64 skeleton" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {!isLoading && (!complaints || complaints.length === 0) && (
          <Card className="rounded-2xl p-12 flex flex-col items-center justify-center text-center border-dashed">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">All clear!</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              There are no active grievances reported for {dept.name} at this time.
            </p>
          </Card>
        )}

        <div className="grid gap-4">
          {!isLoading && complaints?.filter(c => {
            if (filter === "head" && c.sent_to !== "head") return false;
            if (facultyLoginType === "faculty" && c.sent_to === "head") return false;
            
            if (searchQuery) {
              const query = searchQuery.toLowerCase();
              const matchesTitle = c.title?.toLowerCase().includes(query);
              const matchesDesc = c.description?.toLowerCase().includes(query);
              const matchesId = c.complaint_id?.toLowerCase().includes(query);
              if (!matchesTitle && !matchesDesc && !matchesId) return false;
            }
            
            return true;
          }).map((complaint) => {
            const rawDate = new Date(complaint.created_at);
            const dateStr = isNaN(rawDate.getTime()) ? complaint.created_at : format(rawDate, "MMM d, yyyy");
            const isHeadOnly = complaint.sent_to === "head";
            
            // SYNC: Use the stored AI score from the DB if it exists, otherwise use heuristic
            let riskScore = calculateRiskScore(complaint.title, complaint.description || "", complaint.category);
            const storedAiPriority = (complaint as any).ai_priority || complaint.priority;
            if (storedAiPriority && storedAiPriority.includes('%')) {
              riskScore = parseInt(storedAiPriority.replace('%', ''));
            }
            
            return (
              <Link key={complaint.id} to={`/view-report/${complaint.id}`}>
                <Card className="rounded-2xl p-5 hover:shadow-md transition-all border-border/60 group cursor-pointer">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-xs font-mono font-medium bg-muted/50 text-muted-foreground px-2 py-0.5 rounded-md">
                          {complaint.complaint_id}
                        </span>
                        <Badge variant="secondary" className={`text-[10px] uppercase tracking-wider font-bold ${getRiskColor(riskScore)}`}>
                          {getRiskLabel(riskScore)} {riskScore}%
                        </Badge>

                        {/* Physical/Manual Priority badge next to AI badge */}
                        {complaint.priority && ['low', 'medium', 'high', 'emergency'].includes(complaint.priority) && (
                          <Badge variant="secondary" className={`text-[10px] uppercase tracking-wider font-bold ${
                            complaint.priority === 'emergency' ? 'bg-urgent text-urgent-foreground border-urgent/30' :
                            complaint.priority === 'high' ? 'bg-urgent/10 text-urgent border-urgent/20 animate-pulse' :
                            complaint.priority === 'medium' ? 'bg-warning/10 text-warning border-warning/20' :
                            'bg-success/10 text-success border-success/20'
                          }`}>
                            {complaint.priority === 'emergency' ? '🚨 EMERGENCY' : `${complaint.priority.toUpperCase()} PRIORITY`}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px] uppercase tracking-wider capitalize bg-background">
                          {complaint.status.replace("_", " ")}
                        </Badge>
                        {isHeadOnly && (
                          <Badge variant="outline" className="text-[10px] uppercase tracking-wider bg-urgent/5 text-urgent border-urgent/20 flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Head Only (Confidential)
                          </Badge>
                        )}
                        {complaint.rating && (
                          <Badge variant="outline" className="text-[10px] uppercase tracking-wider bg-success/5 text-success border-success/20 flex items-center gap-1">
                            <Star className="w-3 h-3 fill-success" /> Student Rated: {complaint.rating}/5
                          </Badge>
                        )}
                      </div>
                      
                      <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
                        {complaint.title}
                      </h3>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {complaint.category.replace("_", " ")}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {dateStr}</span>
                        {complaint.is_anonymous && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-primary/80"><AlertTriangle className="w-3.5 h-3.5" /> Anonymous</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

export default AdminComplaintListPage;
