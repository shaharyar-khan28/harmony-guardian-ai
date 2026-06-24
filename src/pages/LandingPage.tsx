import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Shield, FileText, BarChart3, ArrowRight, Heart, Lock, Users, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/hero-illustration.jpg";

const features = [
  {
    icon: FileText,
    title: "Smart Report Filing",
    description: "AI-powered forms that understand your concern and route it to the right team automatically.",
  },
  {
    icon: BarChart3,
    title: "Live Progress Tracker",
    description: "Watch your report move through each stage. No more wondering if anyone is listening.",
  },
  {
    icon: Lock,
    title: "Complete Anonymity",
    description: "Your identity is protected with zero-knowledge encryption. Report without fear.",
  },
  {
    icon: MessageSquare,
    title: "Secure Discussion Chat",
    description: "Chat directly and anonymously with the committee reviewing your case to coordinate and provide updates.",
  },
];

const stats = [
  { value: "98%", label: "Reports Acknowledged in 24hrs" },
  { value: "100%", label: "Anonymous & Encrypted" },
  { value: "4.8★", label: "Student Satisfaction" },
];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const LandingPage = () => {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-warm" />
        
        {/* Subtle background particles */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={`particle-${i}`}
            className="absolute rounded-full bg-primary/10"
            style={{
              width: Math.random() * 40 + 10,
              height: Math.random() * 40 + 10,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, Math.random() * 100 - 50, 0],
              x: [0, Math.random() * 100 - 50, 0],
              opacity: [0.5, 0.8, 0.5],
            }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        ))}

        <div className="container mx-auto px-4 py-20 md:py-28 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent text-accent-foreground text-sm font-medium mb-6 backdrop-blur-md">
                <Heart className="w-3.5 h-3.5" />
                Your voice matters
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-7xl font-serif font-semibold text-foreground leading-[1.1] mb-6">
                A safer campus <br className="hidden md:block"/>
                <span className="text-primary italic">starts with you</span>
              </h1>
              <p className="text-lg text-muted-foreground mb-8 max-w-lg leading-relaxed">
                Report concerns anonymously, track their progress in real-time, and know that every voice is heard. Built with care, powered by AI.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Link to="/login" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full gradient-primary text-primary-foreground border-0 rounded-xl px-8 h-14 text-base font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5">
                    Get Started
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="relative relative mt-10 lg:mt-0"
            >
              {/* Decorative behind image */}
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-2xl blur-2xl transform translate-x-4 translate-y-4 -z-10" />
              
              <img
                src={heroImage}
                alt="Supportive campus community illustration"
                className="rounded-2xl shadow-2xl shadow-primary/10 w-full object-cover max-h-[500px]"
              />
              
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="absolute -bottom-6 sm:-bottom-4 left-4 sm:-left-6 glass-card rounded-xl p-4 flex items-center gap-3 w-[calc(100%-2rem)] sm:w-auto"
              >
                <div className="w-10 h-10 rounded-full bg-success flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-success-foreground" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">256-bit Encrypted</p>
                  <p className="text-xs text-muted-foreground">Your data is always safe</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-3 gap-8">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-3xl md:text-4xl font-serif font-bold text-primary">{s.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-serif font-semibold text-foreground mb-4">
              Built around trust & transparency
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Every feature is designed so your reports never feel like they go into a black hole.
            </p>
          </div>

          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {features.map((f) => (
              <motion.div
                key={f.title}
                variants={item}
                className="glass-card rounded-2xl p-6 hover:shadow-2xl hover:-translate-y-2 hover:scale-110 transition-all duration-300 group cursor-default z-10 hover:z-50 relative bg-card"
              >
                <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-125 group-hover:bg-primary/20">
                  <f.icon className="w-6 h-6 text-accent-foreground group-hover:text-primary transition-colors" />
                </div>
                <h3 className="font-serif text-lg font-semibold text-foreground mb-2 transition-all duration-300 group-hover:text-xl group-hover:text-primary">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed transition-all duration-300 group-hover:text-base group-hover:text-foreground">{f.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="gradient-primary rounded-3xl p-10 md:p-16 text-center">
            <Users className="w-12 h-12 text-primary-foreground/80 mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-serif font-semibold text-primary-foreground mb-4">
              You're not alone
            </h2>
            <p className="text-primary-foreground/80 max-w-lg mx-auto mb-8 text-lg">
              Whether it's a safety concern, an academic grievance, or a facilities issue — we're here to listen and act.
            </p>
            <Link to="/login">
              <Button size="lg" variant="secondary" className="rounded-xl px-8 h-12 text-base font-semibold transition-all hover:scale-105">
                Join CampusGuard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background pt-16 pb-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 text-foreground font-serif font-bold text-xl mb-4">
                <Shield className="w-5 h-5 text-primary" />
                CampusGuard
              </div>
              <p className="text-sm text-foreground/80 font-medium max-w-xs leading-relaxed mb-6">
                Empowering students to report concerns safely, securely, and anonymously.
              </p>
            </div>
            
            <div>
              <h4 className="font-bold text-foreground mb-4">Platform</h4>
              <ul className="space-y-3 text-sm text-foreground/80 font-medium">
                <li><a href="#" className="hover:text-primary transition-colors">How it Works</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Security Overview</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Accessibility</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold text-foreground mb-4">Resources</h4>
              <ul className="space-y-3 text-sm text-foreground/80 font-medium">
                <li><a href="#" className="hover:text-primary transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Campus Contacts</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Emergency Protocol</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-4">Legal</h4>
              <ul className="space-y-3 text-sm text-foreground/80 font-medium">
                <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Cookie Policy</a></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              © <span className="font-medium text-muted-foreground">{new Date().getFullYear()} CampusGuard</span>. All rights reserved.
            </div>
            <div className="flex flex-col md:flex-row items-center gap-4 text-sm font-medium text-muted-foreground">
              <span>Shaharyar Khan</span>
              <span className="hidden md:inline text-border font-normal">|</span>
              <a href="mailto:shaharyar.devprojects@gmail.com" className="hover:text-primary transition-colors">shaharyar.devprojects@gmail.com</a>
              <span className="hidden md:inline text-border font-normal">|</span>
              <a href="https://linkedin.com/in/shaharyar-khan-278051322" target="_blank" rel="noreferrer" className="hover:text-primary transition-colors">linkedin.com/in/shaharyar-khan-278051322</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
