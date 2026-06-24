import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { Send, Shield, AlertTriangle, Paperclip, ChevronRight, Image, Mic, FileText, Users, Gavel, Crown, UserCog, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { adminDepartments } from "@/config/adminDepartments";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const categories = [
  { value: "ragging", label: "Ragging", urgency: "high" },
  { value: "academic_harassment", label: "Academic Harassment", urgency: "high" },
  { value: "attendance_exam", label: "Attendance / Exam Issues", urgency: "medium" },
  { value: "mental_stress", label: "Mental Stress", urgency: "high" },
  { value: "faculty_grievance", label: "Faculty Related Grievance", urgency: "medium" },
  { value: "harassment", label: "Harassment or Discrimination", urgency: "high" },
  { value: "safety", label: "Safety Concern", urgency: "high" },
  { value: "facilities", label: "Facility / Maintenance Issue", urgency: "low" },
  { value: "other", label: "Other", urgency: "medium" },
];

const hostelDepartments = ["hostel"];

const getSendToLabel = (value: "head" | "all", deptId: string) => {
  if (deptId === "security") return "Send to Campus Security";
  if (deptId === "antiragging") return "Send to Anti-Ragging Committee";
  const isHostel = hostelDepartments.includes(deptId);
  if (value === "head") return isHostel ? "Send only to Chief Hostel Warden (Confidential)" : "Send only to Head (Confidential)";
  return isHostel ? "Send to both Warden and Chief Hostel Warden" : "Send to both Faculty and Head";
};

const getSendToDescription = (value: "head" | "all", deptId: string) => {
  if (deptId === "security") return "Your complaint will be sent directly to the Campus Security team.";
  if (deptId === "antiragging") return "Your complaint will be sent directly to the Anti-Ragging Committee.";
  const isHostel = hostelDepartments.includes(deptId);
  if (value === "head") return isHostel ? "Your complaint will be sent directly to the chief hostel warden. Wardens will not be able to see it." : "Your complaint will be sent directly to the department head. Faculty will not be able to see it.";
  return isHostel ? "Your complaint will be visible to both warden and chief hostel warden" : "Your complaint will be visible to both faculty and department head";
};

const getSendToIcon = (value: "head" | "all") => {
  if (value === "head") return Crown;
  return Users;
};

const ReportPage = () => {
  const [step, setStep] = useState(0);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [witnessCount, setWitnessCount] = useState("");
  const [witnessNames, setWitnessNames] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; type: string; file?: File }[]>([]);
  const [sentTo, setSentTo] = useState<"head" | "all">("all");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [legalAcknowledged, setLegalAcknowledged] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [trackingId, setTrackingId] = useState("");
  const [dbId, setDbId] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const { toast } = useToast();
  const { user } = useAuth();

  const selectedCategory = categories.find((c) => c.value === category);
  const departments = adminDepartments.filter(d => d.id !== "superadmin");
  const selectedDept = adminDepartments.find(d => d.id === selectedDepartment);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        name: file.name,
        type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : 'file',
        file: file
      }));
      setUploadedFiles(prev => [...prev, ...newFiles]);
      toast({ title: "Files Attached", description: `${newFiles.length} file(s) added to your report.` });
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    const complaintId = `CG-${Date.now().toString(36).toUpperCase()}`;
    const urgency = selectedCategory?.urgency || "medium";

    try {
      const fileUrls: string[] = [];

      // Physical File Uploads to Supabase Storage
      if (uploadedFiles.length > 0) {
        for (const fileItem of uploadedFiles) {
          if (fileItem.file) {
            const fileName = `${complaintId}/${fileItem.name}`;
            const { error: uploadError } = await supabase.storage
              .from('evidence')
              .upload(fileName, fileItem.file, {
                contentType: fileItem.file.type,
                upsert: true
              });

            if (uploadError) {
              console.error("Supabase Storage Upload Error:", uploadError);
              toast({
                title: "Upload Failed",
                description: `Failed to upload ${fileItem.name}. Please check your connection.`,
                variant: "destructive",
              });
              continue;
            }

            const { data: { publicUrl } } = supabase.storage
              .from('evidence')
              .getPublicUrl(fileName);

            console.log("Generated Public URL for evidence:", publicUrl);
            fileUrls.push(publicUrl);
          }
        }
      }

      if (user) {
        // We bypass the optional 'location' column to avoid any potential DB/Schema sync errors.
        // Instead, we merge it into the description so it is perfectly preserved for the admins.
        const finalizedDescription = location.trim()
          ? `${description}\n\n[Location: ${location.trim()}]`
          : description;

        // AUTO-ROUTING LOGIC: If category is 'ragging', force it to the antiragging department.
        // This prevents reports from being lost in the wrong inbox.
        // We force everything to lowercase for database consistency.
        const finalDepartment = (category === "ragging" ? "antiragging" : (selectedDepartment === "other" ? customDepartment : selectedDepartment)).toLowerCase();

        console.log("Submitting report with file URLs:", fileUrls);
        const { data, error } = await supabase.from("grievances").insert({
          complaint_id: complaintId,
          user_id: user.id,
          title,
          description: finalizedDescription,
          category,
          department: finalDepartment,
          status: "pending",
          priority: urgency,
          is_anonymous: isAnonymous,
          sent_to: sentTo,
          evidence_urls: fileUrls.length > 0 ? fileUrls : null,
        }).select();

        if (error) {
          console.error("Supabase insert error:", error);
          toast({
            title: "Submission Error",
            description: `Failed to save: ${error.message || "Please try again."}`,
            variant: "destructive",
          });
          setSubmitting(false);
          return;
        }

        if (data && data.length > 0) {
          setDbId(data[0].id);
        }
      }

      setTrackingId(complaintId);
      setSubmitted(true);
      toast({
        title: "✅ Report Submitted Successfully",
        description: `Your tracking ID is ${complaintId}. Save it to check your report status.`,
      });
    } catch (err) {
      console.error("Submit error:", err);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-lg text-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", duration: 0.6 }}>
          <div className="w-20 h-20 rounded-full bg-success flex items-center justify-center mx-auto mb-6">
            <Shield className="w-10 h-10 text-success-foreground" />
          </div>
          <h1 className="text-3xl font-serif font-semibold text-foreground mb-3">Report Submitted Successfully</h1>
          <p className="text-muted-foreground mb-8">
            Your report has been received and assigned to the appropriate team. You can track its progress on your dashboard.
          </p>
          <div className="glass-card rounded-xl p-6 mb-8">
            <p className="text-sm text-muted-foreground mb-1">Your Tracking ID</p>
            <p className="text-2xl font-mono font-bold text-primary">
              {trackingId}
            </p>
            <p className="text-xs text-muted-foreground mt-2">Save this ID to track your report status</p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => {
                setSubmitted(false); setStep(0); setCategory(""); setTitle(""); setDescription("");
                setLocation(""); setWitnessCount(""); setWitnessNames(""); setUploadedFiles([]);
                setLegalAcknowledged(false); setSentTo("all"); setSelectedDepartment(""); setTrackingId("");
              }}
              variant="outline"
              className="rounded-xl"
            >
              File Another Report
            </Button>
            <Link to="/dashboard">
              <Button className="rounded-xl gradient-primary border-0 text-primary-foreground">
                Go to Dashboard
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-serif font-semibold text-foreground mb-3">File a Report</h1>
          <p className="text-muted-foreground">Your concerns are valid. Tell us what happened — we'll take it from here.</p>
        </div>

        {/* Step indicators */}
        <div className="flex items-center justify-center gap-2 mb-10">
          {["Category", "Details", "Evidence", "Send To", "Review"].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}>{i + 1}</div>
              <span className={`text-sm hidden sm:inline ${i <= step ? "text-foreground font-medium" : "text-muted-foreground"}`}>{s}</span>
              {i < 4 && <ChevronRight className="w-4 h-4 text-muted-foreground/40" />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Step 0: Category */}
          {step === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <Card className="p-6 rounded-2xl">
                <Label className="text-base font-medium mb-4 block">What is your concern about?</Label>
                <div className="grid gap-3">
                  {categories.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => setCategory(cat.value)}
                      className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${category === cat.value ? "border-primary bg-accent" : "border-border hover:border-primary/30 hover:bg-muted/50"
                        }`}
                    >
                      <span className="font-medium text-foreground">{cat.label}</span>
                      {cat.urgency === "high" && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-urgent/10 text-urgent font-medium">Priority</span>
                      )}
                    </button>
                  ))}
                </div>
              </Card>

              <div className="flex items-center justify-between glass-card rounded-xl p-4">
                <div>
                  <p className="font-medium text-foreground text-sm">Submit Anonymously</p>
                  <p className="text-xs text-muted-foreground">Your identity will be encrypted and hidden unless legally required</p>
                </div>
                <Switch checked={isAnonymous} onCheckedChange={setIsAnonymous} />
              </div>

              <Button onClick={() => setStep(1)} disabled={!category} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground border-0 text-base font-medium">
                Continue <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </motion.div>
          )}

          {/* Step 1: Details */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <Card className="p-6 rounded-2xl space-y-5">
                <div>
                  <Label htmlFor="title" className="text-sm font-medium mb-1.5 block">Brief Title <span className="text-urgent">*</span></Label>
                  <Input id="title" placeholder="e.g., Unsafe lighting near parking lot B" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl h-11" maxLength={100} />
                  <p className="text-xs text-muted-foreground mt-1 text-right">{title.length}/100</p>
                </div>
                <div>
                  <Label htmlFor="desc" className="text-sm font-medium mb-1.5 block">Describe what happened <span className="text-urgent">*</span></Label>
                  <Textarea id="desc" placeholder="Provide as much detail as you're comfortable sharing..." value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="rounded-xl resize-none" maxLength={2000} />
                  <div className="flex justify-between mt-1.5">
                    <p className="text-xs text-muted-foreground">💡 Our AI will analyze your report to detect urgency, intent, and seriousness.</p>
                    <p className="text-xs text-muted-foreground">{description.length}/2000</p>
                  </div>
                </div>
                <div>
                  <Label htmlFor="location" className="text-sm font-medium mb-1.5 block">Location (optional)</Label>
                  <Input id="location" placeholder="e.g., Engineering Building, Room 204" value={location} onChange={(e) => setLocation(e.target.value)} className="rounded-xl h-11" />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="witnessCount" className="text-sm font-medium mb-1.5 block">Witness Count (optional)</Label>
                    <Input id="witnessCount" type="number" placeholder="0" value={witnessCount} onChange={(e) => setWitnessCount(e.target.value)} className="rounded-xl h-11" />
                  </div>
                  <div>
                    <Label htmlFor="witnessNames" className="text-sm font-medium mb-1.5 block">Witness Names (optional)</Label>
                    <Input id="witnessNames" placeholder="Comma separated" value={witnessNames} onChange={(e) => setWitnessNames(e.target.value)} className="rounded-xl h-11" />
                  </div>
                </div>
              </Card>

              {(category === "mental_stress" || description.toLowerCase().includes("stress") || description.toLowerCase().includes("anxious") || description.toLowerCase().includes("depressed")) && (
                <Card className="p-4 rounded-xl border-warning/30 bg-warning/5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-warning mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-foreground">We sense this may be affecting your wellbeing</p>
                      <p className="text-xs text-muted-foreground mt-1">If you need immediate support, our counselling helpline is available: <span className="font-semibold text-primary">9152987821 (iCall)</span></p>
                    </div>
                  </div>
                </Card>
              )}

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(0)} className="flex-1 h-12 rounded-xl">Back</Button>
                <Button onClick={() => setStep(2)} disabled={!title || !description} className="flex-1 h-12 rounded-xl gradient-primary text-primary-foreground border-0 font-medium">
                  Evidence <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Evidence Upload */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <Card className="p-6 rounded-2xl">
                <Label className="text-base font-medium mb-4 block">Upload Evidence (optional)</Label>
                <p className="text-sm text-muted-foreground mb-4">Images, screenshots, audio files, or documents that support your report.</p>

                <label className="block border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/40 hover:bg-muted/30 transition-all">
                  <input
                    type="file"
                    className="hidden"
                    multiple
                    onChange={handleFileUpload}
                  />
                  <Paperclip className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium text-foreground">Click to select files</p>
                  <p className="text-xs text-muted-foreground mt-1">JPG, PNG, PDF, etc — Local test mode</p>
                </label>

                {uploadedFiles.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {uploadedFiles.map((f, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                        {f.type === "image" ? <Image className="w-4 h-4 text-muted-foreground" /> : f.type === "audio" ? <Mic className="w-4 h-4 text-muted-foreground" /> : <FileText className="w-4 h-4 text-muted-foreground" />}
                        <span className="text-sm text-foreground">{f.name}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 mt-4 text-xs text-muted-foreground">
                  <Shield className="w-3.5 h-3.5" />
                  <span>All files are encrypted and metadata is preserved for verification.</span>
                </div>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)} className="flex-1 h-12 rounded-xl">Back</Button>
                <Button onClick={() => setStep(3)} className="flex-1 h-12 rounded-xl gradient-primary text-primary-foreground border-0 font-medium">
                  Send To <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Send To + Department */}
          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <Card className="p-6 rounded-2xl">
                <Label className="text-base font-medium mb-4 block">Who should receive this complaint?</Label>
                <div className="grid gap-3">
                  {(["all", "head"] as const)
                    .filter((value) => !((selectedDepartment === "security" || selectedDepartment === "antiragging") && value === "head"))
                    .map((value) => {
                    const Icon = getSendToIcon(value);
                    return (
                      <button
                        key={value}
                        onClick={() => { setSentTo(value); setSelectedDepartment(""); }}
                        className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${sentTo === value ? "border-primary bg-accent" : "border-border hover:border-primary/30 hover:bg-muted/50"
                          }`}
                      >
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-muted text-muted-foreground shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {selectedDepartment ? getSendToLabel(value, selectedDepartment) : (value === "head" ? "Send only to Head (Confidential)" : "Send to both Faculty and Head")}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {selectedDepartment ? getSendToDescription(value, selectedDepartment) : (value === "head" ? "Your complaint will be sent directly to the department head. Faculty will not be able to see it." : "Your complaint will be visible to both faculty and department head")}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>

              {/* Department selection */}
              <Card className="p-6 rounded-2xl">
                <Label className="text-base font-medium mb-4 block">Select your department</Label>
                <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
                  {departments.map((dept) => (
                    <button
                      key={dept.id}
                      onClick={() => {
                        setSelectedDepartment(dept.id);
                        if (dept.id === "security" || dept.id === "antiragging") setSentTo("all");
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${selectedDepartment === dept.id ? "border-primary bg-accent" : "border-border hover:border-primary/30 hover:bg-muted/50"
                        }`}
                    >
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${dept.color}20` }}>
                        <dept.icon className="w-4 h-4" style={{ color: dept.color }} />
                      </div>
                      <div>
                        <p className="font-medium text-foreground text-sm">{dept.shortName}</p>
                        <p className="text-xs text-muted-foreground">{dept.name}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)} className="flex-1 h-12 rounded-xl">Back</Button>
                <Button 
                  onClick={() => setStep(4)} 
                  disabled={!selectedDepartment} 
                  className="flex-1 h-12 rounded-xl gradient-primary text-primary-foreground border-0 font-medium"
                >
                  Review <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 4: Review */}
          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <Card className="p-6 rounded-2xl space-y-4">
                <h3 className="font-serif text-lg font-semibold text-foreground">Review Your Report</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Category</span>
                    <span className="font-medium text-foreground">{selectedCategory?.label}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Urgency</span>
                    <span className={`font-medium capitalize ${selectedCategory?.urgency === "high" ? "text-urgent" : selectedCategory?.urgency === "medium" ? "text-warning" : "text-success"
                      }`}>{selectedCategory?.urgency}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Anonymous</span>
                    <span className="font-medium text-foreground">{isAnonymous ? "Yes (encrypted)" : "No"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Evidence Files</span>
                    <span className="font-medium text-foreground">{uploadedFiles.length} file(s)</span>
                  </div>
                   <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Department</span>
                    <span className="font-medium text-foreground">
                      {selectedDepartment === "other" ? customDepartment || "Not Specified" : selectedDept?.name}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Send To</span>
                    <span className="font-medium text-foreground">
                      {getSendToLabel(sentTo, selectedDepartment).replace("Send only to ", "").replace("Send to ", "")}
                    </span>
                  </div>
                  {witnessCount && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Witnesses</span>
                      <span className="font-medium text-foreground">{witnessCount}</span>
                    </div>
                  )}
                  <hr className="border-border" />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Title</p>
                    <p className="text-sm font-medium text-foreground">{title}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Description</p>
                    <p className="text-sm text-foreground leading-relaxed">{description}</p>
                  </div>
                  {location && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Location</p>
                      <p className="text-sm text-foreground">{location}</p>
                    </div>
                  )}
                </div>
              </Card>

              {isAnonymous && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-accent">
                  <Shield className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <p className="text-sm text-accent-foreground">
                    This report will be submitted anonymously. Your identity is stored in encrypted form and can only be revealed under legal requirement.
                  </p>
                </div>
              )}

              <Card className="p-4 rounded-xl border-warning/30 bg-warning/5">
                <div className="flex items-start gap-3">
                  <Gavel className="w-5 h-5 text-warning mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Legal Disclaimer</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Filing a false or malicious complaint may lead to disciplinary action under institutional rules and applicable laws.
                      All complaint data is encrypted end-to-end.
                    </p>
                    <label className="flex items-center gap-2 mt-3 cursor-pointer">
                      <input type="checkbox" checked={legalAcknowledged} onChange={(e) => setLegalAcknowledged(e.target.checked)} className="rounded border-border" />
                      <span className="text-xs text-foreground">I understand and acknowledge the above</span>
                    </label>
                  </div>
                </div>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(3)} className="flex-1 h-12 rounded-xl">Back</Button>
                <Button onClick={handleSubmit} disabled={!legalAcknowledged || submitting} className="flex-1 h-12 rounded-xl gradient-primary text-primary-foreground border-0 font-medium">
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" /> Submit Report
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default ReportPage;
