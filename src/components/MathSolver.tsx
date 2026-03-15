import React, { useState, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';
import { Calculator, Image as ImageIcon, Send, Loader2, Trash2, Camera, X } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface Solution {
  problem: string;
  answer: string;
  timestamp: number;
  image?: string;
}

export default function MathSolver() {
  const [input, setInput] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const solveProblem = async () => {
    if (!input.trim() && !image) return;

    setIsLoading(true);
    try {
      const model = "gemini-3.1-pro-preview";
      let response;

      if (image) {
        const base64Data = image.split(',')[1];
        response = await ai.models.generateContent({
          model,
          contents: {
            parts: [
              { inlineData: { data: base64Data, mimeType: "image/png" } },
              { text: `Solve this math problem step-by-step. If there is text provided: "${input}", use it as additional context. Provide the final answer clearly at the end.` }
            ]
          },
          config: {
            systemInstruction: "You are an expert mathematics tutor. Provide clear, step-by-step solutions to math problems. Use LaTeX-style formatting for formulas where appropriate (e.g., $x^2$). Be concise but thorough."
          }
        });
      } else {
        response = await ai.models.generateContent({
          model,
          contents: input,
          config: {
            systemInstruction: "You are an expert mathematics tutor. Provide clear, step-by-step solutions to math problems. Use LaTeX-style formatting for formulas where appropriate. Be concise but thorough."
          }
        });
      }

      const newSolution: Solution = {
        problem: input || "Image Problem",
        answer: response.text || "Sorry, I couldn't solve that.",
        timestamp: Date.now(),
        image: image || undefined
      };

      setSolutions(prev => [newSolution, ...prev]);
      setInput('');
      setImage(null);
      
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (error) {
      console.error("Error solving problem:", error);
      alert("Failed to solve problem. Please check your connection or try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    if (confirm("Clear all history?")) {
      setSolutions([]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
      {/* Header */}
      <header className="mb-12 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-math-accent text-white rounded-2xl mb-4 shadow-lg shadow-blue-200">
          <Calculator size={32} />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 mb-2">MathSolver AI</h1>
        <p className="text-slate-500 text-lg">Snap a photo or type your problem for instant solutions.</p>
      </header>

      {/* Input Area */}
      <div className="math-card p-6 mb-8 bg-white border-2 border-math-accent/10">
        <div className="space-y-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your math problem here (e.g., Solve for x: 2x + 5 = 15)..."
            className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-math-accent focus:border-transparent outline-none transition-all resize-none text-lg"
          />

          {image && (
            <div className="relative inline-block">
              <img src={image} alt="Problem" className="h-32 rounded-lg border border-slate-200 shadow-sm" />
              <button 
                onClick={() => setImage(null)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors font-medium"
              >
                <ImageIcon size={20} />
                <span>Upload Image</span>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />
            </div>

            <button
              onClick={solveProblem}
              disabled={isLoading || (!input.trim() && !image)}
              className={cn(
                "flex items-center gap-2 px-8 py-3 bg-math-accent text-white rounded-xl font-semibold shadow-lg shadow-blue-200 transition-all active:scale-95",
                (isLoading || (!input.trim() && !image)) && "opacity-50 cursor-not-allowed grayscale"
              )}
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Solving...</span>
                </>
              ) : (
                <>
                  <Send size={20} />
                  <span>Solve Problem</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Examples */}
      <div className="flex flex-wrap gap-2 mb-12">
        {['Solve for x: 3x - 7 = 14', 'Integrate x^2 dx', 'Find the derivative of sin(x)*cos(x)', 'What is 15% of 240?'].map((ex) => (
          <button
            key={ex}
            onClick={() => setInput(ex)}
            className="text-xs font-medium px-3 py-1.5 bg-white border border-slate-200 rounded-full text-slate-500 hover:border-math-accent hover:text-math-accent transition-all"
          >
            {ex}
          </button>
        ))}
      </div>

      {/* Solutions History */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-800">Solutions</h2>
          {solutions.length > 0 && (
            <button
              onClick={clearHistory}
              className="flex items-center gap-2 text-slate-400 hover:text-red-500 transition-colors text-sm font-medium"
            >
              <Trash2 size={16} />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {solutions.length === 0 ? (
          <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
            <div className="text-slate-300 mb-4 flex justify-center">
              <Calculator size={48} />
            </div>
            <p className="text-slate-400 font-medium">No solutions yet. Start by entering a problem above!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {solutions.map((sol) => (
              <div key={sol.timestamp} className="math-card animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Problem</span>
                    <span className="text-xs text-slate-400">{new Date(sol.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="flex gap-4">
                    {sol.image && (
                      <img src={sol.image} alt="Original" className="w-24 h-24 object-cover rounded-lg border border-slate-200" />
                    )}
                    <p className="text-lg font-medium text-slate-700 italic">"{sol.problem}"</p>
                  </div>
                </div>
                <div className="p-6 md:p-8">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center">
                      <Calculator size={18} />
                    </div>
                    <span className="font-bold text-slate-800">Step-by-Step Solution</span>
                  </div>
                  <div className="markdown-body">
                    <Markdown>{sol.answer}</Markdown>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <footer className="mt-20 pt-8 border-top border-slate-200 text-center text-slate-400 text-sm">
        <p>© 2026 MathSolver AI • Powered by Gemini 3.1 Pro</p>
      </footer>
    </div>
  );
}
