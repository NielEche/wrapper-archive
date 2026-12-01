'use client' // Ensure this is a Client Component

import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';

// Dynamically import react-leaflet components
const MapContainer = dynamic(() => import('react-leaflet').then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then((mod) => mod.TileLayer), { ssr: false });

// Clustered markers (wrappers in the same place group together with a count)
const MapCluster = dynamic(() => import('./mapCluster'), { ssr: false });

export default function Map({ archives }) {
  return (
    <MapContainer
      center={[4.8156, 6.9293]}
      zoom={8}
      maxZoom={18}
      style={{ height: '90vh', width: '100%' }}
      scrollWheelZoom={false}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      <MapCluster archives={archives} />
    </MapContainer>
  );
}