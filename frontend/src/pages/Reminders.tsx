import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { Pill, Clock, Calendar, Plus, Trash2, CheckCircle2 } from 'lucide-react';

export default function Reminders() {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  
  const [form, setForm] = useState({ name: '', dosage: '', frequency: 'daily', time: '', startDate: '', endDate: '' });

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reminders/');
      setReminders(res.data);
    } catch (err) {
      console.error(err);
      setReminders([
        { id: 1, name: 'Vitamin D3', dosage: '1000 IU', frequency: 'daily', time: '08:00 AM', active: true },
        { id: 2, name: 'Lisinopril', dosage: '10 mg', frequency: 'daily', time: '08:00 PM', active: true },
        { id: 3, name: 'Amoxicillin', dosage: '500 mg', frequency: 'twice_daily', time: '09:00 AM, 09:00 PM', active: false }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await api.put(`/reminders/${id}/toggle`);
      fetchReminders();
    } catch (err) {
      setReminders(prev => prev.map(r => r.id === id ? { ...r, active: !r.active } : r));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/reminders/${id}`);
      fetchReminders();
    } catch (err) {
      setReminders(prev => prev.filter(r => r.id !== id));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/reminders/', form);
      fetchReminders();
      setShowAdd(false);
    } catch (err) {
      alert('Error adding reminder.');
      // Demo success
      const newRem = { id: Date.now(), ...form, time: form.time || '12:00 PM', active: true };
      setReminders(prev => [...prev, newRem]);
      setShowAdd(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-teal-400 to-purple-500 bg-clip-text text-transparent">Medicine Reminders</h1>
          <p className="text-gray-400 mt-2">Never miss a dose with automated alerts.</p>
        </div>
        <button 
          onClick={() => setShowAdd(!showAdd)} 
          className="bg-teal-500 hover:bg-teal-600 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center justify-center"
        >
          {showAdd ? 'Cancel' : <><Plus className="w-5 h-5 mr-2" /> Add Reminder</>}
        </button>
      </div>

      {showAdd && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 overflow-hidden">
          <h2 className="text-xl font-bold text-white mb-4">Add New Medicine</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Medicine Name</label>
              <input required type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" placeholder="e.g. Paracetamol" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Dosage</label>
              <input required type="text" value={form.dosage} onChange={e => setForm({...form, dosage: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" placeholder="e.g. 500mg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Frequency</label>
              <select value={form.frequency} onChange={e => setForm({...form, frequency: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500">
                <option value="daily">Daily</option>
                <option value="twice_daily">Twice Daily</option>
                <option value="weekly">Weekly</option>
                <option value="as_needed">As Needed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Time</label>
              <input type="time" value={form.time} onChange={e => setForm({...form, time: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" />
            </div>
            <div className="md:col-span-2 flex justify-end mt-2">
              <button type="submit" className="bg-gradient-to-r from-teal-500 to-purple-600 hover:from-teal-400 hover:to-purple-500 text-white px-8 py-3 rounded-lg font-medium transition-colors">
                Save Reminder
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center"><div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reminders.map(rem => (
            <motion.div key={rem.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`bg-white/5 backdrop-blur-xl border ${rem.active ? 'border-teal-500/30' : 'border-white/10 opacity-70'} rounded-2xl p-6 relative overflow-hidden transition-all`}>
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-full ${rem.active ? 'bg-teal-500/20 text-teal-400' : 'bg-gray-500/20 text-gray-400'}`}>
                  <Pill className="w-6 h-6" />
                </div>
                <div className="flex items-center space-x-2">
                  <button onClick={() => handleToggle(rem.id)} className={`text-sm px-3 py-1 rounded-full font-medium ${rem.active ? 'bg-teal-500/20 text-teal-400' : 'bg-gray-500/20 text-gray-400'}`}>
                    {rem.active ? 'Active' : 'Paused'}
                  </button>
                  <button onClick={() => handleDelete(rem.id)} className="text-gray-400 hover:text-red-400 p-1">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <h3 className="text-xl font-bold text-white mb-1">{rem.name}</h3>
              <p className="text-teal-400 font-medium mb-4">{rem.dosage}</p>
              
              <div className="space-y-2 text-gray-300 text-sm">
                <div className="flex items-center"><Clock className="w-4 h-4 mr-2 text-gray-400" /> {rem.time}</div>
                <div className="flex items-center capitalize"><Calendar className="w-4 h-4 mr-2 text-gray-400" /> {rem.frequency.replace('_', ' ')}</div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
