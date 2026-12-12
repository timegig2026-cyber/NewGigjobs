import { useMemo, useState } from 'react';
import {
  Clock,
  Eye,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { PLACE_CATEGORIES } from '../data/places';
import type { CommunityPlace } from '../types/app';
import { FloatingToolsWallpaper } from './FloatingToolsWallpaper';

interface PlacesViewProps {
  places: CommunityPlace[];
  userCoords?: { lat: number; lng: number } | null;
  onSelectPlaceOnMap: (place: CommunityPlace) => void;
  onNavigateToPlace: (place: CommunityPlace) => void;
}

function computeDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m away`;
  }
  return `${km.toFixed(1)} km away`;
}

export function PlacesView({
  places,
  userCoords,
  onSelectPlaceOnMap,
  onNavigateToPlace,
}: PlacesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All Services');
  const [fullscreenLogoPlace, setFullscreenLogoPlace] = useState<CommunityPlace | null>(null);

  const categories = useMemo(() => ['All Services', ...PLACE_CATEGORIES], []);

  const filteredPlaces = useMemo(() => {
    return places.filter((place) => {
      if (selectedCategory !== 'All Services' && place.category !== selectedCategory) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        place.name.toLowerCase().includes(q) ||
        place.category.toLowerCase().includes(q) ||
        place.address.toLowerCase().includes(q) ||
        place.area.toLowerCase().includes(q) ||
        place.description.toLowerCase().includes(q) ||
        place.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [places, selectedCategory, searchQuery]);

  return (
    <section
      aria-label="Business services directory and locations"
      className="absolute inset-0 z-[460] flex flex-col bg-slate-50"
    >
      <FloatingToolsWallpaper />

      {/* Top Search Bar & Category Filters */}
      <div className="relative z-10 shrink-0 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xs">
        <div className="mx-auto w-full max-w-4xl space-y-2.5">
          {/* Search Bar */}
          <div className="flex items-center gap-2.5">
            <div className="flex flex-1 items-center rounded-full border border-slate-300 bg-slate-50 px-3.5 py-1 focus-within:border-black focus-within:bg-white transition-colors">
              <Search className="h-4 w-4 shrink-0 text-black" />
              <label htmlFor="places-search-input" className="sr-only">
                Search businesses by genre, name, food, or service
              </label>
              <input
                id="places-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search restaurants, hotels, cafes, shops, services (e.g. Italian, spa, auto)..."
                className="min-w-0 flex-1 bg-transparent py-1.5 px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear business search"
                  className="rounded-full p-1 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 text-black" />
                </button>
              )}
            </div>
          </div>

          {/* Horizontally Scrollable Category Pills */}
          <div
            role="tablist"
            aria-label="Filter business services by category"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-black text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-black'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Business Services Listing */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto w-full max-w-4xl">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-sm font-semibold text-slate-900">
              {selectedCategory === 'All Services' ? 'Local Businesses & Services' : selectedCategory}
            </h1>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredPlaces.length} {filteredPlaces.length === 1 ? 'business' : 'businesses'}{' '}
              available
            </span>
          </div>

          {filteredPlaces.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600 space-y-2">
              <p className="font-semibold text-slate-900">
                No businesses found for &ldquo;{searchQuery}&rdquo;.
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Try searching for restaurants, cafes, hotels, bakeries, nightlife, wellness spas,
                gyms, salons, auto mechanics, tool rentals, or reset your filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All Services');
                }}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredPlaces.map((place) => {
                const distanceKm = userCoords
                  ? computeDistanceKm(userCoords.lat, userCoords.lng, place.lat, place.lng)
                  : null;

                return (
                  <div
                    key={place.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="space-y-3">
                      {/* Logo & Header Meta */}
                      <div className="flex items-start justify-between gap-3">
                        {/* Business Profile Logo Thumbnail with Full-Screen Click */}
                        {place.logoUrl ? (
                          <button
                            type="button"
                            onClick={() => setFullscreenLogoPlace(place)}
                            title="View business profile logo full screen"
                            className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-black"
                          >
                            <img
                              src={place.logoUrl}
                              alt={place.name}
                              className="h-full.0 w-full.0 object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="h-4 w-4 text-white" />
                            </div>
                          </button>
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-black text-white font-bold text-lg shadow-xs">
                            {place.name.charAt(0)}
                          </div>
                        )}

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {place.category}
                            </span>
                            <div className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-slate-900 tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-black text-black" />
                              <span>{place.rating.toFixed(1)}</span>
                              <span className="font-normal text-slate-500">
                                ({place.reviewsCount})
                              </span>
                            </div>
                          </div>

                          {/* Business Name */}
                          <button
                            type="button"
                            onClick={() => onSelectPlaceOnMap(place)}
                            className="text-left group cursor-pointer block w-full"
                          >
                            <h2 className="text-base font-bold text-slate-900 leading-snug group-hover:text-neutral-700 transition-colors truncate">
                              {place.name}
                            </h2>
                          </button>
                        </div>
                      </div>

                      {/* Location & Contact Meta */}
                      <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-black" />
                          <span className="line-clamp-2">{place.address}</span>
                        </div>

                        {distanceKm !== null && (
                          <div className="flex items-center gap-2 font-medium text-slate-800">
                            <Navigation className="h-3.5 w-3.5 shrink-0 text-black" />
                            <span>{formatDistance(distanceKm)} from your location</span>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-black" />
                          <span>{place.hours}</span>
                        </div>

                        {place.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-black" />
                            <a
                              href={`tel:${place.phone}`}
                              className="text-slate-800 hover:text-black font-medium underline underline-offset-2"
                            >
                              {place.phone}
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Description */}
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {place.description}
                      </p>

                      {/* Service Tags */}
                      {place.tags && place.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {place.tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                            >
                              <Tag className="h-2.5 w-2.5 text-black" />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons: Show on Map or Navigate to Location */}
                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => onSelectPlaceOnMap(place)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-black hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <MapPin className="h-3.5 w-3.5 text-black" />
                        Show on Map
                      </button>

                      <button
                        type="button"
                        onClick={() => onNavigateToPlace(place)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-black py-2 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                      >
                        <Navigation className="h-3.5 w-3.5 text-white" />
                        Navigate
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Business Profile Logo Modal */}
      {fullscreenLogoPlace && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full screen profile logo for ${fullscreenLogoPlace.name}`}
          className="fixed inset-0 z-[600] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn"
          onClick={() => setFullscreenLogoPlace(null)}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-neutral-900 border border-neutral-700 shadow-2xl flex flex-col items-center p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setFullscreenLogoPlace(null)}
              className="absolute top-4 right-4 rounded-full bg-neutral-800 p-2 text-white hover:bg-neutral-700 transition-colors cursor-pointer z-10"
              aria-label="Close full-screen logo"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Category Pill */}
            <span className="mb-4 inline-block rounded-full bg-neutral-800 px-3 py-1 text-xs font-semibold text-neutral-300 border border-neutral-700">
              {fullscreenLogoPlace.category}
            </span>

            {/* Business Name */}
            <h2 className="mb-6 text-xl sm:text-2xl font-bold text-white tracking-wide">
              {fullscreenLogoPlace.name}
            </h2>

            {/* Full-Screen Logo Image */}
            <div className="relative mb-6 max-h-[60vh] max-w-full overflow-hidden rounded-2xl border border-neutral-700 bg-neutral-950 shadow-inner flex items-center justify-center">
              {fullscreenLogoPlace.logoUrl ? (
                <img
                  src={fullscreenLogoPlace.logoUrl}
                  alt={`${fullscreenLogoPlace.name} profile logo`}
                  className="max-h-[60vh] w-auto object-contain rounded-xl"
                />
              ) : (
                <div className="flex h-64 w-64 items-center justify-center bg-neutral-800 text-white font-bold text-5xl">
                  {fullscreenLogoPlace.name.charAt(0)}
                </div>
              )}
            </div>

            {/* Address & Area */}
            <p className="text-xs sm:text-sm text-neutral-400 mb-6 max-w-md">
              {fullscreenLogoPlace.address} ({fullscreenLogoPlace.area})
            </p>

            {/* Modal Actions */}
            <div className="flex items-center gap-3 w-full max-w-xs justify-center">
              <button
                type="button"
                onClick={() => {
                  const place = fullscreenLogoPlace;
                  setFullscreenLogoPlace(null);
                  onSelectPlaceOnMap(place);
                }}
                className="flex-1 rounded-xl bg-white text-black py-2.5 text-xs font-semibold hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Show on Map
              </button>
              <button
                type="button"
                onClick={() => {
                  const place = fullscreenLogoPlace;
                  setFullscreenLogoPlace(null);
                  onNavigateToPlace(place);
                }}
                className="flex-1 rounded-xl bg-neutral-800 border border-neutral-700 text-white py-2.5 text-xs font-semibold hover:bg-neutral-700 transition-colors cursor-pointer"
              >
                Start Navigation
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

