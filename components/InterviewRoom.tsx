
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { CandidateInfo, InterviewMessage } from '../types';
import { INTERVIEWER_SYSTEM_INSTRUCTION } from '../constants';
import { createBlob, decode, decodeAudioData } from '../services/audioUtils';

interface InterviewRoomProps {
  candidateInfo: CandidateInfo;
  onEnd: (transcript: InterviewMessage[]) => void;
}

const InterviewRoom: React.FC<InterviewRoomProps> = ({ candidateInfo, onEnd }) => {
  const [isConnecting, setIsConnecting] = useState(true);
  const [messages, setMessages] = useState<InterviewMessage[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const transcriptRef = useRef<InterviewMessage[]>([]);
  const nextStartTimeRef = useRef(0);
  const audioContextsRef = useRef<{ input: AudioContext; output: AudioContext } | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);

  const currentOutputTranscription = useRef('');
  const currentInputTranscription = useRef('');

  const finishInterview = useCallback(() => {
    if (sessionRef.current) {
      // Small delay to ensure last transcript is captured
      setTimeout(() => {
        onEnd(transcriptRef.current);
      }, 1000);
    }
  }, [onEnd]);

  useEffect(() => {
    const initSession = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        audioContextsRef.current = { input: inputAudioContext, output: outputAudioContext };

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-12-2025',
          callbacks: {
            onopen: () => {
              setIsConnecting(false);
              const source = inputAudioContext.createMediaStreamSource(stream);
              const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
              scriptProcessor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                const pcmBlob = createBlob(inputData);
                sessionPromise.then(session => {
                  session.sendRealtimeInput({ media: pcmBlob });
                });
              };
              source.connect(scriptProcessor);
              scriptProcessor.connect(inputAudioContext.destination);
            },
            onmessage: async (message: LiveServerMessage) => {
              // Handle transcriptions
              if (message.serverContent?.outputTranscription) {
                currentOutputTranscription.current += message.serverContent.outputTranscription.text;
              } else if (message.serverContent?.inputTranscription) {
                currentInputTranscription.current += message.serverContent.inputTranscription.text;
              }

              if (message.serverContent?.turnComplete) {
                if (currentInputTranscription.current) {
                  const newMsg: InterviewMessage = { 
                    role: 'candidate', 
                    text: currentInputTranscription.current.trim(), 
                    timestamp: Date.now() 
                  };
                  transcriptRef.current = [...transcriptRef.current, newMsg];
                  setMessages(prev => [...prev, newMsg]);
                  currentInputTranscription.current = '';
                }
                if (currentOutputTranscription.current) {
                  const newMsg: InterviewMessage = { 
                    role: 'interviewer', 
                    text: currentOutputTranscription.current.trim(), 
                    timestamp: Date.now() 
                  };
                  transcriptRef.current = [...transcriptRef.current, newMsg];
                  setMessages(prev => [...prev, newMsg]);
                  currentOutputTranscription.current = '';
                }
              }

              // Handle audio
              const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
              if (base64Audio) {
                setIsSpeaking(true);
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContext.currentTime);
                const buffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
                const source = outputAudioContext.createBufferSource();
                source.buffer = buffer;
                source.connect(outputAudioContext.destination);
                source.onended = () => {
                  sourcesRef.current.delete(source);
                  if (sourcesRef.current.size === 0) setIsSpeaking(false);
                };
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
              }

              if (message.serverContent?.interrupted) {
                sourcesRef.current.forEach(s => s.stop());
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                setIsSpeaking(false);
              }
            },
            onerror: (e) => {
              console.error("Session Error:", e);
              setError("An error occurred during the session. Please refresh.");
            },
            onclose: () => {
              console.log("Session closed");
            }
          },
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
            },
            systemInstruction: INTERVIEWER_SYSTEM_INSTRUCTION(
              candidateInfo.name, 
              candidateInfo.role, 
              JSON.stringify(candidateInfo)
            ),
            outputAudioTranscription: {},
            inputAudioTranscription: {},
          }
        });

        sessionRef.current = await sessionPromise;
      } catch (err) {
        console.error("Initialization error:", err);
        setError("Could not access microphone or connect to server.");
      }
    };

    initSession();

    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (audioContextsRef.current) {
        audioContextsRef.current.input.close();
        audioContextsRef.current.output.close();
      }
    };
  }, [candidateInfo]);

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 p-8 rounded-2xl text-center max-w-md">
        <h2 className="text-red-600 font-bold text-xl mb-4">Connection Error</h2>
        <p className="text-red-500 mb-6">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="bg-red-600 text-white px-6 py-2 rounded-lg font-medium"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl flex flex-col gap-8 h-[calc(100vh-200px)]">
      <div className="flex-1 flex flex-col md:flex-row gap-6 overflow-hidden">
        
        {/* Interviewer Avatar & Visualization */}
        <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center p-8 relative">
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Interviewer</span>
          </div>
          
          <div className={`w-48 h-48 rounded-full bg-indigo-50 flex items-center justify-center border-8 transition-all duration-500 ${isSpeaking ? 'border-indigo-400 scale-105' : 'border-indigo-100 scale-100'}`}>
            <div className={`w-36 h-36 rounded-full bg-indigo-600 flex items-center justify-center text-white shadow-2xl ${isSpeaking ? 'animate-pulse' : ''}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          </div>
          
          <div className="mt-8 text-center">
            {isConnecting ? (
              <p className="text-indigo-600 font-medium animate-pulse">Establishing secure connection...</p>
            ) : (
              <div className="space-y-2">
                <h3 className="text-xl font-semibold text-slate-800">Professional Interviewer</h3>
                <p className="text-slate-500 text-sm">Listening for your response...</p>
              </div>
            )}
          </div>

          <div className="absolute bottom-6 flex gap-1">
            {[...Array(5)].map((_, i) => (
              <div 
                key={i} 
                className={`w-1 bg-indigo-600 rounded-full transition-all duration-150 ${isSpeaking ? 'h-6' : 'h-2'}`}
                style={{ transitionDelay: `${i * 50}ms`, height: isSpeaking ? `${15 + Math.random() * 20}px` : '4px' }}
              />
            ))}
          </div>
        </div>

        {/* Live Transcript */}
        <div className="w-full md:w-80 bg-slate-900 rounded-2xl p-6 flex flex-col shadow-inner overflow-hidden border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Live Transcript</h4>
            <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-400 text-[10px] rounded border border-indigo-500/30 uppercase font-mono">Realtime</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin scrollbar-thumb-slate-700">
            {messages.length === 0 ? (
              <p className="text-slate-600 text-sm italic">The conversation will appear here...</p>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.role === 'interviewer' ? 'items-start' : 'items-end'}`}>
                  <span className={`text-[10px] font-bold mb-1 uppercase ${m.role === 'interviewer' ? 'text-indigo-400' : 'text-slate-500'}`}>
                    {m.role === 'interviewer' ? 'AI Interviewer' : 'You'}
                  </span>
                  <div className={`p-3 rounded-lg text-sm max-w-[90%] ${m.role === 'interviewer' ? 'bg-indigo-900/40 text-indigo-100 border border-indigo-800/50' : 'bg-slate-800 text-slate-200 border border-slate-700'}`}>
                    {m.text}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-center items-center gap-6">
        <button 
          onClick={finishInterview}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-8 py-4 rounded-xl font-bold shadow-lg transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
          </svg>
          End Interview & View Report
        </button>
      </div>
    </div>
  );
};

export default InterviewRoom;
