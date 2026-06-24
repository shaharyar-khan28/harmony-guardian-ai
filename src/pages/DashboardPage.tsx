import { useState } from "react";
import { motion } from "framer-motion";
import { FileText, Clock, AlertCircle, ArrowRight, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProgressTracker, { type Status } from "@/components/ProgressTracker";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { calculateRiskScore } from "@/utils/aiEngine";

type Report = {
  id: string;
  title: string;
  category: string;
  status: Status;
  priority: string;
  created_at: string;
  updated_at: string;
  complaint_id: string;
  description?: string;
};

const getRiskLabel = (score: number) => {
  if (score >= 85) return "CRITICAL (AI)";
  if (score >= 60) return "URGENT (AI)";
  return "ROUTINE (AI)";
};

const getRiskColor = (score: number) => {
  if (score >= 85) return "bg-urgent/10 text-urgent border-urgent/30 animate-pulse font-bold";
  if (score >= 60) return "bg-warning/10 text-warning border-warning/30 font-bold";
  return "bg-success/10 text-success border-success/30 font-bold";
};

const formatCategory = (category: string) => {
  return category.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
};

const DashboardPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  if (user) {
    console.log("🔒 SECURITY LOG: Your unique Session User ID is:", user.id);
    console.log("📝 NOTE: This ID is recorded with every report you file, even anonymous ones.");
  }

  const { data: reports, isLoading, error } = useQuery({
    queryKey: ['my-grievances', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('grievances')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      return data as Report[];
    },
    enabled: !!user,
  });

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl min-h-[80vh]">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-serif font-semibold text-foreground mb-2">
            My Reports
          </h1>
          <p className="text-muted-foreground">
            Track the progress of your submitted reports in real-time with AI analysis.
          </p>
        </div>

        {/* Chatbot Card */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <Card className="rounded-2xl p-6 border-primary/20 bg-primary/5 hover:shadow-md transition-all">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-foreground">Student-Faculty Chatbot</h3>
                  <p className="text-sm text-muted-foreground">Have a question? Chat directly with faculty about your grievances in real-time.</p>
                </div>
              </div>
              <Button asChild className="rounded-xl gradient-primary border-0 shadow-lg px-6 shrink-0">
                <Link to="/home" onClick={() => {
                  toast({
                    title: "Coming Soon",
                    description: "Global chat is coming. For now, please use the 'Chat' tab inside each individual report for real-time discussion!",
                  });
                }}>
                  Open Chat
                </Link>
              </Button>
            </div>
          </Card>
        </motion.div>

        {/* Stats Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="w-4 h-4" />
            <span>{reports ? reports.length : 0} total reports</span>
          </div>
          <div className="w-full sm:w-auto">
            <Input 
              placeholder="Search my reports..." 
              className="rounded-xl w-full sm:w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {isLoading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <Card key={i} className="rounded-2xl p-6 border-border/50">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                      <div className="h-5 w-24 skeleton" />
                      <div className="h-5 w-16 skeleton" />
                    </div>
                    <div className="h-6 w-3/4 skeleton" />
                    <div className="h-4 w-1/3 skeleton" />
                  </div>
                </div>
                <div className="h-10 w-full skeleton mt-4" />
              </Card>
            ))}
          </div>
        )}

        {error && (
          <Card className="rounded-2xl p-8 border-urgent/20 bg-urgent/5 flex flex-col items-center justify-center text-center">
            <AlertCircle className="w-10 h-10 text-urgent mb-3" />
            <h3 className="text-lg font-medium text-foreground mb-1">Failed to load reports</h3>
            <p className="text-sm text-muted-foreground">Something went wrong. Please refresh the page.</p>
          </Card>
        )}

        {!isLoading && !error && reports?.length === 0 && (
          <Card className="rounded-2xl p-12 flex flex-col items-center justify-center text-center border-dashed">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">No reports filed yet</h3>
          </Card>
        )}

        {!isLoading && !error && reports && reports.length > 0 && (
          <div className="space-y-4">
            {reports.filter(report => {
              if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchesTitle = report.title?.toLowerCase().includes(query);
                const matchesDesc = report.description?.toLowerCase().includes(query);
                const matchesId = report.complaint_id?.toLowerCase().includes(query);
                if (!matchesTitle && !matchesDesc && !matchesId) return false;
              }
              return true;
            }).map((report, i) => {
              const createdDate = new Date(report.created_at);
              const updatedDate = new Date(report.updated_at);
              const displayDate = isNaN(createdDate.getTime()) ? report.created_at : format(createdDate, 'MMM d, yyyy');
              const displayUpdate = isNaN(updatedDate.getTime()) ? report.updated_at : format(updatedDate, 'MMM d, yyyy');

              // SYNC: Use stored AI probability if available
              let riskScore = calculateRiskScore(report.title, report.description || "", report.category);
              if (report.priority && report.priority.includes('%')) {
                riskScore = parseInt(report.priority.replace('%', ''));
              }

              return (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                >
                  <Card className="rounded-2xl p-6 hover:shadow-md transition-all border-border/60">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-xs font-mono font-medium text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-md">
                            {report.complaint_id}
                          </span>
                          <Badge variant="secondary" className={`text-[10px] uppercase tracking-wider ${getRiskColor(riskScore)}`}>
                            {getRiskLabel(riskScore)} {riskScore}%
                          </Badge>
                        </div>
                        <h3 className="font-semibold text-foreground text-lg leading-tight">{report.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{formatCategory(report.category)}</p>
                        <Link 
                          to={`/view-report/${report.id}`} 
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-3"
                        >
                          View details & AI insight <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                      <div className="sm:text-right shrink-0">
                        <p className="text-xs text-muted-foreground mb-1">Filed {displayDate}</p>
                        <p className="text-xs text-muted-foreground flex items-center sm:justify-end gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Updated {displayUpdate}
                        </p>
                      </div>
                    </div>

                    <ProgressTracker currentStatus={report.status as Status || "received"} />
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default DashboardPage;
