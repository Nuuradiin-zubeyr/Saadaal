export interface MapValue {
  color: string;
  label: string;
}

export interface RegionMapProps {
  /** pcode -> fill colour and tooltip label */
  values: Record<string, MapValue>;
  selected?: string | null;
  onSelect?: (pcode: string) => void;
  markers?: { id: string; lat: number; lon: number; color: string; label: string }[];
  height?: number;
  layerKey?: string;
  showTiles?: boolean;
  /** When set, selecting a region draws its COD-AB districts with these values. */
  districtValues?: Record<string, MapValue>;
}
