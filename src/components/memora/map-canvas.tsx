"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Place } from "@/db/schema";

export type MapFocus = { latitude: number; longitude: number; zoom?: number } | null;
export type DraftPin = { latitude: number; longitude: number } | null;

export default function MapCanvas({ places, focus, draftPin, onMapClick, onSelectPlace }: { places: Place[]; focus: MapFocus; draftPin: DraftPin; onMapClick: (latitude: number, longitude: number) => void; onSelectPlace: (place: Place) => void }) {
  const elementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!elementRef.current || mapRef.current) return;
    const map = L.map(elementRef.current, { zoomControl: false, attributionControl: true }).setView([24, 8], 2);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',    }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => onMapClick(event.latlng.lat, event.latlng.lng));
    mapRef.current = map;
    window.setTimeout(() => map.invalidateSize(), 100);
    return () => { map.remove(); mapRef.current = null; };
    // The click callback reads only stable state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    const bounds: L.LatLngExpression[] = [];
    places.forEach((place) => {
      const icon = L.divIcon({ className: "memory-marker-wrap", html: '<div class="memory-marker">♥</div>', iconSize: [34, 40], iconAnchor: [17, 36] });
      const marker = L.marker([place.latitude, place.longitude], { icon }).addTo(layer);
      marker.bindPopup(`<strong>${place.name.replace(/</g, "&lt;")}</strong><br>${place.address.replace(/</g, "&lt;")}`);
      marker.on("click", () => onSelectPlace(place));
      bounds.push([place.latitude, place.longitude]);
    });
    if (draftPin) {
      const draftIcon = L.divIcon({ className: "memory-marker-wrap", html: '<div class="memory-marker draft">+</div>', iconSize: [34, 40], iconAnchor: [17, 36] });
      L.marker([draftPin.latitude, draftPin.longitude], { icon: draftIcon }).addTo(layer);
      bounds.push([draftPin.latitude, draftPin.longitude]);
    }
    if (bounds.length > 1 && !focus) map.fitBounds(L.latLngBounds(bounds), { padding: [50, 50], maxZoom: 12 });
  }, [places, draftPin, focus, onSelectPlace]);

  useEffect(() => {
    if (focus && mapRef.current) mapRef.current.flyTo([focus.latitude, focus.longitude], focus.zoom || 13, { duration: 1.2 });
  }, [focus]);

  return <div ref={elementRef} className="map-canvas" aria-label="Interactive memory map" />;
}