import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Phone, MessageCircle, BookOpen, AlertTriangle, Shield, CheckCircle2, ArrowRight, Activity, TrendingDown, Home } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const helplines = [
  { name: "Campus Security", number: "1800-XXX-0000", available: "24/7", type: "crisis", priority: true },
  { name: "National Mental Health Helpline", number: "9152987821", available: "Mon-Sat, 8AM-10PM", type: "mental_health", priority: true },
  { name: "Police Emergency", number: "112", available: "24/7", type: "police", priority: true },
  { name: "Campus Counselling Center", number: "1800-XXX-XXXX", available: "Mon-Sat, 9AM-6PM", type: "counselling" },
  { name: "Vandrevala Foundation", number: "1860-2662-345", available: "24/7", type: "crisis" },
  { name: "Women Helpline", number: "181", available: "24/7", type: "women" },
  { name: "Anti-Ragging Helpline (UGC)", number: "1800-180-5522", available: "24/7", type: "ragging" },
  { name: "Suicide Prevention (AASRA)", number: "9820466726", available: "24/7", type: "crisis" },
  { name: "Ambulance Services", number: "108", available: "24/7", type: "medical" },
  { name: "Kiran (Mental Health)", number: "1800-599-0019", available: "24/7", type: "mental_health" },
  { name: "National Cyber Crime", number: "1930", available: "24/7", type: "police" },
  { name: "Women in Distress (Disha)", number: "1091", available: "24/7", type: "women" },
];

const selfHelpContent = [
  { 
    title: "Managing Exam Stress", 
    description: "Techniques and strategies to handle academic pressure effectively.", 
    icon: BookOpen,
    details: [
      "Break your study sessions into 50-minute blocks with 10-minute breaks.",
      "Get at least 7 hours of sleep—your brain processes information while you sleep.",
      "Practice deep breathing when you feel a panic spike.",
      "Stay hydrated and avoid excessive caffeine which can increase anxiety."
    ]
  },
  { 
    title: "Recognizing Harassment", 
    description: "Know the signs and understand your rights as a student.", 
    icon: Shield,
    details: [
      "Any unwelcome physical, verbal, or non-verbal conduct is harassment.",
      "Keep a record of dates, times, and descriptions of incidents.",
      "Reporting anonymously via CampusGuard is safe and protected.",
      "Your college is legally required to have an Internal Complaints Committee (ICC)."
    ]
  },
  { 
    title: "Building Peer Support", 
    description: "Connect with fellow students in a safe environment.", 
    icon: MessageCircle,
    details: [
      "Join student-led support circles in the hostel common rooms.",
      "Share your experiences; you'll realize you're not the only one feeling this way.",
      "Active listening is the best support you can give to a friend.",
      "Moderated campus forums are available for safe digital discussions."
    ]
  },
  { 
    title: "Cyberbullying & Digital Safety", 
    description: "Protecting your digital identity and handling online harassment.", 
    icon: AlertTriangle,
    details: [
      "Do not respond to or engage with online bullies; engagement often worsens the situation.",
      "Always take clear screenshots of abusive messages or comments before blocking the user.",
      "Routinely audit your social media privacy settings to restrict unknown interactions.",
      "Report serious digital threats immediately through the CampusGuard confidential portal."
    ]
  },
  { 
    title: "Navigating Academic Burnout & Failure", 
    description: "Learn how to recover from setbacks and regain your academic motivation.", 
    icon: TrendingDown,
    details: [
      "Understand that one bad grade does not define your future or intelligence.",
      "Learn the difference between normal tiredness and chronic academic burnout.",
      "Reach out to academic advisors or professors early—they are there to help, not judge.",
      "Practice self-compassion instead of severe self-criticism."
    ]
  },
  { 
    title: "Overcoming Homesickness & Culture Shock", 
    description: "Finding your footing when adjusting to a new city, state, or campus environment.", 
    icon: Home,
    details: [
      "Acknowledge that feeling out of place during your first semester is entirely normal.",
      "Bring familiar items from home to make your dorm room feel safe and grounded.",
      "Force yourself to attend at least two campus club meetings to find people with similar interests.",
      "Limit calls home to scheduled times so you are forced to engage with your new environment."
    ]
  },
];

const stressIndicators = [
  "Feeling overwhelmed or anxious most days",
  "Difficulty sleeping or concentrating",
  "Withdrawing from friends and activities",
  "Changes in appetite or energy levels",
  "Feeling hopeless or having dark thoughts",
];

