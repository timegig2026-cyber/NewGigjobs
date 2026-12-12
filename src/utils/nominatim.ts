import type { SearchResult } from '../types/app';

export async function fetchNominatimPlaces(
  query: string,
  signal?: AbortSignal
): Promise<SearchResult[]> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    q: query.trim(),
    limit: '6',
    addressdetails: '1',
  });

  const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;

  const res = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Search failed (${res.status})`);
  }

  const raw = (await res.json()) as Array<{
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
    boundingbox?: [string, string, string, string];
    addresstype?: string;
  }>;

  return raw.map((item) => {
    const parts = item.display_name.split(',').map((p) => p.trim());
    const primaryText = parts[0] || item.display_name;
    const secondaryText = parts.slice(1).join(', ');
    const bbox = item.boundingbox
      ? ([
          Number.parseFloat(item.boundingbox[0]),
          Number.parseFloat(item.boundingbox[1]),
          Number.parseFloat(item.boundingbox[2]),
          Number.parseFloat(item.boundingbox[3]),
        ] as [number, number, number, number])
      : undefined;

    return {
      placeId: item.place_id,
      displayName: item.display_name,
      primaryText,
      secondaryText,
      lat: Number.parseFloat(item.lat),
      lng: Number.parseFloat(item.lon),
      boundingBox: bbox,
      addresstype: item.addresstype,
    };
  });
}
