"use client";
import "leaflet/dist/leaflet.css";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import L, { type Layer, type LeafletMouseEvent, type Path, type PathOptions } from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { RegionMapProps } from "./types";

type RegionProps = { pcode: string; name: string; approximate: boolean };
type DistrictProps = { pcode: string; name: string; regionPcode: string; regionName: string };

function MapReady() {
  const map = useMap();
  useEffect(() => {
    const resize = () => map.invalidateSize();
    resize();
    window.addEventListener("resize", resize);
    const observer = new ResizeObserver(resize);
    observer.observe(map.getContainer());
    return () => {
      window.removeEventListener("resize", resize);
      observer.disconnect();
    };
  }, [map]);
  return null;
}

function FitToData({ geo, selected }: { geo: FeatureCollection<Geometry, RegionProps> | null; selected?: string | null }) {
  const map = useMap();
  useEffect(() => {
    if (!geo) return;
    const features = selected ? geo.features.filter((f) => f.properties.pcode === selected) : geo.features;
    if (!features.length) return;
    const bounds = L.geoJSON({ type: "FeatureCollection", features } as FeatureCollection).getBounds();
    if (!bounds.isValid()) return;
    const fit = () => {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: selected ? 9 : 7 });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [geo, selected, map]);
  return null;
}

function hoverHandlers(base: PathOptions, onClick?: () => void) {
  return {
    mouseover: (e: LeafletMouseEvent) => {
      const layer = e.target as Path;
      layer.setStyle({ weight: 2.2, color: "#0d4f5c" });
      layer.bringToFront();
    },
    mouseout: (e: LeafletMouseEvent) => {
      (e.target as Path).setStyle(base);
    },
    click: () => onClick?.(),
  };
}

export default function RegionMapInner({
  values, selected, onSelect, markers = [], height = 520, layerKey, showTiles = true, districtValues,
}: RegionMapProps) {
  const [geo, setGeo] = useState<FeatureCollection<Geometry, RegionProps> | null>(null);
  const [districts, setDistricts] = useState<FeatureCollection<Geometry, DistrictProps> | null>(null);

  useEffect(() => {
    fetch("/geo/som_adm1.geojson").then((r) => r.json()).then(setGeo);
  }, []);
  useEffect(() => {
    if (!districtValues) return;
    fetch("/geo/som_adm2.geojson").then((r) => r.json()).then(setDistricts);
  }, [districtValues]);

  const showDistricts = Boolean(selected && districtValues && districts);
  const districtGeo = useMemo(() => {
    if (!showDistricts || !districts || !selected) return null;
    return { ...districts, features: districts.features.filter((f) => f.properties.regionPcode === selected) };
  }, [showDistricts, districts, selected]);

  const regionStyle = (f?: Feature<Geometry, RegionProps>): PathOptions => {
    const v = f ? values[f.properties.pcode] : undefined;
    const isSel = f?.properties.pcode === selected;
    return {
      fillColor: v?.color ?? "#f3f3f3",
      fillOpacity: showDistricts ? (isSel ? 0 : 0.22) : 0.78,
      color: isSel ? "#111" : "#ffffff",
      weight: isSel ? 2.4 : 1,
      dashArray: f?.properties.approximate ? "3 3" : undefined,
    };
  };

  const districtStyle = (f?: Feature<Geometry, DistrictProps>): PathOptions => {
    const v = f && districtValues ? districtValues[f.properties.pcode] : undefined;
    return {
      fillColor: v?.color ?? "#f3f3f3",
      fillOpacity: 0.86,
      color: "#ffffff",
      weight: 1.2,
    };
  };

  const onEachRegion = (f: Feature<Geometry, RegionProps>, layer: Layer) => {
    const v = values[f.properties.pcode];
    layer.bindTooltip(`<strong>${f.properties.name}</strong><br/>${v?.label ?? "No data"}`, { sticky: true });
    layer.on(hoverHandlers(regionStyle(f), () => onSelect?.(f.properties.pcode)));
  };

  const onEachDistrict = (f: Feature<Geometry, DistrictProps>, layer: Layer) => {
    const v = districtValues?.[f.properties.pcode];
    layer.bindTooltip(`<strong>${f.properties.name}</strong><br/>${v?.label ?? "No data"}`, { sticky: true });
    layer.on(hoverHandlers(districtStyle(f)));
  };

  return (
    <div style={{ height: `min(70vh, ${height}px)` }} className="overflow-hidden rounded-lg">
      <MapContainer bounds={[[-1.8, 40.9], [12.0, 51.5]]} zoomSnap={0.25} minZoom={4} maxZoom={10} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
        {showTiles && (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Boundaries: OCHA COD-AB'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        )}
        <MapReady />
        <FitToData geo={geo} selected={selected} />
        {geo && (
          <GeoJSON
            key={`regions-${layerKey}-${selected}-${showDistricts ? "d" : "r"}`}
            data={geo}
            style={regionStyle as never}
            onEachFeature={onEachRegion as never}
          />
        )}
        {districtGeo && (
          <GeoJSON
            key={`districts-${layerKey}-${selected}`}
            data={districtGeo}
            style={districtStyle as never}
            onEachFeature={onEachDistrict as never}
          />
        )}
        {markers.map((m) => (
          <CircleMarker key={m.id} center={[m.lat, m.lon]} radius={7} pathOptions={{ color: "#fff", weight: 2, fillColor: m.color, fillOpacity: 1 }}>
            <Tooltip>{m.label}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
