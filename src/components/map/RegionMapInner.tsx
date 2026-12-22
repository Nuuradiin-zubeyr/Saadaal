"use client";
import "leaflet/dist/leaflet.css";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { Layer, PathOptions } from "leaflet";
import { useEffect, useState } from "react";
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip } from "react-leaflet";
import type { RegionMapProps } from "./types";

type Props = { pcode: string; name: string; approximate: boolean };

export default function RegionMapInner({ values, selected, onSelect, markers = [], height = 520, layerKey, showTiles = true }: RegionMapProps) {
  const [geo, setGeo] = useState<FeatureCollection<Geometry, Props> | null>(null);
  useEffect(() => {
    fetch("/geo/som_adm1.geojson").then((r) => r.json()).then(setGeo);
  }, []);

  const style = (f?: Feature<Geometry, Props>): PathOptions => {
    const v = f ? values[f.properties.pcode] : undefined;
    const isSel = f?.properties.pcode === selected;
    return {
      fillColor: v?.color ?? "#f3f3f3",
      fillOpacity: 0.85,
      color: isSel ? "#111" : "#ffffff",
      weight: isSel ? 2.5 : 1,
      dashArray: f?.properties.approximate ? "3 3" : undefined,
    };
  };

  const onEach = (f: Feature<Geometry, Props>, layer: Layer) => {
    const v = values[f.properties.pcode];
    layer.bindTooltip(
      `<strong>${f.properties.name}</strong><br/>${v?.label ?? "No data"}${f.properties.approximate ? "<br/><em>Approximate placeholder boundary</em>" : ""}`,
      { sticky: true },
    );
    layer.on({ click: () => onSelect?.(f.properties.pcode) });
  };

  return (
    <div style={{ height: `min(70vh, ${height}px)` }} className="overflow-hidden rounded-lg">
      <MapContainer bounds={[[-1.8, 40.9], [12.0, 51.5]]} zoomSnap={0.25} minZoom={4} maxZoom={10} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
        {showTiles && (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a> · Boundaries: Natural Earth (placeholder)'
            url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
          />
        )}
        {geo && <GeoJSON key={`${layerKey}-${selected}`} data={geo} style={style as never} onEachFeature={onEach as never} />}
        {markers.map((m) => (
          <CircleMarker key={m.id} center={[m.lat, m.lon]} radius={7} pathOptions={{ color: "#fff", weight: 2, fillColor: m.color, fillOpacity: 1 }}>
            <Tooltip>{m.label}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
