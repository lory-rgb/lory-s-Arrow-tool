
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
    <div className="w-80 bg-slate-900 border-l border-slate-700 h-screen overflow-y-auto p-6 space-y-8 flex-shrink-0">
      <h1 className="text-2xl font-bold text-sky-400">GridPath Artist</h1>
      
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase text-slate-400 tracking-wider">Step 1: Image Source</h2>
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
            className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-sky-500 hover:bg-slate-800 transition-all text-slate-300"
          >
            <span>Upload Color Map</span>
          </label>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase text-slate-400 tracking-wider">Step 2: Grid Settings</h2>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Grid Width (X)</span>
            <span className="text-sky-400">{config.gridX}</span>
          </div>
          <input 
            type="range" min="10" max="300" 
            value={config.gridX} 
            onChange={(e) => updateConfig('gridX', parseInt(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase text-slate-400 tracking-wider">Step 3: Path Logic</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Thickness</span>
            <span className="text-sky-400">{(config.lineWidth * 100).toFixed(0)}%</span>
          </div>
          <input 
            type="range" min="0.1" max="1.0" step="0.05"
            value={config.lineWidth} 
            onChange={(e) => updateConfig('lineWidth', parseFloat(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Break Factor</span>
            <span className="text-sky-400">{(config.breakFactor * 100).toFixed(0)}%</span>
          </div>
          <input 
            type="range" min="0" max="0.9" step="0.05"
            value={config.breakFactor} 
            onChange={(e) => updateConfig('breakFactor', parseFloat(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>

        <label className="flex items-center space-x-3 cursor-pointer">
          <input 
            type="checkbox" 
            checked={config.preferOutline} 
            onChange={(e) => updateConfig('preferOutline', e.target.checked)}
            className="w-4 h-4 rounded text-sky-500 bg-slate-800 border-slate-700 focus:ring-sky-500"
          />
          <span className="text-sm">Prioritize Outlines</span>
        </label>

        <button 
          onClick={onGenerate}
          disabled={isProcessing}
          className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 py-3 rounded-lg font-bold transition-all shadow-lg active:scale-95"
        >
          {isProcessing ? 'Processing...' : 'Magic Generate'}
        </button>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase text-slate-400 tracking-wider font-bold text-amber-500">Manual Edit Mode</h2>
        <div className="p-3 bg-slate-800 rounded-lg border border-slate-700 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm font-medium">Enable Editing</span>
            <div className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={config.editMode} 
                onChange={(e) => updateConfig('editMode', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </div>
          </label>
          {config.editMode && (
            <div className="text-[11px] text-slate-400 space-y-1">
              <p>• <b>Left Click & Drag</b>: Draw path</p>
              <p>• <b>Shift + Drag</b>: Erase path</p>
              <p>• <b>Right/Middle Click</b>: Pan view</p>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase text-slate-400 tracking-wider">Step 4: Details</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Arrow Size</span>
            <span className="text-sky-400">{config.arrowSize}x</span>
          </div>
          <input 
            type="range" min="0.5" max="3" step="0.1"
            value={config.arrowSize} 
            onChange={(e) => updateConfig('arrowSize', parseFloat(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button 
            onClick={onAddArrows}
            className="w-full bg-slate-700 hover:bg-slate-600 py-2 rounded-lg text-sm transition-all"
          >
            Add Arrows
          </button>
          <button 
            onClick={onRemoveArrows}
            className="w-full bg-slate-800 hover:bg-slate-700 py-2 rounded-lg text-sm transition-all text-slate-400"
          >
            Clear Arrows
          </button>
        </div>
      </section>

      <section className="space-y-4 pt-4 border-t border-slate-800">
        <h2 className="text-sm font-semibold uppercase text-slate-400 tracking-wider">Export</h2>
        <div className="grid grid-cols-2 gap-4">
          <button onClick={onExportPNG} className="bg-slate-800 hover:bg-slate-700 py-2 rounded text-sm transition-all">PNG</button>
          <button onClick={onExportSVG} className="bg-slate-800 hover:bg-slate-700 py-2 rounded text-sm transition-all">SVG</button>
        </div>
      </section>

      <div className="text-[10px] text-slate-500 pt-8 text-center uppercase tracking-widest">
        GridPath Studio v1.0
      </div>
    </div>
  );
};

export default ControlPanel;
