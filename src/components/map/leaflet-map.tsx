"use client";

import { useEffect, useRef, useState } from "react";
import type * as LeafletTypes from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  color?: string;
  badge?: string;
}

export interface MapViewProps {
  pins: MapPin[];
  route?: MapPin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  pickMode?: boolean;
  onPick?: (lat: number, lng: number) => void;
  picked?: { lat: number; lng: number } | null;
  height?: number;
  center?: [number, number];
  zoom?: number;
  className?: string;
  showLocate?: boolean;
}

const DEFAULT_CENTER: [number, number] = [35.7448, 51.4215];

export function MapView({
  pins,
  route,
  selectedId,
  onSelect,
  pickMode,
  onPick,
  picked,
  height = 420,
  center = DEFAULT_CENTER,
  zoom = 12,
  className,
  showLocate,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const layerRef = useRef<LeafletTypes.LayerGroup | null>(null);
  const pickRef = useRef(onPick);
  const selectRef = useRef(onSelect);
  const fitRef = useRef("");
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const pickedLat = picked?.lat ?? null;
  const pickedLng = picked?.lng ?? null;

  pickRef.current = onPick;
  selectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("leaflet");
      const L = (mod.default ?? mod) as typeof import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, {
        center,
        zoom,
        zoomControl: true,
        attributionControl: false,
        scrollWheelZoom: true,
      });
      // Single condensed credit line is rendered by the component below.
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      leafletRef.current = L;
      map.on("click", (event: LeafletTypes.LeafletMouseEvent) => {
        if (pickRef.current) pickRef.current(event.latlng.lat, event.latlng.lng);
      });
      window.setTimeout(() => map.invalidateSize(), 150);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current;
    const layer = layerRef.current;
    const L = leafletRef.current;
    if (!map || !layer || !L) return;

    layer.clearLayers();

    const allPins: MapPin[] =
      pickedLat !== null && pickedLng !== null
        ? [
            ...pins,
            {
              id: "__picked",
              lat: pickedLat,
              lng: pickedLng,
              title: "موقعیت انتخاب‌شده",
              color: "#d97706",
              badge: "★",
            },
          ]
        : pins;

    for (const pin of allPins) {
      const marker = L.marker([pin.lat, pin.lng], {
        icon: L.divIcon({
          className: "crm-pin-wrap",
          html: `<div class="crm-pin ${pin.id === selectedId ? "is-active" : ""}" style="--c:${pin.color ?? "#147152"}"><span>${pin.badge ?? ""}</span></div>`,
          iconSize: [30, 36],
          iconAnchor: [15, 34],
        }),
        title: pin.title,
        keyboard: true,
      }).addTo(layer);
      marker.bindTooltip(
        `<div style="direction:rtl;font-weight:700;font-size:11px">${pin.title}</div>${pin.subtitle ? `<div style="direction:rtl;font-size:10px;color:#64748b;margin-top:2px">${pin.subtitle}</div>` : ""}`,
        { direction: "top", offset: [0, -30], opacity: 0.96 },
      );
      marker.on("click", () => {
        if (selectRef.current) selectRef.current(pin.id);
      });
    }

    if (route && route.length > 1) {
      L.polyline(
        route.map((pin) => [pin.lat, pin.lng] as [number, number]),
        { color: "#0f5a43", weight: 3, opacity: 0.75, dashArray: "8 8" },
      ).addTo(layer);
    }

    const fitKey = pins.map((pin) => `${pin.id}:${pin.lat.toFixed(4)}:${pin.lng.toFixed(4)}`).join("|");
    if (fitKey !== fitRef.current) {
      fitRef.current = fitKey;
      const coords = pins.map((pin) => [pin.lat, pin.lng] as [number, number]);
      if (coords.length === 1) map.setView(coords[0], 14);
      else if (coords.length > 1) map.fitBounds(L.latLngBounds(coords), { padding: [50, 50], maxZoom: 14 });
      else if (pickedLat !== null && pickedLng !== null) map.setView([pickedLat, pickedLng], 13);
    } else if (selectedId) {
      const selected = allPins.find((pin) => pin.id === selectedId);
      if (selected) map.panTo([selected.lat, selected.lng], { animate: true });
    }
  }, [ready, pins, selectedId, route, pickedLat, pickedLng]);

  useEffect(() => {
    if (!ready || pickedLat === null || pickedLng === null) return;
    mapRef.current?.panTo([pickedLat, pickedLng], { animate: true });
  }, [ready, pickedLat, pickedLng]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => mapRef.current?.invalidateSize());
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        mapRef.current?.setView([position.coords.latitude, position.coords.longitude], 15);
        if (pickRef.current) pickRef.current(position.coords.latitude, position.coords.longitude);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  return (
    <div className={cn("relative overflow-hidden rounded-3xl border border-slate-200", className)} style={{ height }}>
      <div ref={containerRef} className="h-full w-full" />
      {showLocate ? (
        <button
          type="button"
          onClick={locate}
          className="absolute bottom-4 left-4 z-[400] flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-2 text-[11px] font-bold text-brand-700 shadow-card transition hover:bg-white"
        >
          <Icon name={locating ? "refresh" : "location"} className={cn("h-3.5 w-3.5", locating && "animate-spin")} />
          موقعیت من
        </button>
      ) : null}
      {pickMode ? (
        <div className="pointer-events-none absolute right-4 top-4 z-[400] rounded-xl bg-ink/80 px-3 py-1.5 text-[10px] font-semibold text-white">
          برای ثبت موقعیت، روی نقشه کلیک کنید
        </div>
      ) : null}
      <div className="pointer-events-none absolute bottom-2 right-2 z-[400] rounded-md bg-white/80 px-1.5 py-0.5 text-[9px] text-slate-500">
        نقشه: OpenStreetMap
      </div>
    </div>
  );
}
