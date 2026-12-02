"use client";

import { useEffect, ReactNode } from 'react';
import { 
  MapContainer, 
  TileLayer, 
  Marker, 
  Popup, 
  Polyline, 
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L, { LatLngExpression, LeafletMouseEvent, DivIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// === Types ===
interface PathPoint { lat: number; lng: number; label?: string; risk?: { risk: number; color: string } }
interface HeatmapPoint { lat: number; lng: number; risk: number }
interface KnownZone { pos: [number, number]; name: string; risk: number; type: 'safe' | 'caution' | 'danger' }
interface RiskData { risk: number; color: string; aiReason?: string }

interface SafePathMapProps {
  startPoint: PathPoint | null;
  endPoint: PathPoint | null;
  safePath: PathPoint[];
  heatmapData: HeatmapPoint[];
  selectionMode: 'start' | 'end' | null;
  onLocationSelect: (lat: number, lng: number, type: 'start' | 'end') => void;
  startRisk: RiskData | null;
  endRisk: RiskData | null;
  knownZones: KnownZone[];
}

// === Helper Components ===
const LocationSelector = ({ onLocationSelect, selectionMode }: { onLocationSelect: (lat: number, lng: number, type: 'start' | 'end') => void; selectionMode: 'start' | 'end' | null }) => {
  useMapEvents({
    click: (e: LeafletMouseEvent) => {
      if (!selectionMode) return;
      setTimeout(() => onLocationSelect(e.latlng.lat, e.latlng.lng, selectionMode), 50);
    }
  });
  return null;
};

const FitMapToBounds = ({ points }: { points: PathPoint[] }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length >= 2) {
      const bounds = L.latLngBounds(points.map(p => [p.lat, p.lng] as LatLngExpression));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [points, map]);
  return null;
};

const CircleMarker = ({ center, radius, color, fillColor, fillOpacity, weight, children }: { center: LatLngExpression; radius: number; color: string; fillColor: string; fillOpacity: number; weight: number; children?: ReactNode }) => {
  const customIcon: DivIcon = L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: ${fillColor}; width: ${radius * 2}px; height: ${radius * 2}px; border-radius: 50%; border: ${weight}px solid ${color}; opacity: ${fillOpacity}; pointer-events: all;"></div>`,
    iconSize: [radius * 2, radius * 2],
    iconAnchor: [radius, radius]
  });
  return <Marker position={center} icon={customIcon}>{children}</Marker>;
};

