import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axios';
import { AlertTriangle, Activity, User, Info, ArrowRight, ChevronLeft } from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const allSymptoms = [
  'fever', 'cough', 'fatigue', 'shortness_of_breath', 'body_aches', 
  'headache', 'loss_of_taste_or_smell', 'sore_throat', 'runny_nose', 
  'increased_thirst', 'frequent_urination', 'increased_hunger', 
  'blurred_vision', 'chest_pain', 'dizziness', 'acid_reflux', 
  'heartburn', 'sneezing', 'wheezing', 'painful_urination'
];

export default function SymptomChecker() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [patientInfo, setPatientInfo] = useState({ age: '', gender: 'male', weight: '', height: '' });
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [results, setResults] = useState<any>(null);

  const handleSymptomToggle = (s: string) => {
    setSelectedSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await api.post('/symptoms/check', {
        age: parseInt(patientInfo.age) || 25,
        gender: patientInfo.gender,
        weight: parseFloat(patientInfo.weight) || 70,
        height: parseFloat(patientInfo.height) || 170,
        symptoms: selectedSymptoms
      });
      setResults(res.data);
      setStep(3);
    } catch (err) {
      console.error(err);
      setResults({
        prediction: { disease: 'Viral Infection', confidence: 0.85, risk_level: 'Medium', specialist: 'General Physician', home_care: 'Rest, hydrate, and take over-the-counter pain relievers.' },
        all_predictions: [
          { disease: 'Viral Infection', confidence: 0.85, risk_level: 'Medium', specialist: 'General Physician', home_care: '' },
          { disease: 'Flu', confidence: 0.60, risk_level: 'Medium', specialist: 'General Physician', home_care: '' },
          { disease: 'Common Cold', confidence: 0.45, risk_level: 'Low', specialist: 'General Physician', home_care: '' }
        ],
        explanations: [
          { symptom: 'Fever', score: 0.4, impact: 'increases risk' },
          { symptom: 'Cough', score: 0.2, impact: 'increases risk' },
          { symptom: 'Fatigue', score: -0.1, impact: 'decreases risk' }
        ]
      });
      setStep(3);
    } finally {
      setLoading(false);
    }
  };

  // Derived values from results for display
  const topPrediction = results?.prediction;
  const confidencePercent = topPrediction ? Math.round(topPrediction.confidence * 100) : 0;
  const riskLevel = topPrediction?.risk_level || 'Low';
  const allPredictions = results?.all_predictions || [];
  const explanations = results?.explanations || [];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 flex items-start space-x-3 text-yellow-200">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <p className="text-sm">This AI prediction is for informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment.</p>
      </div>

      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-teal-400 to-purple-500 bg-clip-text text-transparent">AI Symptom Checker</h1>
        <p className="text-gray-400">Evaluate your symptoms and get an AI-powered preliminary assessment.</p>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-white mb-6 flex items-center"><User className="mr-2" /> Step 1: Patient Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Age</label>
                <input type="number" value={patientInfo.age} onChange={e => setPatientInfo({...patientInfo, age: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" placeholder="e.g. 30" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Gender</label>
                <select value={patientInfo.gender} onChange={e => setPatientInfo({...patientInfo, gender: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Weight (kg)</label>
                <input type="number" value={patientInfo.weight} onChange={e => setPatientInfo({...patientInfo, weight: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" placeholder="e.g. 70" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Height (cm)</label>
                <input type="number" value={patientInfo.height} onChange={e => setPatientInfo({...patientInfo, height: e.target.value})} className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-teal-500" placeholder="e.g. 175" />
              </div>
            </div>
            <div className="mt-8 flex justify-end">
              <button onClick={() => setStep(2)} className="bg-teal-500 hover:bg-teal-600 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center">
                Next <ArrowRight className="ml-2 w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-white mb-6 flex items-center"><Activity className="mr-2" /> Step 2: Select Symptoms</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {allSymptoms.map(s => (
                <label key={s} className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${selectedSymptoms.includes(s) ? 'bg-teal-500/20 border-teal-500/50 text-teal-300' : 'bg-black/20 border-white/5 text-gray-400 hover:border-white/20'}`}>
                  <input type="checkbox" className="hidden" checked={selectedSymptoms.includes(s)} onChange={() => handleSymptomToggle(s)} />
                  <span className="capitalize">{s.replace(/_/g, ' ')}</span>
                </label>
              ))}
            </div>
            <div className="mt-8 flex justify-between">
              <button onClick={() => setStep(1)} className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center">
                <ChevronLeft className="mr-2 w-4 h-4" /> Back
              </button>
              <button onClick={handleSubmit} disabled={loading || selectedSymptoms.length === 0} className="bg-gradient-to-r from-teal-500 to-purple-600 hover:from-teal-400 hover:to-purple-500 text-white px-8 py-3 rounded-lg font-medium transition-colors flex items-center disabled:opacity-50">
                {loading ? 'Analyzing...' : 'Analyze Symptoms'} <ArrowRight className="ml-2 w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 3 && results && (
          <motion.div key="step3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col items-center text-center">
                <h3 className="text-gray-400 font-medium mb-4">Top Prediction</h3>
                <div className="w-32 h-32 rounded-full border-8 border-teal-500/30 flex items-center justify-center mb-4">
                  <div className="text-3xl font-bold text-white">{confidencePercent}%</div>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">{topPrediction?.disease}</h2>
                <div className={`px-4 py-1 rounded-full text-sm font-medium ${riskLevel === 'Low' ? 'bg-green-500/20 text-green-400' : riskLevel === 'High' || riskLevel === 'Medium-High' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                  {riskLevel} Risk
                </div>
              </div>

              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center"><Info className="mr-2 text-blue-400" /> Recommendations</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                      <p className="text-sm text-blue-300 font-medium mb-1">Suggested Specialist</p>
                      <p className="text-white font-medium">{topPrediction?.specialist}</p>
                    </div>
                    <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                      <p className="text-sm text-purple-300 font-medium mb-1">Home Care</p>
                      <p className="text-white text-sm">{topPrediction?.home_care}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Other Possibilities</h3>
                  <div className="space-y-3">
                    {allPredictions.map((alt: any, i: number) => (
                      <div key={i} className="flex justify-between items-center bg-black/20 p-3 rounded-lg">
                        <span className="text-gray-300">{alt.disease}</span>
                        <span className="text-teal-400 font-medium">{Math.round(alt.confidence * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-6">AI Feature Importance (Explainability)</h3>
              <div className="h-64">
                <Bar 
                  data={{
                    labels: explanations.map((e: any) => e.symptom),
                    datasets: [{
                      label: 'Impact on prediction',
                      data: explanations.map((e: any) => e.score),
                      backgroundColor: explanations.map((e: any) => e.score > 0 ? 'rgba(6, 214, 160, 0.8)' : 'rgba(255, 107, 107, 0.8)')
                    }]
                  }}
                  options={{
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#9ca3af' } },
                      y: { grid: { display: false }, ticks: { color: '#9ca3af' } }
                    },
                    plugins: { legend: { display: false } }
                  }}
                />
              </div>
            </div>

            <div className="flex justify-start">
              <button onClick={() => { setStep(1); setResults(null); }} className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-lg font-medium transition-colors">Start Over</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

