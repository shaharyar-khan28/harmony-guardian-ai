import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, History, Shield, Eye, Edit3, Trash2, UserCheck, Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminDepartments } from "@/config/adminDepartments";
import { useAuth } from "@/contexts/AuthContext";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const typeIcons: Record<string, React.ReactNode> = {
  view: <Eye className="w-4 h-4 text-muted-foreground" />,
  edit: <Edit3 className="w-4 h-4 text-warning" />,
  delete: <Trash2 className="w-4 h-4 text-urgent" />,
  approve: <UserCheck className="w-4 h-4 text-success" />,
  export: <Download className="w-4 h-4 text-primary" />,
  identity_reveal: <Shield className="w-4 h-4 text-urgent" />,
  message: <Eye className="w-4 h-4 text-primary" />,
};

const typeBadge: Record<string, string> = {
  view: "bg-muted text-muted-foreground",
  edit: "bg-warning/10 text-warning",
  delete: "bg-urgent/10 text-urgent",
  approve: "bg-success/10 text-success",
  export: "bg-primary/10 text-primary",
  identity_reveal: "bg-urgent/10 text-urgent",
  message: "bg-primary/10 text-primary",
};

const AuditLogsPage = () => {
  const { deptId: paramDeptId } = useParams<{ deptId: string }>();
  const { selectedDepartment } = useAuth();
  const deptId = paramDeptId || selectedDepartment || "cse";
  const dept = adminDepartments.find(d => d.id === deptId);
  const deptName = dept?.name || "Department";
  const deptShortName = dept?.shortName || "Dept";
  const deptColor = dept?.color || "hsl(174, 60%, 32%)";

  const { data: rawLogs = [], isLoading } = useQuery({
    queryKey: ['audit-logs', deptId],
    queryFn: async () => {
      let query = supabase
        .from('audit_logs')
        .select('*');

      if (deptId !== "superadmin") {
        query = query.eq('department', deptId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    }
  });

  const logs = rawLogs.map(log => {
    let userRole = log.user_id ? "Faculty/Admin" : "System";
    let cleanAction = log.action;

    // Extract [Role] prefix if it exists
    const roleMatch = log.action.match(/^\[(.*?)\] (.*)/);
    if (roleMatch) {
      userRole = roleMatch[1];
      cleanAction = roleMatch[2];
    }

    return {
      id: log.id,
      type: cleanAction.toLowerCase().includes("status") || cleanAction.toLowerCase().includes("priority") ? "edit" : "view",
      user: userRole,
      action: cleanAction,
      timestamp: new Date(log.created_at).toLocaleString(),
      ip: log.ip_address || "Internal System"
    };
  });
  const backLink = `/admin/${deptId}`;

  return (
    <div className="container mx-auto px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Link to={backLink} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${deptColor}20` }}>
                {dept && <dept.icon className="w-5 h-5" style={{ color: deptColor }} />}
              </div>
              <h1 className="text-3xl font-serif font-semibold text-foreground">{deptShortName} Activity Timeline</h1>
            </div>
            <p className="text-muted-foreground text-sm">View recent status updates, priority overrides, and timeline changes for {deptShortName}.</p>
          </div>

        </div>

        {/* Filters */}
        <Card className="rounded-2xl p-4 mb-6">
          <div className="flex flex-wrap gap-3">
            <Input placeholder={`Search ${deptShortName} actions...`} className="rounded-xl max-w-xs" />
            <Select>
              <SelectTrigger className="rounded-xl w-[180px]">
                <SelectValue placeholder="Action type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="view">View</SelectItem>
                <SelectItem value="edit">Edit / Override</SelectItem>
                <SelectItem value="delete">Delete</SelectItem>
                <SelectItem value="approve">Approve</SelectItem>
                <SelectItem value="identity_reveal">Identity Reveal</SelectItem>
                <SelectItem value="export">Export</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Identity reveal warning */}
        <div className="p-3 rounded-xl bg-urgent/5 border border-urgent/20 mb-6 flex items-center gap-3">
          <Shield className="w-5 h-5 text-urgent shrink-0" />
          <p className="text-xs text-foreground">
            <span className="font-medium">Privacy Notice:</span> Identity reveals are highlighted and require legal justification. All reveal actions trigger automatic compliance review.
          </p>
        </div>

        {/* Logs Table */}
        <Card className="rounded-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Type</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead className="w-[120px]">IP Address</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id} className={log.type === "identity_reveal" ? "bg-urgent/5" : ""}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {typeIcons[log.type]}
                      <Badge className={`text-xs ${typeBadge[log.type]}`}>{log.type.replace("_", " ")}</Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-medium text-foreground">{log.user}</TableCell>
                  <TableCell className="text-sm text-foreground">{log.action}</TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{log.timestamp}</TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">{log.ip}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <p className="text-xs text-muted-foreground text-center mt-4">
          🔒 {deptShortName} activity history is securely logged and immutable.
        </p>
      </motion.div>
    </div>
  );
};

export default AuditLogsPage;
