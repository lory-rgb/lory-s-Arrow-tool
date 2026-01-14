
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GridState, ViewConfig, GridCell, Direction } from './types';
import { sampleImageToGrid, detectBlobs, generateMazeForGroup } from './utils/gridUtils';
import ControlPanel from './components/ControlPanel';

const App: React.FC = () => {
  const [grid, setGrid] = useState<GridState | null>(null);
  const [config, setConfig] = useState<ViewConfig>({
    gridX: 80,
    lineWidth: 0.4,
    breakFactor: 0.15,
    arrowSize: 1.5,
    showGrid: false,
    editMode: false,
    preferOutline: true,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [lastMouse, setLastMouse] = useState({ x: 0, y: 0 });
  const [lastEditCell, setLastEditCell] = useState<{x: number, y: number} | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceImage = useRef<HTMLImageElement | null>(null);
  const cellSize = 10;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        sourceImage.current = img;
        const initialGrid = sampleImageToGrid(img, config.gridX);
        setGrid(initialGrid);
        setOffset({ x: (window.innerWidth - 320) / 2 - (initialGrid.width * cellSize) / 2, y: window.innerHeight / 2 - (initialGrid.height * cellSize) / 2 });
        setScale(1.5);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = () => {
    if (!sourceImage.current || !grid) return;
    setIsProcessing(true);

    setTimeout(() => {
      const newGrid = sampleImageToGrid(sourceImage.current!, config.gridX);
      const blobs = detectBlobs(newGrid);

      blobs.forEach(blobIndices => {
        generateMazeForGroup(newGrid, blobIndices, config.breakFactor, config.preferOutline);
      });

      setGrid(newGrid);
      setIsProcessing(false);
    }, 50);
  };

  const handleAddArrows = () => {
    if (!grid) return;
    const newGrid = { ...grid };
    // Clear existing arrows first
    newGrid.cells.forEach(row => row.forEach(cell => cell.hasArrow = null));

    newGrid.cells.forEach((row, y) => {
      row.forEach((cell, x) => {
        const connCount = Object.values(cell.connections).filter(Boolean).length;
        if (connCount === 1) {
          if (Math.random() < 0.4) {
            const dir = (Object.keys(cell.connections) as Array<Direction>).find(d => cell.connections[d]);
            if (dir) {
              // Logic: To point tip "outward", if connection is North, the line is above.
              // So the arrow at center should point South.
              let outwardDir: Direction = 'n';
              if (dir === 'n') outwardDir = 's';
              else if (dir === 's') outwardDir = 'n';
              else if (dir === 'e') outwardDir = 'w';
              else if (dir === 'w') outwardDir = 'e';
              cell.hasArrow = outwardDir;
            }
          }
        }
      });
    });
    setGrid({ ...newGrid });
  };

  const handleRemoveArrows = () => {
    if (!grid) return;
    const newGrid = { ...grid };
    newGrid.cells.forEach(row => row.forEach(cell => cell.hasArrow = null));
    setGrid({ ...newGrid });
  };

  const getGridCoords = (clientX: number, clientY: number) => {
    if (!canvasRef.current || !grid) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (clientX - rect.left - offset.x) / scale;
    const y = (clientY - rect.top - offset.y) / scale;
    const gx = Math.floor(x / cellSize);
    const gy = Math.floor(y / cellSize);
    if (gx >= 0 && gx < grid.width && gy >= 0 && gy < grid.height) {
      return { x: gx, y: gy };
    }
    return null;
  };

  const toggleConnection = (cellA: {x: number, y: number}, cellB: {x: number, y: number}, erase: boolean = false) => {
    if (!grid) return;
    const newGrid = { ...grid };
    const dx = cellB.x - cellA.x;
    const dy = cellB.y - cellA.y;
    
    // Only adjacent cells
    if (Math.abs(dx) + Math.abs(dy) !== 1) return;

    let dirA: Direction, dirB: Direction;
    if (dx === 1) { dirA = 'e'; dirB = 'w'; }
    else if (dx === -1) { dirA = 'w'; dirB = 'e'; }
    else if (dy === 1) { dirA = 's'; dirB = 'n'; }
    else { dirA = 'n'; dirB = 's'; }

    if (newGrid.cells[cellA.y][cellA.x].color === 'TRANSPARENT' || 
        newGrid.cells[cellB.y][cellB.x].color === 'TRANSPARENT') return;

    const value = erase ? false : true;
    newGrid.cells[cellA.y][cellA.x].connections[dirA] = value;
    newGrid.cells[cellB.y][cellB.x].connections[dirB] = value;
    
    setGrid({ ...newGrid });
  };

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !grid) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    const lineThickness = cellSize * config.lineWidth;

    // Draw helper grid if editing
    if (config.editMode) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1 / scale;
      for (let i = 0; i <= grid.width; i++) {
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, grid.height * cellSize);
      }
      for (let j = 0; j <= grid.height; j++) {
        ctx.moveTo(0, j * cellSize);
        ctx.lineTo(grid.width * cellSize, j * cellSize);
      }
      ctx.stroke();
    }

    grid.cells.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell.color === 'TRANSPARENT') return;

        const cx = x * cellSize + cellSize / 2;
        const cy = y * cellSize + cellSize / 2;

        ctx.strokeStyle = cell.color;
        ctx.lineWidth = lineThickness;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const dirs: Direction[] = ['n', 's', 'e', 'w'];
        dirs.forEach(dir => {
          if (cell.connections[dir]) {
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            let tx = cx, ty = cy;
            if (dir === 'n') ty -= cellSize;
            if (dir === 's') ty += cellSize;
            if (dir === 'e') tx += cellSize;
            if (dir === 'w') tx -= cellSize;
            ctx.lineTo(tx, ty);
            ctx.stroke();
          }
        });

        const hasNoConns = !cell.connections.n && !cell.connections.s && !cell.connections.e && !cell.connections.w;
        if (hasNoConns) {
           ctx.fillStyle = cell.color;
           ctx.beginPath();
           ctx.arc(cx, cy, lineThickness / 2, 0, Math.PI * 2);
           ctx.fill();
        }

        if (cell.hasArrow) {
          const arrowLen = lineThickness * config.arrowSize;
          const arrowWidth = lineThickness * config.arrowSize * 0.8;
          ctx.fillStyle = cell.color;
          ctx.save();
          ctx.translate(cx, cy);
          let angle = 0;
          if (cell.hasArrow === 'n') angle = -Math.PI/2;
          if (cell.hasArrow === 's') angle = Math.PI/2;
          if (cell.hasArrow === 'e') angle = 0;
          if (cell.hasArrow === 'w') angle = Math.PI;
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-arrowLen, -arrowWidth/2);
          ctx.lineTo(-arrowLen, arrowWidth/2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      });
    });

    ctx.restore();
  }, [grid, config, offset, scale]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || e.button === 2) {
      setIsDragging(true);
      setLastMouse({ x: e.clientX, y: e.clientY });
      e.preventDefault();
    } else if (e.button === 0 && config.editMode) {
      const coords = getGridCoords(e.clientX, e.clientY);
      if (coords) {
        setIsEditing(true);
        setLastEditCell(coords);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const dx = e.clientX - lastMouse.x;
      const dy = e.clientY - lastMouse.y;
      setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      setLastMouse({ x: e.clientX, y: e.clientY });
    } else if (isEditing && config.editMode) {
      const coords = getGridCoords(e.clientX, e.clientY);
      if (coords && lastEditCell) {
        if (coords.x !== lastEditCell.x || coords.y !== lastEditCell.y) {
          toggleConnection(lastEditCell, coords, e.shiftKey);
          setLastEditCell(coords);
        }
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsEditing(false);
    setLastEditCell(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    const zoomSpeed = 0.001;
    const oldScale = scale;
    const newScale = Math.min(Math.max(scale - e.deltaY * zoomSpeed, 0.1), 10);
    
    // Zoom toward mouse
    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = (e.clientX - rect.left - offset.x) / oldScale;
    const my = (e.clientY - rect.top - offset.y) / oldScale;
    
    const newOffsetX = e.clientX - rect.left - mx * newScale;
    const newOffsetY = e.clientY - rect.top - my * newScale;
    
    setScale(newScale);
    setOffset({ x: newOffsetX, y: newOffsetY });
  };

  const exportPNG = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = 'grid-path.png';
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const exportSVG = () => {
    if (!grid) return;
    const lineThickness = cellSize * config.lineWidth;
    const width = grid.width * cellSize;
    const height = grid.height * cellSize;

    let svgContent = `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">`;
    svgContent += `<rect width="100%" height="100%" fill="none" />`;

    grid.cells.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell.color === 'TRANSPARENT') return;
        const cx = x * cellSize + cellSize / 2;
        const cy = y * cellSize + cellSize / 2;

        const dirs: Direction[] = ['n', 's', 'e', 'w'];
        dirs.forEach(dir => {
          if (cell.connections[dir]) {
            let tx = cx, ty = cy;
            if (dir === 'n') ty -= cellSize;
            if (dir === 's') ty += cellSize;
            if (dir === 'e') tx += cellSize;
            if (dir === 'w') tx -= cellSize;
            svgContent += `<line x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}" stroke="${cell.color}" stroke-width="${lineThickness}" stroke-linecap="round" />`;
          }
        });

        if (cell.hasArrow) {
          const arrowLen = lineThickness * config.arrowSize;
          const arrowWidth = lineThickness * config.arrowSize * 0.8;
          let angle = 0;
          if (cell.hasArrow === 'n') angle = -90;
          if (cell.hasArrow === 's') angle = 90;
          if (cell.hasArrow === 'e') angle = 0;
          if (cell.hasArrow === 'w') angle = 180;
          svgContent += `<path d="M 0 0 L ${-arrowLen} ${-arrowWidth/2} L ${-arrowLen} ${arrowWidth/2} Z" fill="${cell.color}" transform="translate(${cx}, ${cy}) rotate(${angle})" />`;
        }
      });
    });

    svgContent += `</svg>`;
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'grid-path.svg';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans">
      <main className="flex-1 relative overflow-hidden">
        {!grid && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 text-slate-500 z-10 pointer-events-none">
            <svg className="w-16 h-16 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-xl">Upload an image to start generating paths</p>
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={window.innerWidth - 320}
          height={window.innerHeight}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
          className={`block w-full h-full ${config.editMode ? 'cursor-crosshair' : 'cursor-grab'}`}
        />
        {grid && (
           <div className="absolute bottom-6 left-6 flex items-center space-x-4 bg-slate-900/80 backdrop-blur px-4 py-2 rounded-full border border-slate-700 text-[10px] uppercase tracking-widest text-slate-400 select-none">
             <span>Grid: {grid.width}x{grid.height}</span>
             <span className="w-px h-3 bg-slate-700"></span>
             <span>Middle/Right Drag to Pan</span>
             <span className="w-px h-3 bg-slate-700"></span>
             <span>Scroll to Zoom</span>
             {config.editMode && (
               <>
                 <span className="w-px h-3 bg-slate-700"></span>
                 <span className="text-amber-500 font-bold">Edit Mode Active</span>
               </>
             )}
           </div>
        )}
      </main>

      <ControlPanel
        config={config}
        onChange={setConfig}
        onFileUpload={handleFileUpload}
        onGenerate={handleGenerate}
        onAddArrows={handleAddArrows}
        onRemoveArrows={handleRemoveArrows}
        onExportPNG={exportPNG}
        onExportSVG={exportSVG}
        isProcessing={isProcessing}
      />
    </div>
  );
};

export default App;
