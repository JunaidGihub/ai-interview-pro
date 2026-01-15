
import React from 'react';
import { FeedbackReport } from '../types';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface FeedbackScreenProps {
  report: FeedbackReport;
  onRestart: () => void;
}

const FeedbackScreen: React.FC<FeedbackScreenProps> = ({ report, onRestart }) => {
  const chartData = [
    { subject: 'Grammar', A: report.scores.grammar, fullMark: 10 },
    { subject: 'Vocabulary', A: report.scores.vocabulary, fullMark: 10 },
    { subject: 'Fluency', A: report.scores.fluency, fullMark: 10 },
    { subject: 'Pronunciation', A: report.scores.pronunciation, fullMark: 10 },
    { subject: 'Confidence', A: report.scores.confidence, fullMark: 10 },
  ];

  const getReadinessColor = (level: string) => {
    switch (level) {
      case 'Strong Candidate': return 'bg-emerald-500';
      case 'Interview-Ready': return 'bg-blue-500';
      case 'Entry-Level Ready': return 'bg-yellow-500';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden mb-12">
      <div className="bg-slate-900 p-10 text-white relative">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <svg className="w-48 h-48" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
          </svg>
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <span className={`px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${getReadinessColor(report.readiness)}`}>
              {report.readiness}
            </span>
          </div>
          <h2 className="text-4xl font-bold mb-4">Interview Performance Report</h2>
          <p className="text-slate-400 max-w-2xl leading-relaxed text-lg">{report.summary}</p>
        </div>
      </div>

      <div className="p-10 space-y-12">
        {/* Scores & Chart Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-slate-800 border-l-4 border-indigo-600 pl-4">English Competency Scores</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries(report.scores).map(([key, value]) => (
                <div key={key} className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-semibold text-slate-500 capitalize">{key}</span>
                    <span className="text-lg font-bold text-slate-900">{value}/10</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full transition-all duration-1000" style={{ width: `${value * 10}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="h-[300px] bg-slate-50 rounded-2xl flex items-center justify-center p-4">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={chartData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} />
                <Radar
                  name="Candidate"
                  dataKey="A"
                  stroke="#4f46e5"
                  fill="#4f46e5"
                  fillOpacity={0.6}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Strengths & Improvements */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-emerald-50 rounded-2xl p-8 border border-emerald-100">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
              </div>
              <h3 className="text-lg font-bold text-emerald-900">Key Strengths</h3>
            </div>
            <ul className="space-y-3">
              {report.strengths.map((s, i) => (
                <li key={i} className="flex gap-3 text-emerald-800 text-sm leading-relaxed">
                  <span className="text-emerald-400 font-bold">•</span> {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-indigo-50 rounded-2xl p-8 border border-indigo-100">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
              </div>
              <h3 className="text-lg font-bold text-indigo-900">Personalized Improvement Tips</h3>
            </div>
            <ul className="space-y-3">
              {report.tips.map((t, i) => (
                <li key={i} className="flex gap-3 text-indigo-800 text-sm leading-relaxed">
                  <span className="text-indigo-400 font-bold">•</span> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Mistakes Section */}
        <div className="bg-slate-900 rounded-2xl p-8 text-white">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <span className="text-amber-400">⚠️</span> Observed Language Errors
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.mistakes.map((m, i) => (
              <div key={i} className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 text-slate-300 text-sm italic">
                "{m}"
              </div>
            ))}
          </div>
        </div>

        {/* Readiness Reason */}
        <div className="text-center p-8 bg-slate-50 rounded-2xl border border-slate-200">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Hiring Recommendation</h3>
          <p className="text-slate-600 max-w-2xl mx-auto">{report.readinessReason}</p>
        </div>

        <div className="flex justify-center pt-4">
          <button 
            onClick={onRestart}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-12 py-4 rounded-xl shadow-xl transition-all"
          >
            Start New Practice Session
          </button>
        </div>
      </div>
    </div>
  );
};

export default FeedbackScreen;
