export interface RegionMapProps {
  /** pcode -> fill colour and tooltip label */
  values: Record<string, { color: string; label: string }>;
  selected?: string | null;
  onSelect?: (pcode: string) => void;
  markers?: { id: string; lat: number; lon: number; color: string; label: string }[];
  height?: number;
  layerKey?: string;
  showTiles?: boolean;
}
