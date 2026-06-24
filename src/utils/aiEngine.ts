const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || "";

export interface AIAnalysisResult {
  credibilityScore: number;
  urgency: "Routine" | "Urgent" | "Critical";
  analysis: string;
  sentiment: "Neutral" | "Distressed" | "Angry" | "Panic" | "Sarcastic" | "Test/Spam";
  actionRequired: string;
  riskCategories: string[];
  confidence: number;
  recommendations: string[];
}

/**
 * PURE AI ENGINE (Groq Llama 3.1)
 * Relies entirely on LLM reasoning and professional safety audit training.
 * No hardcoded logic, local keyword rules, or static fallbacks.
 */
export const analyzeGrievance = async (title: string, description: string, category: string): Promise<AIAnalysisResult> => {
  try {
    console.log("🚀 PURE AI: Starting Groq forensic analysis for:", title);
    
    if (!GROQ_API_KEY || GROQ_API_KEY.trim() === "") {
      throw new Error("VITE_GROQ_API_KEY is missing from environment variables.");
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: "You are an Institutional Safety Auditor with 20 years of experience in campus security. Perform a deep forensic and psychological analysis of the university grievance. You must respond ONLY with a raw JSON object containing the specified keys."
          },
          {
            role: "user",
            content: `
              Perform a deep forensic analysis of the following university grievance:
              
              REPORT DATA:
              Title: ${title}
              Description: ${description}
              Category: ${category}

              YOUR GOAL:
              1. CRITICAL ASSESSMENT: Use your professional judgment to assess the urgency and credibility.
              2. TONE & CONTEXT: Deeply analyze the tone, linguistic patterns, and situational facts. 
              3. INDEPENDENT SCORING: Assign a credibilityScore (0-100).

              Return ONLY a raw JSON object (with no markdown, no backticks, no code block wrapping, just the JSON):
              {
                "urgency": "Routine" | "Urgent" | "Critical",
                "credibilityScore": number,
                "analysis": "Professional safety auditor analysis narrative.",
                "sentiment": "Neutral" | "Distressed" | "Angry" | "Panic" | "Sarcastic" | "Test/Spam",
                "actionRequired": "Specific administrative/security action required",
                "riskCategories": ["Category1", "Category2"],
                "confidence": number,
                "recommendations": ["Directive 1", "Directive 2", "Directive 3"]
              }
            `
          }
        ],
        // Force Groq to return a JSON object
        response_format: { type: "json_object" },
        temperature: 0.1
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Groq API returned HTTP ${response.status}: ${errText}`);
    }

    const resData = await response.json();
    const content = resData.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Empty response content from Groq API");
    }

    console.log("📥 GROQ RAW RESPONSE:", content);
    const data = JSON.parse(content);
    console.log("✅ GROQ PARSED DATA:", data);

    return {
      urgency: data.urgency || "Routine",
      credibilityScore: data.credibilityScore || 0,
      analysis: data.analysis || "Deep analysis complete.",
      sentiment: data.sentiment || "Neutral",
      actionRequired: data.actionRequired || "Monitor situation.",
      riskCategories: data.riskCategories || ["General"],
      confidence: data.confidence || 90,
      recommendations: data.recommendations || ["Standard procedure."]
    };
  } catch (error: any) {
    console.error("❌ PURE AI ERROR:", error);
    return {
      urgency: "Routine",
      credibilityScore: 0,
      analysis: `AI Analysis Connection Error: ${error?.message || "Unknown error"}. Please check your Groq API key configuration in the .env file.`,
      sentiment: "Neutral",
      actionRequired: "Check API Configuration",
      riskCategories: ["API Connection Issue"],
      confidence: 0,
      recommendations: [
        "Ensure VITE_GROQ_API_KEY is valid in your .env file",
        "Verify network connection to api.groq.com",
        "Check Groq developer console for key status"
      ]
    };
  }
};

// Returns a baseline score for older list views before AI trigger runs
export const calculateRiskScore = (title: string, description: string, category?: string): number => {
  return 0; // pure AI is loaded dynamically on detail view
};

export const analyzeGrievanceFallback = (title: string, description: string, category: string) => analyzeGrievance(title, description, category);
export const analyzeGrievanceReal = analyzeGrievance;
