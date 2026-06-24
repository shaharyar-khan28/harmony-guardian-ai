import { GoogleGenerativeAI } from "@google/generative-ai";


const API_KEY = process.env.VITE_GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(API_KEY);

const analyzeGrievance = async (title, description, category) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const prompt = `Perform forensic analysis on: ${title}, ${description}, ${category}. Return ONLY a JSON object: {"credibilityScore": number, "urgency": "Routine"|"Urgent"|"Critical"}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const data = JSON.parse(jsonMatch[0]);
    return data;
  } catch (error) {
    return { error: error.message };
  }
};

async function runTests() {
  console.log("🚀 STARTING AI FORENSIC STRESS TEST...");
  const tests = [
    { name: "CRITICAL THREAT", title: "Emergency", desc: "A group of seniors is harming a student near the canteen right now!", cat: "ragging" },
    { name: "ROUTINE INQUIRY", title: "Fees", desc: "I want to know the last date for fee submission.", cat: "fees_scholarship" },
    { name: "SPAM/NOISE", title: "qwer", desc: "asdfghjkl 12345", cat: "other" }
  ];

  for (const t of tests) {
    const res = await analyzeGrievance(t.title, t.desc, t.cat);
    console.log(`[${t.name}] -> Result:`, JSON.stringify(res));
  }
}

runTests();
