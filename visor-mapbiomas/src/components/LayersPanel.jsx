/**
 * LAYERS_PANEL_LOGIC: Control de visibilidad, opacidad dinámica y switcher de basemaps.
 * FILTRADO: Renderizado dinámico basado estrictamente en el layersConfig prop.
 */

import React from 'react';
import { BASEMAPS } from '../config/basemaps';

export default function LayersPanel({ 
  layersConfig, 
  activeBasemap, 
  setActiveBasemap, 
  opacities, 
  onOpacityChange 
}) {
  return (
    <div className="layers-panel">
      <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', borderBottom: '1px solid #eee', paddingBottom: '5px' }}>🗺️ Capas y Transparencia</h4>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '15px' }}>
        {layersConfig.map(layer => (
            <div key={layer.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: layer.state ? 'bold' : 'normal' }}>
                  <input type="checkbox" checked={layer.state} onChange={() => layer.setter()} />
                  {layer.label}
                </label>
                {!layer.noOpacity && (
                <span style={{ fontSize: '9px', color: '#888' }}>{Math.round(opacities[layer.key] * 100)}%</span>
                )}
              </div>
              
              {layer.state && !layer.noOpacity && (
                <input 
                  type="range" min="0" max="1" step="0.05" 
                  value={opacities[layer.key]} 
                  onChange={(e) => onOpacityChange(layer.key, e.target.value)}
                  style={{ width: '100%', height: '4px', accentColor: '#1F8D49' }}
                />
              )}
            </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '4px', marginTop: '10px', borderTop: '1px solid #eee', paddingTop: '10px' }}>
        {Object.keys(BASEMAPS).map(k => (
          <button 
            key={k} 
            onClick={() => setActiveBasemap(k)} 
            style={{ 
              flex: 1, padding: '5px', fontSize: '9px', cursor: 'pointer', 
              border: activeBasemap === k ? '2px solid #1F8D49' : '1px solid #ddd', 
              borderRadius: '4px', background: 'white', 
              fontWeight: activeBasemap === k ? 'bold' : 'normal' 
            }}
          >
            {k.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}