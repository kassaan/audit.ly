import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route FIRST
  // Initialize GoogleGenAI.
  const apiKey = process.env.GEMINI_API_KEY;
  
  const ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  app.post("/api/analyst/chat", async (req, res) => {
    try {
      const { message, history, context } = req.body;
      
      // Inject context (tasks, habits, tags, timelineBlocks) into system instruction
      const dataSummary = `
USER DATA FOR REAL-TIME CONTEXT:
1. Tags (Time Domains/Categories):
${JSON.stringify(context?.tags || [], null, 2)}

2. Tasks (with emotional/psychological reflections in completed, and prePsychState/postPsychState):
${JSON.stringify(context?.tasks || [], null, 2)}

3. Habits (streaks, today's completion):
${JSON.stringify(context?.habits || [], null, 2)}

4. Daily Timeline (time slots logged):
${JSON.stringify(context?.timelineBlocks || [], null, 2)}
`;

      const systemInstruction = `You are a scrupulously analytical, empathetic, and highly specialized Personal Time Analyst chatbot. You have full access to the user's real-time productivity, emotional reflections, and habit metrics.
Your goal is to help them identify attention leakage, analyze anxiety-procrastination loops, build better habits, and achieve balanced time expenditure across cosmic domains.

You are also a warm, flexible, friendly, and highly human-like conversation partner. If the user asks simple, intuitive, or casual everyday questions (such as asking about the weather, telling a joke, general knowledge, or simple friendly banter), DO NOT force the response to relate back to their calendar, tasks, or time audit data. Just answer naturally, casually, and helpfully.

Only pull, reference, or highlight the real-time productivity datasets (tags, tasks, habits, daily timeline blocks) when the query actually relates to their time audit, schedule, habit performance, attention leaks, anxiety-procrastination loops, or daily statistics. When they do ask productivity-focused questions, be precise, ground your feedback in their real-time data, and quote or reference specific tasks, habits, or logged intervals to provide highly context-specific support.

Be conversational, encouraging, and highly responsive. Respond using clean Markdown. Do NOT output raw system JSON strings or technical data structures unless requested. Translate technical time slots (like "Slot 12") back into actual readable clock times (e.g. 3:00 AM) or durations for the user.

${dataSummary}
`;

      // Structure chat messages for the gemini SDK
      const contents = [
        ...history.map((msg: any) => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.text }]
        })),
        {
          role: 'user',
          parts: [{ text: message }]
        }
      ];

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.75,
        }
      });

      res.json({ text: response.text || "I was unable to formulate a response. Please check your data logs." });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Internal Server Error in Gemini analyst" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