const SupportPage = () => {
  const [selectedResource, setSelectedResource] = useState<number | null>(null);

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl text-left bg-background min-h-screen">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-[2rem] gradient-primary flex items-center justify-center mx-auto mb-6 rotate-3 shadow-xl">
            <Heart className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-foreground mb-4 tracking-tight">
            CampusCare & Support
          </h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-lg leading-relaxed">
            You're not alone. Whether you're feeling stressed, unsafe, or just need to talk — our network of support is always here for you.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Side: Wellness Check & Self Help */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* wellness check card */}
            <Card className="rounded-[2.5rem] p-8 border-warning/20 bg-warning/5 relative overflow-hidden group shadow-sm">
              <div className="absolute -top-12 -right-12 p-4 opacity-5 group-hover:opacity-10 transition-opacity rotate-12">
                <Activity className="w-48 h-48 text-warning" />
              </div>
              
              <div className="relative z-10">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-warning/20 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-7 h-7 text-warning" />
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl font-bold text-foreground">Personal Wellness Check</h3>
                    <p className="text-sm text-muted-foreground mt-1">If you identify with two or more, please consider reaching out.</p>
                  </div>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                  {stressIndicators.map((item) => (
                    <li key={item} className="text-xs font-medium text-foreground/80 flex items-center gap-3 p-3 rounded-xl bg-background/50 border border-white/10">
                      <CheckCircle2 className="w-4 h-4 text-warning shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="lg" className="w-full rounded-2xl h-16 text-xl font-bold gradient-primary shadow-2xl hover:shadow-primary/40 transition-all border-0 hover:-translate-y-1">
                      <Phone className="w-6 h-6 mr-3 animate-pulse" />
                      Talk to Someone Now
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-border bg-card p-8">
                    <DialogHeader>
                      <DialogTitle className="text-3xl font-serif font-bold text-center mb-2">Quick Support Access</DialogTitle>
                      <DialogDescription className="text-center text-muted-foreground text-sm leading-relaxed">
                        Select a verified campus or national helpline to call immediately. Help is available 24/7.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 mt-6">
                      {helplines.filter(h => h.priority).map((h) => (
                        <a 
                          key={h.name} 
                          href={`tel:${h.number}`}
                          className="flex items-center justify-between p-5 rounded-2xl bg-accent/30 border border-border/50 hover:border-primary hover:bg-accent/50 transition-all group"
                        >
                          <div>
                            <p className="font-bold text-foreground text-base leading-none mb-1.5">{h.name}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                              {h.number} • Available 24/7
                            </p>
                          </div>
                          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                            <Phone className="w-5 h-5" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </Card>

            {/* Self-Help Section */}
            <div className="space-y-6">
              <h2 className="font-serif text-3xl font-bold text-foreground flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                Self-Help Resources
              </h2>
              
              <div className="grid gap-4">
                {selfHelpContent.map((res, idx) => (
                  <Card 
                    key={res.title} 
                    className={`rounded-[2rem] p-6 transition-all duration-500 cursor-pointer border-border/60 hover:border-primary/40 ${selectedResource === idx ? 'bg-muted/40 ring-1 ring-primary/20' : 'hover:bg-muted/20'}`}
                    onClick={() => setSelectedResource(selectedResource === idx ? null : idx)}
                  >
                    <div className="flex items-start gap-6">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-500 ${selectedResource === idx ? 'bg-primary text-primary-foreground rotate-6 shadow-lg shadow-primary/20' : 'bg-muted text-muted-foreground'}`}>
                        <res.icon className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-foreground text-xl leading-none">{res.title}</h3>
                          <div className={`w-8 h-8 rounded-full bg-muted flex items-center justify-center transition-transform ${selectedResource === idx ? 'rotate-90 bg-primary/20' : ''}`}>
                            <ArrowRight className={`w-4 h-4 text-muted-foreground ${selectedResource === idx ? 'text-primary' : ''}`} />
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mt-2 font-medium">{res.description}</p>
                        
                        <AnimatePresence>
                          {selectedResource === idx && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden mt-6"
                            >
                              <div className="pt-6 border-t border-border/40 grid gap-3">
                                {res.details.map((point, i) => (
                                  <div key={i} className="flex gap-4 items-start text-sm text-foreground/70 leading-relaxed p-3 rounded-xl bg-background/40">
                                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                                    {point}
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>

          {/* Right Side: Helplines List */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-bold text-foreground">Verified Help</h2>
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 rounded-full px-4">Trusted</Badge>
              </div>
              
              <div className="space-y-3">
                {helplines.map((line) => (
                  <Card key={line.name} className="rounded-2xl p-5 hover:shadow-xl transition-all border-border/40 group relative overflow-hidden bg-white/50 dark:bg-card/50 backdrop-blur-sm">
                    <div className="absolute inset-y-0 left-0 w-1 bg-primary/10 group-hover:bg-primary transition-all duration-300" />
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center shrink-0 border border-border/20 group-hover:scale-105 transition-transform">
                          <Phone className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-sm mb-1 leading-none">{line.name}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{line.available}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <a href={`tel:${line.number}`} className="font-mono text-sm font-bold text-primary hover:text-blue-600 transition-colors bg-primary/5 px-3 py-1.5 rounded-lg border border-primary/10 group-hover:bg-primary/10">
                          {line.number}
                        </a>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

            </div>
          </div>

        </div>

        {/* Lower Center Slogan */}
        <div className="mt-16 max-w-3xl mx-auto p-10 rounded-[2.5rem] bg-gradient-to-br from-primary/10 to-blue-500/10 border border-primary/20 text-center relative overflow-hidden shadow-sm">
           <Heart className="absolute -bottom-8 -right-8 w-32 h-32 text-primary/5 -rotate-12" />
           <p className="text-xl md:text-2xl text-foreground/90 font-bold italic leading-relaxed relative z-10 font-serif">
            "Remember... Seeking help is a sign of strength, not a weakness."
          </p>
          <div className="mt-6 flex justify-center gap-2 relative z-10">
            {[1, 2, 3].map(i => <div key={i} className="w-2 h-2 rounded-full bg-primary/40" />)}
          </div>
        </div>

      </motion.div>
    </div>
  );
};

export default SupportPage;
