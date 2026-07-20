import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { 
  Heart, Activity, Droplets, Flame, Calendar, Pill, User
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler
);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/dashboard/patient');
        setData(response.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <div className="flex h-screen items-center justify-center"><div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const chartData = {
    labels: data?.trends?.labels || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Weight (kg)',
        data: data?.trends?.weight || [70, 71, 70, 69, 68, 68],
        borderColor: '#06d6a0',
        backgroundColor: 'rgba(6, 214, 160, 0.2)',
        fill: true,
      },
      {
        label: 'Calories (kcal)',
        data: data?.trends?.calories || [2000, 2100, 1950, 2200, 2050, 1900],
        borderColor: '#7c3aed',
        backgroundColor: 'rgba(124, 58, 237, 0.2)',
        fill: true,
      }
    ]
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }}
      className="p-6 md:p-8 space-y-8"
    >
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-teal-400 to-purple-500 bg-clip-text text-transparent">
          Welcome back, {user?.name || 'Patient'}
        </h1>
        <p className="text-gray-400">
          {data?.summary || 'Your health is looking great today. Keep up the good work!'}
        </p>
      </div>

      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex items-center space-x-4 relative overflow-hidden">
          <div className="p-4 bg-teal-500/20 rounded-full text-teal-400">
            <Activity className="w-8 h-8" />
          </div>
          <div>
            <p className="text-gray-400 text-sm">Health Score</p>
            <h2 className="text-2xl font-bold text-white">{data?.metrics?.healthScore || 92} / 100</h2>
          </div>
        </motion.div>

        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex items-center space-x-4">
          <div className="p-4 bg-blue-500/20 rounded-full text-blue-400">
            <User className="w-8 h-8" />
          </div>
          <div>
            <p className="text-gray-400 text-sm">BMI</p>
            <h2 className="text-2xl font-bold text-white">{data?.metrics?.bmi || 22.5} <span className="text-sm font-normal text-green-400">(Normal)</span></h2>
          </div>
        </motion.div>

        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex items-center space-x-4">
          <div className="p-4 bg-red-500/20 rounded-full text-red-400">
            <Heart className="w-8 h-8 animate-pulse" />
          </div>
          <div>
            <p className="text-gray-400 text-sm">Heart Rate</p>
            <h2 className="text-2xl font-bold text-white">{data?.metrics?.heartRate || 72} bpm</h2>
          </div>
        </motion.div>

        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex items-center space-x-4">
          <div className="p-4 bg-purple-500/20 rounded-full text-purple-400">
            <Activity className="w-8 h-8" />
          </div>
          <div>
            <p className="text-gray-400 text-sm">Blood Pressure</p>
            <h2 className="text-2xl font-bold text-white">{data?.metrics?.bloodPressure || '120/80'} mmHg</h2>
          </div>
        </motion.div>

        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex items-center space-x-4">
          <div className="p-4 bg-orange-500/20 rounded-full text-orange-400">
            <Flame className="w-8 h-8" />
          </div>
          <div>
            <p className="text-gray-400 text-sm">Calories</p>
            <h2 className="text-2xl font-bold text-white">{data?.metrics?.calories || 1850} kcal</h2>
          </div>
        </motion.div>

        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex items-center space-x-4 relative overflow-hidden">
          <div className="p-4 bg-cyan-500/20 rounded-full text-cyan-400">
            <Droplets className="w-8 h-8" />
          </div>
          <div>
            <p className="text-gray-400 text-sm">Water Intake</p>
            <h2 className="text-2xl font-bold text-white">{data?.metrics?.water || 2.5} L</h2>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-cyan-500/30">
            <motion.div 
              className="h-full bg-cyan-400" 
              initial={{ width: 0 }}
              animate={{ width: `${(2.5/3)*100}%` }}
              transition={{ duration: 1 }}
            />
          </div>
        </motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <div className="flex items-center space-x-2 mb-6">
            <Pill className="text-teal-400 w-6 h-6" />
            <h2 className="text-xl font-semibold text-white">Today's Medicine</h2>
          </div>
          <div className="space-y-4">
            {(data?.medicines || [{ id: 1, name: 'Vitamin D', time: '08:00 AM', status: 'Taken' }, { id: 2, name: 'Aspirin', time: '08:00 PM', status: 'Pending' }]).map((med: any) => (
              <div key={med.id} className="flex justify-between items-center p-4 bg-white/5 rounded-xl border border-white/5">
                <div>
                  <h3 className="text-white font-medium">{med.name}</h3>
                  <p className="text-sm text-gray-400">{med.time}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${med.status === 'Taken' ? 'bg-teal-500/20 text-teal-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                  {med.status}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <div className="flex items-center space-x-2 mb-6">
            <Calendar className="text-purple-400 w-6 h-6" />
            <h2 className="text-xl font-semibold text-white">Upcoming Appointments</h2>
          </div>
          <div className="space-y-4">
            {(data?.appointments || [{ id: 1, doctor: 'Dr. Sarah Smith', specialty: 'Cardiologist', time: 'Tomorrow, 10:00 AM' }]).map((apt: any) => (
              <div key={apt.id} className="flex justify-between items-center p-4 bg-white/5 rounded-xl border border-white/5">
                <div>
                  <h3 className="text-white font-medium">{apt.doctor}</h3>
                  <p className="text-sm text-gray-400">{apt.specialty}</p>
                  <p className="text-sm text-teal-400 mt-1">{apt.time}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div variants={item} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
        <h2 className="text-xl font-semibold text-white mb-6">Health Trends</h2>
        <div className="h-[300px] w-full">
          <Line 
            data={chartData} 
            options={{ 
              responsive: true, 
              maintainAspectRatio: false,
              scales: {
                y: { grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#9ca3af' } },
                x: { grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#9ca3af' } }
              },
              plugins: { legend: { labels: { color: '#fff' } } }
            }} 
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
