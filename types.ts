
export interface CandidateInfo {
  name: string;
  role: string;
  education: string;
  skills: string;
  experience: string;
  projects: string;
  resumeText: string;
}

export interface InterviewMessage {
  role: 'interviewer' | 'candidate';
  text: string;
  timestamp: number;
}

export interface FeedbackReport {
  summary: string;
  scores: {
    grammar: number;
    vocabulary: number;
    fluency: number;
    pronunciation: number;
    confidence: number;
  };
  strengths: string[];
  improvements: string[];
  mistakes: string[];
  tips: string[];
  readiness: 'Not Ready' | 'Entry-Level Ready' | 'Interview-Ready' | 'Strong Candidate';
  readinessReason: string;
}

export enum AppState {
  SETUP = 'SETUP',
  INTERVIEWING = 'INTERVIEWING',
  GENERATING_REPORT = 'GENERATING_REPORT',
  FEEDBACK = 'FEEDBACK'
}
