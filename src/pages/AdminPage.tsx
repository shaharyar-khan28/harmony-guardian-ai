import { motion } from "framer-motion";
import { useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { BarChart3, AlertTriangle, TrendingUp, Users, Clock, MapPin, FileText, History, Brain, MessageSquare, GraduationCap, CalendarDays, Loader2, BarChart2, Lock, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { adminDepartments } from "@/config/adminDepartments";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, subMonths } from "date-fns";

const hostelDepartments = ["hostel"];

const AdminPage = () => {
  const { deptId } = useParams<{ deptId: string }>();
  const navigate = useNavigate();
  const { facultyLoginType, profile, isLoading: authLoading } = useAuth();
  
  // Hard Isolation: Redirect if admin tries to access a different department via URL
  useEffect(() => {
    if (!authLoading && profile?.department && deptId && deptId !== "superadmin" && deptId !== profile.department) {
      navigate(`/admin/${profile.department}`, { replace: true });
    }
  }, [profile, deptId, authLoading, navigate]);

  const dept = adminDepartments.find((d) => d.id === deptId);
  const isHead = facultyLoginType === "head" && deptId !== "security" && deptId !== "antiragging";
  const hasHeadFeatures = isHead || deptId === "security" || deptId === "antiragging";
  const isSuperAdmin = deptId === "superadmin";
  const isHostel = hostelDepartments.includes(deptId || "");

  const { data: grievances, isLoading } = useQuery({
    queryKey: ['dept-grievances-stats', deptId],
    queryFn: async () => {
      let query = supabase.from('grievances').select('*');
      if (deptId !== "superadmin") {
        query = query.eq('department', deptId);
      }
      const { data, error } = await query;
      if (error) throw error;

      // Filter out head-only complaints for regular faculty at data level
      if (facultyLoginType === "faculty") {
        return data.filter(g => g.sent_to !== "head");
      }
      return data;
    },
    enabled: !!deptId
  });

  if (!dept) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-serif font-semibold text-foreground mb-4">Department not found</h1>
        <Link to="/admin" className="text-primary underline">Back to Admin Portal</Link>
      </div>
    );
  }

  // Calculate Real Statistics
  const totalReports = grievances?.length || 0;
  const activeCases = grievances?.filter(g => g.status !== "resolved").length || 0;
  const resolvedCases = grievances?.filter(g => g.status === "resolved") || [];
  
  let avgResDays = "N/A";
  if (resolvedCases.length > 0) {
    const totalDays = resolvedCases.reduce((acc, g) => {
      const created = new Date(g.created_at);
      const updated = new Date(g.updated_at);
      return acc + (updated.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
    }, 0);
    avgResDays = `${(totalDays / resolvedCases.length).toFixed(1)} days`;
  }

  const facultyStats = [
    { label: "Total Reports", value: totalReports.toString(), icon: BarChart3, change: "+0%" },
    { label: "Avg Resolution", value: avgResDays, icon: Clock, change: "Real-time" },
  ];

  const headStats = [
    { label: "Total Reports", value: totalReports.toString(), icon: BarChart3, change: "Overall" },
    { label: "Avg Resolution", value: avgResDays, icon: Clock, change: "Efficiency" },
    { label: "Active Cases", value: activeCases.toString(), icon: AlertTriangle, change: "Need Attention" },
    { label: "Students Involved", value: totalReports.toString(), icon: Users, change: "Total Users" },
  ];

  // Specific Stats for the new Admin view
  const adminStats = [
    { label: "Total Reports", value: totalReports.toString(), icon: BarChart3, change: "Overall" },
    { label: "Avg Resolution", value: avgResDays, icon: Clock, change: "Efficiency" },
    { label: "Active Cases", value: activeCases.toString(), icon: AlertTriangle, change: "Current" },
    { label: "Students Engaged", value: totalReports.toString(), icon: Users, change: "Total" },
  ];

  // Pie Chart Data: Resolution Status
  const statusCounts = grievances?.reduce((acc: any, g) => {
    const status = g.status.toLowerCase();
    if (status === "resolved") acc.resolved++;
    else if (status === "pending") acc.pending++;
    else acc.inProgress++;
    return acc;
  }, { resolved: 0, pending: 0, inProgress: 0 }) || { resolved: 0, pending: 0, inProgress: 0 };
  
  if (statusCounts.resolved === 0 && statusCounts.pending === 0 && statusCounts.inProgress === 0) {
    statusCounts.resolved = 0;
    statusCounts.pending = 0;
    statusCounts.inProgress = 0;
  }

  const pieData = [
    { name: "Resolved", value: statusCounts.resolved, color: "hsl(152, 60%, 40%)" },
    { name: "In Progress", value: statusCounts.inProgress, color: "hsl(174, 60%, 32%)" },
    { name: "Pending", value: statusCounts.pending, color: "hsl(38, 92%, 50%)" },
  ];

  // Month Trend
  const last6Months = Array.from({ length: 6 }).map((_, i) => subMonths(new Date(), i)).reverse();
  let trendData = last6Months.map(monthDate => {
    const monthLabel = format(monthDate, "MMM");
    const count = grievances?.filter(g => {
      const d = new Date(g.created_at);
      return d.getMonth() === monthDate.getMonth() && d.getFullYear() === monthDate.getFullYear();
    }).length || 0;
    return { month: monthLabel, reports: count };
  });

  // Do not show fake data for the bar chart if real data is empty
  if (trendData.every(t => t.reports === 0)) {
    trendData = trendData.map(t => ({ ...t, reports: 0 }));
  }

  let yearData = [
    { year: "1st Year", grievances: 0 },
    { year: "2nd Year", grievances: 0 },
    { year: "3rd Year", grievances: 0 },
    { year: "4th Year", grievances: 0 },
  ];

  if (totalReports === 0) {
    yearData = [
      { year: "1st Year", grievances: 0 },
      { year: "2nd Year", grievances: 0 },
      { year: "3rd Year", grievances: 0 },
      { year: "4th Year", grievances: 0 },
    ];
  }

  // Grievances by Department (For Super Admin)
  const deptCounts = grievances?.reduce((acc: Record<string, number>, g) => {
    if (g.department) {
      acc[g.department] = (acc[g.department] || 0) + 1;
    }
    return acc;
  }, {}) || {};

  let deptChartData = Object.entries(deptCounts)
    .map(([id, count]) => {
      const d = adminDepartments.find(x => x.id === id);
      return { dept: d ? d.shortName : id.toUpperCase(), count };
    })
    .sort((a, b) => b.count - a.count);
    
  if (deptChartData.length === 0) {
    deptChartData = adminDepartments.filter(d => d.id !== 'superadmin').map(d => ({ dept: d.shortName, count: 0 }));
  }

  const getRoleLabel = () => {
    if (isSuperAdmin) return "Admin";
    if (deptId === "security" || deptId === "antiragging") return "Officer";
    if (isHead) return isHostel ? "Chief Hostel Warden" : "Head";
    return isHostel ? "Warden" : "Faculty";
  };

  const getHeaderTitle = () => {
    if (isSuperAdmin) return "Admin";
    if (deptId === "security") return "Campus Security Department";
    if (deptId === "antiragging") return "Anti-Ragging Committee";
    if (isHostel) {
      return dept.name;
    }
    return `${dept?.name || "Department"} Department`;
  };

  // Dynamic Hotspots from real Location data
  const locationCounts = grievances?.reduce((acc: Record<string, number>, g) => {
    if (g.location) {
      acc[g.location] = (acc[g.location] || 0) + 1;
    }
    return acc;
  }, {}) || {};

  const hotspots = Object.entries(locationCounts)
    .map(([location, count]) => ({
      location,
      issues: count,
      type: "Recent Reports"
    }))
    .sort((a, b) => b.issues - a.issues)
    .slice(0, 4);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  const statsToRender = isSuperAdmin ? adminStats : (hasHeadFeatures ? headStats : facultyStats);

  return (
    <div className="container mx-auto px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${dept.color}20` }}>
              <dept.icon className="w-5 h-5" style={{ color: dept.color }} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-serif font-bold text-foreground">
                {getHeaderTitle()}
              </h1>
              <p className="text-muted-foreground text-sm">
                {isSuperAdmin 
                  ? "Admin — institutional analytics, risk & management."
                  : isHead
                    ? `${getRoleLabel()} — full departmental analytics, risk & management.`
                    : `${getRoleLabel()} dashboard — complaints, audit logs & stats.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-3">
            <Badge variant="secondary" className="text-xs">
              Logged in as: {getRoleLabel()}
            </Badge>
          </div>
        </div>

        {/* Stats */}
        <div className={`grid grid-cols-2 ${(hasHeadFeatures || isSuperAdmin) ? "lg:grid-cols-4" : ""} gap-4 mb-8`}>
          {statsToRender.map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <stat.icon className="w-5 h-5 text-muted-foreground" />
                  <Badge variant="secondary" className="text-xs bg-success/10 text-success">{stat.change}</Badge>
                </div>
                <p className="text-2xl font-serif font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Super Admin specific layout */}
        {isSuperAdmin ? (
          <>
            <Link to={`/admin/${deptId}/analytics`}>
              <Card className="rounded-2xl p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer group mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Brain className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-serif font-semibold text-sm text-foreground group-hover:text-primary transition-colors">Institutional Analytics & Risk</p>
                    <p className="text-xs text-muted-foreground">Admin complaint analysis, predictions, safety score</p>
                  </div>
                </div>
              </Card>
            </Link>

            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              <Card className="rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <h3 className="font-serif text-lg font-semibold text-foreground">Institutional Resolution Status</h3>
                </div>
                <div className="flex items-center gap-8">
                  <ResponsiveContainer width={160} height={160}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" strokeWidth={0}>
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-3">
                    {pieData.map((entry) => (
                      <div key={entry.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                        <span className="text-sm text-foreground">{entry.name}</span>
                        <span className="text-sm font-semibold text-foreground ml-auto">{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              <Card className="rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <CalendarDays className="w-5 h-5 text-primary" />
                  <h3 className="font-serif text-lg font-semibold text-foreground">Grievance by Year</h3>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={yearData}>
                    <XAxis dataKey="year" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                    <YAxis axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                    <Tooltip cursor={{fill: "hsl(var(--muted)/0.5)"}} contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                    <Bar dataKey="grievances" fill={dept.color} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>

            <Card className="rounded-2xl p-6 mb-8">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h3 className="font-serif text-lg font-semibold text-foreground">Report Trend by Month</h3>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trendData}>
                  <XAxis dataKey="month" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                  <YAxis axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                  <Tooltip cursor={{fill: "hsl(var(--muted)/0.5)"}} contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                  <Bar dataKey="reports" fill={dept.color} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <BarChart2 className="w-5 h-5 text-primary" />
                <h3 className="font-serif text-lg font-semibold text-foreground">Grievances by Department</h3>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={deptChartData}>
                  <XAxis dataKey="dept" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                  <YAxis axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                  <Tooltip cursor={{fill: "hsl(var(--muted)/0.5)"}} contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                  <Bar dataKey="count" fill={dept.color} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </>
        ) : (
          /* Normal Faculty / Head Layout */
          <>
            {/* Quick links: Complaints (both) & Audit Logs (Head/Admin only) */}
            <div className={`grid ${hasHeadFeatures || isSuperAdmin ? "sm:grid-cols-2" : "grid-cols-1"} gap-4 mb-8`}>
              <Link to={`/admin/${deptId}/complaints`}>
                <Card className="rounded-2xl p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-urgent/10 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-urgent" />
                    </div>
                    <div>
                      <p className="font-serif font-semibold text-sm text-foreground group-hover:text-primary transition-colors">Departmental Grievances / Complaints</p>
                      <p className="text-xs text-muted-foreground">View & manage {dept.shortName} grievances</p>
                    </div>
                  </div>
                </Card>
              </Link>
              {isHead && (
                <Link to={`/admin/${deptId}/complaints?filter=head`}>
                  <Card className="rounded-2xl p-5 border-urgent/30 bg-urgent/5 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-urgent/20 flex items-center justify-center">
                        <Lock className="w-5 h-5 text-urgent" />
                      </div>
                      <div>
                        <p className="font-serif font-semibold text-sm text-urgent group-hover:text-urgent/80 transition-colors">Confidential Head-Only Grievances</p>
                        <p className="text-[10px] text-muted-foreground">Private reports sent directly to you</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              )}
              {hasHeadFeatures && !isSuperAdmin && (
                <Link to={`/admin/${deptId}/audit-logs`}>
                  <Card className="rounded-2xl p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                        <History className="w-5 h-5 text-warning" />
                      </div>
                      <div>
                        <p className="font-serif font-semibold text-sm text-foreground group-hover:text-primary transition-colors">Activity Timeline</p>
                        <p className="text-xs text-muted-foreground">View recent updates and status changes</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              )}
            </div>

            {/* Faculty-only: Chatbot */}
            {(!isHead || deptId === "security" || deptId === "antiragging") && (
              <Link to={`/admin/${deptId}/chatbot`}>
                <Card className="rounded-2xl p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer group mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-serif font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                        Student-{isHostel ? "Warden" : "Faculty"} Chatbot
                      </p>
                      <p className="text-xs text-muted-foreground">Communicate with students about grievances</p>
                    </div>
                  </div>
                </Card>
              </Link>
            )}

            {/* Head-only sections */}
            {hasHeadFeatures && (
              <>
                <Link to={`/admin/${deptId}/analytics`}>
                  <Card className="rounded-2xl p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer group mb-8">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Brain className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-serif font-semibold text-sm text-foreground group-hover:text-primary transition-colors">Departmental Analytics & Risk</p>
                        <p className="text-xs text-muted-foreground">{dept.shortName} complaint analysis, predictions, safety score</p>
                      </div>
                    </div>
                  </Card>
                </Link>

                <div className="grid lg:grid-cols-2 gap-6 mb-8">
                  <Card className="rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-6">
                      <BarChart3 className="w-5 h-5 text-primary" />
                      <h3 className="font-serif text-lg font-semibold text-foreground">Departmental Resolution Status</h3>
                    </div>
                    <div className="flex items-center gap-8">
                      <ResponsiveContainer width={160} height={160}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" strokeWidth={0}>
                            {pieData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="space-y-3">
                        {pieData.map((entry) => (
                          <div key={entry.name} className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-sm text-foreground">{entry.name}</span>
                            <span className="text-sm font-semibold text-foreground ml-auto">{entry.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Card>

                  <Card className="rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-6">
                      <CalendarDays className="w-5 h-5 text-primary" />
                      <h3 className="font-serif text-lg font-semibold text-foreground">Grievance by Year</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={yearData}>
                        <XAxis dataKey="year" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                        <YAxis axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                        <Tooltip cursor={{fill: "hsl(var(--muted)/0.5)"}} contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                        <Bar dataKey="grievances" fill={dept.color} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </div>

                <Card className="rounded-2xl p-6 mb-8">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <h3 className="font-serif text-lg font-semibold text-foreground">Report Trend by Month</h3>
                  </div>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={trendData}>
                      <XAxis dataKey="month" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                      <YAxis axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                      <Tooltip cursor={{fill: "hsl(var(--muted)/0.5)"}} contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                      <Bar dataKey="reports" fill={dept.color} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                {hotspots.length > 0 && (
                  <Card className="rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-6">
                      <MapPin className="w-5 h-5 text-urgent" />
                      <h3 className="font-serif text-lg font-semibold text-foreground">{dept.shortName} Identified Hotspots</h3>
                      <Badge variant="secondary" className="ml-auto bg-urgent/10 text-urgent text-xs">AI Detected</Badge>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {hotspots.map((spot) => (
                        <div key={spot.location} className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                          <div>
                            <p className="font-medium text-foreground text-sm">{spot.location}</p>
                            <p className="text-xs text-muted-foreground">{spot.type}</p>
                          </div>
                          <Badge variant="outline" className="text-xs">{spot.issues} issues</Badge>
                        </div>
                      ))}
                    </div>
                   </Card>
                )}
              </>
            )}
          </>
        )}

        {/* Student Feedback Feed */}
        {!isSuperAdmin && (
          <div className="mt-12 border-t border-border/40 pt-8">
            <div className="flex items-center gap-2 mb-6">
              <Star className="w-5 h-5 text-success fill-success/20" />
              <h3 className="font-serif text-lg font-bold text-foreground">Recent Student Feedback</h3>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {grievances
                ?.filter((g: any) => g.rating !== null && g.rating !== undefined)
                .sort((a: any, b: any) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
                .slice(0, 6)
                .map((g: any) => (
                  <Card key={g.id} className="p-5 rounded-2xl bg-success/5 border-success/20 hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map(s => (
                          <Star key={s} className={`w-3.5 h-3.5 ${s <= (g.rating || 0) ? "fill-success text-success" : "text-muted-foreground/30"}`} />
                        ))}
                      </div>
                      <Badge variant="outline" className="text-[9px] uppercase font-mono">{g.complaint_id}</Badge>
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1 truncate">{g.title}</p>
                    <p className="text-xs text-muted-foreground italic line-clamp-2">"{g.feedback_comment || "No comment provided."}"</p>
                  </Card>
                ))}
              {(!grievances || grievances.filter((g: any) => g.rating !== null && g.rating !== undefined).length === 0) && (
                <div className="col-span-full p-8 text-center text-muted-foreground border border-dashed rounded-2xl">
                  No feedback received yet from students.
                </div>
              )}
            </div>
          </div>
        )}

      </motion.div>
    </div>
  );
};

export default AdminPage;
