import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { Users, UserPlus, FileText, Calendar, Activity, Zap } from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await api.get('/dashboard/admin');
      setData(res.data);
    } catch (err) {
      console.error(err);
      // Dummy data
      setData({
        stats: {
          totalPatients: 1245,
          totalDoctors: 84,
          totalAppointments: 356,
          totalReports: 892
        },
        appointmentsData: {
          labels: ['Completed', 'Pending', 'Canceled'],
          data: [250, 80, 26]
        },
        diseasesData: {
          labels: ['Pneumonia', 'Covid-19', 'Tuberculosis', 'Normal'],
          data: [120, 45, 10, 400]
        },
        aiUsage: {
          symptomChecks: 450,
          xrayScans: 320,
          reportAnalyses: 512
        }
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex h-screen items-center justify-center"><div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const statCards = [
    { title: 'Total Patients', value: data.stats.totalPatients, icon: <Users className="w-8 h-8 text-blue-400" />, bg: 'bg-blue-500/20' },
    { title: 'Active Doctors', value: data.stats.totalDoctors, icon: <UserPlus className="w-8 h-8 text-purple-400" />, bg: 'bg-purple-500/20' },
    { title: 'Appointments (Monthly)', value: data.stats.totalAppointments, icon: <Calendar className="w-8 h-8 text-teal-400" />, bg: 'bg-teal-500/20' },
    { title: 'Reports Processed', value: data.stats.totalReports, icon: <FileText className="w-8 h-8 text-orange-400" />, bg: 'bg-orange-500/20' },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-teal-400 to-purple-500 bg-clip-text text-transparent">Admin Analytics</h1>
        <p className="text-gray-400 mt-2">Platform overview and AI usage statistics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex items-center space-x-4">
            <div className={`p-4 rounded-full ${stat.bg}`}>
              {stat.icon}
            </div>
            <div>
              <p className="text-gray-400 text-sm">{stat.title}</p>
              <h2 className="text-2xl font-bold text-white">{stat.value.toLocaleString()}</h2>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Appointment Status</h2>
          <div className="h-64 flex justify-center">
            <Doughnut 
              data={{
                labels: data.appointmentsData.labels,
                datasets: [{
                  data: data.appointmentsData.data,
                  backgroundColor: ['#06d6a0', '#f59e0b', '#ef4444'],
                  borderWidth: 0
                }]
              }}
              options={{ maintainAspectRatio: false, plugins: { legend: { labels: { color: '#fff' } } }, cutout: '70%' }}
            />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Disease Detection Stats (X-Ray)</h2>
          <div className="h-64">
            <Bar 
              data={{
                labels: data.diseasesData.labels,
                datasets: [{
                  label: 'Cases Detected',
                  data: data.diseasesData.data,
                  backgroundColor: 'rgba(124, 58, 237, 0.8)'
                }]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: { grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#9ca3af' } },
                  x: { grid: { display: false }, ticks: { color: '#9ca3af' } }
                },
                plugins: { legend: { display: false } }
              }}
            />
          </div>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
        <h2 className="text-xl font-semibold text-white mb-6 flex items-center"><Zap className="mr-2 text-teal-400" /> AI Usage Metrics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-black/20 p-6 rounded-xl border border-white/5 text-center">
            <p className="text-gray-400 mb-2">Symptom Checks</p>
            <p className="text-3xl font-bold text-teal-400">{data.aiUsage.symptomChecks}</p>
          </div>
          <div className="bg-black/20 p-6 rounded-xl border border-white/5 text-center">
            <p className="text-gray-400 mb-2">X-Ray Scans Processed</p>
            <p className="text-3xl font-bold text-purple-400">{data.aiUsage.xrayScans}</p>
          </div>
          <div className="bg-black/20 p-6 rounded-xl border border-white/5 text-center">
            <p className="text-gray-400 mb-2">Reports Analyzed</p>
            <p className="text-3xl font-bold text-blue-400">{data.aiUsage.reportAnalyses}</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
