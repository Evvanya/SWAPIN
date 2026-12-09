'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { LocateFixed, MapPin, Minus, Plus } from 'lucide-react';

export type DistributionPoint = {
  id: string;
  name: string;
  address: string;
  city: string;
  point_type: string;
  latitude: number | null;
  longitude: number | null;
};

type LatLng = { latitude: number; longitude: number };
const TILE_SIZE = 256;
const clampLatitude = (latitude: number) => Math.max(-85.051129, Math.min(85.051129, latitude));

function hasValidCoordinates(point: DistributionPoint): point is DistributionPoint & { latitude: number; longitude: number } {
  if (point.latitude == null || point.longitude == null) return false;
  const latitude = Number(point.latitude);
  const longitude = Number(point.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

function toWorld({ latitude, longitude }: LatLng, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const lat = clampLatitude(latitude) * Math.PI / 180;
  return {
    x: (longitude + 180) / 360 * scale,
    y: (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * scale,
  };
}

function fromWorld(x: number, y: number, zoom: number): LatLng {
  const scale = TILE_SIZE * 2 ** zoom;
  const wrappedX = ((x % scale) + scale) % scale;
  const clampedY = Math.max(0, Math.min(scale, y));
  const longitude = wrappedX / scale * 360 - 180;
  const latitude = Math.atan(Math.sinh(Math.PI - 2 * Math.PI * clampedY / scale)) * 180 / Math.PI;
  return { latitude, longitude };
}

function pointTypeLabel(type: string) {
  if (type === 'tailor') return 'Penjahit mitra';
  if (type === 'recycler') return 'Daur ulang';
  return 'Titik kumpul';
}

function pointTypeClass(type: string) {
  if (type === 'tailor') return 'tailor';
  if (type === 'recycler') return 'recycler';
  return 'drop-off';
}

function initialView(points: DistributionPoint[]) {
  const geo = points.filter(hasValidCoordinates);
  if (!geo.length) return { center: { latitude: 0, longitude: 0 }, zoom: 2 };
  const latitude = geo.reduce((sum, point) => sum + Number(point.latitude), 0) / geo.length;
  const longitude = geo.reduce((sum, point) => sum + Number(point.longitude), 0) / geo.length;
  const spread = Math.max(
    Math.max(...geo.map(point => Number(point.latitude))) - Math.min(...geo.map(point => Number(point.latitude))),
    Math.max(...geo.map(point => Number(point.longitude))) - Math.min(...geo.map(point => Number(point.longitude))),
  );
  const zoom = spread < 0.004 ? 16 : spread < 0.015 ? 14 : spread < 0.06 ? 12 : spread < 0.25 ? 10 : spread < 1.5 ? 7 : 5;
  return { center: { latitude, longitude }, zoom };
}

export default function DistributionMap({ points, focusPointId = null, focusRevision = 0 }: { points: DistributionPoint[]; focusPointId?: string | null; focusRevision?: number }) {
  const geocoded = useMemo(() => points.filter(hasValidCoordinates), [points]);
  const initial = useMemo(() => initialView(geocoded), [geocoded]);
  const [center, setCenter] = useState<LatLng>(initial.center);
  const [zoom, setZoom] = useState(initial.zoom);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [selected, setSelected] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startX: number; startY: number; worldX: number; worldY: number } | null>(null);

  // Points arrive asynchronously from Supabase. Recenter after they load so
  // markers are visible instead of remaining off-screen around (0, 0).
  useEffect(() => {
    if (!geocoded.length) return;
    setCenter(initial.center);
    setZoom(initial.zoom);
  }, [geocoded, initial]);

  useEffect(() => {
    if (!mapRef.current) return;
    const element = mapRef.current;
    const updateSize = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => { setCenter(initial.center); setZoom(initial.zoom); }, [initial]);

  useEffect(() => {
    if (!focusPointId) return;
    const point = geocoded.find(item => item.id === focusPointId);
    if (!point) return;
    setCenter({ latitude: Number(point.latitude), longitude: Number(point.longitude) });
    setZoom(16);
    setSelected(point.id);
  }, [focusPointId, focusRevision, geocoded]);

  const centerWorld = toWorld(center, zoom);
  const topLeftX = centerWorld.x - size.width / 2;
  const topLeftY = centerWorld.y - size.height / 2;
  const tiles = useMemo(() => {
    if (!size.width || !size.height) return [];
    const tileCount = 2 ** zoom;
    const startX = Math.floor(topLeftX / TILE_SIZE);
    const endX = Math.floor((topLeftX + size.width) / TILE_SIZE);
    const startY = Math.max(0, Math.floor(topLeftY / TILE_SIZE));
    const endY = Math.min(tileCount - 1, Math.floor((topLeftY + size.height) / TILE_SIZE));
    const output: { key: string; x: number; y: number; left: number; top: number }[] = [];
    for (let x = startX; x <= endX; x++) {
      for (let y = startY; y <= endY; y++) {
        const wrappedX = ((x % tileCount) + tileCount) % tileCount;
        output.push({ key: `${zoom}/${wrappedX}/${y}/${x}`, x: wrappedX, y, left: x * TILE_SIZE - topLeftX, top: y * TILE_SIZE - topLeftY });
      }
    }
    return output;
  }, [size.width, size.height, zoom, topLeftX, topLeftY]);

  const markerPositions = useMemo(() => geocoded.map(point => {
    const world = toWorld({ latitude: Number(point.latitude), longitude: Number(point.longitude) }, zoom);
    const scale = TILE_SIZE * 2 ** zoom;
    let dx = world.x - centerWorld.x;
    if (dx > scale / 2) dx -= scale;
    if (dx < -scale / 2) dx += scale;
    return { ...point, x: size.width / 2 + dx, y: size.height / 2 + world.y - centerWorld.y };
  }), [geocoded, zoom, size.width, size.height, centerWorld.x, centerWorld.y]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('.distribution-map-marker, .map-zoom-controls, .map-popup')) return;
    const world = toWorld(center, zoom);
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, worldX: world.x, worldY: world.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const activeDrag = drag.current;
    if (!activeDrag || activeDrag.pointerId !== event.pointerId) return;
    const next = fromWorld(activeDrag.worldX - (event.clientX - activeDrag.startX), activeDrag.worldY - (event.clientY - activeDrag.startY), zoom);
    setCenter(next);
  }

  function endDrag() { drag.current = null; }
  function zoomBy(amount: number) { setZoom(value => Math.max(3, Math.min(18, value + amount))); }

  const selectedPoint = markerPositions.find(point => point.id === selected);
  if (geocoded.length === 0) return null;

  return <div
    ref={mapRef}
    className="real-distribution-map"
    role="application"
    aria-label="Peta OpenStreetMap titik distribusi SWAPIN"
    onPointerDown={onPointerDown}
    onPointerMove={onPointerMove}
    onPointerUp={endDrag}
    onPointerCancel={endDrag}
    onLostPointerCapture={endDrag}
  >
    <div className="distribution-map-tiles" aria-hidden="true">
      {tiles.map(tile => <img key={tile.key} src={`https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`} alt="" draggable={false} style={{ left: tile.left, top: tile.top }} />)}
    </div>
    {markerPositions.map((point, index) => <button
      key={point.id}
      type="button"
      className={`distribution-map-marker type-${pointTypeClass(point.point_type)} ${selected === point.id ? 'selected' : ''}`}
      style={{ left: point.x, top: point.y }}
      aria-label={`${pointTypeLabel(point.point_type)} ${index + 1}: ${point.name}, ${point.city}`}
      onPointerDown={event => event.stopPropagation()}
      onClick={() => setSelected(selected === point.id ? null : point.id)}
    ><MapPin size={30} fill="currentColor" /><span>{index + 1}</span></button>)}
    {selectedPoint && <div className="map-popup" style={{ left: selectedPoint.x, top: selectedPoint.y }}><button type="button" aria-label="Tutup detail titik" onClick={() => setSelected(null)}>×</button><strong>{selectedPoint.name}</strong><span>{pointTypeLabel(selectedPoint.point_type)}</span><span>{selectedPoint.address}, {selectedPoint.city}</span><small>{Number(selectedPoint.latitude).toFixed(5)}, {Number(selectedPoint.longitude).toFixed(5)}</small></div>}
    <div className="map-zoom-controls" aria-label="Kontrol peta"><button type="button" aria-label="Perbesar peta" onClick={() => zoomBy(1)}><Plus size={17} /></button><button type="button" aria-label="Perkecil peta" onClick={() => zoomBy(-1)}><Minus size={17} /></button><button type="button" aria-label="Pusatkan ulang peta" onClick={() => { setCenter(initial.center); setZoom(initial.zoom); }}><LocateFixed size={17} /></button></div>
    <a className="map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
  </div>;
}
