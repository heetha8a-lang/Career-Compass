export interface StudentRecord {
  id: number;
  fullName: string;
  email: string;
  createdAt: string;
  role: 'student' | 'admin';
}

export interface StudentProfile {
  studentId: number;
  fullName: string;
  email: string;
  educationLevel: string;
  qualification: string;
  academicStream: string;
  skills: string;
  interests: string;
  preferredField: string;
  preferredLocation: string;
  updatedAt: string;
}

export interface CareerItem {
  id: number;
  title: string;
  category: string;
  overview: string;
  responsibilities: string[];
  requiredSkills: string[];
  qualifications: string;
  keywords: string;
  opportunities: string;
  futureScope: string;
  avgSalaryRange: string;
  demandOutlook: string;
  isSample?: boolean;
}

export interface CourseItem {
  id: number;
  title: string;
  provider: string;
  category: string;
  duration: string;
  level: string;
  eligibility: string;
  description: string;
  relatedCareerIds: number[];
  relatedCareerTitles: string[];
  isSample?: boolean;
}

export interface CollegeItem {
  id: number;
  name: string;
  location: string;
  state: string;
  type: 'Government' | 'Autonomous' | 'Private' | 'Deemed University';
  availableCourses: string[];
  annualFeeRange: string;
  entranceExam: string;
  websiteUrl: string;
  highlights: string;
  isSample?: boolean;
}

export interface ScholarshipItem {
  id: number;
  name: string;
  provider: string;
  eligibility: string;
  amount: string;
  deadline: string;
  applicationUrl: string;
  category: string;
  verificationStatus: 'Sample Listing' | 'Official Portal Reference';
}

export interface OpportunityItem {
  id: number;
  title: string;
  company: string;
  location: string;
  type: 'Job' | 'Internship';
  requiredSkills: string[];
  eligibility: string;
  stipendOrSalary: string;
  deadline: string;
  applicationUrl: string;
  verificationStatus: 'Sample Listing' | 'Verified External';
}

export interface RecommendationResult {
  career: CareerItem;
  similarityScore: number; // 0 to 1 cosine similarity
  matchPercentage: number; // 0 to 100
  matchedTerms: Array<{ term: string; weight: number }>;
  reasons: string[];
  createdAt?: string;
}

export interface AssessmentInput {
  technicalInterests: string[];
  creativeInterests: string[];
  problemSolvingStyle: string;
  preferredSubjects: string[];
  skills: string;
  qualification: string;
  preferredField: string;
  freeTextGoals: string;
}

export interface FlaskFileEntry {
  path: string;
  language: 'python' | 'html' | 'css' | 'javascript' | 'markdown' | 'text' | 'dotenv';
  stage: 'Stage 1: Setup & Core' | 'Stage 2: Database & Auth' | 'Stage 3: ML Engine';
  summary: string;
  content: string;
}
