import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents, LayersControl } from 'react-leaflet';
import { useTranslation } from 'react-i18next';
import { MapPin, Crosshair } from 'lucide-react';

interface LocationPickerProps {
  onLocationSelect: (lat: number, lng: number) => void;
}

// Inner component to listen for map dragging and update the selected location
const MapEvents: React.FC<{ onLocationSelect: (lat: number, lng: number) => void }> = ({ onLocationSelect }) => {
  const map = useMapEvents({
    moveend: () => {
      const center = map.getCenter();
      onLocationSelect(center.lat, center.lng);
    }
  });
  return null;
};

// Inner component to handle geolocation and floating button UI
const LocateControl: React.FC<{ onLocationSelect: (lat: number, lng: number) => void }> = ({ onLocationSelect }) => {
  const map = useMap();
  const [geoLoading, setGeoLoading] = useState(false);

  const locateUser = () => {
    if (!navigator.geolocation) return;
    
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        // Fly smoothly to the actual physical location with a tight zoom
        map.flyTo([lat, lng], 16, { animate: true, duration: 1.5 });
        onLocationSelect(lat, lng);
        setGeoLoading(false);
      },
      (err) => {
        console.warn('Geolocation failed or denied:', err);
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Aggressive geolocation on mount
  useEffect(() => {
    locateUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="absolute bottom-4 right-4 z-[400]">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          locateUser();
        }}
        disabled={geoLoading}
        title="Locate Me"
        className="bg-white text-gray-700 hover:text-indigo-600 p-3 rounded-full shadow-lg border border-gray-100 transition-all focus:outline-none hover:scale-105 active:scale-95 disabled:opacity-70 disabled:hover:scale-100 flex items-center justify-center"
      >
        <Crosshair size={22} className={geoLoading ? 'animate-spin text-indigo-500' : ''} />
      </button>
    </div>
  );
};

const LocationPicker: React.FC<LocationPickerProps> = ({ onLocationSelect }) => {
  const { t } = useTranslation();
  
  // Smart Default Location: Az-Zāwiyah / Tripoli region
  const defaultPosition: [number, number] = [32.75, 12.72];

  // Initialize the parent state on mount so it's not null before they move the map
  useEffect(() => {
    onLocationSelect(defaultPosition[0], defaultPosition[1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col space-y-2 relative">
      <div className="mb-1">
        <label className="block text-sm font-bold text-gray-700">
          {t('pinLocation', 'Pin your exact location')} <span className="text-red-500">*</span>
        </label>
      </div>

      <div className="relative w-full h-72 rounded-2xl overflow-hidden shadow-sm border-2 border-gray-200 focus-within:border-indigo-500 transition-colors bg-gray-100">
        <MapContainer 
          center={defaultPosition} 
          zoom={15} 
          scrollWheelZoom={false} 
          style={{ height: '100%', width: '100%', zIndex: 0 }}
        >
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name={t('streetMap', 'Street Map')}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name={t('satelliteMap', 'Satellite Imagery')}>
              <TileLayer
                attribution="Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EAP, and the GIS User Community"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            </LayersControl.BaseLayer>
          </LayersControl>
          <MapEvents onLocationSelect={onLocationSelect} />
          <LocateControl onLocationSelect={onLocationSelect} />
        </MapContainer>
        
        {/* Fixed Center Pin Overlay */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-full z-[400] pointer-events-none drop-shadow-lg">
          <MapPin size={42} className="text-indigo-600 fill-indigo-50 stroke-[1.5px]" />
          {/* A small dot to exactly mark the center point tip */}
          <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-indigo-900 rounded-full opacity-40 shadow-inner"></div>
        </div>
      </div>
      
      <p className="text-xs text-gray-500 font-medium flex items-center mt-2">
        <MapPin size={14} className="me-1.5 text-indigo-500" />
        {t('dragMapHelper', 'Drag the map to pinpoint your exact location.')}
      </p>
    </div>
  );
};

export default LocationPicker;
