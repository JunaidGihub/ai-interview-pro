
import React, { useState, useCallback, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { AppState, CandidateInfo, InterviewMessage, FeedbackReport } from './types';
import { INTERVIEWER_SYSTEM_INSTRUCTION, FEEDBACK_SYSTEM_INSTRUCTION } from './constants';
import SetupForm from './components/SetupForm';
import InterviewRoom from './components/InterviewRoom';
import FeedbackScreen from './components/FeedbackScreen';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.SETUP);
  const [candidateInfo, setCandidateInfo] = useState<CandidateInfo | null>(null);
  const [transcript, setTranscript] = useState<InterviewMessage[]>([]);
  const [feedback, setFeedback] = useState<FeedbackReport | null>(null);

  const startInterview = (info: CandidateInfo) => {
    setCandidateInfo(info);
    setAppState(AppState.INTERVIEWING);
  };

  const handleInterviewEnd = async (finalTranscript: InterviewMessage[]) => {
    setTranscript(finalTranscript);
    setAppState(AppState.GENERATING_REPORT);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate a feedback report based on this interview transcript. 
        Candidate Name: ${candidateInfo?.name}
        Target Role: ${candidateInfo?.role}
        
        Transcript:
        ${finalTranscript.map(m => `${m.role.toUpperCase()}: ${m.text}`).join('\n')}
        `,
        config: {
          systemInstruction: FEEDBACK_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              scores: {
                type: Type.OBJECT,
                properties: {
                  grammar: { type: Type.NUMBER },
                  vocabulary: { type: Type.NUMBER },
                  fluency: { type: Type.NUMBER },
                  pronunciation: { type: Type.NUMBER },
                  confidence: { type: Type.NUMBER },
                }
              },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              mistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
              tips: { type: Type.ARRAY, items: { type: Type.STRING } },
              readiness: { type: Type.STRING },
              readinessReason: { type: Type.STRING }
            },
            required: ['summary', 'scores', 'strengths', 'improvements', 'mistakes', 'tips', 'readiness', 'readinessReason']
          }
        }
      });

      const report = JSON.parse(response.text.trim()) as FeedbackReport;
      setFeedback(report);
      setAppState(AppState.FEEDBACK);
    } catch (error) {
      console.error("Error generating feedback:", error);
      alert("Failed to generate report. Please try again.");
      setAppState(AppState.INTERVIEWING);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">E</div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">ElevateAI <span className="text-indigo-600">Interviewer</span></h1>
          </div>
          {appState === AppState.INTERVIEWING && (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              <span className="text-sm font-medium text-slate-600">Session Live</span>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8">
        {appState === AppState.SETUP && (
          <SetupForm onStart={startInterview} />
        )}

        {appState === AppState.INTERVIEWING && candidateInfo && (
          <InterviewRoom 
            candidateInfo={candidateInfo} 
            onEnd={handleInterviewEnd} 
          />
        )}

        {appState === AppState.GENERATING_REPORT && (
          <div className="flex flex-col items-center gap-6 animate-pulse">
            <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-slate-800">Generating Feedback Report</h2>
              <p className="text-slate-500">Our AI is analyzing your performance, grammar, and fluency...</p>
            </div>
          </div>
        )}

        {appState === AppState.FEEDBACK && feedback && (
          <FeedbackScreen 
            report={feedback} 
            onRestart={() => setAppState(AppState.SETUP)} 
          />
        )}
      </main>
      
      <footer className="bg-slate-50 border-t border-slate-200 py-4 px-6">
        <div className="max-w-6xl mx-auto text-center text-slate-400 text-sm">
          &copy; {new Date().getFullYear()} ElevateAI. Built for professional English growth.
        </div>
      </footer>
    </div>
  );
};

export default App;
