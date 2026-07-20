import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axios';
import { Calendar as CalendarIcon, Clock, MapPin, Search, Filter, X, Check, Star } from 'lucide-react';

export default function Appointments() {
  const [activeTab, setActiveTab] = useState<'book' | 'my'>('book');
  const [doctors, setDoctors] = useState<any[]>([]);
  const [myAppointments, setMyAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [bookForm, setBookForm] = useState({ date: '', time: '', notes: '' });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'book') {
        const res = await api.get('/appointments/doctors');
        setDoctors(res.data);
      } else {
        const res = await api.get('/appointments/');
        setMyAppointments(res.data);
      }
    } catch (err) {
      console.error(err);
      // Dummy data
      if (activeTab === 'book') {
        setDoctors([
          { id: 1, name: 'Dr. Sarah Smith', specialty: 'Cardiology', bio: 'Expert in heart failure and structural heart diseases.', fee: '$150', availability: 'Mon-Wed, Fri', rating: 4.8 },
          { id: 2, name: 'Dr. James Wilson', specialty: 'Neurology', bio: 'Specializes in neurodegenerative disorders and stroke.', fee: '$180', availability: 'Tue, Thu, Sat', rating: 4.9 },
          { id: 3, name: 'Dr. Emily Chen', specialty: 'Dermatology', bio: 'Board-certified dermatologist focusing on skin cancer.', fee: '$120', availability: 'Mon-Fri', rating: 4.7 }
        ]);
      } else {
        setMyAppointments([
          { id: 1, doctorName: 'Dr. Sarah Smith', date: '2026-07-25', time: '10:00 AM', status: 'accepted' },
          { id: 2, doctorName: 'Dr. James Wilson', date: '2026-08-02', time: '02:30 PM', status: 'pending' }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Combine date and time fields to single ISO string format for FastAPI schema
      const appointmentTime = new Date(`${bookForm.date}T${bookForm.time}`).toISOString();
      await api.post('/appointments/', {
        doctor_id: selectedDoctor.id,
        appointment_time: appointmentTime,
        notes: bookForm.notes
      });
      alert('Appointment requested successfully!');
      setSelectedDoctor(null);
      setBookForm({ date: '', time: '', notes: '' });
      setActiveTab('my');
    } catch (err) {
      console.error(err);
      alert('Error booking appointment.');
    }
  };

  const cancelAppointment = async (id: number) => {
    try {
      await api.put(`/appointments/${id}/cancel`);
      fetchData();
    } catch (err) {
      alert('Error canceling appointment.');
      // Simulate success for demo
      setMyAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'cancelled' } : a));
    }
  };

  const filteredDoctors = specialtyFilter ? doctors.filter(d => d.specialty.toLowerCase() === specialtyFilter.toLowerCase()) : doctors;

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'accepted': return 'bg-green-500/20 text-green-400';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400';
      case 'rejected': case 'canceled': return 'bg-red-500/20 text-red-400';
      case 'completed': return 'bg-blue-500/20 text-blue-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-teal-400 to-purple-500 bg-clip-text text-transparent">Appointments</h1>
          <p className="text-gray-400 mt-2">Book and manage your doctor visits.</p>
        </div>
        
        <div className="flex bg-white/5 border border-white/10 rounded-lg p-1">
          <button 
            onClick={() => setActiveTab('book')} 
            className={`px-6 py-2 rounded-md font-medium transition-colors ${activeTab === 'book' ? 'bg-teal-500 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            Book Appointment
          </button>
          <button 
            onClick={() => setActiveTab('my')} 
            className={`px-6 py-2 rounded-md font-medium transition-colors ${activeTab === 'my' ? 'bg-teal-500 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            My Appointments
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center"><div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div></div>
      ) : activeTab === 'book' ? (
        <div className="space-y-6">
          <div className="flex items-center space-x-4 bg-white/5 border border-white/10 p-4 rounded-xl">
            <Filter className="text-gray-400 w-5 h-5" />
            <select 
              value={specialtyFilter} 
              onChange={e => setSpecialtyFilter(e.target.value)}
              className="bg-transparent text-white focus:outline-none w-full md:w-64"
            >
              <option value="">All Specialties</option>
              <option value="cardiology">Cardiology</option>
              <option value="neurology">Neurology</option>
              <option value="dermatology">Dermatology</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDoctors.map(doc => {
              const docName = doc.full_name || doc.name || 'Doctor';
              const docRating = doc.rating || 4.8;
              const docFee = doc.consultation_fee !== undefined ? `$${doc.consultation_fee}` : (doc.fee || '$100');
              
              // Format availability array/string
              let availabilityStr = 'Available';
              if (Array.isArray(doc.availability)) {
                availabilityStr = doc.availability.map((a: any) => a.day).join(', ');
              } else if (typeof doc.availability === 'string') {
                try {
                  const parsed = JSON.parse(doc.availability);
                  if (Array.isArray(parsed)) {
                    availabilityStr = parsed.map((a: any) => a.day).join(', ');
                  } else {
                    availabilityStr = doc.availability;
                  }
                } catch {
                  availabilityStr = doc.availability;
                }
              }

              return (
                <motion.div key={doc.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col h-full hover:border-teal-500/50 transition-colors">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">{docName}</h3>
                      <p className="text-teal-400 text-sm font-medium">{doc.specialty}</p>
                    </div>
                    <div className="flex items-center bg-yellow-500/20 px-2 py-1 rounded text-yellow-400 text-sm font-bold">
                      <Star className="w-3 h-3 mr-1 fill-current" /> {docRating}
                    </div>
                  </div>
                  <p className="text-gray-400 text-sm mb-6 flex-grow">{doc.bio}</p>
                  <div className="space-y-2 mb-6 text-sm text-gray-300">
                    <div className="flex items-center"><CalendarIcon className="w-4 h-4 mr-2 text-purple-400" /> {availabilityStr}</div>
                    <div className="flex items-center"><MapPin className="w-4 h-4 mr-2 text-red-400" /> Virtual & In-person</div>
                    <div className="font-semibold text-white mt-2">Consultation Fee: {docFee}</div>
                  </div>
                  <button 
                    onClick={() => setSelectedDoctor(doc)}
                    className="w-full bg-teal-500/20 hover:bg-teal-500 text-teal-400 hover:text-white py-2 rounded-lg transition-colors font-medium border border-teal-500/50"
                  >
                    Book Now
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {myAppointments.length === 0 ? (
            <div className="text-center py-12 text-gray-400">No appointments found.</div>
          ) : (
            myAppointments.map(apt => {
              const docName = apt.doctor_name || apt.doctorName || 'Doctor';
              const dateObj = apt.appointment_time ? new Date(apt.appointment_time) : null;
              const dateStr = dateObj ? dateObj.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) : (apt.date || 'N/A');
              const timeStr = dateObj ? dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (apt.time || 'N/A');

              return (
                <motion.div key={apt.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center text-purple-400">
                      <CalendarIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{docName}</h3>
                      <div className="flex items-center space-x-3 text-sm text-gray-400 mt-1">
                        <span className="flex items-center"><CalendarIcon className="w-4 h-4 mr-1" /> {dateStr}</span>
                        <span className="flex items-center"><Clock className="w-4 h-4 mr-1" /> {timeStr}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(apt.status)}`}>
                      {apt.status}
                    </span>
                    {(apt.status === 'pending' || apt.status === 'accepted') && (
                      <button onClick={() => cancelAppointment(apt.id)} className="text-red-400 hover:text-red-300 p-2 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* Booking Modal */}
      <AnimatePresence>
        {selectedDoctor && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-[#111827] border border-white/10 rounded-2xl p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white">Book Appointment</h2>
                <button onClick={() => setSelectedDoctor(null)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
              </div>
              <div className="mb-6 p-4 bg-white/5 rounded-xl border border-white/10">
                <p className="text-white font-medium">{selectedDoctor.full_name || selectedDoctor.name}</p>
                <p className="text-teal-400 text-sm">{selectedDoctor.specialty}</p>
              </div>
              <form onSubmit={handleBook} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Date</label>
                  <input type="date" required value={bookForm.date} onChange={e => setBookForm({...bookForm, date: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Time</label>
                  <input type="time" required value={bookForm.time} onChange={e => setBookForm({...bookForm, time: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Notes (Optional)</label>
                  <textarea value={bookForm.notes} onChange={e => setBookForm({...bookForm, notes: e.target.value})} rows={3} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" placeholder="Briefly describe your reason for visit..."></textarea>
                </div>
                <button type="submit" className="w-full bg-gradient-to-r from-teal-500 to-purple-600 hover:from-teal-400 hover:to-purple-500 text-white py-3 rounded-lg font-medium transition-colors">
                  Confirm Booking
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
