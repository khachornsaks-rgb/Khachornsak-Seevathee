import React, { useState } from 'react';
import { EXAM_QUESTIONS } from './constants';
import { AppState, StudentInfo, TestType, TestResult } from './types';
import Dashboard from './components/Dashboard';
import { submitTestResult } from './services/dataService';

const GoogleScriptHelpModal = ({ onClose }: { onClose: () => void }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
    <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">วิธีตั้งค่า Google Sheets (สำหรับผู้ดูแล)</h2>
      <p className="mb-2 text-sm text-gray-600">เนื่องจากระบบทำงานบนเว็บแอปโดยไม่มี Backend คุณต้องติดตั้ง Google Apps Script นี้ใน Google Sheet ของคุณ</p>
      <ol className="list-decimal pl-5 space-y-2 text-sm text-gray-700 mb-4">
        <li>สร้าง Google Sheet ใหม่ แล้วไปที่ <strong>Extensions {'>'} Apps Script</strong></li>
        <li>ลบโค้ดเดิมและวางโค้ดด้านล่างลงไป</li>
        <li>กด <strong>Deploy {'>'} New deployment</strong></li>
        <li>เลือก type เป็น <strong>Web app</strong></li>
        <li>ตรง 'Who has access' เลือก <strong>Anyone</strong> (สำคัญมาก)</li>
        <li>กด Deploy และคัดลอก URL ที่ได้</li>
        <li>นำ URL ไปใส่ในไฟล์ <code>constants.ts</code> ตรงตัวแปร <code>GOOGLE_SCRIPT_URL</code></li>
      </ol>
      <div className="bg-gray-100 p-4 rounded text-xs font-mono overflow-x-auto mb-4">
        <pre>{`
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const rawData = JSON.parse(e.postData.contents);
  
  if (rawData.action === 'submit') {
    const data = rawData.data;
    sheet.appendRow([
      data.timestamp,
      data.studentId,
      data.studentName,
      data.testType,
      data.score,
      JSON.stringify(data.answers)
    ]);
    return ContentService.createTextOutput(JSON.stringify({status: 'success'}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0];
  const results = [];
  
  // Skip header, assuming Row 1 is header
  // Header order must match appendRow: timestamp, studentId, studentName, testType, score, answers
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    results.push({
      timestamp: row[0],
      studentId: row[1],
      studentName: row[2],
      testType: row[3],
      score: Number(row[4]),
      answers: JSON.parse(row[5] || '{}')
    });
  }
  
  return ContentService.createTextOutput(JSON.stringify(results))
    .setMimeType(ContentService.MimeType.JSON);
}
        `}</pre>
      </div>
      <button onClick={onClose} className="bg-primary text-white px-4 py-2 rounded hover:bg-secondary w-full">
        ปิดหน้าต่าง
      </button>
    </div>
  </div>
);

const SubmitConfirmationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  totalQuestions, 
  answeredCount 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onConfirm: () => void;
  totalQuestions: number;
  answeredCount: number;
}) => {
  if (!isOpen) return null;

  const unanswered = totalQuestions - answeredCount;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-2xl transform transition-all scale-100 border border-gray-100">
        <div className="text-center mb-4">
          <div className="mx-auto w-12 h-12 bg-cyan-100 rounded-full flex items-center justify-center mb-3 text-2xl">
            {unanswered > 0 ? '⚠️' : '📝'}
          </div>
          <h3 className="text-xl font-bold text-gray-800">ยืนยันการส่งคำตอบ</h3>
        </div>
        
        {unanswered > 0 ? (
          <div className="mb-6 text-center">
             <p className="text-gray-600 mb-2">คุณยังทำข้อสอบไม่ครบ</p>
             <p className="text-orange-600 font-bold bg-orange-50 py-2 rounded-lg border border-orange-100">
               เหลืออีก {unanswered} ข้อ
             </p>
             <p className="text-xs text-gray-400 mt-2">ต้องการส่งคำตอบเลยหรือไม่?</p>
          </div>
        ) : (
          <p className="text-gray-600 mb-6 text-center">
            คุณทำครบ {totalQuestions} ข้อแล้ว<br/>ต้องการส่งคำตอบและดูผลคะแนนเลยหรือไม่?
          </p>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition font-medium"
          >
            กลับไปทำต่อ
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-secondary transition font-bold shadow-lg shadow-cyan-500/30"
          >
            ส่งคำตอบ
          </button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [screen, setScreen] = useState<AppState['currentScreen']>('welcome');
  const [studentInfo, setStudentInfo] = useState<StudentInfo>({ id: '', name: '' });
  const [testType, setTestType] = useState<TestType | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [lastResult, setLastResult] = useState<TestResult | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // --- Handlers ---

  const handleStart = (type: TestType) => {
    if (!studentInfo.id || !studentInfo.name) {
      alert("กรุณากรอกรหัสนิสิตและชื่อ-สกุลให้ครบถ้วน");
      return;
    }
    setTestType(type);
    setAnswers({});
    setScreen('exam');
    window.scrollTo(0, 0);
  };

  const handleAnswer = (questionId: number, choiceKey: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: choiceKey }));
  };

  const calculateScore = () => {
    let score = 0;
    EXAM_QUESTIONS.forEach(q => {
      if (answers[q.id] === q.correctKey) score++;
    });
    return score;
  };

  const handleSubmitClick = () => {
    setShowSubmitModal(true);
  };

  const processSubmission = async () => {
    setShowSubmitModal(false);
    const score = calculateScore();
    const result: TestResult = {
      timestamp: new Date().toISOString(),
      studentId: studentInfo.id,
      studentName: studentInfo.name,
      testType: testType!,
      score,
      totalScore: EXAM_QUESTIONS.length,
      answers
    };

    // Save Data
    await submitTestResult(result);

    setLastResult(result);
    setScreen('result');
    window.scrollTo(0, 0);
  };

  // --- Render Screens ---

  if (screen === 'dashboard') {
    return <Dashboard onBack={() => setScreen('welcome')} />;
  }

  if (screen === 'welcome') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-cyan-50 to-blue-100">
        <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-primary mb-2">โครงการเตรียมความพร้อม</h1>
            <p className="text-gray-600 font-medium">รายวิชา 0404 408 ปฏิบัติการรักษาโรคขั้นพื้นฐาน</p>
            <div className="mt-2 text-xs text-gray-400 cursor-pointer hover:underline" onClick={() => setShowHelp(true)}>
              ⚙️ System Setup (Admin Only)
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">รหัสนิสิต (Student ID)</label>
              <input
                type="text"
                value={studentInfo.id}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, ''); // Filter numbers only
                  setStudentInfo({ ...studentInfo, id: val });
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                placeholder="กรอกตัวเลขเท่านั้น"
                maxLength={12}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-สกุล (Full Name)</label>
              <input
                type="text"
                value={studentInfo.name}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^a-zA-Zก-๙\s]/g, ''); // Filter text only
                  setStudentInfo({ ...studentInfo, name: val });
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                placeholder="ภาษาไทย หรือ อังกฤษ"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <button
              onClick={() => handleStart(TestType.PRE)}
              disabled={!studentInfo.id || !studentInfo.name}
              className="flex flex-col items-center justify-center p-4 bg-orange-50 border-2 border-orange-200 rounded-lg hover:bg-orange-100 hover:border-orange-400 transition disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              <span className="text-lg font-bold text-orange-700 group-hover:scale-105 transition-transform">Pre-Test</span>
              <span className="text-xs text-orange-600">แบบทดสอบก่อนเรียน</span>
            </button>
            <button
              onClick={() => handleStart(TestType.POST)}
              disabled={!studentInfo.id || !studentInfo.name}
              className="flex flex-col items-center justify-center p-4 bg-green-50 border-2 border-green-200 rounded-lg hover:bg-green-100 hover:border-green-400 transition disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              <span className="text-lg font-bold text-green-700 group-hover:scale-105 transition-transform">Post-Test</span>
              <span className="text-xs text-green-600">แบบทดสอบหลังเรียน</span>
            </button>
          </div>
          
          <div className="pt-4 border-t border-gray-100">
             <button 
                onClick={() => setScreen('dashboard')}
                className="w-full py-2 text-sm text-gray-500 hover:text-primary underline"
             >
               ดู Dashboard ผลการประเมิน
             </button>
          </div>
        </div>
        {showHelp && <GoogleScriptHelpModal onClose={() => setShowHelp(false)} />}
      </div>
    );
  }

  if (screen === 'exam') {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        {/* Header */}
        <div className="bg-white shadow-sm sticky top-0 z-10 border-b border-gray-200">
          <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
            <div>
              <h2 className="font-bold text-primary text-lg">{testType}</h2>
              <p className="text-xs text-gray-500">{studentInfo.name} ({studentInfo.id})</p>
            </div>
            <div className="text-sm font-medium bg-gray-100 px-3 py-1 rounded-full text-gray-600">
              ทำไปแล้ว {Object.keys(answers).length} / {EXAM_QUESTIONS.length}
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
          {EXAM_QUESTIONS.map((q, index) => (
            <div key={q.id} className="bg-white rounded-lg p-6 shadow-sm border border-gray-100">
              <div className="flex gap-3 mb-4">
                <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-cyan-100 text-cyan-800 font-bold rounded-full">
                  {index + 1}
                </span>
                <p className="text-gray-800 font-medium text-lg pt-1">{q.question}</p>
              </div>
              <div className="space-y-3 pl-11">
                {q.options.map((opt) => (
                  <label 
                    key={opt.key} 
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition select-none
                      ${answers[q.id] === opt.key 
                        ? 'bg-cyan-50 border-cyan-500 ring-1 ring-cyan-500' 
                        : 'border-gray-200 hover:bg-gray-50'}`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      value={opt.key}
                      checked={answers[q.id] === opt.key}
                      onChange={() => handleAnswer(q.id, opt.key)}
                      className="mt-1 w-4 h-4 text-primary focus:ring-primary border-gray-300"
                    />
                    <span className="text-gray-700">
                      <span className="font-bold mr-2">{opt.key}.</span>
                      {opt.text}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Submit Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
          <div className="max-w-3xl mx-auto flex justify-end">
            <button
              onClick={handleSubmitClick}
              className="bg-primary hover:bg-secondary text-white font-bold py-2 px-8 rounded-lg shadow-lg transition transform active:scale-95"
            >
              ส่งคำตอบ
            </button>
          </div>
        </div>

        {/* Confirmation Modal */}
        <SubmitConfirmationModal 
          isOpen={showSubmitModal}
          onClose={() => setShowSubmitModal(false)}
          onConfirm={processSubmission}
          totalQuestions={EXAM_QUESTIONS.length}
          answeredCount={Object.keys(answers).length}
        />
      </div>
    );
  }

  if (screen === 'result' && lastResult) {
    const percentage = (lastResult.score / lastResult.totalScore) * 100;
    const isPostTest = lastResult.testType === TestType.POST;

    return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-3xl mx-auto space-y-6">
          
          {/* Score Card */}
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className={`p-6 text-center text-white ${isPostTest ? 'bg-gradient-to-r from-teal-500 to-emerald-600' : 'bg-gradient-to-r from-orange-400 to-red-500'}`}>
              <h2 className="text-2xl font-bold mb-2">ผลการทดสอบ {lastResult.testType}</h2>
              <p className="opacity-90">{studentInfo.name}</p>
              <div className="mt-6 mb-2">
                <span className="text-6xl font-extrabold">{lastResult.score}</span>
                <span className="text-xl opacity-75"> / {lastResult.totalScore}</span>
              </div>
              <p className="text-lg font-medium">{percentage}%</p>
            </div>
            <div className="p-4 bg-gray-50 flex justify-center gap-4">
              <button onClick={() => setScreen('dashboard')} className="text-primary hover:underline font-medium">
                ดูสถิติรวม (Dashboard)
              </button>
              <span className="text-gray-300">|</span>
              <button onClick={() => {
                setStudentInfo({ id: '', name: '' });
                setScreen('welcome');
              }} className="text-gray-500 hover:text-gray-700">
                กลับหน้าแรก
              </button>
            </div>
          </div>

          {/* Answer Key / Explanation (Show only for Post-Test) */}
          {isPostTest && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2">เฉลยและคำอธิบาย</h3>
              {EXAM_QUESTIONS.map((q, index) => {
                const isCorrect = lastResult.answers[q.id] === q.correctKey;
                return (
                  <div key={q.id} className={`bg-white rounded-lg p-6 shadow-sm border-l-4 ${isCorrect ? 'border-green-500' : 'border-red-500'}`}>
                    <div className="flex justify-between items-start mb-2">
                       <h4 className="font-bold text-gray-800">ข้อที่ {index + 1}</h4>
                       <span className={`px-2 py-1 rounded text-xs text-white ${isCorrect ? 'bg-green-500' : 'bg-red-500'}`}>
                         {isCorrect ? 'ถูกต้อง' : 'ผิด'}
                       </span>
                    </div>
                    <p className="text-gray-700 mb-4">{q.question}</p>
                    
                    <div className="bg-gray-50 p-4 rounded-md space-y-2 text-sm">
                      <p>
                        <span className="font-bold text-gray-600">คำตอบที่ถูกต้อง: </span>
                        <span className="text-green-700 font-medium">
                           {q.options.find(o => o.key === q.correctKey)?.key}. {q.options.find(o => o.key === q.correctKey)?.text}
                        </span>
                      </p>
                      <p>
                        <span className="font-bold text-gray-600">เหตุผล: </span>
                        <span className="text-gray-600">{q.reason}</span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!isPostTest && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center text-blue-800">
              <p>สำหรับการสอบ Pre-Test จะไม่แสดงเฉลย เพื่อใช้ประเมินความรู้พื้นฐานก่อนเรียน</p>
              <p className="mt-2 text-sm">กรุณาเข้าสู่บทเรียนและทำ Post-Test เพื่อดูเฉลยละเอียด</p>
            </div>
          )}

        </div>
      </div>
    );
  }

  return null;
};

export default App;