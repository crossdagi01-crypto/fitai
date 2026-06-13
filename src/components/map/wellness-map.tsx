'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';

interface MapLocation {
  id: string;
  name: string;
  description?: string | null;
  address: string;
  latitude: number;
  longitude: number;
  contactNumber?: string | null;
  website?: string | null;
  imageUrl?: string | null;
  // Gym details
  amenities?: string[];
  pricing?: any; // array
  // Food provider details
  type?: string; // RESTAURANT, CAFE, JUICE_BAR
  deliveryEnabled?: boolean;
  deliveryDetails?: string | null;
  menuHighlights?: any; // array
  // Common
  openingHours?: any;
}

interface WellnessMapProps {
  locations: MapLocation[];
  focusedLocationId?: string | null;
  onLocationSelect?: (location: MapLocation) => void;
  height?: string;
}

export default function WellnessMap({
  locations,
  focusedLocationId,
  onLocationSelect,
  height = '600px'
}: WellnessMapProps) {
  const { resolvedTheme } = useTheme();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<{ [id: string]: any }>({});
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [userCoords, setUserCoords] = useState<[number, number]>([9.03, 38.74]);
  const userMarkerRef = useRef<any>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  // Keep callback ref current without triggering effect reruns
  const onLocationSelectRef = useRef(onLocationSelect);
  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  // Load Leaflet resources dynamically
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const loadLeaflet = () => {
      let cssReady = false;
      let jsReady = false;

      const checkReady = () => {
        if (cssReady && jsReady) {
          setLeafletLoaded(true);
        }
      };

      // 1. Load CSS
      const existingLink = document.getElementById('leaflet-css');
      if (existingLink) {
        cssReady = true;
      } else {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = '/leaflet/leaflet.css';
        link.onload = () => {
          cssReady = true;
          checkReady();
        };
        link.onerror = () => console.error('Failed to load Leaflet CSS');
        document.head.appendChild(link);
      }

      // 2. Load JS
      if ((window as any).L) {
        jsReady = true;
        checkReady();
      } else {
        const existingScript = document.getElementById('leaflet-js') as HTMLScriptElement;
        if (!existingScript) {
          const script = document.createElement('script');
          script.id = 'leaflet-js';
          script.src = '/leaflet/leaflet.js';
          script.async = false;
          script.onload = () => {
            jsReady = true;
            checkReady();
          };
          script.onerror = () => {
            console.error('Failed to load Leaflet script from /leaflet/leaflet.js');
          };
          document.body.appendChild(script);
        } else {
          // Script exists, check if L is defined or wait for load event
          if ((window as any).L) {
            jsReady = true;
            checkReady();
          } else {
            const handleLoad = () => {
              jsReady = true;
              checkReady();
              existingScript.removeEventListener('load', handleLoad);
            };
            existingScript.addEventListener('load', handleLoad);
          }
        }
      }

      // If both were already loaded/cached immediately
      if (cssReady && jsReady) {
        setLeafletLoaded(true);
      }
    };

    loadLeaflet();

    // Get User Geolocation if permitted
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: [number, number] = [position.coords.latitude, position.coords.longitude];
          setUserCoords(coords);
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView(coords, 13);
          }
        },
        (error) => {
          console.warn('Geolocation permission denied. Using default: Addis Ababa', error);
        },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 600000 }
      );
    }
  }, []);

  // Initialize and Update Map Instance
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current || !userCoords) return;

    const L = (window as any).L;
    if (!L || !L.map) {
      console.error('Leaflet library not properly loaded');
      return;
    }

    try {
      // 1. Create Map Instance
      if (!mapInstanceRef.current) {
        mapInstanceRef.current = L.map(mapContainerRef.current, {
          zoomControl: false,
          preferCanvas: false
        }).setView(userCoords, 13);

        // Add Zoom Control at bottom right
        L.control.zoom({ position: 'bottomright' }).addTo(mapInstanceRef.current);

        // Force size recalculation after mount — fixes gray tile issue
        setTimeout(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        }, 100);

        // ResizeObserver to keep map sized correctly when layout changes
        if (mapContainerRef.current && typeof ResizeObserver !== 'undefined') {
          resizeObserverRef.current = new ResizeObserver(() => {
            if (mapInstanceRef.current) {
              mapInstanceRef.current.invalidateSize();
            }
          });
          resizeObserverRef.current.observe(mapContainerRef.current);
        }
      }
    } catch (error) {
      console.error('Error initializing map:', error);
      return;
    }

    const map = mapInstanceRef.current;

    // 2. Setup Tile Layer (CartoDB Positron / Dark Matter)
    const isDark = resolvedTheme === 'dark';
    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
    const attribution =
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

    // Remove existing tile layer if any
    map.eachLayer((layer: any) => {
      if (layer && layer instanceof L.TileLayer) {
        try {
          map.removeLayer(layer);
        } catch (e) {
          console.warn('Error removing tile layer:', e);
        }
      }
    });

    try {
      const tileLayer = L.tileLayer(tileUrl, {
        maxZoom: 20,
        minZoom: 2,
        subdomains: 'abcd',
        attribution
      });
      tileLayer.addTo(map);
    } catch (error) {
      console.error('Error adding tile layer:', error);
    }

    // 3. Render Geolocation Marker
    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
    }

    const userIcon = L.divIcon({
      className: 'user-marker',
      html: `
        <div class="relative flex h-5 w-5">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-5 w-5 bg-blue-500 border-2 border-white shadow-md"></span>
        </div>
      `,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });

    userMarkerRef.current = L.marker(userCoords, { icon: userIcon })
      .bindPopup('You are here')
      .addTo(map);

    // 4. Update Markers for Locations
    // Clear old markers
    Object.values(markersRef.current).forEach((marker) => map.removeLayer(marker));
    markersRef.current = {};

    locations.forEach((loc) => {
      const isGym = !loc.type;

      // Custom marker colors and SVGs using Tailwind
      let markerHtml = '';
      if (isGym) {
        // Purple Gym icon
        markerHtml = `
          <div class="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-600 text-white border-2 border-white shadow-lg transition-transform hover:scale-110">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="m6.5 6.5 11 11" />
              <path d="m21 21-1-1" />
              <path d="m3 3 1 1" />
              <path d="m18 22 4-4" />
              <path d="m2 6 4-4" />
              <path d="m3 10 7-7" />
              <path d="m14 21 7-7" />
              <path d="M6.5 12.5 12.5 6.5" />
              <path d="m11.5 17.5 6-6" />
            </svg>
          </div>
        `;
      } else {
        // Green Cafe / Food icon
        markerHtml = `
          <div class="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-600 text-white border-2 border-white shadow-lg transition-transform hover:scale-110">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
        `;
      }

      const customIcon = L.divIcon({
        className: 'custom-location-marker',
        html: markerHtml,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      // Construct interactive popup content (matching Tailwind theme)
      const popupContent = document.createElement('div');
      popupContent.className = 'p-3 max-w-[280px] font-sans';
      popupContent.innerHTML = `
        <h3 class="font-bold text-sm text-foreground mb-1">${loc.name}</h3>
        <p class="text-[11px] text-muted-foreground line-clamp-2 mb-2">${loc.description || 'No description available.'}</p>
        <div class="space-y-1 text-[11px] mb-3 text-foreground">
          <div class="flex items-start gap-1">
            <span class="font-medium">📍 Address:</span>
            <span>${loc.address}</span>
          </div>
          ${loc.contactNumber ? `<div class="flex items-center gap-1"><span class="font-medium">📞 Phone:</span><span>${loc.contactNumber}</span></div>` : ''}
          ${
            isGym && loc.amenities?.length
              ? `<div class="flex flex-wrap gap-1 mt-1.5"><span class="font-medium block w-full text-[10px] uppercase tracking-wider text-muted-foreground">Amenities:</span>${loc.amenities
                  .slice(0, 4)
                  .map(
                    (a) =>
                      `<span class="bg-indigo-500/10 text-indigo-500 rounded px-1 text-[9px]">${a}</span>`
                  )
                  .join('')}</div>`
              : ''
          }
          ${!isGym && loc.type ? `<div class="flex items-center gap-1 mt-1"><span class="font-medium">Type:</span><span class="bg-emerald-500/10 text-emerald-500 rounded px-1.5 text-[9px] font-bold uppercase">${loc.type}</span></div>` : ''}
          ${!isGym && loc.deliveryEnabled ? `<div class="text-[10px] text-emerald-600 font-semibold mt-1">✓ Delivery available</div>` : ''}
        </div>
        <div class="flex items-center gap-2">
          <a href="https://www.google.com/maps/dir/?api=1&destination=${loc.latitude},${loc.longitude}" target="_blank" class="flex-1 text-center bg-primary text-primary-foreground text-[10px] py-1.5 px-1 rounded-lg font-semibold hover:opacity-90 transition-opacity">
            Directions
          </a>
          <a href="/dashboard/finder/${loc.id}" class="flex-1 text-center border border-border text-foreground hover:bg-muted text-[10px] py-1.5 px-1 rounded-lg font-semibold transition-colors">
            Know More
          </a>
          ${loc.website ? `<a href="${loc.website}" target="_blank" class="text-center border border-border text-muted-foreground hover:bg-muted text-[9px] py-1 px-1 rounded font-medium transition-colors">Web</a>` : ''}
        </div>
      `;

      const marker = L.marker([loc.latitude, loc.longitude], { icon: customIcon })
        .bindPopup(popupContent, {
          closeButton: false,
          className: 'custom-leaflet-popup'
        })
        .addTo(map);

      // On marker click
      marker.on('click', () => {
        map.setView([loc.latitude, loc.longitude], 15, { animate: true });
        if (onLocationSelectRef.current) onLocationSelectRef.current(loc);
      });

      markersRef.current[loc.id] = marker;
    });
  }, [leafletLoaded, locations, userCoords, resolvedTheme]);

  // Handle external selection focus
  useEffect(() => {
    if (!leafletLoaded || !mapInstanceRef.current || !focusedLocationId) return;

    const marker = markersRef.current[focusedLocationId];
    if (marker) {
      const map = mapInstanceRef.current;
      const latLng = marker.getLatLng();
      map.setView(latLng, 15, { animate: true });
      marker.openPopup();
    }
  }, [focusedLocationId, leafletLoaded]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
        resizeObserverRef.current = null;
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      userMarkerRef.current = null;
    };
  }, []);

  return (
    <div
      className='relative w-full rounded-2xl overflow-hidden border border-border bg-muted shadow-sm'
      style={{ height, minHeight: '400px' }}
    >
      <div ref={mapContainerRef} className='w-full h-full' style={{ minHeight: '400px' }} />

      {!leafletLoaded && (
        <div className='absolute inset-0 z-20 bg-muted/60 backdrop-blur-sm flex flex-col items-center justify-center gap-3'>
          <div className='w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin' />
          <span className='text-sm font-semibold text-muted-foreground'>
            Loading interactive wellness map...
          </span>
        </div>
      )}
    </div>
  );
}
