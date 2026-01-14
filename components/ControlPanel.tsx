
import React from 'react';
import { ViewConfig } from '../types';

interface ControlPanelProps {
  config: ViewConfig;
  onChange: (config: ViewConfig) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onGenerate: () => void;
  onAddArrows: () => void;
  onRemoveArrows: () => void;
  onExportPNG: () => void;
  onExportSVG: () => void;
  isProcessing: boolean;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  config,
  onChange,
  onFileUpload,
  onGenerate,
  onAddArrows,
  onRemoveArrows,
  onExportPNG,
  onExportSVG,
  isProcessing
}) => {
  const updateConfig = (key: keyof ViewConfig, value: any) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="w-80 bg-slate-900 border-l border-slate-700 h-screen overflow-y-auto p-6 space-y-8 flex-shrink-0 custom-scrollbar relative">
      {isProcessing && (
        <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] z-50 flex items-center justify-center cursor-wait">
          <div className="flex flex-col items-center space-y-3">
             <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
             <span className="text-sky-400 font-bold tracking-widest text-xs uppercase">Computing Paths</span>
          </div>
        </div>
      )}

      <div className="flex items-center space-x-3 mb-2">
        <div className="w-8 h-8 bg-sky-500 rounded flex items-center justify-center shadow-lg shadow-sky-500/20">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
          </svg>
        </div>
        <h1 className="text-xl font-black text-slate-100 tracking-tight">GridPath <span className="text-sky-500">Artist</span></h1>
      </div>
      
      <section className="space-y-4">
        <h2 className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em]">01 Source</h2>
        <div className="relative group">
          <input 
            type="file" 
            accept="image/*" 
            onChange={onFileUpload}
            className="hidden" 
            id="file-upload"
          />
          <label 
            htmlFor="file-upload" 
            className="flex flex-col items-center justify-center w-full px-4 py-5 border-2 border-dashed border-slate-700 rounded-xl cursor-pointer hover:border-sky-500 hover:bg-slate-800 transition-all text-slate-400 group-hover:text-slate-200"
          >
            <svg className="w-6 h-6 mb-2 opacity-40 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span className="text-xs font-semibold">Upload Color Map</span>
          </label>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em]">02 Configuration</h2>
        <div className="space-y-2">
          <div className="flex justify-between text-[11px] font-bold uppercase text-slate-400">
            <span>Grid Resolution</span>
            <span className="text-sky-500">{config.gridX}px</span>
          </div>
          <input 
            type="range" min="10" max="300" 
            value={config.gridX} 
            onChange={(e) => updateConfig('gridX', parseInt(e.target.value))}
            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-500"
          />
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em]">03 Algorithm</h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-[11px] font-bold uppercase text-slate-400">
              <span>Thickness</span>
              <span className="text-sky-500">{(config.lineWidth * 100).toFixed(0)}%</span>
            </div>
            <input 
              type="range" min="0.1" max="1.0" step="0.05"
              value={config.lineWidth} 
              onChange={(e) => updateConfig('lineWidth', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[11px] font-bold uppercase text-slate-400">
              <span>Path Complexity</span>
              <span className="text-sky-500">{(config.breakFactor * 100).toFixed(0)}%</span>
            </div>
            <input 
              type="range" min="0" max="0.9" step="0.05"
              value={config.breakFactor} 
              onChange={(e) => updateConfig('breakFactor', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-500"
            />
          </div>

          <button 
            onClick={onGenerate}
            className="w-full bg-sky-600 hover:bg-sky-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg active:scale-[0.98] flex items-center justify-center space-x-2"
          >
            <span>Magic Generate</span>
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[10px] font-bold uppercase text-amber-500 tracking-[0.2em]">Manual Controls</h2>
        <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 space-y-4">
          <label className="flex items-center justify-between cursor-pointer group">
            <span className="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Edit Mode</span>
            <div className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={config.editMode} 
                onChange={(e) => updateConfig('editMode', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
            </div>
          </label>
          {config.editMode && (
            <div className="text-[10px] text-slate-500 leading-relaxed font-medium">
              <p className="flex items-center space-x-2">
                <span className="w-1 h-1 bg-amber-500 rounded-full"></span>
                <span><b>Click & Drag</b>: Draw path</span>
              </p>
              <p className="flex items-center space-x-2">
                <span className="w-1 h-1 bg-amber-500 rounded-full"></span>
                <span><b>Shift + Drag</b>: Erase path</span>
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em]">04 Details</h2>
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-[11px] font-bold uppercase text-slate-400">
              <span>Arrow Size</span>
              <span className="text-sky-500">{config.arrowSize}x</span>
            </div>
            <input 
              type="range" min="0.5" max="3" step="0.1"
              value={config.arrowSize} 
              onChange={(e) => updateConfig('arrowSize', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={onAddArrows} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold py-2.5 rounded-lg transition-all">Add Arrows</button>
            <button onClick={onRemoveArrows} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold py-2.5 rounded-lg transition-all text-slate-400">Clear</button>
          </div>
        </div>
      </section>

      <section className="space-y-4 pt-4 border-t border-slate-800">
        <h2 className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em]">Export</h2>
        <div className="grid grid-cols-2 gap-4">
          <button onClick={onExportPNG} className="bg-slate-100 hover:bg-white text-slate-900 font-bold py-3 rounded-xl text-xs transition-all flex items-center justify-center shadow-lg active:scale-95">PNG</button>
          <button onClick={onExportSVG} className="bg-slate-100 hover:bg-white text-slate-900 font-bold py-3 rounded-xl text-xs transition-all flex items-center justify-center shadow-lg active:scale-95">SVG</button>
        </div>
      </section>

      <div className="pt-8 pb-4 text-center">
        <p className="text-[9px] text-slate-600 font-black uppercase tracking-[0.3em]">GridPath Studio 1.0</p>
      </div>
    </div>
  );
};

export default ControlPanel;
