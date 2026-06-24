import { motion } from "framer-motion";
import { CheckCircle, Clock, Eye, AlertTriangle, XCircle } from "lucide-react";

type Status = "received" | "under_review" | "investigating" | "action_taken" | "resolved" | "dismissed";

const steps: { key: Status; label: string; icon: React.ElementType }[] = [
  { key: "received", label: "Received", icon: CheckCircle },
  { key: "under_review", label: "Under Review", icon: Eye },
  { key: "investigating", label: "Investigating", icon: AlertTriangle },
  { key: "action_taken", label: "Action Taken", icon: Clock },
  { key: "resolved", label: "Resolved", icon: CheckCircle },
];

const statusIndex: Record<string, number> = {
  received: 0,
  pending: 1,
  under_review: 1,
  investigating: 2,
  action_taken: 3,
  resolved: 4,
  dismissed: 4,
};

const ProgressTracker = ({ currentStatus }: { currentStatus: string }) => {
  const current = statusIndex[currentStatus] ?? 0;
  const isDismissed = currentStatus === "dismissed";

  return (
    <div className="flex items-center w-full gap-1">
      {steps.map((step, i) => {
        const isDone = i <= current;
        const isCurrent = i === current;
        
        // Custom logic for the final step if dismissed
        const isLastStep = i === steps.length - 1;
        const displayLabel = (isLastStep && isDismissed) ? "Dismissed" : step.label;
        const DisplayIcon = (isLastStep && isDismissed) ? XCircle : step.icon;
        
        const activeColorClass = isDismissed && isLastStep 
          ? "bg-urgent text-urgent-foreground" 
          : "bg-primary text-primary-foreground";
        
        const textColorClass = isDismissed && isLastStep
          ? "text-urgent font-bold"
          : isDone ? "text-primary" : "text-muted-foreground/40";

        return (
          <div key={step.key} className="flex items-center flex-1">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: isCurrent ? 1.1 : 1 }}
              className={`flex flex-col items-center gap-1 flex-1 ${textColorClass}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDone
                    ? activeColorClass
                    : "bg-muted text-muted-foreground/40"
                } ${isCurrent ? "ring-2 ring-primary/30 ring-offset-2 ring-offset-background" : ""}`}
              >
                <DisplayIcon className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-medium text-center leading-tight">{displayLabel}</span>
            </motion.div>
            {i < steps.length - 1 && (
              <div
                className={`h-0.5 flex-1 mx-1 rounded-full ${
                  i < current ? "bg-primary" : "bg-muted"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ProgressTracker;
export type { Status };
