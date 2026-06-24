import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { FileText, BarChart3, AlertTriangle, ArrowRight, Shield, HeartHandshake, ShieldCheck, Clock, Bell, Phone, Activity, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};



const StudentHomePage = () => {
  const { user, profile } = useAuth();

  const { data: reportStats, isLoading } = useQuery({
    queryKey: ['my-grievances-stats', user?.id],
    queryFn: async () => {
      if (!user) return { total: 0, active: 0, resolved: 0, avgRes: "N/A", timeline: [] };
      
      const { data: grievances, error } = await supabase.from('grievances').select('*').eq('user_id', user.id);
      if (error) throw error;

      const { data: allResolved } = await supabase.from('grievances').select('created_at, updated_at').eq('status', 'resolved');
      let avgResLabel = "N/A";
      if (allResolved && allResolved.length > 0) {
        const totalDays = allResolved.reduce((acc, g) => {
          const created = new Date(g.created_at);
          const updated = new Date(g.updated_at);
          return acc + (updated.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        }, 0);
        avgResLabel = `${(totalDays / allResolved.length).toFixed(1)} days`;
      }

      const recentGrievances = grievances
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        .slice(0, 3);

      const dynamicTimeline = recentGrievances.map(g => ({
        id: g.id,
        title: `Report #${g.complaint_id} updated`,
        time: format(new Date(g.updated_at), 'MMM d, p'),
        status: g.status === 'resolved' ? 'completed' : 'pending'
      }));

      return {
        total: grievances.length,
        active: grievances.filter(r => r.status !== 'resolved' && r.status !== 'dismissed').length,
        resolved: grievances.filter(r => r.status === 'resolved').length,
        avgRes: avgResLabel,
        timeline: dynamicTimeline
      };
    },
    enabled: !!user,
  });

  const { data: announcements = [], isLoading: loadingAnnouncements } = useQuery({
    queryKey: ['announcements'],
    queryFn: async () => {
      const { data, error } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  const { data: contacts = [], isLoading: loadingContacts } = useQuery({
    queryKey: ['key_contacts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('key_contacts').select('*').order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  const rawName = profile?.full_name || user?.user_metadata?.full_name || user?.email || "Student";
  const nameBase = rawName.split("@")[0].split(" ")[0].toLowerCase();
  const firstName = nameBase.charAt(0).toUpperCase() + nameBase.slice(1);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-background pb-16 text-left">
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[100px] transform translate-x-1/3 -translate-y-1/3 pointer-events-none animate-pulse-slow" />
      <div className="fixed bottom-0 left-0 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[120px] transform -translate-x-1/3 translate-y-1/3 pointer-events-none" />

      <div className="container mx-auto px-4 py-8 max-w-[1400px] relative z-10">
        <motion.div initial="hidden" animate="show" variants={container} className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <motion.div variants={item} className="xl:col-span-2 group">
              <div className="h-full rounded-3xl bg-card border border-border/50 p-8 sm:p-10 relative overflow-hidden transition-all duration-500 hover:border-primary/30 hover:shadow-2xl hover:shadow-primary/10">
                <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-primary/5 opacity-50" />
                <div className="relative z-10 font-serif">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold tracking-wide uppercase mb-6 backdrop-blur-md border border-primary/20">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Secure Portal
                  </div>
                  <h1 className="text-4xl sm:text-5xl lg:text-5xl font-bold text-foreground leading-[1.1] mb-3">
                    Welcome back,<br />
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-blue-500 to-primary background-animate block mt-1">
                      {firstName}
                    </span>
                  </h1>
                  <p className="text-muted-foreground text-base max-w-md leading-relaxed mt-4">
                    Your central hub for campus safety and grievance tracking. Everything you need is right here.
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div variants={item} className="h-full font-serif">
              <div className="h-full rounded-3xl bg-gradient-to-br from-primary to-blue-600 p-1">
                <div className="w-full h-full rounded-[23px] bg-background/90 backdrop-blur-xl p-8 flex flex-col justify-between items-center text-center group hover:bg-background/80 transition-colors">
                  <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
                    <AlertTriangle className="w-8 h-8 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-foreground mb-2 font-serif">Need Help Now?</h3>
                    <p className="text-sm text-muted-foreground mb-6">Instantly file a report and chat securely with the grievance committee.</p>
                  </div>
                  <Link to="/report" className="w-full">
                    <Button className="w-full h-12 rounded-xl text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all">
                      <FileText className="w-4 h-4 mr-2" />
                      File a New Report
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <motion.div variants={item} className="relative group overflow-hidden rounded-3xl glass-card border border-border/50 hover:border-warning/50 transition-colors p-6 flex flex-col justify-between h-40">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-warning/20 rounded-full blur-2xl group-hover:bg-warning/30 transition-colors" />
              <div className="flex justify-between items-start"><div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center"><Clock className="w-5 h-5 text-warning" /></div></div>
              <div className="relative z-10">
                <p className="text-4xl font-bold text-foreground font-serif tracking-tight mb-1">
                  {isLoading ? "..." : reportStats?.active || 0}
                </p>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Active Reports</h3>
              </div>
            </motion.div>

            <motion.div variants={item} className="relative group overflow-hidden rounded-3xl glass-card border border-border/50 hover:border-success/50 transition-colors p-6 flex flex-col justify-between h-40">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-success/20 rounded-full blur-2xl group-hover:bg-success/30 transition-colors" />
              <div className="flex justify-between items-start"><div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center"><ShieldCheck className="w-5 h-5 text-success" /></div></div>
              <div className="relative z-10">
                <p className="text-4xl font-bold text-foreground font-serif tracking-tight mb-1">
                  {isLoading ? "..." : reportStats?.resolved || 0}
                </p>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Resolved Issues</h3>
              </div>
            </motion.div>

            <motion.div variants={item} className="xl:col-span-2 h-40">
              <Link to="/dashboard" className="block h-full outline-none rounded-3xl">
                <div className="h-full rounded-3xl bg-card border border-border/50 p-6 flex items-center gap-6 group hover:border-primary/40 hover:bg-muted/30 transition-all text-left">
                  <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:-rotate-3 transition-transform duration-300">
                    <BarChart3 className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-foreground mb-1 group-hover:text-primary transition-colors font-serif">Track My Reports</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">Check real-time status and faculty updates on your submitted grievances.</p>
                  </div>
                  <div className="hidden sm:flex w-10 h-10 rounded-full bg-background items-center justify-center shrink-0 border border-border group-hover:bg-primary transition-colors">
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary-foreground" />
                  </div>
                </div>
              </Link>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
            <motion.div variants={item} className="rounded-3xl bg-card/60 border border-border/50 backdrop-blur-md overflow-hidden flex flex-col h-[350px]">
              <div className="p-5 border-b border-border/50 flex items-center gap-3 bg-muted/20">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center"><Bell className="w-4 h-4 text-primary" /></div>
                <h2 className="font-semibold text-foreground">Campus Announcements</h2>
              </div>
              <div className="flex-1 overflow-y-auto min-h-0 pr-2 pb-4 space-y-4 custom-scrollbar">
                {loadingAnnouncements ? (
                  <div className="text-center p-4 text-muted-foreground text-sm">Loading announcements...</div>
                ) : announcements.length === 0 ? (
                  <div className="text-center p-4 text-muted-foreground text-sm">No announcements at this time.</div>
                ) : (
                  announcements.map((ann) => (
                    <motion.div key={ann.id} variants={item} className="group p-4 rounded-2xl bg-muted/30 border border-border/50 hover:bg-muted/50 hover:border-border transition-all">
                      <div className="flex justify-between items-start mb-1.5">
                        <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors text-[15px]">{ann.title}</h4>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{ann.description}</p>
                      <p className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider">{ann.date_label}</p>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>

            <motion.div variants={item} className="rounded-3xl bg-card/60 border border-border/50 backdrop-blur-md p-5 flex flex-col h-[350px] justify-between">
              <div>
                <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2 font-serif"><Phone className="w-4 h-4 text-primary" /> Key Contacts</h2>
                <div className="space-y-2">
                  {loadingContacts ? (
                    <div className="text-center p-4 text-muted-foreground text-sm">Loading contacts...</div>
                  ) : contacts.map((contact) => (
                    <motion.div key={contact.id} variants={item} className="flex items-center justify-between p-3.5 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                      <span className="font-medium text-foreground text-sm">{contact.name}</span>
                      <span className="text-sm text-muted-foreground font-mono bg-background px-2 py-1 rounded-md border">{contact.phone}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-border/50">
                <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-widest text-[10px] font-bold">System Metrics</h2>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-foreground font-serif">{isLoading ? "..." : reportStats?.avgRes || "N/A"}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Average Resolution Time</p>
                  </div>
                  <div className="w-12 h-12 rounded-full border-[4px] border-primary/20 flex items-center justify-center"><Activity className="w-5 h-5 text-primary" /></div>
                </div>
              </div>
            </motion.div>

            <motion.div variants={item} className="rounded-3xl bg-card/60 border border-border/50 backdrop-blur-md flex flex-col h-[350px]">
               <div className="p-5 border-b border-border/50 flex items-center gap-3 bg-muted/20">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center"><Activity className="w-4 h-4 text-primary" /></div>
                <h2 className="font-semibold text-foreground">Recent Activity</h2>
              </div>
              <div className="flex-1 p-5 overflow-hidden">
                <div className="space-y-6 relative before:absolute before:inset-0 before:ml-2.5 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-border before:to-transparent">
                  {(!reportStats?.timeline || reportStats.timeline.length === 0) ? (
                    <p className="text-xs text-muted-foreground italic pl-6 pt-2">No recent activity detected.</p>
                  ) : (
                    reportStats.timeline.map((step: any) => (
                      <div key={step.id} className="relative flex items-center group">
                        <div className="flex items-center justify-center w-5 h-5 rounded-full border border-background bg-primary text-primary-foreground shadow z-10">
                          {step.status === 'completed' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        </div>
                        <div className="ml-4 p-3 rounded-xl border glass-card flex-1 bg-background/50 backdrop-blur-sm">
                          <h4 className="font-bold text-xs text-foreground">{step.title}</h4>
                          <time className="text-[10px] font-medium text-muted-foreground uppercase">{step.time}</time>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default StudentHomePage;
