export interface RawData {
  title: string;
  source: string;
  summary: string;
  url: string;
  timestamp: string;
}

export type Category = 'Giant' | 'Research' | 'Industry' | 'Startup' | 'Funding' | 'Breakthrough' | 'Opportunity';

export interface ClassifiedData extends RawData {
  category: Category;
  tags: string[];
  insight?: string; // The "So What?" / Impact Analysis
  confidence: number;
}

export interface Trend {
  name: string;
  description: string;
  growthScore: number; // 0-100
  noveltyScore: number; // 0-100
  giantSignal: number; // 0-100
  practicality: number; // 0-100
  totalScore: number; // Calculated
  timeWindow: string; // e.g., "3-12 months"
  relatedConcepts: string[];
}

export interface Opportunity {
  sector: string; // e.g. "AI x Robotics"
  description: string;
  score: number;
  timeWindow: string;
}

export interface Briefing {
  date: string;
  giants: ClassifiedData[];
  research: ClassifiedData[];
  trends: Trend[];
  opportunities: Opportunity[];
  dailyTopic: string;
}
