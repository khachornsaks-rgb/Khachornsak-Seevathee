import { TestResult, TestType, DashboardStats } from '../types';
import { GOOGLE_SCRIPT_URL } from '../constants';

// --- Local Storage Helpers (Fallback) ---
const STORAGE_KEY = 'med_exam_results';

const getLocalData = (): TestResult[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

const saveLocalData = (result: TestResult) => {
  const current = getLocalData();
  current.push(result);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
};

// --- Statistics Calculation ---
export const calculateStats = (results: TestResult[], type: TestType): DashboardStats => {
  const scores = results.filter(r => r.testType === type).map(r => r.score);
  const count = scores.length;
  
  if (count === 0) {
    return { count: 0, min: 0, max: 0, mean: 0, sd: 0 };
  }

  const min = Math.min(...scores);
  const max = Math.max(...scores);
  const sum = scores.reduce((a, b) => a + b, 0);
  const mean = sum / count;
  
  // Standard Deviation (Population)
  const variance = scores.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / count;
  const sd = Math.sqrt(variance);

  return { count, min, max, mean, sd };
};

// --- Main Service Functions ---

export const submitTestResult = async (result: TestResult): Promise<void> => {
  // 1. Save to Local Storage (Always serves as a backup/cache)
  saveLocalData(result);

  // 2. If Google Script URL is provided, send to Sheet
  if (GOOGLE_SCRIPT_URL) {
    try {
      // Use no-cors mode for Google Apps Script Web App mostly
      await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors', 
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'submit', data: result }),
      });
    } catch (error) {
      console.error("Failed to sync with Google Sheet", error);
      // We don't throw here to allow the app to continue using local data
    }
  }
};

export const fetchAllResults = async (): Promise<TestResult[]> => {
  // Try to fetch from Google Sheet first if configured
  if (GOOGLE_SCRIPT_URL) {
    try {
      const response = await fetch(`${GOOGLE_SCRIPT_URL}?action=read`);
      if (response.ok) {
         const data = await response.json();
         if (Array.isArray(data)) return data;
      }
    } catch (error) {
      console.warn("Could not fetch from Google Sheet, falling back to local", error);
    }
  }
  
  // Fallback to local storage
  return getLocalData();
};
