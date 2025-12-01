import React, { useEffect, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { TestResult, TestType, DashboardStats } from '../types';
import { fetchAllResults, calculateStats } from '../services/dataService';

interface DashboardProps {
  onBack: () => void;
}

const StatCard: React.FC<{ title: string; stats: DashboardStats; color: string }> = ({ title, stats, color }) => (
  <div className={`p-4 rounded-lg shadow-md border-l-4 ${color} bg-white`}>
    <h3 className="font-bold text-gray-700 text-lg mb-2">{title}</h3>
    <div className="grid grid-cols-2 gap-2 text-sm">
      <div className="text-gray-500">จำนวน: <span className="font-semibold text-gray-900">{stats.count}</span></div>
      <div className="text-gray-500">เฉลี่ย (Mean): <span className="font-semibold text-gray-900">{stats.mean.toFixed(2)}</span></div>
      <div className="text-gray-500">สูงสุด (Max): <span className="font-semibold text-gray-900">{stats.max}</span></div>
      <div className="text-gray-500">ต่ำสุด (Min): <span className="font-semibold text-gray-900">{stats.min}</span></div>
      <div className="col-span-2 text-gray-500">S.D.: <span className="font-semibold text-gray-900">{stats.sd.toFixed(2)}</span></div>
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ onBack }) => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const data = await fetchAllResults();
    // Sort by timestamp descending
    data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setResults(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const preStats = calculateStats(results, TestType.PRE);
  const postStats = calculateStats(results, TestType.POST);
  const improvement = postStats.mean - preStats.mean;
  const improvementPercent = preStats.mean > 0 ? (improvement / preStats.mean) * 100 : 0;

  // Prepare Chart Data
  const chartData = [
    { name: 'Pre-Test', avg: preStats.mean, max: preStats.max },
    { name: 'Post-Test', avg: postStats.mean, max: postStats.max },
  ];

  if (loading) return <div className="flex justify-center items-center h-screen">กำลังโหลดข้อมูล...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary">Dashboard ผลการประเมิน</h1>
            <p className="text-gray-600">วิชา 0404 408 ปฏิบัติการรักษาโรคขั้นพื้นฐาน</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition"
            >
              🔄 อัปเดตข้อมูล
            </button>
            <button 
              onClick={onBack}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Pre-Test" stats={preStats} color="border-orange-500" />
          <StatCard title="Post-Test" stats={postStats} color="border-green-500" />
          
          <div className="p-4 rounded-lg shadow-md border-l-4 border-blue-500 bg-white flex flex-col justify-center">
            <h3 className="font-bold text-gray-700 text-lg mb-2">การพัฒนา (Improvement)</h3>
            <div className="text-3xl font-bold text-blue-600 mb-1">
              {improvement > 0 ? '+' : ''}{improvement.toFixed(2)} คะแนน
            </div>
            <div className="text-sm text-gray-500">
              คิดเป็น {improvementPercent.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-80">
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="font-bold text-gray-700 mb-4">เปรียบเทียบค่าเฉลี่ย (Mean Comparison)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="avg" fill="#0e7490" name="คะแนนเฉลี่ย" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="font-bold text-gray-700 mb-4">แนวโน้มคะแนนสูงสุด (Max Trend)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="max" stroke="#16a34a" strokeWidth={2} name="คะแนนสูงสุด" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-4 bg-gray-50 border-b">
            <h3 className="font-bold text-gray-700">รายการผลการสอบล่าสุด (Recent Submissions)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
              <thead className="text-xs text-gray-700 uppercase bg-gray-100">
                <tr>
                  <th scope="col" className="px-6 py-3">เวลา</th>
                  <th scope="col" className="px-6 py-3">รหัสนิสิต</th>
                  <th scope="col" className="px-6 py-3">ชื่อ-สกุล</th>
                  <th scope="col" className="px-6 py-3">ประเภท</th>
                  <th scope="col" className="px-6 py-3">คะแนน</th>
                </tr>
              </thead>
              <tbody>
                {results.slice(0, 50).map((row, index) => (
                  <tr key={index} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4">{new Date(row.timestamp).toLocaleString('th-TH')}</td>
                    <td className="px-6 py-4 font-mono">{row.studentId}</td>
                    <td className="px-6 py-4">{row.studentName}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs text-white ${row.testType === TestType.PRE ? 'bg-orange-500' : 'bg-green-500'}`}>
                        {row.testType}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold">{row.score}/10</td>
                  </tr>
                ))}
                {results.length === 0 && (
                   <tr>
                     <td colSpan={5} className="px-6 py-4 text-center">ยังไม่มีข้อมูล</td>
                   </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
