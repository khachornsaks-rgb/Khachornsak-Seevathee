export enum TestType {
  PRE = 'Pre-Test',
  POST = 'Post-Test'
}

export interface Question {
  id: number;
  question: string;
  options: {
    key: string; // 'ก', 'ข', 'ค', 'ง'
    text: string;
  }[];
  correctKey: string;
  reason: string;
}

export interface StudentInfo {
  id: string; // Student ID
  name: string;
}

export interface TestResult {
  timestamp: string;
  studentId: string;
  studentName: string;
  testType: TestType;
  score: number;
  totalScore: number;
  answers: Record<number, string>; // questionId -> selectedKey
}

export interface DashboardStats {
  count: number;
  min: number;
  max: number;
  mean: number;
  sd: number;
}

export interface AppState {
  currentScreen: 'welcome' | 'exam' | 'result' | 'dashboard';
  studentInfo: StudentInfo | null;
  testType: TestType | null;
  answers: Record<number, string>;
  lastResult: TestResult | null;
}