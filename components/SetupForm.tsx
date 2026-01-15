
import React, { useState } from 'react';
import { CandidateInfo } from '../types';

interface SetupFormProps {
  onStart: (info: CandidateInfo) => void;
}

const SetupForm: React.FC<SetupFormProps> = ({ onStart }) => {
  const [formData, setFormData] = useState<CandidateInfo>({
    name: '',
    role: '',
    education: '',
    skills: '',
    experience: '',
    projects: '',
    resumeText: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.role) {
      alert("Please enter at least your name and target role.");
      return;
    }
    onStart(formData);
  };

  return (
    <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
      <div className="bg-indigo-600 p-8 text-white">
        <h2 className="text-3xl font-bold mb-2">Interview Setup</h2>
        <p className="opacity-90">Prepare for your realistic English job interview. Provide your details below to help the interviewer personalize the session.</p>
      </div>
      
      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">Full Name</label>
            <input 
              name="name"
              type="text" 
              required
              placeholder="e.g. John Doe"
              className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              onChange={handleChange}
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">Target Role</label>
            <input 
              name="role"
              type="text" 
              required
              placeholder="e.g. Senior Frontend Engineer"
              className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">Education Background</label>
          <input 
            name="education"
            type="text" 
            placeholder="e.g. B.Tech in Computer Science, University of X"
            className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            onChange={handleChange}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">Core Skills (Comma separated)</label>
          <input 
            name="skills"
            type="text" 
            placeholder="e.g. React, TypeScript, Node.js, System Design"
            className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            onChange={handleChange}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">Resume Summary / Experience</label>
          <textarea 
            name="experience"
            rows={4}
            placeholder="Briefly describe your work history or paste key bullet points from your resume..."
            className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
            onChange={handleChange}
          ></textarea>
        </div>

        <button 
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5"
        >
          Start Professional Interview
        </button>
      </form>
    </div>
  );
};

export default SetupForm;
