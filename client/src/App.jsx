import React, { useState, useEffect } from 'react';
import axios from 'axios';
import CurveEditor from './components/CurveEditor';
import { Save, FolderOpen, FileText, ChevronRight, Activity, Menu, X, Download, Trash2 } from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';

function App() {
  const [presets, setPresets] = useState([]);
  const [currentCurve, setCurrentCurve] = useState(null);
  const [saveName, setSaveName] = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    fetchPresets();
  }, []);

  const fetchPresets = async (selectFirst = false) => {
    try {
      const res = await axios.get(`${API_BASE}/presets`);
      setPresets(res.data);

      if (selectFirst && res.data.length > 0) {
        loadPreset(res.data[0].id);
      } else if (res.data.length > 0 && !currentCurve) {
        loadPreset(res.data[0].id);
      } else if (res.data.length === 0) {
        setCurrentCurve(null);
      }
    } catch (err) {
      console.error('Failed to fetch presets', err);
    }
  };

  const loadPreset = async (id) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/presets/${id}`);
      setCurrentCurve(res.data);
      setSaveName(res.data.name + ' - Copy');
      if (window.innerWidth < 1024) setSidebarOpen(false); // Auto-close on mobile
    } catch (err) {
      console.error('Failed to load preset', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e, id, name) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      await axios.delete(`${API_BASE}/presets/${id}`);
      // If we deleted the current curve, clear selection or select another
      if (currentCurve && presets.find(p => p.id === id)?.name === currentCurve.name) {
        fetchPresets(true); // reload and select first
      } else {
        fetchPresets();
      }
    } catch (err) {
      console.error('Failed to delete preset', err);
      alert('Failed to delete preset');
    }
  };

  const handleCurveChange = (newBreakpoints) => {
    setCurrentCurve(prev => ({
      ...prev,
      breakpoints: newBreakpoints
    }));
  };

  const handleSave = async () => {
    if (!saveName) {
      alert('Please enter a name for the curve');
      return;
    }
    try {
      await axios.post(`${API_BASE}/save`, {
        filename: saveName,
        curveData: currentCurve
      });
      alert('Curve saved successfully!');
      fetchPresets();
    } catch (err) {
      console.error('Failed to save curve', err);
    }
  };

  const handleExport = () => {
    if (!currentCurve) return;

    // Use the user-editable name if available, otherwise fallback
    const exportName = saveName || currentCurve.name || 'target_curve';
    const safeFilename = exportName.replace(/[^a-z0-9_\-\s()]/gi, '_').trim();

    let output = '';
    output += `NAME\n${exportName}\n`;
    // Add default device name if missing? Or omit. Dirac usually expects it.
    output += `DEVICENAME\n${currentCurve.deviceName || 'Authorized Device'}\n`;
    output += `BREAKPOINTS\n`;

    // Sort just in case
    const sortedPoints = [...(currentCurve.breakpoints || [])].sort((a, b) => a.f - b.f);
    sortedPoints.forEach(b => {
      output += `${b.f} ${b.db}\n`;
    });

    output += `LOWLIMIT HZ\n20\n`;
    output += `HIGHLIMIT HZ\n20000\n`;

    const blob = new Blob([output], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFilename}.targetcurve`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col font-sans overflow-hidden selection:bg-blue-500/30">

      {/* Dynamic Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 bg-slate-900/80 backdrop-blur-xl border-b border-white/5 py-4 px-6 flex items-center justify-between shadow-2xl">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors text-slate-400 hover:text-white"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Activity className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent tracking-tight">
                DIRAC TARGET CURVE
              </h1>
              <span className="text-xs text-slate-500 font-medium tracking-widest uppercase">Designer Edition</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            disabled={!currentCurve}
            className={`px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium rounded-lg border border-white/5 transition-all flex items-center gap-2 ${!currentCurve ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative z-10">

        {/* Sidebar Drawer */}
        <aside
          className={`
                fixed lg:static inset-y-0 left-0 z-30 w-72 bg-slate-900/95 lg:bg-transparent border-r border-white/5 shadow-2xl lg:shadow-none transform transition-transform duration-300 ease-in-out
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:w-0 lg:opacity-0 lg:overflow-hidden'}
            `}
        >
          <div className="h-full flex flex-col p-6 overflow-y-auto">
            <div className="flex items-center justify-between lg:hidden mb-6">
              <h2 className="font-bold text-white">Presets</h2>
              <button onClick={() => setSidebarOpen(false)} className="text-slate-400"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-6">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4 px-2">Library</h2>
                <div className="flex flex-col gap-1">
                  {presets.map(p => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group border pr-2 ${currentCurve?.name === p.name
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/30 shadow-lg shadow-blue-900/20'
                        : 'hover:bg-white/5 text-slate-400 hover:text-slate-200 border-transparent'
                        }`}
                    >
                      <button
                        onClick={() => loadPreset(p.id)}
                        className="flex-1 flex items-center gap-3 text-left overflow-hidden outline-none"
                      >
                        <FileText className={`w-4 h-4 shrink-0 ${currentCurve?.name === p.name ? 'text-blue-400' : 'opacity-50'}`} />
                        <span className="font-medium text-sm truncate">{p.name}</span>
                      </button>

                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleDelete(e, p.id, p.name)}
                          className="p-1.5 hover:bg-red-500/20 hover:text-red-400 rounded-lg text-slate-500 transition-colors"
                          title="Delete curve"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        {currentCurve?.name === p.name && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Backdrop for mobile sidebar */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Editor Area */}
        <section className="flex-1 p-4 lg:p-8 overflow-y-auto flex flex-col items-center w-full">
          {currentCurve ? (
            <div className="w-full max-w-5xl flex flex-col gap-6 animate-in fade-in zoom-in duration-300">

              <CurveEditor data={currentCurve} onChange={handleCurveChange} />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white/5 p-6 rounded-2xl border border-white/5 overflow-hidden relative">
                  <div className="absolute top-0 right-0 p-4 opacity-10"><Activity className="w-24 h-24" /></div>
                  <h3 className="text-lg font-bold text-white mb-2">Curve Properties</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm text-slate-400">
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-slate-600 mb-1">Total Points</span>
                      <span className="text-2xl font-mono text-white">{currentCurve.breakpoints?.length || 0}</span>
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-slate-600 mb-1">Range</span>
                      <span className="text-white">20Hz - 20kHz</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-2xl border border-white/10 shadow-xl flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <Save className="w-5 h-5 text-blue-400" />
                      Save Preset
                    </h3>
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-500 uppercase ml-1">Name</label>
                      <input
                        type="text"
                        value={saveName}
                        onChange={(e) => setSaveName(e.target.value)}
                        className="bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500/50 focus:bg-black/40 transition-all text-white placeholder:text-slate-600 text-sm"
                        placeholder="e.g. Bass Boost +6dB"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleSave}
                    className="mt-6 w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-blue-900/30 group"
                  >
                    <span>Save Changes</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-6 animate-in fade-in zoom-in duration-500">
              <div className="w-24 h-24 rounded-full bg-slate-800/50 flex items-center justify-center animate-pulse">
                <FolderOpen className="w-10 h-10 opacity-50" />
              </div>
              <div className="text-center">
                <h2 className="text-xl font-bold text-white mb-2">No Preset Selected</h2>
                <p className="max-w-xs mx-auto text-sm">Select a target curve from the library to start designing.</p>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-20 bg-slate-950 border-t border-white/5 py-3 px-6 text-center text-[10px] text-slate-600 font-mono tracking-wider uppercase">
        Dirac Live Target Curve Designer <span className="opacity-50 mx-2">|</span> v1.1.0
      </footer>
    </div>
  );
}

export default App;
