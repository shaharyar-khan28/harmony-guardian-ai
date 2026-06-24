import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Send, MessageSquare, Bot, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { adminDepartments } from "@/config/adminDepartments";
import { useAuth } from "@/contexts/AuthContext";

interface Message {
  id: string;
  role: "student" | "faculty";
  content: string;
  timestamp: Date;
}

const hostelDepartments = ["hostel"];

const ChatbotPage = () => {
  const { deptId } = useParams<{ deptId: string }>();
  const dept = adminDepartments.find((d) => d.id === deptId);
  const { facultyLoginType } = useAuth();
  const isHostel = hostelDepartments.includes(deptId || "");
  const roleLabel = isHostel ? "Warden" : "Faculty";

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "student",
      content: "Hello, I have a concern regarding my recent grievance submission. Can you provide an update?",
      timestamp: new Date(Date.now() - 3600000),
    },
    {
      id: "2",
      role: "faculty",
      content: "Hello! I've reviewed your grievance (CG-A3F2K1). It's currently being investigated by the department committee. We expect to have a resolution within 3 working days.",
      timestamp: new Date(Date.now() - 3000000),
    },
    {
      id: "3",
      role: "student",
      content: "Thank you for the update. Is there anything I need to provide from my end?",
      timestamp: new Date(Date.now() - 2400000),
    },
  ]);

  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    const newMessage: Message = {
      id: Date.now().toString(),
      role: "faculty",
      content: inputValue.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, newMessage]);
    setInputValue("");

    // Simulate student reply after 1.5s
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "student",
          content: "Thank you for your response. I'll follow up if I have any more questions.",
          timestamp: new Date(),
        },
      ]);
    }, 1500);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Link
          to={`/admin/${deptId}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-foreground">
              Student-{roleLabel} Chat
            </h1>
            <p className="text-xs text-muted-foreground">{dept?.name} — Real-time communication</p>
          </div>
          <Badge variant="secondary" className="ml-auto text-xs">
            <span className="w-2 h-2 rounded-full bg-success inline-block mr-1.5" />
            Online
          </Badge>
        </div>

        {/* Chat area */}
        <Card className="rounded-2xl overflow-hidden">
          <div className="h-[450px] overflow-y-auto p-4 space-y-4 bg-muted/30">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === "faculty" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "student" && (
                  <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-accent-foreground" />
                  </div>
                )}
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                    msg.role === "faculty"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-card border border-border text-foreground rounded-bl-md"
                  }`}
                >
                  <p className="text-sm">{msg.content}</p>
                  <p className={`text-[10px] mt-1.5 ${msg.role === "faculty" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                    {formatTime(msg.timestamp)}
                  </p>
                </div>
                {msg.role === "faculty" && (
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                )}
              </motion.div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border bg-card">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex gap-2"
            >
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your message..."
                className="rounded-xl h-11 flex-1"
              />
              <Button type="submit" size="icon" className="rounded-xl h-11 w-11 shrink-0" disabled={!inputValue.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

export default ChatbotPage;
