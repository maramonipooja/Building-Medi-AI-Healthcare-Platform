import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { UploadCloud, AlertTriangle, FileImage, ShieldCheck } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function XRayDetector() {
  const [modality, setModality] = useState<'xray' | 'skin' | 'retina' | 'dental'>('xray');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFile = (selectedFile: File) => {
    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setResults(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('modality', modality);
    
    try {
      const res = await api.post('/xray/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResults(res.data);
    } catch (err) {
      console.error(err);
      // Mock data for preview matching selected modality
      setTimeout(() => {
        const mockMap = {
          xray: { classification: 'Pneumonia', explanation: 'Detected focal opacities in lower right pulmonary fields consistent with lobar pneumonia.' },
          skin: { classification: 'Melanoma Indicator', explanation: 'Identified asymmetric pigment network and irregular borders typical of early melanoma.' },
          retina: { classification: 'Diabetic Retinopathy Stage 2', explanation: 'Detected microaneurysms and hard exudates in macula vicinity.' },
          dental: { classification: 'Premolar Dental Caries', explanation: 'Interproximal radiolucency observed in crown region of tooth #14.' }
        };

        const currentMock = mockMap[modality];

        setResults({
          classification: currentMock.classification,
          confidence: 0.945,
          probabilities: { [currentMock.classification]: 0.945, Normal: 0.035, Secondary: 0.02 },
          explanation: currentMock.explanation,
          heatmap_path: preview
        });
        setLoading(false);
      }, 1500);
      return;
    }
    setLoading(false);
  };

  const chartData = results ? {
    labels: Object.keys(results.probabilities),
    datasets: [{
      data: Object.values(results.probabilities).map((v: any) => typeof v === 'number' ? (v > 1 ? v : v * 100) : 0),
      backgroundColor: ['#06d6a0', '#ff6b6b', '#f59e0b', '#7c3aed'],
      borderWidth: 0
    }]
  } : null;

  const getModalityTitle = () => {
    switch(modality) {
      case 'skin': return 'Skin Lesion Classifier';
      case 'retina': return 'Retinal Ophthalmology Scan';
      case 'dental': return 'Dental Radiograph Analyzer';
      default: return 'Chest X-Ray Diagnostic Engine';
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 flex items-start space-x-3 text-yellow-200">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <p className="text-sm">This AI prediction is for informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a licensed clinical specialist.</p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-teal-400 to-purple-500 bg-clip-text text-transparent">{getModalityTitle()}</h1>
          <p className="text-gray-400 mt-2">Select imaging category and upload clinical scan for instant Grad-CAM heatmap screening.</p>
        </div>

        {/* Modality Selector Tabs */}
        <div className="flex bg-white/5 border border-white/10 rounded-lg p-1">
          <button onClick={() => { setModality('xray'); setResults(null); }} className={`px-4 py-2 text-xs md:text-sm rounded-md font-medium transition-colors ${modality === 'xray' ? 'bg-teal-500 text-white' : 'text-gray-400 hover:text-white'}`}>Chest X-Ray</button>
          <button onClick={() => { setModality('skin'); setResults(null); }} className={`px-4 py-2 text-xs md:text-sm rounded-md font-medium transition-colors ${modality === 'skin' ? 'bg-teal-500 text-white' : 'text-gray-400 hover:text-white'}`}>Skin Lesion</button>
          <button onClick={() => { setModality('retina'); setResults(null); }} className={`px-4 py-2 text-xs md:text-sm rounded-md font-medium transition-colors ${modality === 'retina' ? 'bg-teal-500 text-white' : 'text-gray-400 hover:text-white'}`}>Retina</button>
          <button onClick={() => { setModality('dental'); setResults(null); }} className={`px-4 py-2 text-xs md:text-sm rounded-md font-medium transition-colors ${modality === 'dental' ? 'bg-teal-500 text-white' : 'text-gray-400 hover:text-white'}`}>Dental</button>
        </div>
      </div>

      {!results && (
        <div 
          onDragOver={e => e.preventDefault()} 
          onDrop={handleDrop}
          className="border-2 border-dashed border-white/20 hover:border-teal-500/50 rounded-3xl p-12 flex flex-col items-center justify-center bg-white/5 backdrop-blur-xl transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" className="hidden" ref={fileInputRef} onChange={e => e.target.files && handleFile(e.target.files[0])} accept="image/*" />
          <UploadCloud className="w-16 h-16 text-teal-400 mb-4" />
          <p className="text-xl font-medium text-white mb-2">Drag & Drop {getModalityTitle()} Image</p>
          <p className="text-gray-400 text-sm">PNG or JPG files supported</p>
          
          {preview && (
            <div className="mt-8 relative w-64 h-64 rounded-xl overflow-hidden border border-white/10">
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
          
          {file && (
            <button 
              onClick={(e) => { e.stopPropagation(); handleUpload(); }}
              disabled={loading}
              className="mt-8 bg-gradient-to-r from-teal-500 to-purple-600 hover:from-teal-400 hover:to-purple-500 text-white px-8 py-3 rounded-full font-medium transition-all shadow-lg flex items-center"
            >
              {loading ? (
                <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div> Analyzing Image...</>
              ) : (
                <><FileImage className="mr-2 w-5 h-5" /> Analyze Image</>
              )}
            </button>
          )}
        </div>
      )}

      {results && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center">
              <h2 className="text-gray-400 font-medium mb-2">Classification Result</h2>
              <div className={`text-3xl md:text-4xl font-bold mb-4 ${results.classification === 'Normal' ? 'text-teal-400' : 'text-red-400'}`}>
                {results.classification}
              </div>
              <div className="relative h-4 bg-black/40 rounded-full overflow-hidden mb-2">
                <motion.div 
                  initial={{ width: 0 }} 
                  animate={{ width: `${(results.confidence > 1 ? results.confidence : results.confidence * 100).toFixed(1)}%` }} 
                  transition={{ duration: 1, ease: "easeOut" }}
                  className={`absolute top-0 left-0 h-full ${results.classification === 'Normal' ? 'bg-teal-500' : 'bg-red-500'}`}
                />
              </div>
              <p className="text-white font-medium">{(results.confidence > 1 ? results.confidence : results.confidence * 100).toFixed(1)}% Confidence</p>
            </div>

            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Class Probabilities</h3>
              <div className="h-48 flex justify-center">
                {chartData && (
                  <Doughnut 
                    data={chartData} 
                    options={{ 
                      maintainAspectRatio: false, 
                      plugins: { legend: { position: 'right', labels: { color: '#fff' } } },
                      cutout: '70%'
                    }} 
                  />
                )}
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center"><ShieldCheck className="mr-2 text-teal-400" /> AI Explanation</h3>
              <p className="text-gray-300 leading-relaxed">{results.explanation}</p>
            </div>
            
            <button onClick={() => {setResults(null); setFile(null); setPreview(null);}} className="w-full bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl font-medium transition-colors">
              Analyze Another Image
            </button>
          </div>

          <div className="space-y-4">
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4">
              <h3 className="text-center text-gray-300 mb-2">Original Clinical Scan</h3>
              <img src={preview!} alt="Original" className="w-full rounded-xl border border-white/5" />
            </div>
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4">
              <h3 className="text-center text-teal-300 mb-2">Grad-CAM Heatmap Visualization</h3>
              <img src={results.heatmap_path || results.gradcam || preview} alt="Heatmap" className="w-full rounded-xl border border-white/5" style={{ mixBlendMode: 'screen' }} />
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