// === Main Map Component ===
export default function SafePathMap({
  startPoint, endPoint, safePath, heatmapData, selectionMode, onLocationSelect, startRisk, endRisk, knownZones
}: SafePathMapProps) {
  
  // ✅ FIX: Only run Leaflet setup in the browser
  useEffect(() => {
    const defaultIcon = L.Icon.Default.prototype as { _getIconUrl?: () => string | null };
    delete defaultIcon._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
  }, []);

  const DEFAULT_CENTER: [number, number] = [9.03, 38.74];

  return (
    <div className="h-[400px] md:h-[600px] rounded-2xl overflow-hidden shadow-2xl">
      <MapContainer center={DEFAULT_CENTER} zoom={12} style={{ height: '100%', width: '100%', borderRadius: '1rem' }} className="rounded-2xl" preferCanvas={true}>
        <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        
        <LocationSelector onLocationSelect={onLocationSelect} selectionMode={selectionMode} />
        
        {selectionMode && (
          <Popup position={DEFAULT_CENTER} autoClose={false} closeOnClick={false}>
            <div className="text-center text-sm">👆 Click anywhere to set <strong>{selectionMode}</strong> point</div>
          </Popup>
        )}
        
        {(startPoint || endPoint) && <FitMapToBounds points={[startPoint, endPoint].filter(Boolean) as PathPoint[]} />}

        {startPoint && (
          <Marker position={[startPoint.lat, startPoint.lng] as LatLngExpression}>
            <Popup className="font-bold"><div className="text-center p-2"><div className="w-6 h-6 mx-auto mb-1 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">A</div><p className="text-sm">Start Point</p></div></Popup>
          </Marker>
        )}

        {endPoint && (
          <Marker position={[endPoint.lat, endPoint.lng] as LatLngExpression}>
            <Popup className="font-bold"><div className="text-center p-2"><div className="w-6 h-6 mx-auto mb-1 rounded-full bg-red-500 flex items-center justify-center text-white text-xs font-bold">B</div><p className="text-sm">Destination</p></div></Popup>
          </Marker>
        )}

        {safePath.length > 1 && safePath.slice(0, -1).map((point, i) => {
          const nextPoint = safePath[i + 1];
          const segmentRisk = point.risk?.risk || 0;
          const color = segmentRisk >= 4 ? '#ef4444' : segmentRisk >= 2 ? '#f97316' : '#22c55e';
          return (
            <Polyline key={i} positions={[[point.lat, point.lng], [nextPoint.lat, nextPoint.lng]] as [LatLngExpression, LatLngExpression]} color={color} weight={4} opacity={0.9} dashArray={segmentRisk >= 4 ? "2, 4" : undefined} />
          );
        })}

        {heatmapData.map((point, i) => (
          <CircleMarker key={i} center={[point.lat, point.lng] as LatLngExpression} radius={8} color={point.risk >= 4 ? '#ef4444' : point.risk >= 2 ? '#f97316' : '#22c55e'} fillColor={point.risk >= 4 ? '#ef4444' : point.risk >= 2 ? '#f97316' : '#22c55e'} fillOpacity={0.4} weight={1}>
            <Popup><p className="font-bold">Risk Level: {point.risk}/5</p></Popup>
          </CircleMarker>
        ))}

        {knownZones.map((zone, i) => (
          <Marker key={i} position={zone.pos as LatLngExpression}>
            <Popup className={`font-bold min-w-[180px] ${zone.type === 'danger' ? 'bg-red-50/90' : zone.type === 'caution' ? 'bg-orange-50/90' : 'bg-green-50/90'} border-2 ${zone.type === 'danger' ? 'border-red-200' : zone.type === 'caution' ? 'border-orange-200' : 'border-green-200'}`}>
              <div className="text-center p-3">
                <h3 className={`text-lg font-black mb-2 ${zone.type === 'danger' ? 'text-red-600' : zone.type === 'caution' ? 'text-orange-600' : 'text-green-600'}`}>{zone.name}</h3>
                <div className={`w-5 h-5 mx-auto rounded-full mb-2 ${zone.type === 'danger' ? 'bg-red-500' : zone.type === 'caution' ? 'bg-orange-500' : 'bg-green-500'}`}></div>
                <p className="text-sm">Risk: {zone.risk}/5</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {startPoint && startRisk && (
          <Marker position={[startPoint.lat, startPoint.lng] as LatLngExpression} icon={L.divIcon({ className: 'custom-marker', html: `<div style="background-color: ${startRisk.color === 'red' ? '#ef4444' : startRisk.color === 'orange' ? '#f97316' : '#22c55e'}; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.3);"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] })}>
            <Popup><p className="font-bold">Start Point</p><p>Risk: {startRisk.risk}/5 ({startRisk.color})</p>{startRisk.aiReason && <p className="text-xs mt-1">🤖 {startRisk.aiReason}</p>}</Popup>
          </Marker>
        )}

        {endPoint && endRisk && (
          <Marker position={[endPoint.lat, endPoint.lng] as LatLngExpression} icon={L.divIcon({ className: 'custom-marker', html: `<div style="background-color: ${endRisk.color === 'red' ? '#ef4444' : endRisk.color === 'orange' ? '#f97316' : '#22c55e'}; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.3);"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] })}>
            <Popup><p className="font-bold">End Point</p><p>Risk: {endRisk.risk}/5 ({endRisk.color})</p>{endRisk.aiReason && <p className="text-xs mt-1">🤖 {endRisk.aiReason}</p>}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}