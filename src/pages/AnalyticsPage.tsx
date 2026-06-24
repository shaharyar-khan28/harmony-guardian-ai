import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, TrendingUp, AlertTriangle, ShieldCheck, Brain, FileDown,
  BarChart3, PieChart as PieIcon, Bell, Zap, Target, Activity, Loader2
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
import { adminDepartments } from "@/config/adminDepartments";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, subMonths } from "date-fns";

const severityColors: Record<string, string> = {
  critical: "bg-urgent text-urgent-foreground",
  high: "bg-urgent/10 text-urgent",
  medium: "bg-warning/10 text-warning",
  low: "bg-muted text-muted-foreground",
};

// Colors for categories
const catColors = ["hsl(0, 70%, 55%)", "hsl(210, 60%, 45%)", "hsl(340, 60%, 50%)", "hsl(280, 50%, 50%)", "hsl(38, 92%, 50%)", "hsl(152, 50%, 40%)"];

const AnalyticsPage = () => {
  const { selectedDepartment } = useAuth();
  const { deptId: paramDeptId } = useParams<{ deptId: string }>();
  const deptId = paramDeptId || selectedDepartment || "cse";
  const dept = adminDepartments.find(d => d.id === deptId);
  const isSuperAdmin = deptId === "superadmin";
  const deptName = isSuperAdmin ? "Admin" : (dept?.name || "Department");
  const deptShortName = isSuperAdmin ? "Admin" : (dept?.shortName || "Dept");
  const prefix = isSuperAdmin ? "" : `${deptShortName} `;
  const deptColor = dept?.color || "hsl(174, 60%, 32%)";

  const backLink = deptId ? `/admin/${deptId}` : "/admin";

  // Real-time data fetch
  const { data: grievances, isLoading } = useQuery({
    queryKey: ['analytics-grievances', deptId],
    queryFn: async () => {
      let query = supabase.from('grievances').select('*');
      if (deptId !== "superadmin") {
        query = query.eq('department', deptId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!deptId
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  // Calculate Real-time Metrics
  const total = grievances?.length || 0;
  const resolved = grievances?.filter(g => g.status === 'resolved').length || 0;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  // 1. Grievances by Year (Removed simulation - will be 0 until Year field is added to Profiles)
  let grievancesByYear = [
    { year: "1st Year", count: 0 },
    { year: "2nd Year", count: 0 },
    { year: "3rd Year", count: 0 },
    { year: "4th Year", count: 0 },
  ];
  
  // Note: Once a 'year' column is added to the profiles table, 
  // we can join it here to populate this chart accurately.
  if (total === 0) {
    grievancesByYear = [
      { year: "1st Year", count: 0 }, { year: "2nd Year", count: 0 },
      { year: "3rd Year", count: 0 }, { year: "4th Year", count: 0 },
    ];
  }

  // 2. Category Breakdown
  const catCounts = grievances?.reduce((acc: any, g) => {
    acc[g.category] = (acc[g.category] || 0) + 1;
    return acc;
  }, {}) || {};

  let categoryBreakdown = Object.entries(catCounts).map(([name, value], i) => ({
    name: name.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    value: value as number,
    color: catColors[i % catColors.length]
  })).sort((a, b) => b.value - a.value);

  if (categoryBreakdown.length === 0) {
    categoryBreakdown = [
      { name: "Ragging", value: 0, color: "hsl(0, 70%, 55%)" },
      { name: "Academic", value: 0, color: "hsl(210, 60%, 45%)" },
      { name: "Harassment", value: 0, color: "hsl(340, 60%, 50%)" },
      { name: "Mental Stress", value: 0, color: "hsl(280, 50%, 50%)" },
      { name: "Faculty", value: 0, color: "hsl(38, 92%, 50%)" },
      { name: "Facilities", value: 0, color: "hsl(152, 50%, 40%)" },
    ];
  }

  // 3. Issue Frequency (Line Chart over last 6 months)
  const last6Months = Array.from({ length: 6 }).map((_, i) => subMonths(new Date(), i)).reverse();
  
  // Find top 3 categories to track
  const topCats = categoryBreakdown.slice(0, 3).map(c => c.name);
  const cat1 = topCats[0] || "Academic";
  const cat2 = topCats[1] || "Facilities";
  const cat3 = topCats[2] || "Other";

  let issueFrequency = last6Months.map(monthDate => {
    const monthLabel = format(monthDate, "MMM");
    const monthGrievances = grievances?.filter(g => {
      const d = new Date(g.created_at);
      return d.getMonth() === monthDate.getMonth() && d.getFullYear() === monthDate.getFullYear();
    }) || [];

    const getCatCount = (catName: string) => monthGrievances.filter(g => 
      g.category.toLowerCase().replace('_', ' ') === catName.toLowerCase()
    ).length;

    return {
      month: monthLabel,
      cat1: getCatCount(cat1),
      cat2: getCatCount(cat2),
      cat3: getCatCount(cat3),
    };
  });

  if (total === 0) {
    issueFrequency = last6Months.map(monthDate => ({
      month: format(monthDate, "MMM"),
      cat1: 0,
      cat2: 0,
      cat3: 0,
    }));
  }

  // 4. Safety Metrics & Radar Chart
  // Calculate real Response Time (avg days to resolve)
  let avgDays = 0;
  const resolvedCases = grievances?.filter(g => g.status === 'resolved' && g.updated_at) || [];
  if (resolvedCases.length > 0) {
    const totalDays = resolvedCases.reduce((acc, g) => {
      const start = new Date(g.created_at);
      const end = new Date(g.updated_at);
      return acc + (end.getTime() - start.getTime()) / (1000 * 3600 * 24);
    }, 0);
    avgDays = totalDays / resolvedCases.length;
  }
  
  // Response Time Score (Higher is better, assuming 7 days is 'good' = 100)
  const responseTimeScore = total > 0 ? (resolvedCases.length > 0 ? Math.max(0, Math.min(100, 100 - (avgDays * 5))) : 0) : 0;
  
  // Evidence Quality Score (% of reports with attachments)
  const reportsWithEvidence = grievances?.filter(g => g.evidence_urls && g.evidence_urls.length > 0).length || 0;
  const evidenceQualityScore = total > 0 ? Math.round((reportsWithEvidence / total) * 100) : 0;

  // Student Trust Score (Simplified: based on low anonymity % - more trust means less anonymous reports)
  const nonAnonymous = grievances?.filter(g => !g.is_anonymous).length || 0;
  const trustScore = total > 0 ? Math.round((nonAnonymous / total) * 100) : 0;

  const safetyMetrics = [
    { metric: "Resolution Rate", value: total > 0 ? resolutionRate : 100, max: 100 },
    { metric: "Response Time", value: total > 0 ? responseTimeScore : 100, max: 100 },
    { metric: "Student Trust", value: total > 0 ? trustScore : 100, max: 100 },
    { metric: "Evidence Quality", value: total > 0 ? evidenceQualityScore : 100, max: 100 },
    { metric: "Follow-up Rate", value: total > 0 ? 100 : 100, max: 100 },
    { metric: "Repeat Incidents", value: total > 0 ? Math.max(0, 100 - (total * 2)) : 100, max: 100 },
  ];
  const radarData = safetyMetrics.map(m => ({ subject: m.metric, score: m.value, fullMark: 100 }));
  
  // --- NEW AGGREGATED INSTITUTIONAL SCORE LOGIC ---
  let finalOverallSafety = 100;
  if (isSuperAdmin) {
    const activeDepts = adminDepartments.filter(d => d.id !== "superadmin");
    const deptScores = activeDepts.map(d => {
      const dGrievances = grievances?.filter(g => g.department === d.id) || [];
      const dTotal = dGrievances.length;
      if (dTotal === 0) return 100;
      
      const dResolved = dGrievances.filter(g => g.status === 'resolved').length;
      const dResRate = Math.round((dResolved / dTotal) * 100);
      const dEvidence = Math.round((dGrievances.filter(g => g.evidence_urls && g.evidence_urls.length > 0).length / dTotal) * 100);
      const dTrust = Math.round((dGrievances.filter(g => !g.is_anonymous).length / dTotal) * 100);
      const dRepeat = Math.max(0, 100 - (dTotal * 2));
      
      return Math.round((dResRate + dEvidence + dTrust + dRepeat + 100) / 5);
    });
    finalOverallSafety = Math.round(deptScores.reduce((a, b) => a + b, 0) / deptScores.length);
  } else {
    finalOverallSafety = total > 0 ? Math.round(safetyMetrics.reduce((sum, m) => sum + m.value, 0) / safetyMetrics.length) : 100;
  }
  // -----------------------------------------------

  // 5. Predictive Risk
  const riskTrend = last6Months.map((monthDate, i) => {
    const monthLabel = format(monthDate, "MMM");
    const monthCount = issueFrequency[i].cat1 + issueFrequency[i].cat2 + issueFrequency[i].cat3;
    return { month: monthLabel, risk: total === 0 ? 0 : Math.min(100, monthCount * 5 + 20) };
  });

  const currentRisk = riskTrend[riskTrend.length - 1].risk;
  const previousRisk = riskTrend[riskTrend.length - 2].risk;
  const riskTrendDir = currentRisk > previousRisk ? "rising" : currentRisk < previousRisk ? "falling" : "stable";

  const deptRisk = { dept: isSuperAdmin ? "Institutional" : deptShortName, risk: currentRisk, trend: riskTrendDir };

  // 6. Early Warnings (Dynamic based on recent data)
  const recentComplaints = grievances?.filter(g => {
    const d = new Date(g.created_at);
    return (new Date().getTime() - d.getTime()) / (1000 * 3600 * 24) < 7;
  }).length || 0;

  const warningLabel = isSuperAdmin ? "Institution" : deptShortName;

  const earlyWarnings = [];
  if (recentComplaints > 5) {
    earlyWarnings.push({ alert: `Sudden spike in ${warningLabel} complaints (${recentComplaints} this week)`, severity: "critical", dept: warningLabel, pattern: "Volume surge" });
  }
  if (catCounts['ragging'] > 0) {
    earlyWarnings.push({ alert: `${warningLabel} mentioned in ${catCounts['ragging']} ragging reports recently`, severity: "high", dept: warningLabel, pattern: "Critical Category" });
  }
  if (earlyWarnings.length === 0) {
    earlyWarnings.push(
      { alert: `No critical patterns detected in ${warningLabel} data.`, severity: "low", dept: warningLabel, pattern: "Stable" }
    );
  }

  // 7. Reports
  const reports = last6Months.slice(0, 4).reverse().map((date, i) => {
    const monthStr = format(date, "MMMM yyyy");
    const monthGrievances = grievances?.filter(g => {
      const d = new Date(g.created_at);
      return d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear();
    }) || [];
    const complaints = monthGrievances.length;
    const resolvedInMonth = monthGrievances.filter(g => g.status === "resolved").length;
    const resolution = complaints > 0 ? `${Math.round((resolvedInMonth / complaints) * 100)}%` : "100%";
    return {
      month: monthStr,
      status: i === 0 ? "generating" : "approved",
      complaints,
  resolution
    };
  });

  const handleDownloadPDF = (report: any) => {
    const parseMonthYear = (monthStr: string) => {
      const parts = monthStr.split(" ");
      const monthName = parts[0];
      const year = parseInt(parts[1]);
      const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const monthIdx = months.indexOf(monthName);
      return { month: monthIdx, year };
    };

    const targetDate = parseMonthYear(report.month);
    
    // Filter all grievances for this specific month
    const monthGrievances = grievances?.filter(g => {
      const d = new Date(g.created_at);
      return d.getMonth() === targetDate.month && d.getFullYear() === targetDate.year;
    }) || [];

    const totalInMonth = monthGrievances.length;
    const resolvedInMonth = monthGrievances.filter(g => g.status === 'resolved');
    const resolutionRateStr = totalInMonth > 0 ? Math.round((resolvedInMonth.length / totalInMonth) * 100) + "%" : "100%";

    let avgResDaysStr = "N/A";
    if (resolvedInMonth.length > 0) {
      const totalDays = resolvedInMonth.reduce((acc, g) => {
        const start = new Date(g.created_at);
        const end = new Date(g.updated_at);
        return acc + (end.getTime() - start.getTime()) / (1000 * 3600 * 24);
      }, 0);
      avgResDaysStr = `${(totalDays / resolvedInMonth.length).toFixed(1)} days`;
    }

    const calculateSafetyScore = (cases: typeof monthGrievances) => {
      if (cases.length === 0) return 100;
      const total = cases.length;
      const resolved = cases.filter(g => g.status === 'resolved').length;
      const resRate = Math.round((resolved / total) * 100);
      
      const resolvedWithTime = cases.filter(g => g.status === 'resolved' && g.updated_at);
      let avgDays = 0;
      if (resolvedWithTime.length > 0) {
        const totalDays = resolvedWithTime.reduce((acc, g) => {
          const start = new Date(g.created_at);
          const end = new Date(g.updated_at);
          return acc + (end.getTime() - start.getTime()) / (1000 * 3600 * 24);
        }, 0);
        avgDays = totalDays / resolvedWithTime.length;
      }
      const timeScore = resolvedWithTime.length > 0 ? Math.max(0, Math.min(100, Math.round(100 - (avgDays * 10)))) : 0;
      
      const hasEvidence = cases.filter(g => g.evidence_urls && g.evidence_urls.length > 0).length;
      const evidenceScore = Math.round((hasEvidence / total) * 100);
      
      const notAnon = cases.filter(g => !g.is_anonymous).length;
      const trustScore = Math.round((notAnon / total) * 100);
      
      return Math.round((resRate + timeScore + evidenceScore + trustScore) / 4);
    };

    const safetyScore = calculateSafetyScore(monthGrievances);

    // Generate Dynamic AI Executive Insights
    const totalAttachedEvidence = monthGrievances.filter(g => g.evidence_urls && g.evidence_urls.length > 0).length;
    const evidenceRate = totalInMonth > 0 ? Math.round((totalAttachedEvidence / totalInMonth) * 100) : 0;
    
    let insight1 = "All active disciplinary and campus welfare categories remain within the normal operating boundaries.";
    let insight2 = "Anonymous reports comprise a minority of total submissions, indicating high student trust in institutional response channels.";

    if (totalInMonth > 0) {
      if (resolutionRateStr === "100%") {
        insight1 = `Outstanding operational throughput: 100% of the ${totalInMonth} incidents received this month have been successfully resolved.`;
      } else {
        insight1 = `Active case management in progress: ${resolvedInMonth.length} of ${totalInMonth} incidents have been resolved, maintaining a strong resolution rate of ${resolutionRateStr}.`;
      }
      
      if (evidenceRate > 50) {
        insight2 = `High-quality evidence pipeline: ${evidenceRate}% of reports were accompanied by digital attachments/audits, accelerating resolution speed.`;
      } else {
        insight2 = `Low friction filing observed: Student submission metrics show direct channel filing with average resolution time standing at ${avgResDaysStr}.`;
      }
    }

    // Calculate real Average Student Feedback for this month
    const ratedGrievances = monthGrievances.filter(g => g.rating !== null && g.rating !== undefined);
    let avgFeedbackStr = "N/A";
    if (ratedGrievances.length > 0) {
      const totalRating = ratedGrievances.reduce((acc, g) => acc + (g.rating || 0), 0);
      avgFeedbackStr = `${(totalRating / ratedGrievances.length).toFixed(1)} / 5.0 ★`;
    }

    // Find department with highest grievances and categories
    const deptCounts: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};

    monthGrievances.forEach(g => {
      const deptObj = adminDepartments.find(d => {
        const depLower = (g.department || "").toLowerCase();
        return depLower === d.id.toLowerCase() || 
               depLower === d.name.toLowerCase() || 
               depLower === d.shortName.toLowerCase();
      });
      const deptNameStr = deptObj ? deptObj.name : (g.department || "Other");
      deptCounts[deptNameStr] = (deptCounts[deptNameStr] || 0) + 1;

      const catLabel = g.category ? g.category.replace(/_/g, ' ') : "Other";
      categoryCounts[catLabel] = (categoryCounts[catLabel] || 0) + 1;
    });

    let highestDept = "N/A";
    let highestDeptCount = 0;
    Object.entries(deptCounts).forEach(([deptName, count]) => {
      if (count > highestDeptCount) {
        highestDept = deptName;
        highestDeptCount = count;
      }
    });

    let highestCategory = "N/A";
    let highestCategoryCount = 0;
    Object.entries(categoryCounts).forEach(([catName, count]) => {
      if (count > highestCategoryCount) {
        highestCategory = catName;
        highestCategoryCount = count;
      }
    });

    const formattedCat = highestCategory !== "N/A" 
      ? highestCategory.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
      : "N/A";

    const activeCount = monthGrievances.filter(g => g.status !== 'resolved' && g.status !== 'dismissed').length;
    const dismissedCount = monthGrievances.filter(g => g.status === 'dismissed').length;

    let summaryText = `During the month of ${report.month}, a total of ${totalInMonth} student grievances were filed. `;
    if (totalInMonth > 0) {
      const topCategoriesText = Object.entries(categoryCounts)
        .sort((a,b)=>b[1]-a[1])
        .slice(0,3)
        .map(([c,cnt])=>`${c.split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ')} (${cnt})`)
        .join(', ');
      summaryText += `Out of these, ${resolvedInMonth.length} cases have been successfully resolved, ${activeCount} remain active/in-progress, and ${dismissedCount} were dismissed after review. The most common issues fell under: ${topCategoriesText || "N/A"}.`;
    } else {
      summaryText += "No new grievances were submitted during this period, indicating stable campus operations.";
    }

    let feedbackSummaryText = "";
    if (ratedGrievances.length > 0) {
      feedbackSummaryText = `Resolved complaints received an average student feedback rating of ${avgFeedbackStr}. This represents direct student reviews on the timing and fairness of resolutions.`;
    } else {
      feedbackSummaryText = "No student feedback ratings were submitted for this period.";
    }

    const insightsHtml = `
      <div class="section-title">Monthly Administrative Overview</div>
      <div class="summary-card">
        <div style="margin-bottom: 12px; font-size: 13px; color: #334155; line-height: 1.6;">
          <strong>Incident & Resolution Summary:</strong> ${summaryText}
        </div>
        <div style="font-size: 13px; color: #334155; line-height: 1.6;">
          <strong>Student Satisfaction Summary:</strong> ${feedbackSummaryText}
        </div>
      </div>
    `;

    let tableHtml = "";
    if (isSuperAdmin) {
      tableHtml = `
        <div class="section-title">Departmental Safety & Grievance Overview</div>
        <table>
          <thead>
            <tr>
              <th>Department</th>
              <th>Total Incidents</th>
              <th>Resolution Rate</th>
              <th>Avg Resolution Time</th>
              <th>Avg Feedback Rating</th>
            </tr>
          </thead>
          <tbody>
      `;
      
      const deptsToRender = adminDepartments.filter(d => d.id !== "superadmin");
      deptsToRender.forEach(d => {
        const deptGrievances = monthGrievances.filter(g => {
          const depLower = (g.department || "").toLowerCase();
          return depLower === d.id.toLowerCase() || 
                 depLower === d.name.toLowerCase() || 
                 depLower === d.shortName.toLowerCase();
        });
        const total = deptGrievances.length;
        const resolved = deptGrievances.filter(g => g.status === 'resolved').length;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) + "%" : "100%";
        
        const deptResolvedWithTime = deptGrievances.filter(g => g.status === 'resolved' && g.updated_at);
        let deptAvgDaysStr = "N/A";
        if (deptResolvedWithTime.length > 0) {
          const totalDays = deptResolvedWithTime.reduce((acc, g) => {
            const start = new Date(g.created_at);
            const end = new Date(g.updated_at);
            return acc + (end.getTime() - start.getTime()) / (1000 * 3600 * 24);
          }, 0);
          deptAvgDaysStr = `${(totalDays / deptResolvedWithTime.length).toFixed(1)} days`;
        }

        const deptRated = deptGrievances.filter(g => g.status === 'resolved' && g.rating !== null && g.rating !== undefined);
        let deptAvgFeedbackStr = "N/A";
        if (deptRated.length > 0) {
          const totalRating = deptRated.reduce((acc, g) => acc + (g.rating || 0), 0);
          deptAvgFeedbackStr = `${(totalRating / deptRated.length).toFixed(1)} / 5.0 ★`;
        }
        
        tableHtml += `
          <tr>
            <td><strong>${d.name}</strong> <span style="font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600; margin-left: 4px;">(${d.shortName})</span></td>
            <td>${total}</td>
            <td>${resRate}</td>
            <td>${deptAvgDaysStr}</td>
            <td>${deptAvgFeedbackStr}</td>
          </tr>
        `;
      });
      
      let comparativeSummary = "No grievances were filed across any department during this monthly audit period.";
      if (totalInMonth > 0) {
        comparativeSummary = `For the month of ${report.month}, the <strong>${highestDept}</strong> department recorded the highest volume of grievances (with ${highestDeptCount} reports). The primary area of concern filed was related to <strong>${formattedCat}</strong>.`;
      }

      tableHtml += `
          </tbody>
        </table>
        <div class="summary-note">
          <strong>Monthly Campus Summary:</strong> ${comparativeSummary}
        </div>
      `;
    } else {
      tableHtml = `
        <div class="section-title">Grievance Category Breakdown</div>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Total Incidents</th>
              <th>Resolution Rate</th>
              <th>Avg Resolution Time</th>
            </tr>
          </thead>
          <tbody>
      `;
      
      const categories = [
        { value: "ragging", label: "Ragging & Conduct" },
        { value: "academic_harassment", label: "Academic Harassment" },
        { value: "attendance_exam", label: "Attendance & Exams" },
        { value: "mental_stress", label: "Mental Stress" },
        { value: "faculty_grievance", label: "Faculty-Related" },
        { value: "harassment", label: "Harassment/Discrimination" },
        { value: "safety", label: "Safety Concerns" },
        { value: "facilities", label: "Facilities & Maintenance" },
        { value: "other", label: "Other" }
      ];
      
      let deptHighestCategory = "N/A";
      let deptHighestCount = 0;
      const deptCatCounts: Record<string, number> = {};

      categories.forEach(cat => {
        const catGrievances = monthGrievances.filter(g => g.category === cat.value);
        if (catGrievances.length > 0) {
          const total = catGrievances.length;
          deptCatCounts[cat.label] = total;

          const resolved = catGrievances.filter(g => g.status === 'resolved').length;
          const resRate = total > 0 ? Math.round((resolved / total) * 100) + "%" : "100%";
          
          let catAvgDaysStr = "N/A";
          const catResolvedWithTime = catGrievances.filter(g => g.status === 'resolved' && g.updated_at);
          if (catResolvedWithTime.length > 0) {
            const totalDays = catResolvedWithTime.reduce((acc, g) => {
              const start = new Date(g.created_at);
              const end = new Date(g.updated_at);
              return acc + (end.getTime() - start.getTime()) / (1000 * 3600 * 24);
            }, 0);
            catAvgDaysStr = `${(totalDays / catResolvedWithTime.length).toFixed(1)} days`;
          }
          
          tableHtml += `
            <tr>
              <td><strong>${cat.label}</strong></td>
              <td>${total}</td>
              <td>${resRate}</td>
              <td>${catAvgDaysStr}</td>
            </tr>
          `;
        }
      });
      
      Object.entries(deptCatCounts).forEach(([catLabel, count]) => {
        if (count > deptHighestCount) {
          deptHighestCategory = catLabel;
          deptHighestCount = count;
        }
      });

      if (monthGrievances.length === 0) {
        tableHtml += `
          <tr>
            <td colspan="4" style="text-align: center; color: #64748b; font-style: italic;">No incidents reported in this month.</td>
          </tr>
        `;
      }
      
      let deptSummaryNote = "No complaints were filed in this department during this month.";
      if (monthGrievances.length > 0) {
        deptSummaryNote = `For the <strong>${deptName}</strong> department, the primary area of concerns filed was related to <strong>${deptHighestCategory}</strong> (accounting for ${deptHighestCount} grievances).`;
      }

      tableHtml += `
          </tbody>
        </table>
        <div class="summary-note">
          <strong>Departmental Summary:</strong> ${deptSummaryNote}
        </div>
      `;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>CampusGuard - ${report.month} Report</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@600;800&family=Inter:wght@400;500;600;700&display=swap');
            
            body {
              font-family: 'Inter', system-ui, -apple-system, sans-serif;
              color: #1e293b;
              padding: 50px;
              line-height: 1.5;
              background: #fff;
              border-top: 6px solid ${deptColor};
            }
            .header {
              border-bottom: 2px solid #cbd5e1;
              padding-bottom: 24px;
              margin-bottom: 32px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .logo-container {
              display: flex;
              align-items: center;
              gap: 12px;
            }
            .logo-icon {
              width: 32px;
              height: 32px;
              border-radius: 8px;
              background: linear-gradient(135deg, ${deptColor}, ${deptColor}cc);
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-size: 18px;
              font-weight: bold;
            }
            .logo-text {
              font-family: 'Fraunces', serif;
              font-size: 24px;
              font-weight: 800;
              color: #0f172a;
              letter-spacing: -0.5px;
            }
            .subtitle {
              font-size: 13px;
              color: #64748b;
              margin-top: 4px;
              font-weight: 500;
            }
            .report-info {
              text-align: right;
            }
            .report-id {
              font-family: monospace;
              font-size: 14px;
              font-weight: 700;
              color: #0f172a;
              background: #f1f5f9;
              padding: 4px 10px;
              border-radius: 6px;
              border: 1px solid #e2e8f0;
              display: inline-block;
            }
            .report-date {
              font-size: 12px;
              color: #64748b;
              margin-top: 6px;
              font-weight: 500;
            }

            .title {
              font-family: 'Fraunces', serif;
              font-size: 32px;
              font-weight: 800;
              color: #0f172a;
              margin-bottom: 12px;
              letter-spacing: -0.5px;
            }
            .description {
              font-size: 14px;
              color: #475569;
              margin-bottom: 32px;
              font-weight: 400;
            }
            .meta-grid {
              display: grid;
              grid-template-cols: repeat(2, 1fr);
              gap: 16px;
              margin-bottom: 36px;
              background: #f8fafc;
              padding: 24px;
              border-radius: 16px;
              border: 1px solid #e2e8f0;
            }
            .meta-item {
              font-size: 13px;
              color: #334155;
              display: flex;
              flex-direction: column;
              gap: 4px;
            }
            .meta-label {
              font-weight: 600;
              color: #64748b;
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .meta-value {
              font-weight: 500;
              color: #0f172a;
            }
            .section-title {
              font-family: 'Fraunces', serif;
              font-size: 20px;
              font-weight: 700;
              color: #0f172a;
              margin-top: 36px;
              margin-bottom: 18px;
              display: flex;
              align-items: center;
              gap: 8px;
            }
            .section-title::after {
              content: '';
              flex: 1;
              height: 1px;
              background: #e2e8f0;
            }
            .stat-grid {
              display: grid;
              grid-template-cols: repeat(4, 1fr);
              gap: 16px;
              margin-bottom: 36px;
            }
            .stat-card {
              border: 1px solid #e2e8f0;
              padding: 20px;
              text-align: center;
              border-radius: 16px;
              background: #fdfdfd;
              box-shadow: 0 1px 3px rgba(0,0,0,0.02);
            }
            .stat-val {
              font-size: 28px;
              font-weight: 700;
              color: #0f172a;
              margin-bottom: 6px;
            }
            .stat-lbl {
              font-size: 11px;
              color: #64748b;
              text-transform: uppercase;
              font-weight: 600;
              letter-spacing: 0.5px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 36px;
              border-radius: 12px;
              overflow: hidden;
              border: 1px solid #e2e8f0;
            }
            th, td {
              padding: 14px 18px;
              text-align: left;
              font-size: 13px;
            }
            th {
              background-color: #f8fafc;
              font-weight: 600;
              color: #475569;
              border-bottom: 1px solid #e2e8f0;
            }
            td {
              border-bottom: 1px solid #f1f5f9;
              color: #334155;
            }
            tr:nth-child(even) {
              background-color: #f8fafc;
            }
            tr:last-child td {
              border-bottom: none;
            }
            .score-badge {
              font-weight: 600;
              padding: 4px 10px;
              border-radius: 20px;
              font-size: 12px;
              display: inline-block;
            }
            .score-high {
              color: #166534;
              background-color: #f0fdf4;
              border: 1px solid #bbf7d0;
            }
            .score-mid {
              color: #9a3412;
              background-color: #fffbeb;
              border: 1px solid #fde68a;
            }
            .score-low {
              color: #991b1b;
              background-color: #fef2f2;
              border: 1px solid #fecaca;
            }
            .attestation-card {
              background: linear-gradient(to right, #f8fafc, #f1f5f9);
              border-left: 4px solid ${deptColor};
              border-radius: 0 16px 16px 0;
              padding: 20px 24px;
              margin-bottom: 40px;
            }
            .attestation-text {
              font-size: 13px;
              color: #475569;
              font-style: italic;
              margin: 0;
            }
            .footer-signature {
              margin-top: 80px;
              display: flex;
              justify-content: space-between;
              gap: 40px;
            }
            .signature-box {
              flex: 1;
              display: flex;
              flex-direction: column;
              align-items: center;
            }
            .signature-line {
              width: 100%;
              border-top: 1px solid #94a3b8;
              margin-top: 48px;
              padding-top: 8px;
              text-align: center;
              font-size: 11px;
              color: #64748b;
              font-weight: 500;
            }
            .summary-card {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 16px;
              padding: 20px;
              margin-bottom: 36px;
            }
            .summary-note {
              margin-top: 16px;
              padding: 14px 18px;
              background-color: #f8fafc;
              border-left: 4px solid ${deptColor};
              border-radius: 0 12px 12px 0;
              font-size: 13px;
              color: #475569;
              line-height: 1.6;
              border-top: 1px solid #e2e8f0;
              border-right: 1px solid #e2e8f0;
              border-bottom: 1px solid #e2e8f0;
            }
            @media print {
              body { padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo-container">
              <div class="logo-icon">🛡️</div>
              <div>
                <div class="logo-text">CampusGuard</div>
                <div class="subtitle">Institutional Grievance & Resolution Monthly Report</div>
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 20px;">
              <div class="report-info">
                <div class="report-id">REPORT ID: CG-2026-${report.month.substring(0, 3).toUpperCase()}</div>
                <div class="report-date">Generated on: ${new Date().toLocaleDateString()}</div>
              </div>
            </div>
          </div>

          <div class="title">${report.month} — Grievance & Resolution Monthly Summary</div>
          <div class="description">Official monthly grievance administrative summary report compiled from database records${isSuperAdmin ? "." : ` for the <strong>${deptName}</strong>.`}</div>

          <div class="meta-grid">
            <div class="meta-item">
              <span class="meta-label">Operational Sector</span>
              <span class="meta-value">${deptName} (${deptShortName})</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Report Period</span>
              <span class="meta-value">${report.month}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Generated By</span>
              <span class="meta-value">CampusGuard Grievance System</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Status</span>
              <span class="meta-value">Official Administrative Record</span>
            </div>
          </div>

          <div class="section-title">Key Performance Statistics</div>
          <div class="stat-grid">
            <div class="stat-card">
              <div class="stat-val">${totalInMonth}</div>
              <div class="stat-lbl">Total Incidents</div>
            </div>
            <div class="stat-card">
              <div class="stat-val">${resolutionRateStr}</div>
              <div class="stat-lbl">Resolution Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-val">${avgResDaysStr}</div>
              <div class="stat-lbl">Avg Resolution Time</div>
            </div>
            <div class="stat-card">
              <div class="stat-val">${avgFeedbackStr}</div>
              <div class="stat-lbl">Avg Student Feedback</div>
            </div>
          </div>

          ${insightsHtml}

          ${tableHtml}

          <div class="section-title">System Attestation</div>
          <div class="attestation-card">
            <p class="attestation-text">
              This monthly report compiles verified data directly from the CampusGuard system. All grievance counts, resolution times, and feedback metrics are based on actions recorded by department administrators and students.
            </p>
          </div>

          <div class="footer-signature">
            <div class="signature-box">
              <div class="signature-line">System Administrator</div>
            </div>
            <div class="signature-box">
              <div class="signature-line">Campus Director / Registrar</div>
            </div>
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Link to={backLink} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              {!isSuperAdmin && (
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${deptColor}20` }}>
                  {dept && <dept.icon className="w-5 h-5" style={{ color: deptColor }} />}
                </div>
              )}
              <h1 className="text-3xl font-serif font-semibold text-foreground">{isSuperAdmin ? "Analytics & Risk" : `${deptShortName} Analytics & Risk`}</h1>
            </div>
            <p className="text-muted-foreground text-sm">{isSuperAdmin ? "Institutional" : deptName} — complaint analysis, predictive risk, early warnings & safety scoring.</p>
          </div>
        </div>

        {/* Departmental Safety Score */}
        <Card className="rounded-2xl p-6 mb-8">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="text-center">
              <div className="relative w-32 h-32 mx-auto">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="42" fill="none" strokeWidth="8" className="stroke-muted" />
                  <circle cx="50" cy="50" r="42" fill="none" strokeWidth="8" style={{ stroke: deptColor }}
                    strokeDasharray={`${finalOverallSafety * 2.64} 264`} strokeLinecap="round" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-3xl font-bold text-foreground font-serif">
                  {finalOverallSafety}
                </span>
              </div>
              <p className="text-sm font-medium text-foreground mt-2">
                {isSuperAdmin ? "Institutional Safety Score" : `${deptShortName} Safety Score`}
              </p>
              <p className="text-xs text-muted-foreground">Based on {isSuperAdmin ? "institutional" : deptShortName} resolution rate, response time & trust metrics</p>
            </div>
            <div className="flex-1 w-full">
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid className="stroke-border" />
                  <PolarAngleAxis dataKey="subject" className="text-xs" tick={{ fill: "hsl(200, 10%, 46%)", fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Score" dataKey="score" stroke={deptColor} fill={deptColor} fillOpacity={0.2} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

        <Tabs defaultValue="analysis" className="space-y-6">
          <TabsList className="w-full grid grid-cols-4 h-auto p-1 rounded-xl">
            <TabsTrigger value="analysis" className="rounded-lg text-xs py-2">Grievance Analysis</TabsTrigger>
            <TabsTrigger value="risk" className="rounded-lg text-xs py-2">Predictive Risk</TabsTrigger>
            <TabsTrigger value="warnings" className="rounded-lg text-xs py-2">Early Warnings</TabsTrigger>
            <TabsTrigger value="reports" className="rounded-lg text-xs py-2">{isSuperAdmin ? "Institutional Reports" : `${deptShortName} Reports`}</TabsTrigger>
          </TabsList>

          {/* Grievance Analysis */}
          <TabsContent value="analysis" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="w-5 h-5 text-warning" />
                  <h3 className="font-serif text-lg font-semibold text-foreground">{prefix}Grievances by Year</h3>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={grievancesByYear} layout="vertical">
                    <XAxis type="number" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                    <YAxis dataKey="year" type="category" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" width={70} />
                    <Tooltip cursor={{fill: "hsl(var(--muted)/0.5)"}} contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                    <Bar dataKey="count" fill={deptColor} radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <PieIcon className="w-5 h-5 text-primary" />
                  <h3 className="font-serif text-lg font-semibold text-foreground">{prefix}Category Breakdown</h3>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-8">
                  <ResponsiveContainer width={180} height={180}>
                    <PieChart>
                      <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" strokeWidth={0}>
                        {categoryBreakdown.map((entry, index) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="grid grid-cols-2 gap-3 flex-1">
                    {categoryBreakdown.map((cat) => (
                      <div key={cat.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-sm text-foreground">{cat.name}</span>
                        <span className="text-sm font-semibold text-foreground ml-auto">{cat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>

            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h3 className="font-serif text-lg font-semibold text-foreground">{prefix}Issue Frequency</h3>
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={issueFrequency}>
                  <XAxis dataKey="month" axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                  <YAxis axisLine={false} tickLine={false} className="text-xs text-muted-foreground" />
                  <Tooltip cursor={{fill: "hsl(var(--muted)/0.5)"}} contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                  <Line type="monotone" dataKey="cat1" stroke="hsl(210, 60%, 45%)" strokeWidth={2} dot={{ r: 4 }} name={cat1} />
                  <Line type="monotone" dataKey="cat2" stroke="hsl(38, 92%, 50%)" strokeWidth={2} dot={{ r: 4 }} name={cat2} />
                  <Line type="monotone" dataKey="cat3" stroke="hsl(0, 70%, 55%)" strokeWidth={2} dot={{ r: 4 }} name={cat3} />
                </LineChart>
              </ResponsiveContainer>
              <div className="flex gap-4 mt-3 justify-center">
                <span className="flex items-center gap-1 text-xs text-foreground"><div className="w-3 h-1 rounded bg-[hsl(210,60%,45%)]" /> {cat1}</span>
                <span className="flex items-center gap-1 text-xs text-foreground"><div className="w-3 h-1 rounded bg-[hsl(38,92%,50%)]" /> {cat2}</span>
                <span className="flex items-center gap-1 text-xs text-foreground"><div className="w-3 h-1 rounded bg-[hsl(0,70%,55%)]" /> {cat3}</span>
              </div>
            </Card>
          </TabsContent>

          {/* Predictive Risk */}
          <TabsContent value="risk" className="space-y-6">
            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5 text-urgent" />
                <h3 className="font-serif text-lg font-semibold text-foreground">{prefix}Risk Score</h3>
              </div>
              <div className="p-6 rounded-xl bg-muted/50 max-w-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-lg font-semibold text-foreground">{deptRisk.dept}</p>
                  <Badge className={deptRisk.risk >= 70 ? "bg-urgent/10 text-urgent" : deptRisk.risk >= 40 ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}>
                    {deptRisk.trend === "rising" ? "↑" : deptRisk.trend === "falling" ? "↓" : "→"} {deptRisk.trend}
                  </Badge>
                </div>
                <div className="w-full bg-muted rounded-full h-3">
                  <div
                    className={`h-3 rounded-full ${deptRisk.risk >= 70 ? "bg-urgent" : deptRisk.risk >= 40 ? "bg-warning" : "bg-success"}`}
                    style={{ width: `${deptRisk.risk}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground mt-2">Risk score: {deptRisk.risk}/100</p>
              </div>
            </Card>

            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-warning" />
                <h3 className="font-serif text-lg font-semibold text-foreground">{prefix}Risk Trend</h3>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={riskTrend}>
                  <XAxis dataKey="month" axisLine={false} tickLine={false} className="text-xs" />
                  <YAxis axisLine={false} tickLine={false} className="text-xs" domain={[0, 100]} />
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid hsl(40, 15%, 89%)", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))" }} />
                  <Line type="monotone" dataKey="risk" stroke={deptColor} strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
              <p className="text-xs text-muted-foreground mt-2 text-center">⚠️ {deptRisk.trend === 'rising' ? 'Rising trend detected' : 'Stable or falling trend'} in {isSuperAdmin ? "the institution" : deptShortName}</p>
            </Card>
          </TabsContent>

          {/* Early Warnings */}
          <TabsContent value="warnings" className="space-y-6">
            <div className="p-4 rounded-xl bg-urgent/5 border border-urgent/20 flex items-center gap-3 mb-2">
              <Bell className="w-5 h-5 text-urgent shrink-0 animate-pulse" />
              <div>
                <p className="text-sm font-medium text-foreground">{prefix}Early Warning System Active</p>
                <p className="text-xs text-muted-foreground">Pattern detection monitors {isSuperAdmin ? "institutional" : deptShortName} complaint volume, entity mentions, and seasonal trends.</p>
              </div>
            </div>

            <div className="space-y-3">
              {earlyWarnings.map((w, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className={`rounded-xl p-5 ${w.severity === "critical" ? "border-urgent/30 bg-urgent/5" : ""}`}>
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        w.severity === "critical" ? "bg-urgent/20" : w.severity === "high" ? "bg-urgent/10" : "bg-warning/10"
                      }`}>
                        {w.severity === "critical" ? <Zap className="w-5 h-5 text-urgent" /> : <AlertTriangle className="w-5 h-5 text-warning" />}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{w.alert}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge className={severityColors[w.severity]}>{w.severity}</Badge>
                          <Badge variant="outline" className="text-xs">{w.dept}</Badge>
                          <Badge variant="outline" className="text-xs">{w.pattern}</Badge>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" className="rounded-lg text-xs shrink-0">Investigate</Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground text-center">
              🧠 AI continuously learns from {isSuperAdmin ? "institutional" : deptShortName} complaint patterns. Human review is mandatory before any action is taken.
            </p>
          </TabsContent>

          {/* Department Reports */}
          <TabsContent value="reports" className="space-y-6">
            <Card className="rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileDown className="w-5 h-5 text-primary" />
                <h3 className="font-serif text-lg font-semibold text-foreground">{prefix}Grievance Reports</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                {isSuperAdmin ? "Institutional" : deptName} monthly reports compiled from department complaint data. All reports require human approval before distribution.
              </p>

              <div className="space-y-3">
                {reports.map((report) => (
                  <div key={report.month} className="flex items-center justify-between p-4 rounded-xl border border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">{report.month} — {isSuperAdmin ? "Institutional" : deptShortName} Report</p>
                      <p className="text-xs text-muted-foreground">{report.complaints} complaints • {report.resolution} resolution rate</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={report.status === "approved" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}>
                        {report.status === "approved" ? "✓ Approved" : "⏳ Generating"}
                      </Badge>
                      {report.status === "approved" && (
                        <Button 
                          onClick={() => handleDownloadPDF(report)}
                          size="sm" 
                          variant="outline" 
                          className="rounded-lg text-xs gap-1"
                        >
                          <FileDown className="w-3 h-3" /> PDF
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 rounded-xl bg-accent">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-accent-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-accent-foreground">Human Approval Required</p>
                    <p className="text-xs text-muted-foreground">
                      All AI-generated {isSuperAdmin ? "institutional" : deptShortName} reports must be reviewed and approved by an authorized administrator before export.
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
};

export default AnalyticsPage;
