import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Gift,
  LocateFixed,
  Lock,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Satellite,
  Search,
  Star,
  Store,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  CancellationNoticeModal,
  CancelNavigationModal,
  RateSeekerModal,
  SeekerCongratsModal,
  ThankYouRatingModal,
} from './components/GigModals';
import {
  CancelMarketNavigationModal,
  MarketApplicantModal,
  MarketCancellationNoticeModal,
  MarketOutcomeModal,
  MarketRequestSentModal,
  OwnerCongratsModal,
  RateSellerModal,
  ThankYouSellerRatingModal,
} from './components/MarketModals';
import { MarketView } from './components/MarketView';
import { PlacesView } from './components/PlacesView';
import { ProfileView } from './components/ProfileView';
import { ReferralsView } from './components/ReferralsView';
import { SeekerProfileView } from './components/SeekerProfileView';
import { SeekersView } from './components/SeekersView';
import { INITIAL_SEEKERS } from './data/gigs';
import { INITIAL_MARKET_ITEMS } from './data/market';
import { INITIAL_PLACES } from './data/places';
import { INITIAL_REFERRALS } from './data/referrals';
import type {
  ActiveBusinessNavigation,
  ActiveGig,
  ActiveMarketNavigation,
  BottomTab,
  CancellationNotice,
  CommunityPlace,
  MapMode,
  MarketApplicantRequest,
  MarketCancellationNotice,
  MarketDecisionType,
  MarketItem,
  MarketSellerReview,
  ReferralRecord,
  SearchResult,
  SeekerHistoryItem,
  SeekerListing,
  UserProfile,
} from './types/app';
import { fetchNominatimPlaces } from './utils/nominatim';
import { speakNavigationCue, stopNavigationSpeech } from './utils/speech';

const PROFILE_STORAGE_KEY = 'wayfinder_user_profile_v2';
const SEEKER_REVIEWS_STORAGE_KEY = 'wayfinder_seeker_reviews_v1';
const MARKET_ITEMS_STORAGE_KEY = 'wayfinder_market_items_v1';
const MARKET_PURCHASED_STORAGE_KEY = 'wayfinder_market_purchased_v1';
const MARKET_SELLER_REVIEWS_STORAGE_KEY = 'wayfinder_market_seller_reviews_v1';
const PLACES_STORAGE_KEY = 'wayfinder_places_v2';
const REFERRALS_STORAGE_KEY = 'wayfinder_referrals_v1';
const DEFAULT_USER_EMAIL = 'timegig2026@gmail.com';

interface SeekerReviewAddition {
  history: SeekerHistoryItem[];
}

const TILE_URLS: Record<MapMode, { url: string; maxZoom: number }> = {
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 19,
  },
};

function createDefaultProfile(): UserProfile {
  return {
    avatarUrl: '',
    fullName: '',
    email: '',
    phone: '',
    location: '',
    trade: '',
    ratePerHour: null,
    isLiveForHire: false,
    experiences: [
      {
        id: 'exp-1',
        title: '',
        duration: '',
        details: '',
      },
    ],
    references: [
      {
        id: 'ref-1',
        name: '',
        relationship: '',
        contact: '',
      },
    ],
    isLocked: false,
    isAuthenticated: false,
    authProvider: null,
    currencyCode: 'USD',
    currencySymbol: '$',
  };
}

function loadProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      const fallback = createDefaultProfile();
      return {
        avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : '',
        fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
        email: typeof parsed.email === 'string' ? parsed.email : '',
        phone: typeof parsed.phone === 'string' ? parsed.phone : '',
        location: typeof parsed.location === 'string' ? parsed.location : '',
        trade: typeof parsed.trade === 'string' ? parsed.trade : '',
        ratePerHour:
          typeof parsed.ratePerHour === 'number' && parsed.ratePerHour > 0
            ? parsed.ratePerHour
            : null,
        isLiveForHire: Boolean(parsed.isLiveForHire),
        liveLat: typeof parsed.liveLat === 'number' ? parsed.liveLat : undefined,
        liveLng: typeof parsed.liveLng === 'number' ? parsed.liveLng : undefined,
        experiences:
          Array.isArray(parsed.experiences) && parsed.experiences.length > 0
            ? parsed.experiences
            : fallback.experiences,
        references:
          Array.isArray(parsed.references) && parsed.references.length > 0
            ? parsed.references
            : fallback.references,
        isLocked: Boolean(parsed.isLocked),
        isAuthenticated: Boolean(parsed.isAuthenticated),
        authProvider:
          parsed.authProvider === 'google' || parsed.authProvider === 'email'
            ? parsed.authProvider
            : null,
        currencyCode: typeof parsed.currencyCode === 'string' ? parsed.currencyCode : 'USD',
        currencySymbol: typeof parsed.currencySymbol === 'string' ? parsed.currencySymbol : '$',
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return createDefaultProfile();
}

function loadSeekerReviewAdditions(): Record<string, SeekerReviewAddition> {
  try {
    const raw = window.localStorage.getItem(SEEKER_REVIEWS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

function loadCustomMarketItems(): MarketItem[] {
  try {
    const raw = window.localStorage.getItem(MARKET_ITEMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

function loadPurchasedMarketIds(): string[] {
  try {
    const raw = window.localStorage.getItem(MARKET_PURCHASED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

function loadMarketSellerReviews(): Record<string, MarketSellerReview[]> {
  try {
    const raw = window.localStorage.getItem(MARKET_SELLER_REVIEWS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

function loadPlaces(): CommunityPlace[] {
  try {
    const raw = window.localStorage.getItem(PLACES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.some((p: CommunityPlace) => p.category === 'Restaurants & Dining')
      ) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return INITIAL_PLACES;
}

function loadReferrals(): ReferralRecord[] {
  try {
    const raw = window.localStorage.getItem(REFERRALS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return INITIAL_REFERRALS;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getMarkerScale(zoom: number): number {
  const clamped = Math.max(8, Math.min(18, zoom));
  if (clamped >= 16) return 1;
  return Math.max(0.42, 1 - (16 - clamped) * 0.08);
}

function createUserLocationIcon(
  heading: number | null,
  isLiveForHire: boolean,
  avatarUrl?: string,
  scale = 1
): L.DivIcon {
  if (isLiveForHire) {
    const outer = Math.round(46 * scale);
    const halo = Math.round(44 * scale);
    const inner = Math.round(40 * scale);
    const border = Math.max(2, Math.round(3 * scale));
    const iconSvg = Math.max(10, Math.round(20 * scale));
    const safeSrc = avatarUrl ? escapeHtml(avatarUrl) : '';
    const innerContent = safeSrc
      ? `<img src="${safeSrc}" alt="Seeker profile logo" style="width:100%;height:100%;object-fit:cover;display:block;" />`
      : `<svg width="${iconSvg}" height="${iconSvg}" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

    return L.divIcon({
      className: 'user-gps-marker-wrapper',
      iconSize: [outer, outer],
      iconAnchor: [Math.round(outer / 2), Math.round(outer / 2)],
      html: `
        <div style="position:relative;width:${outer}px;height:${outer}px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <div class="gps-accuracy-halo" style="position:absolute;width:${halo}px;height:${halo}px;border-radius:9999px;background:rgba(22,163,74,0.34);"></div>
          <div style="position:relative;width:${inner}px;height:${inner}px;border-radius:9999px;overflow:hidden;border:${border}px solid #16A34A;background:#F1F5F9;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,23,42,0.4);">
            ${innerContent}
          </div>
        </div>
      `,
    });
  }

  const outer = Math.max(16, Math.round(28 * scale));
  const halo = Math.max(14, Math.round(24 * scale));
  const dot = Math.max(9, Math.round(16 * scale));
  const border = Math.max(1.5, Number((3 * scale).toFixed(1)));
  const headingArrow =
    heading !== null && !Number.isNaN(heading) && scale >= 0.65
      ? `<div style="position:absolute;inset:-8px;transform:rotate(${heading}deg);pointer-events:none;display:flex;justify-content:center;">
           <svg width="14" height="10" viewBox="0 0 14 10" fill="none" style="margin-top:-2px;">
             <path d="M7 0L13 9H1L7 0Z" fill="#0284C7" stroke="#FFFFFF" stroke-width="1.5"/>
           </svg>
         </div>`
      : '';

  return L.divIcon({
    className: 'user-gps-marker-wrapper',
    iconSize: [outer, outer],
    iconAnchor: [Math.round(outer / 2), Math.round(outer / 2)],
    html: `
      <div style="position:relative;width:${outer}px;height:${outer}px;display:flex;align-items:center;justify-content:center;">
        <div class="gps-accuracy-halo" style="position:absolute;width:${halo}px;height:${halo}px;border-radius:9999px;background:rgba(2,132,199,0.28);"></div>
        ${headingArrow}
        <div style="position:relative;width:${dot}px;height:${dot}px;border-radius:9999px;background:#0284C7;border:${border}px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,23,42,0.35);"></div>
      </div>
    `,
  });
}

function createMovingSeekerIcon(avatarUrl?: string, scale = 1): L.DivIcon {
  const outer = Math.round(44 * scale);
  const halo = Math.round(42 * scale);
  const inner = Math.round(38 * scale);
  const border = Math.max(2, Math.round(3 * scale));
  const iconSvg = Math.max(10, Math.round(20 * scale));
  const safeSrc = avatarUrl ? escapeHtml(avatarUrl) : '';
  const innerContent = safeSrc
    ? `<img src="${safeSrc}" alt="Seeker en route" style="width:100%;height:100%;object-fit:cover;display:block;" />`
    : `<svg width="${iconSvg}" height="${iconSvg}" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

  return L.divIcon({
    className: 'user-gps-marker-wrapper',
    iconSize: [outer, outer],
    iconAnchor: [Math.round(outer / 2), Math.round(outer / 2)],
    html: `
      <div style="position:relative;width:${outer}px;height:${outer}px;display:flex;align-items:center;justify-content:center;">
        <div class="gps-accuracy-halo" style="position:absolute;width:${halo}px;height:${halo}px;border-radius:9999px;background:rgba(22,163,74,0.35);"></div>
        <div style="position:relative;width:${inner}px;height:${inner}px;border-radius:9999px;overflow:hidden;border:${border}px solid #16A34A;background:#FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,23,42,0.45);">
          ${innerContent}
        </div>
      </div>
    `,
  });
}

function createMovingBuyerIcon(avatarUrl?: string, scale = 1): L.DivIcon {
  const outer = Math.round(42 * scale);
  const inner = Math.round(36 * scale);
  const iconSvg = Math.max(10, Math.round(18 * scale));
  const safeSrc = avatarUrl ? escapeHtml(avatarUrl) : '';
  const innerContent = safeSrc
    ? `<img src="${safeSrc}" alt="Navigating user" style="width:100%;height:100%;object-fit:cover;display:block;" />`
    : `<svg width="${iconSvg}" height="${iconSvg}" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

  return L.divIcon({
    className: 'user-gps-marker-wrapper',
    iconSize: [outer, outer],
    iconAnchor: [Math.round(outer / 2), Math.round(outer / 2)],
    html: `
      <div style="position:relative;width:${outer}px;height:${outer}px;display:flex;align-items:center;justify-content:center;">
        <div style="width:${inner}px;height:${inner}px;border-radius:9999px;overflow:hidden;border:3px solid #000000;background:#FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,23,42,0.45);">
          ${innerContent}
        </div>
      </div>
    `,
  });
}

function createDestinationPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'user-gps-marker-wrapper',
    iconSize: [30, 36],
    iconAnchor: [15, 34],
    html: `
      <svg width="30" height="36" viewBox="0 0 30 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 6px rgba(15,23,42,0.35));">
        <path d="M15 1.5C7.8203 1.5 2 7.3203 2 14.5C2 23.25 15 34.5 15 34.5C15 34.5 28 23.25 28 14.5C28 7.3203 22.1797 1.5 15 1.5Z" fill="#0F172A" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="15" cy="14.5" r="4.5" fill="#FFFFFF"/>
      </svg>
    `,
  });
}

function createBusinessPinIcon(scale = 1): L.DivIcon {
  const size = Math.max(30, Math.round(40 * scale));
  const inner = Math.max(22, Math.round(30 * scale));
  return L.divIcon({
    className: 'user-gps-marker-wrapper',
    iconSize: [size, size],
    iconAnchor: [Math.round(size / 2), Math.round(size / 2)],
    popupAnchor: [0, -Math.round(size / 2)],
    html: `
      <div style="display:flex;align-items:center;justify-content:center;cursor:pointer;">
        <div style="width:${inner}px;height:${inner}px;border-radius:9999px;background:#000000;border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.35);">
          <svg width="${Math.max(12, Math.round(16 * scale))}" height="${Math.max(12, Math.round(16 * scale))}" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
        </div>
      </div>
    `,
  });
}

function createSearchPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'user-gps-marker-wrapper',
    iconSize: [30, 36],
    iconAnchor: [15, 34],
    popupAnchor: [0, -32],
    html: `
      <svg width="30" height="36" viewBox="0 0 30 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 6px rgba(15,23,42,0.35));">
        <path d="M15 1.5C7.8203 1.5 2 7.3203 2 14.5C2 23.25 15 34.5 15 34.5C15 34.5 28 23.25 28 14.5C28 7.3203 22.1797 1.5 15 1.5Z" fill="#DC2626" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="15" cy="14.5" r="4.5" fill="#FFFFFF"/>
      </svg>
    `,
  });
}

function createMarketItemIcon(item: MarketItem, scale = 1, currencySymbol = '$'): L.DivIcon {
  const thumbSize = Math.max(18, Math.round(40 * scale));
  const width = Math.max(28, Math.round(52 * scale));
  const height = Math.max(30, Math.round(58 * scale));
  const radius = Math.max(5, Math.round(10 * scale));
  const border = Math.max(1.5, Number((2 * scale).toFixed(1)));
  const fontSize = Math.max(8, Math.round(10 * scale));
  const padV = Math.max(1.5, Number((3 * scale).toFixed(1)));
  const padH = Math.max(3, Math.round(6 * scale));
  const iconSvg = Math.max(10, Math.round(18 * scale));

  const safeSrc = item.imageUrl ? escapeHtml(item.imageUrl) : '';
  const media = safeSrc
    ? `<img src="${safeSrc}" alt="${escapeHtml(item.title)}" style="width:100%;height:100%;object-fit:cover;display:block;" />`
    : `<svg width="${iconSvg}" height="${iconSvg}" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" x2="12" y1="22" y2="12"/></svg>`;

  return L.divIcon({
    className: 'user-gps-marker-wrapper',
    iconSize: [width, height],
    iconAnchor: [Math.round(width / 2), Math.round(height * 0.8)],
    popupAnchor: [0, -Math.round(height * 0.78)],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;">
        <div style="width:${thumbSize}px;height:${thumbSize}px;border-radius:${radius}px;overflow:hidden;border:${border}px solid #000000;background:#FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,23,42,0.35);">
          ${media}
        </div>
        <div style="margin-top:-${Math.max(3, Math.round(6 * scale))}px;background:#000000;color:#FFFFFF;font-size:${fontSize}px;font-weight:700;line-height:1;padding:${padV}px ${padH}px;border-radius:9999px;border:1.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,23,42,0.3);font-variant-numeric:tabular-nums;">
          ${currencySymbol}${Math.round(item.price)}
        </div>
      </div>
    `,
  });
}

const MARKET_FALLBACK_OFFSETS: Array<[number, number]> = [
  [0.0068, 0.0085],
  [-0.0062, 0.0094],
  [0.0095, -0.0068],
  [-0.0084, -0.0088],
  [0.0046, -0.0112],
  [-0.0102, 0.0042],
];

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const searchMarkerRef = useRef<L.Marker | null>(null);
  const navRouteLineRef = useRef<L.Polyline | null>(null);
  const navSeekerMarkerRef = useRef<L.Marker | null>(null);
  const navDestMarkerRef = useRef<L.Marker | null>(null);
  const marketNavLineRef = useRef<L.Polyline | null>(null);
  const marketNavBuyerMarkerRef = useRef<L.Marker | null>(null);
  const marketNavOwnerMarkerRef = useRef<L.Marker | null>(null);
  const marketMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const businessNavLineRef = useRef<L.Polyline | null>(null);
  const businessMarkerRef = useRef<L.Marker | null>(null);
  const businessNavUserMarkerRef = useRef<L.Marker | null>(null);
  const resolvedItemCoordsRef = useRef<Map<string, { lat: number; lng: number }>>(new Map());
  const watchIdRef = useRef<number | null>(null);
  const followUserRef = useRef(true);
  const hasCenteredRef = useRef(false);
  const lastCoordsRef = useRef<{ lat: number; lng: number; heading: number | null } | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const skipNextSuggestRef = useRef(false);

  const [activeTab, setActiveTab] = useState<BottomTab>('map');
  const [mapMode, setMapMode] = useState<MapMode>('satellite');
  const [mapZoom, setMapZoom] = useState<number>(16);
  const [followUser, setFollowUser] = useState(true);
  const [hasLocation, setHasLocation] = useState(false);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const [seekerSearch, setSeekerSearch] = useState('');
  const [selectedSeekerId, setSelectedSeekerId] = useState<string | null>(null);
  const [marketSearch, setMarketSearch] = useState('');
  const [places, setPlaces] = useState<CommunityPlace[]>(loadPlaces);
  const [referrals, setReferrals] = useState<ReferralRecord[]>(loadReferrals);
  const [focusedBusinessPlace, setFocusedBusinessPlace] = useState<CommunityPlace | null>(null);
  const [activeBusinessNav, setActiveBusinessNav] = useState<ActiveBusinessNavigation | null>(null);
  const [customMarketItems, setCustomMarketItems] = useState<MarketItem[]>(loadCustomMarketItems);
  const [purchasedMarketIds, setPurchasedMarketIds] =
    useState<string[]>(loadPurchasedMarketIds);
  const [focusedMarketItemId, setFocusedMarketItemId] = useState<string | null>(null);
  const [marketRequestPhase, setMarketRequestPhase] = useState<
    'idle' | 'sending' | 'sent' | 'owner_review'
  >('idle');
  const [pendingMarketRequest, setPendingMarketRequest] =
    useState<MarketApplicantRequest | null>(null);
  const [activeMarketNav, setActiveMarketNav] = useState<ActiveMarketNavigation | null>(null);
  const [marketCancelModalOpen, setMarketCancelModalOpen] = useState(false);
  const [marketCancellationNotice, setMarketCancellationNotice] =
    useState<MarketCancellationNotice | null>(null);
  const [marketOutcome, setMarketOutcome] = useState<{
    variant: 'rejected';
    itemTitle: string;
    sellerName: string;
  } | null>(null);
  const [marketSellerReviews, setMarketSellerReviews] = useState<
    Record<string, MarketSellerReview[]>
  >(loadMarketSellerReviews);
  const [marketPendingRating, setMarketPendingRating] = useState<{
    itemId: string;
    itemTitle: string;
    sellerName: string;
    decision: MarketDecisionType;
    price: number;
  } | null>(null);
  const [marketThankYouData, setMarketThankYouData] = useState<{
    sellerName: string;
    itemTitle: string;
    decision: MarketDecisionType;
    rating: number;
  } | null>(null);
  const [marketOwnerCongratsData, setMarketOwnerCongratsData] = useState<{
    sellerName: string;
    itemTitle: string;
    decision: MarketDecisionType;
    rating: number;
  } | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>(loadProfile);
  const [reviewAdditions, setReviewAdditions] = useState<Record<string, SeekerReviewAddition>>(
    loadSeekerReviewAdditions
  );
  const [activeGig, setActiveGig] = useState<ActiveGig | null>(null);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancellationNotice, setCancellationNotice] = useState<CancellationNotice | null>(null);
  const [thankYouData, setThankYouData] = useState<{
    seekerName: string;
    service: string;
    rating: number;
  } | null>(null);
  const [congratsData, setCongratsData] = useState<{
    seekerName: string;
    service: string;
    rating: number;
  } | null>(null);

  const userProfileRef = useRef(userProfile);
  userProfileRef.current = userProfile;

  const onMarkerClickRef = useRef<() => void>(() => {});
  onMarkerClickRef.current = () => {
    const current = userProfileRef.current;
    if (current.isLiveForHire && current.ratePerHour) {
      setSelectedSeekerId('user-self-seeker');
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(SEEKER_REVIEWS_STORAGE_KEY, JSON.stringify(reviewAdditions));
    } catch {
      // Ignore storage errors
    }
  }, [reviewAdditions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MARKET_ITEMS_STORAGE_KEY, JSON.stringify(customMarketItems));
    } catch {
      // Ignore storage errors
    }
  }, [customMarketItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        MARKET_PURCHASED_STORAGE_KEY,
        JSON.stringify(purchasedMarketIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [purchasedMarketIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        MARKET_SELLER_REVIEWS_STORAGE_KEY,
        JSON.stringify(marketSellerReviews)
      );
    } catch {
      // Ignore storage errors
    }
  }, [marketSellerReviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PLACES_STORAGE_KEY, JSON.stringify(places));
    } catch {
      // Ignore storage errors
    }
  }, [places]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REFERRALS_STORAGE_KEY, JSON.stringify(referrals));
    } catch {
      // Ignore storage errors
    }
  }, [referrals]);

  const attachUserMarkerClick = useCallback((marker: L.Marker) => {
    marker.off('click');
    marker.on('click', () => {
      onMarkerClickRef.current();
    });
  }, []);

  const mapZoomRef = useRef(mapZoom);
  mapZoomRef.current = mapZoom;

  const syncMarkerAppearance = useCallback(
    (profile: UserProfile, zoomOverride?: number) => {
      const map = mapRef.current;
      if (!map) return;

      const coords =
        lastCoordsRef.current ||
        (typeof profile.liveLat === 'number' && typeof profile.liveLng === 'number'
          ? { lat: profile.liveLat, lng: profile.liveLng, heading: null }
          : null);

      if (!coords) return;

      const latLng: L.LatLngExpression = [coords.lat, coords.lng];
      const isLive = profile.isLiveForHire && Boolean(profile.ratePerHour);
      const scale = getMarkerScale(zoomOverride ?? map.getZoom());

      if (accuracyCircleRef.current) {
        accuracyCircleRef.current.setStyle({
          color: isLive ? '#16A34A' : '#0284C7',
          fillColor: isLive ? '#22C55E' : '#0EA5E9',
          fillOpacity: isLive ? 0.18 : 0.14,
        });
      }

      const icon = createUserLocationIcon(coords.heading, isLive, profile.avatarUrl, scale);
      if (!userMarkerRef.current) {
        userMarkerRef.current = L.marker(latLng, {
          icon,
          zIndexOffset: 1000,
        }).addTo(map);
        attachUserMarkerClick(userMarkerRef.current);
      } else {
        userMarkerRef.current.setLatLng(latLng);
        userMarkerRef.current.setIcon(icon);
      }
    },
    [attachUserMarkerClick]
  );

  const startWatchingLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setLocationError('Geolocation is not supported by this browser.');
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setLocationError(null);
    followUserRef.current = true;
    setFollowUser(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude: lat, longitude: lng, accuracy, heading } = position.coords;
        const map = mapRef.current;
        lastCoordsRef.current = { lat, lng, heading };
        setGpsCoords({ lat, lng });
        setHasLocation(true);
        setLocationError(null);

        if (!map) return;

        const latLng: L.LatLngExpression = [lat, lng];
        const profile = userProfileRef.current;
        const isLive = profile.isLiveForHire && Boolean(profile.ratePerHour);

        if (!accuracyCircleRef.current) {
          accuracyCircleRef.current = L.circle(latLng, {
            radius: accuracy,
            color: isLive ? '#16A34A' : '#0284C7',
            weight: 1.5,
            opacity: 0.45,
            fillColor: isLive ? '#22C55E' : '#0EA5E9',
            fillOpacity: isLive ? 0.18 : 0.14,
            interactive: false,
          }).addTo(map);
        } else {
          accuracyCircleRef.current.setLatLng(latLng);
          accuracyCircleRef.current.setRadius(accuracy);
          accuracyCircleRef.current.setStyle({
            color: isLive ? '#16A34A' : '#0284C7',
            fillColor: isLive ? '#22C55E' : '#0EA5E9',
            fillOpacity: isLive ? 0.18 : 0.14,
          });
        }

        const scale = getMarkerScale(map.getZoom());
        const icon = createUserLocationIcon(heading, isLive, profile.avatarUrl, scale);
        if (!userMarkerRef.current) {
          userMarkerRef.current = L.marker(latLng, {
            icon,
            zIndexOffset: 1000,
          }).addTo(map);
          attachUserMarkerClick(userMarkerRef.current);
        } else {
          userMarkerRef.current.setLatLng(latLng);
          userMarkerRef.current.setIcon(icon);
        }

        if (followUserRef.current) {
          const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          const targetZoom = !hasCenteredRef.current ? 16 : Math.max(map.getZoom(), 15);
          hasCenteredRef.current = true;
          map.setView(latLng, targetZoom, { animate: !reducedMotion });
          setMapZoom(targetZoom);
        }
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError('Location permission denied.');
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setLocationError('Location unavailable.');
        } else if (error.code === error.TIMEOUT) {
          setLocationError('Location request timed out.');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );
  }, [attachUserMarkerClick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [25, 0],
      zoom: 2,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: true,
    });

    const initialTile = TILE_URLS.satellite;
    const layer = L.tileLayer(initialTile.url, {
      maxZoom: initialTile.maxZoom,
    }).addTo(map);

    map.on('dragstart', () => {
      followUserRef.current = false;
      setFollowUser(false);
    });

    map.on('click', () => {
      setDropdownOpen(false);
    });

    map.on('zoomend', () => {
      setMapZoom(map.getZoom());
    });

    mapRef.current = map;
    tileLayerRef.current = layer;
    setMapZoom(map.getZoom());

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    startWatchingLocation();

    return () => {
      resizeObserver.disconnect();
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      searchAbortRef.current?.abort();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      userMarkerRef.current = null;
      accuracyCircleRef.current = null;
      searchMarkerRef.current = null;
      navRouteLineRef.current = null;
      navSeekerMarkerRef.current = null;
      navDestMarkerRef.current = null;
      marketNavLineRef.current = null;
      marketNavBuyerMarkerRef.current = null;
      marketNavOwnerMarkerRef.current = null;
      if (businessNavLineRef.current) {
        map.removeLayer(businessNavLineRef.current);
        businessNavLineRef.current = null;
      }
      if (businessMarkerRef.current) {
        map.removeLayer(businessMarkerRef.current);
        businessMarkerRef.current = null;
      }
      if (businessNavUserMarkerRef.current) {
        map.removeLayer(businessNavUserMarkerRef.current);
        businessNavUserMarkerRef.current = null;
      }
      marketMarkersRef.current.clear();
    };
  }, [startWatchingLocation]);

  useEffect(() => {
    syncMarkerAppearance(userProfile, mapZoom);
  }, [userProfile, mapZoom, syncMarkerAppearance]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const config = TILE_URLS[mapMode];
    tileLayerRef.current = L.tileLayer(config.url, {
      maxZoom: config.maxZoom,
    }).addTo(map);
  }, [mapMode]);

  // Handle waiting for seeker acceptance -> seeker accepts -> navigate on map
  useEffect(() => {
    if (!activeGig || activeGig.status !== 'waiting_acceptance') return;

    const timer = window.setTimeout(() => {
      setActiveGig((prev) => {
        if (!prev || prev.status !== 'waiting_acceptance') return prev;
        speakNavigationCue('start');
        return {
          ...prev,
          status: 'en_route',
          progress: 0,
          arrived: false,
        };
      });
      setSelectedSeekerId(null);
      setActiveTab('map');
      followUserRef.current = false;
      setFollowUser(false);

      const map = mapRef.current;
      if (map) {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        map.fitBounds(
          [
            [activeGig.origin.lat, activeGig.origin.lng],
            [activeGig.destination.lat, activeGig.destination.lng],
          ],
          {
            padding: [64, 64],
            maxZoom: 16,
            animate: !reducedMotion,
          }
        );
      }
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [activeGig]);

  // Animate seeker moving along route on the map toward user destination
  useEffect(() => {
    if (!activeGig || activeGig.status !== 'en_route' || activeGig.arrived) return;

    const interval = window.setInterval(() => {
      setActiveGig((prev) => {
        if (!prev || prev.status !== 'en_route' || prev.arrived) return prev;
        const nextProgress = Math.min(1, prev.progress + 0.025);
        const isArrived = nextProgress >= 1;
        if (isArrived && !prev.arrived) {
          speakNavigationCue('arrived');
        }
        return {
          ...prev,
          progress: nextProgress,
          arrived: isArrived,
        };
      });
    }, 90);

    return () => window.clearInterval(interval);
  }, [activeGig?.id, activeGig?.status, activeGig?.arrived]);

  // Render / update navigation polyline, seeker moving marker, and destination pin on Leaflet map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!activeGig || activeGig.status !== 'en_route') {
      if (navRouteLineRef.current) {
        map.removeLayer(navRouteLineRef.current);
        navRouteLineRef.current = null;
      }
      if (navSeekerMarkerRef.current) {
        map.removeLayer(navSeekerMarkerRef.current);
        navSeekerMarkerRef.current = null;
      }
      if (navDestMarkerRef.current) {
        map.removeLayer(navDestMarkerRef.current);
        navDestMarkerRef.current = null;
      }
      return;
    }

    const currentLat =
      activeGig.origin.lat +
      (activeGig.destination.lat - activeGig.origin.lat) * activeGig.progress;
    const currentLng =
      activeGig.origin.lng +
      (activeGig.destination.lng - activeGig.origin.lng) * activeGig.progress;

    const lineCoords: L.LatLngExpression[] = [
      [currentLat, currentLng],
      [activeGig.destination.lat, activeGig.destination.lng],
    ];

    if (!navRouteLineRef.current) {
      navRouteLineRef.current = L.polyline(lineCoords, {
        color: '#16A34A',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.9,
      }).addTo(map);
    } else {
      navRouteLineRef.current.setLatLngs(lineCoords);
    }

    if (!navDestMarkerRef.current) {
      navDestMarkerRef.current = L.marker(
        [activeGig.destination.lat, activeGig.destination.lng],
        {
          icon: createDestinationPinIcon(),
          zIndexOffset: 950,
        }
      )
        .bindPopup(
          `<div style="font-size:12px;font-weight:600;color:#0f172a;">Destination: ${escapeHtml(
            activeGig.destination.label
          )}</div>`
        )
        .addTo(map);
    } else {
      navDestMarkerRef.current.setLatLng([
        activeGig.destination.lat,
        activeGig.destination.lng,
      ]);
    }

    const seekerScale = getMarkerScale(mapZoom);
    const seekerIcon = createMovingSeekerIcon(activeGig.seekerAvatarUrl, seekerScale);
    if (!navSeekerMarkerRef.current) {
      navSeekerMarkerRef.current = L.marker([currentLat, currentLng], {
        icon: seekerIcon,
        zIndexOffset: 1100,
      }).addTo(map);
    } else {
      navSeekerMarkerRef.current.setLatLng([currentLat, currentLng]);
      navSeekerMarkerRef.current.setIcon(seekerIcon);
    }
  }, [activeGig, mapZoom]);

  // Circle loading -> "Successfully Sent!" transition for Market viewing/buy requests
  useEffect(() => {
    if (marketRequestPhase !== 'sending') return;
    const timer = window.setTimeout(() => {
      setMarketRequestPhase('sent');
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [marketRequestPhase]);

  // Animate user moving on the map toward the item owner's location
  useEffect(() => {
    if (!activeMarketNav || activeMarketNav.arrived) return;

    const interval = window.setInterval(() => {
      setActiveMarketNav((prev) => {
        if (!prev || prev.arrived) return prev;
        const nextProgress = Math.min(1, prev.progress + 0.025);
        const isArrived = nextProgress >= 1;
        if (isArrived && !prev.arrived) {
          speakNavigationCue('arrived');
        }
        return {
          ...prev,
          progress: nextProgress,
          arrived: isArrived,
        };
      });
    }, 90);

    return () => window.clearInterval(interval);
  }, [activeMarketNav?.id, activeMarketNav?.arrived]);

  // Render Market navigation route polyline, moving buyer marker, and owner destination pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!activeMarketNav) {
      if (marketNavLineRef.current) {
        map.removeLayer(marketNavLineRef.current);
        marketNavLineRef.current = null;
      }
      if (marketNavBuyerMarkerRef.current) {
        map.removeLayer(marketNavBuyerMarkerRef.current);
        marketNavBuyerMarkerRef.current = null;
      }
      if (marketNavOwnerMarkerRef.current) {
        map.removeLayer(marketNavOwnerMarkerRef.current);
        marketNavOwnerMarkerRef.current = null;
      }
      return;
    }

    const currentLat =
      activeMarketNav.origin.lat +
      (activeMarketNav.destination.lat - activeMarketNav.origin.lat) *
        activeMarketNav.progress;
    const currentLng =
      activeMarketNav.origin.lng +
      (activeMarketNav.destination.lng - activeMarketNav.origin.lng) *
        activeMarketNav.progress;

    const lineCoords: L.LatLngExpression[] = [
      [currentLat, currentLng],
      [activeMarketNav.destination.lat, activeMarketNav.destination.lng],
    ];

    if (!marketNavLineRef.current) {
      marketNavLineRef.current = L.polyline(lineCoords, {
        color: '#0F172A',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.9,
      }).addTo(map);
    } else {
      marketNavLineRef.current.setLatLngs(lineCoords);
    }

    if (!marketNavOwnerMarkerRef.current) {
      marketNavOwnerMarkerRef.current = L.marker(
        [activeMarketNav.destination.lat, activeMarketNav.destination.lng],
        {
          icon: createDestinationPinIcon(),
          zIndexOffset: 980,
        }
      )
        .bindPopup(
          `<div style="font-size:12px;font-weight:600;color:#0f172a;">${escapeHtml(
            activeMarketNav.sellerName
          )}: ${escapeHtml(activeMarketNav.itemTitle)}</div>`
        )
        .addTo(map);
    } else {
      marketNavOwnerMarkerRef.current.setLatLng([
        activeMarketNav.destination.lat,
        activeMarketNav.destination.lng,
      ]);
    }

    const buyerScale = getMarkerScale(mapZoom);
    const buyerIcon = createMovingBuyerIcon(userProfile.avatarUrl, buyerScale);
    if (!marketNavBuyerMarkerRef.current) {
      marketNavBuyerMarkerRef.current = L.marker([currentLat, currentLng], {
        icon: buyerIcon,
        zIndexOffset: 1120,
      }).addTo(map);
    } else {
      marketNavBuyerMarkerRef.current.setLatLng([currentLat, currentLng]);
      marketNavBuyerMarkerRef.current.setIcon(buyerIcon);
    }
  }, [activeMarketNav, mapZoom, userProfile.avatarUrl]);

  // Animate user moving on the map toward the business service location
  useEffect(() => {
    if (!activeBusinessNav || activeBusinessNav.arrived) return;

    const interval = window.setInterval(() => {
      setActiveBusinessNav((prev) => {
        if (!prev || prev.arrived) return prev;
        const nextProgress = Math.min(1, prev.progress + 0.025);
        const isArrived = nextProgress >= 1;
        if (isArrived && !prev.arrived) {
          speakNavigationCue('arrived');
        }
        return {
          ...prev,
          progress: nextProgress,
          arrived: isArrived,
        };
      });
    }, 90);

    return () => window.clearInterval(interval);
  }, [activeBusinessNav?.id, activeBusinessNav?.arrived]);

  // Render business navigation route polyline, destination pin, and moving user marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!activeBusinessNav) {
      if (businessNavLineRef.current) {
        map.removeLayer(businessNavLineRef.current);
        businessNavLineRef.current = null;
      }
      if (businessNavUserMarkerRef.current) {
        map.removeLayer(businessNavUserMarkerRef.current);
        businessNavUserMarkerRef.current = null;
      }
      return;
    }

    const currentLat =
      activeBusinessNav.origin.lat +
      (activeBusinessNav.destination.lat - activeBusinessNav.origin.lat) *
        activeBusinessNav.progress;
    const currentLng =
      activeBusinessNav.origin.lng +
      (activeBusinessNav.destination.lng - activeBusinessNav.origin.lng) *
        activeBusinessNav.progress;

    const lineCoords: L.LatLngExpression[] = [
      [currentLat, currentLng],
      [activeBusinessNav.destination.lat, activeBusinessNav.destination.lng],
    ];

    if (!businessNavLineRef.current) {
      businessNavLineRef.current = L.polyline(lineCoords, {
        color: '#000000',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.9,
      }).addTo(map);
    } else {
      businessNavLineRef.current.setLatLngs(lineCoords);
    }

    const scale = getMarkerScale(mapZoom);
    const userIcon = createMovingBuyerIcon(userProfile.avatarUrl, scale);
    if (!businessNavUserMarkerRef.current) {
      businessNavUserMarkerRef.current = L.marker([currentLat, currentLng], {
        icon: userIcon,
        zIndexOffset: 1120,
      }).addTo(map);
    } else {
      businessNavUserMarkerRef.current.setLatLng([currentLat, currentLng]);
      businessNavUserMarkerRef.current.setIcon(userIcon);
    }
  }, [activeBusinessNav, mapZoom, userProfile.avatarUrl]);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      searchAbortRef.current?.abort();
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      setDropdownOpen(false);
      return;
    }

    setDropdownOpen(true);
    setIsSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;

      try {
        const items = await fetchNominatimPlaces(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setResults(items);
          setHighlightedIndex(-1);
          setDropdownOpen(true);
          if (items.length === 0) {
            setSearchError('No matching locations found.');
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError('Unable to reach search service.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query]);

  const navigateToResult = useCallback((result: SearchResult) => {
    const map = mapRef.current;
    if (!map) return;

    setSelectedSeekerId(null);
    setActiveTab('map');
    followUserRef.current = false;
    setFollowUser(false);
    skipNextSuggestRef.current = true;
    setQuery(result.primaryText);
    setDropdownOpen(false);
    setSearchError(null);

    if (searchMarkerRef.current) {
      map.removeLayer(searchMarkerRef.current);
      searchMarkerRef.current = null;
    }

    searchMarkerRef.current = L.marker([result.lat, result.lng], {
      icon: createSearchPinIcon(),
      zIndexOffset: 900,
    })
      .bindPopup(
        `<div style="max-width:220px;font-size:12px;line-height:1.4;color:#0f172a;">
           <div style="font-weight:600;margin-bottom:2px;">${escapeHtml(result.primaryText)}</div>
           ${
             result.secondaryText
               ? `<div style="color:#475569;">${escapeHtml(result.secondaryText)}</div>`
               : ''
           }
         </div>`
      )
      .addTo(map);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (result.boundingBox) {
      const [south, north, west, east] = result.boundingBox;
      const latSpan = Math.abs(north - south);
      const lngSpan = Math.abs(east - west);
      const isPointLike = latSpan < 0.004 && lngSpan < 0.004;

      if (isPointLike) {
        map.flyTo([result.lat, result.lng], 17, {
          duration: reducedMotion ? 0 : 0.8,
        });
      } else {
        map.fitBounds(
          [
            [south, west],
            [north, east],
          ],
          {
            padding: [48, 48],
            maxZoom: 17,
            animate: !reducedMotion,
          }
        );
      }
    } else {
      map.flyTo([result.lat, result.lng], 16, {
        duration: reducedMotion ? 0 : 0.8,
      });
    }
  }, []);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (highlightedIndex >= 0 && results[highlightedIndex]) {
      navigateToResult(results[highlightedIndex]);
      return;
    }

    const trimmed = query.trim();
    if (!trimmed) return;

    if (results.length > 0 && dropdownOpen) {
      navigateToResult(results[0]);
      return;
    }

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    setIsSearching(true);
    setSearchError(null);

    try {
      const items = await fetchNominatimPlaces(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setResults(items);
        if (items.length > 0) {
          navigateToResult(items[0]);
        } else {
          setDropdownOpen(true);
          setSearchError('No matching location found.');
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setSearchError('Unable to reach search service.');
        setDropdownOpen(true);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  };

  const handleClearSearch = () => {
    searchAbortRef.current?.abort();
    setQuery('');
    setResults([]);
    setSearchError(null);
    setDropdownOpen(false);
    if (searchMarkerRef.current && mapRef.current) {
      mapRef.current.removeLayer(searchMarkerRef.current);
      searchMarkerRef.current = null;
    }
  };

  const handleRecenter = () => {
    setSelectedSeekerId(null);
    setActiveTab('map');
    const map = mapRef.current;
    const coords =
      lastCoordsRef.current ||
      (typeof userProfile.liveLat === 'number' && typeof userProfile.liveLng === 'number'
        ? { lat: userProfile.liveLat, lng: userProfile.liveLng }
        : null);

    if (map && coords) {
      followUserRef.current = true;
      setFollowUser(true);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.flyTo([coords.lat, coords.lng], Math.max(map.getZoom(), 16), {
        duration: reducedMotion ? 0 : 0.6,
      });
    } else {
      hasCenteredRef.current = false;
      startWatchingLocation();
    }
  };

  const handleZoomIn = () => {
    mapRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut();
  };

  const toggleSatellite = () => {
    setMapMode((prev) => (prev === 'osm' ? 'satellite' : 'osm'));
  };

  const persistProfile = (updated: UserProfile) => {
    setUserProfile(updated);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSaveProfile = (updated: UserProfile) => {
    persistProfile(updated);
  };

  const handleUnlockProfile = () => {
    persistProfile({ ...userProfile, isLocked: false });
  };

  const handleGoLiveWithRate = async (payload: {
    ratePerHour: number;
    fullName?: string;
    trade?: string;
  }) => {
    let liveLat = lastCoordsRef.current?.lat ?? userProfile.liveLat;
    let liveLng = lastCoordsRef.current?.lng ?? userProfile.liveLng;

    if ((typeof liveLat !== 'number' || typeof liveLng !== 'number') && userProfile.location.trim()) {
      try {
        const matches = await fetchNominatimPlaces(userProfile.location.trim());
        if (matches[0]) {
          liveLat = matches[0].lat;
          liveLng = matches[0].lng;
        }
      } catch {
        // Ignore geocode fallback error
      }
    }

    const nextProfile: UserProfile = {
      ...userProfile,
      fullName: payload.fullName || userProfile.fullName,
      trade: payload.trade || userProfile.trade,
      ratePerHour: payload.ratePerHour,
      isLiveForHire: true,
      liveLat,
      liveLng,
    };

    persistProfile(nextProfile);
    syncMarkerAppearance(nextProfile);
  };

  const handleGoOffline = () => {
    const nextProfile: UserProfile = {
      ...userProfile,
      isLiveForHire: false,
    };
    persistProfile(nextProfile);
    syncMarkerAppearance(nextProfile);
  };

  const handleViewLiveOnMap = () => {
    setSelectedSeekerId(null);
    setActiveTab('map');
    const map = mapRef.current;
    const targetLat = lastCoordsRef.current?.lat ?? userProfile.liveLat;
    const targetLng = lastCoordsRef.current?.lng ?? userProfile.liveLng;

    if (map && typeof targetLat === 'number' && typeof targetLng === 'number') {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.flyTo([targetLat, targetLng], Math.max(map.getZoom(), 16), {
        duration: reducedMotion ? 0 : 0.7,
      });
    }
  };

  const handleHireSeeker = (seeker: SeekerListing) => {
    const map = mapRef.current;
    const destLat =
      lastCoordsRef.current?.lat ??
      userProfile.liveLat ??
      (map ? map.getCenter().lat : 37.7749);
    const destLng =
      lastCoordsRef.current?.lng ??
      userProfile.liveLng ??
      (map ? map.getCenter().lng : -122.4194);

    // Place seeker ~1 km nearby so route navigation to user destination is clearly visible
    const originLat = destLat + 0.0085;
    const originLng = destLng - 0.0095;
    const ownerEmail = userProfile.email.trim() || DEFAULT_USER_EMAIL;
    const destLabel = userProfile.location
      ? userProfile.location.split(',').slice(0, 2).join(', ')
      : 'Your Location';

    setActiveGig({
      id: `gig-${Date.now()}`,
      seekerId: seeker.id,
      seekerName: seeker.name,
      seekerService: seeker.service,
      seekerAvatarUrl: seeker.avatarUrl,
      seekerArea: seeker.area,
      ratePerHour: seeker.ratePerHour || 35,
      ownerEmail,
      status: 'waiting_acceptance',
      origin: { lat: originLat, lng: originLng },
      destination: { lat: destLat, lng: destLng, label: destLabel },
      progress: 0,
      arrived: false,
    });
  };

  const handleCancelWaiting = () => {
    setActiveGig(null);
  };

  const handleConfirmCancelNavigation = (cancelledBy: 'User' | 'Seeker', reason: string) => {
    if (!activeGig) return;
    const recipientLabel =
      cancelledBy === 'User'
        ? activeGig.seekerName
        : activeGig.ownerEmail || 'User';

    setCancellationNotice({
      cancelledBy,
      recipientLabel,
      reason,
      seekerName: activeGig.seekerName,
      service: activeGig.seekerService,
    });
    setCancelModalOpen(false);
    setRateModalOpen(false);
    setActiveGig(null);
  };

  const handleAddMarketItem = (item: MarketItem) => {
    setCustomMarketItems((prev) => [item, ...prev]);
  };

  const handleSubmitGigRating = (rating: number, comment: string) => {
    if (!activeGig) return;
    const currentUserEmail = (userProfile.email.trim() || DEFAULT_USER_EMAIL).toLowerCase();
    if (activeGig.ownerEmail.toLowerCase() !== currentUserEmail) {
      return;
    }

    const newHistoryEntry: SeekerHistoryItem = {
      id: `hist-${Date.now()}`,
      gigTitle: activeGig.seekerService,
      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      area: activeGig.destination.label,
      clientRating: rating,
      clientComment: comment,
    };

    setReviewAdditions((prev) => {
      const existing = prev[activeGig.seekerId]?.history || [];
      return {
        ...prev,
        [activeGig.seekerId]: {
          history: [newHistoryEntry, ...existing],
        },
      };
    });

    const completedInfo = {
      seekerName: activeGig.seekerName,
      service: activeGig.seekerService,
      rating,
    };

    setRateModalOpen(false);
    setActiveGig(null);
    setThankYouData(completedInfo);
  };

  const allSeekers = useMemo<SeekerListing[]>(() => {
    const mergeReviews = (base: SeekerListing): SeekerListing => {
      const added = reviewAdditions[base.id]?.history || [];
      if (added.length === 0) return base;

      const baseReviewCount = base.reviewCount ?? 0;
      const baseRating = base.rating ?? 0;
      const baseTotal = baseRating * baseReviewCount;
      const addedTotal = added.reduce((sum, item) => sum + item.clientRating, 0);
      const nextCount = baseReviewCount + added.length;
      const nextRating = nextCount > 0 ? (baseTotal + addedTotal) / nextCount : undefined;

      return {
        ...base,
        rating: nextRating,
        reviewCount: nextCount,
        completedGigs: (base.completedGigs ?? 0) + added.length,
        history: [...added, ...(base.history || [])],
      };
    };

    const directory = INITIAL_SEEKERS.map(mergeReviews);

    if (
      !userProfile.isLiveForHire ||
      !userProfile.ratePerHour ||
      !userProfile.fullName ||
      !userProfile.trade
    ) {
      return directory;
    }

    const parts = userProfile.fullName.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
    const shortLocation = userProfile.location
      ? userProfile.location.split(',').slice(0, 2).join(', ')
      : 'Current Location';
    const firstExp = userProfile.experiences[0];

    const userListing = mergeReviews({
      id: 'user-self-seeker',
      name: userProfile.fullName,
      service: userProfile.trade,
      ratePerHour: userProfile.ratePerHour,
      area: shortLocation,
      availability: 'Live · Ready to be hired',
      summary:
        firstExp?.details ||
        firstExp?.title ||
        `Available now for ${userProfile.trade}.`,
      avatarUrl: userProfile.avatarUrl || undefined,
      initials: initials || 'ME',
      isUserProfile: true,
      completedGigs: 0,
      experiences: userProfile.experiences.filter((e) => e.title.trim() || e.details.trim()),
      references: userProfile.references.filter((r) => r.name.trim() || r.contact.trim()),
      history: [],
    });

    return [userListing, ...directory];
  }, [userProfile, reviewAdditions]);

  const filteredSeekers = useMemo(() => {
    const q = seekerSearch.trim().toLowerCase();
    if (!q) return allSeekers;
    return allSeekers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.service.toLowerCase().includes(q) ||
        s.area.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q)
    );
  }, [allSeekers, seekerSearch]);

  const selectedSeeker = useMemo(() => {
    if (!selectedSeekerId) return null;
    return allSeekers.find((s) => s.id === selectedSeekerId) || null;
  }, [allSeekers, selectedSeekerId]);

  const allMarketItems = useMemo(() => {
    const baseLat =
      gpsCoords?.lat ??
      (typeof userProfile.liveLat === 'number' ? userProfile.liveLat : 43.6532);
    const baseLng =
      gpsCoords?.lng ??
      (typeof userProfile.liveLng === 'number' ? userProfile.liveLng : -79.3832);

    return [...customMarketItems, ...INITIAL_MARKET_ITEMS].map((item, idx) => {
      const sellerKey = item.sellerName.trim().toLowerCase();
      const addedReviews = marketSellerReviews[sellerKey] || [];
      let mergedItem = item;

      if (addedReviews.length > 0) {
        const baseTotal = item.sellerRating * item.sellerReviews;
        const addedTotal = addedReviews.reduce((sum, rev) => sum + rev.rating, 0);
        const nextCount = item.sellerReviews + addedReviews.length;
        const nextRating = nextCount > 0 ? (baseTotal + addedTotal) / nextCount : item.sellerRating;
        mergedItem = {
          ...item,
          sellerRating: nextRating,
          sellerReviews: nextCount,
          sellerReviewHistory: addedReviews,
        };
      }

      if (typeof mergedItem.lat === 'number' && typeof mergedItem.lng === 'number') {
        return mergedItem;
      }
      const [latOffset, lngOffset] =
        MARKET_FALLBACK_OFFSETS[idx % MARKET_FALLBACK_OFFSETS.length];
      return {
        ...mergedItem,
        lat: baseLat + latOffset,
        lng: baseLng + lngOffset,
      };
    });
  }, [customMarketItems, marketSellerReviews, gpsCoords, userProfile.liveLat, userProfile.liveLng]);

  const filteredMarketItems = useMemo(() => {
    const q = marketSearch.trim().toLowerCase();
    if (!q) return allMarketItems;
    return allMarketItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.area.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.sellerName.toLowerCase().includes(q) ||
        item.condition.toLowerCase().includes(q)
    );
  }, [allMarketItems, marketSearch]);

  const userSeekerHistory = useMemo(
    () => reviewAdditions['user-self-seeker']?.history || [],
    [reviewAdditions]
  );

  const userMarketItems = useMemo(() => {
    const emailKey = (userProfile.email.trim() || DEFAULT_USER_EMAIL).toLowerCase();
    const nameKey = userProfile.fullName.trim().toLowerCase();
    const customIds = new Set(customMarketItems.map((it) => it.id));
    return allMarketItems.filter(
      (item) =>
        customIds.has(item.id) ||
        item.sellerContact.trim().toLowerCase() === emailKey ||
        (nameKey && item.sellerName.trim().toLowerCase() === nameKey)
    );
  }, [allMarketItems, customMarketItems, userProfile.email, userProfile.fullName]);

  const userSellerReviews = useMemo(() => {
    const keys = new Set<string>(['local seller']);
    const nameKey = userProfile.fullName.trim().toLowerCase();
    if (nameKey) keys.add(nameKey);

    const userItemIds = new Set(userMarketItems.map((it) => it.id));
    const collected: MarketSellerReview[] = [];
    const seenIds = new Set<string>();

    keys.forEach((k) => {
      (marketSellerReviews[k] || []).forEach((rev) => {
        if (!seenIds.has(rev.id)) {
          seenIds.add(rev.id);
          collected.push(rev);
        }
      });
    });

    Object.values(marketSellerReviews).forEach((list) => {
      list.forEach((rev) => {
        if (userItemIds.has(rev.itemId) && !seenIds.has(rev.id)) {
          seenIds.add(rev.id);
          collected.push(rev);
        }
      });
    });

    return collected;
  }, [marketSellerReviews, userMarketItems, userProfile.fullName]);

  const selectedSeekerMarketItems = useMemo(() => {
    if (!selectedSeeker) return [];
    if (selectedSeeker.isUserProfile) {
      return userMarketItems.filter(
        (it) => it.forSale !== false && !purchasedMarketIds.includes(it.id)
      );
    }
    const targetName = selectedSeeker.name.trim().toLowerCase();
    return allMarketItems.filter(
      (it) =>
        it.forSale !== false &&
        !purchasedMarketIds.includes(it.id) &&
        it.sellerName.trim().toLowerCase() === targetName
    );
  }, [selectedSeeker, allMarketItems, userMarketItems, purchasedMarketIds]);

  // Render items for sale at non-overlapping positions on the map and shrink when zoomed out
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    marketMarkersRef.current.forEach((marker) => {
      map.removeLayer(marker);
    });
    marketMarkersRef.current.clear();
    resolvedItemCoordsRef.current.clear();

    const activeForSale = allMarketItems.filter(
      (item) =>
        item.forSale !== false &&
        !purchasedMarketIds.includes(item.id) &&
        typeof item.lat === 'number' &&
        typeof item.lng === 'number'
    );

    const scale = getMarkerScale(mapZoom);
    const occupiedBoxes: Array<{ x: number; y: number; hw: number; hh: number }> = [];

    // Reserve pixel box around live seeker / user marker so items never touch seekers
    const seekerLatLng =
      userMarkerRef.current?.getLatLng() ||
      (lastCoordsRef.current
        ? L.latLng(lastCoordsRef.current.lat, lastCoordsRef.current.lng)
        : null);
    if (seekerLatLng) {
      const sp = map.latLngToLayerPoint(seekerLatLng);
      const sRadius = Math.round(24 * scale) + 10;
      occupiedBoxes.push({ x: sp.x, y: sp.y, hw: sRadius, hh: sRadius });
    }

    const itemHw = Math.round(26 * scale) + 8;
    const itemHh = Math.round(30 * scale) + 8;

    activeForSale.forEach((item) => {
      const basePt = map.latLngToLayerPoint([item.lat as number, item.lng as number]);
      let px = basePt.x;
      let py = basePt.y;

      // Spiral out in screen pixels if overlapping any seeker or earlier market item
      let step = 0;
      while (
        step < 90 &&
        occupiedBoxes.some(
          (box) =>
            Math.abs(px - box.x) < itemHw + box.hw &&
            Math.abs(py - box.y) < itemHh + box.hh
        )
      ) {
        step += 1;
        const angle = step * 2.39996;
        const radius = 16 + step * 7;
        px = basePt.x + Math.cos(angle) * radius;
        py = basePt.y + Math.sin(angle) * radius;
      }

      occupiedBoxes.push({ x: px, y: py, hw: itemHw, hh: itemHh });
      const resolvedLatLng = map.layerPointToLatLng(L.point(px, py));
      resolvedItemCoordsRef.current.set(item.id, {
        lat: resolvedLatLng.lat,
        lng: resolvedLatLng.lng,
      });

      const marker = L.marker([resolvedLatLng.lat, resolvedLatLng.lng], {
        icon: createMarketItemIcon(item, scale, userProfile.currencySymbol || '$'),
        zIndexOffset: 850,
      });

      const safeThumb = item.imageUrl
        ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(
            item.title
          )}" style="width:48px;height:36px;object-fit:cover;border-radius:6px;flex-shrink:0;" />`
        : '';

      const popupHtml = `
        <div style="min-width:190px;max-width:230px;font-family:inherit;color:#0f172a;">
          <div style="display:flex;gap:8px;align-items:center;">
            ${safeThumb}
            <div style="min-width:0;flex:1;">
              <div style="font-size:13px;font-weight:700;">${userProfile.currencySymbol || '$'}${Math.round(item.price)}</div>
              <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                item.title
              )}</div>
              <div style="font-size:11px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                item.area
              )}</div>
            </div>
          </div>
          <button
            type="button"
            data-open-market-item="${escapeHtml(item.id)}"
            style="margin-top:8px;width:100%;background:#000000;color:#FFFFFF;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:600;cursor:pointer;"
          >
            View Item
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('popupopen', (e) => {
        const popupEl = e.popup.getElement();
        const btn = popupEl?.querySelector<HTMLButtonElement>(
          `[data-open-market-item="${item.id}"]`
        );
        if (btn) {
          btn.onclick = () => {
            setFocusedMarketItemId(item.id);
            setSelectedSeekerId(null);
            setActiveTab('market');
            marker.closePopup();
          };
        }
      });

      marker.addTo(map);
      marketMarkersRef.current.set(item.id, marker);
    });
  }, [allMarketItems, purchasedMarketIds, mapZoom, gpsCoords, userProfile.isLiveForHire]);

  const handleViewItemOnMap = useCallback(
    (item: MarketItem) => {
      const resolved =
        resolvedItemCoordsRef.current.get(item.id) ||
        allMarketItems.find((m) => m.id === item.id);
      const lat = resolved?.lat ?? gpsCoords?.lat ?? 43.6532;
      const lng = resolved?.lng ?? gpsCoords?.lng ?? -79.3832;

      setSelectedSeekerId(null);
      setActiveTab('map');
      followUserRef.current = false;
      setFollowUser(false);

      const map = mapRef.current;
      if (map) {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        map.flyTo([lat, lng], 16, {
          duration: reducedMotion ? 0 : 0.7,
        });
        window.setTimeout(() => {
          marketMarkersRef.current.get(item.id)?.openPopup();
        }, 260);
      }
    },
    [allMarketItems, gpsCoords]
  );

  const handleSelectPlaceOnMap = useCallback((place: CommunityPlace) => {
    const map = mapRef.current;
    setFocusedBusinessPlace(place);
    setSelectedSeekerId(null);
    setActiveTab('map');
    followUserRef.current = false;
    setFollowUser(false);

    if (map) {
      if (businessMarkerRef.current) {
        map.removeLayer(businessMarkerRef.current);
        businessMarkerRef.current = null;
      }
      const scale = getMarkerScale(map.getZoom());
      const marker = L.marker([place.lat, place.lng], {
        icon: createBusinessPinIcon(scale),
        zIndexOffset: 920,
      })
        .bindPopup(
          `<div style="min-width:180px;max-width:240px;font-family:inherit;color:#0f172a;">
             <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">${escapeHtml(place.category)}</div>
             <div style="font-size:13px;font-weight:700;margin-top:2px;">${escapeHtml(place.name)}</div>
             <div style="font-size:11px;color:#475569;margin-top:3px;">${escapeHtml(place.address)}</div>
             <div style="font-size:11px;font-weight:600;color:#0f172a;margin-top:4px;">★ ${place.rating.toFixed(1)} (${place.reviewsCount} reviews) · ${escapeHtml(place.hours)}</div>
           </div>`
        )
        .addTo(map);

      businessMarkerRef.current = marker;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.flyTo([place.lat, place.lng], 16, {
        duration: reducedMotion ? 0 : 0.7,
      });
      window.setTimeout(() => {
        marker.openPopup();
      }, 280);
    }
  }, []);

  const handleStartBusinessNavigation = useCallback(
    (place: CommunityPlace) => {
      const userLat = lastCoordsRef.current?.lat ?? userProfile.liveLat ?? gpsCoords?.lat ?? 43.6532;
      const userLng = lastCoordsRef.current?.lng ?? userProfile.liveLng ?? gpsCoords?.lng ?? -79.3832;

      setFocusedBusinessPlace(place);
      setSelectedSeekerId(null);
      setActiveTab('map');
      followUserRef.current = false;
      setFollowUser(false);

      const newNav: ActiveBusinessNavigation = {
        id: `biz-nav-${Date.now()}`,
        placeId: place.id,
        name: place.name,
        category: place.category,
        address: place.address,
        phone: place.phone,
        origin: { lat: userLat, lng: userLng },
        destination: { lat: place.lat, lng: place.lng, label: place.name },
        progress: 0,
        arrived: false,
      };

      setActiveBusinessNav(newNav);
      speakNavigationCue('start');

      const map = mapRef.current;
      if (map) {
        if (businessMarkerRef.current) {
          map.removeLayer(businessMarkerRef.current);
          businessMarkerRef.current = null;
        }
        const scale = getMarkerScale(map.getZoom());
        const marker = L.marker([place.lat, place.lng], {
          icon: createBusinessPinIcon(scale),
          zIndexOffset: 920,
        })
          .bindPopup(
            `<div style="font-size:12px;font-weight:600;color:#0f172a;">${escapeHtml(
              place.name
            )}: ${escapeHtml(place.category)}</div>`
          )
          .addTo(map);
        businessMarkerRef.current = marker;

        const bounds = L.latLngBounds([
          [userLat, userLng],
          [place.lat, place.lng],
        ]);
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
      }
    },
    [gpsCoords, userProfile.liveLat, userProfile.liveLng]
  );

  const handleCancelBusinessNavigation = useCallback(() => {
    setActiveBusinessNav(null);
  }, []);

  const handleCompleteBusinessNavigation = useCallback(() => {
    setActiveBusinessNav(null);
    setFocusedBusinessPlace(null);
  }, []);

  const handleSendMarketRequest = useCallback(
    (item: MarketItem, decision: MarketDecisionType) => {
      const itemMeta = allMarketItems.find((m) => m.id === item.id) || item;
      const destLat = itemMeta.lat ?? gpsCoords?.lat ?? 43.6532;
      const destLng = itemMeta.lng ?? gpsCoords?.lng ?? -79.3832;

      const userLat = lastCoordsRef.current?.lat ?? userProfile.liveLat;
      const userLng = lastCoordsRef.current?.lng ?? userProfile.liveLng;
      const tooClose =
        typeof userLat === 'number' &&
        typeof userLng === 'number' &&
        Math.abs(userLat - destLat) < 0.0015 &&
        Math.abs(userLng - destLng) < 0.0015;

      const originLat =
        typeof userLat === 'number' && !tooClose ? userLat : destLat + 0.0075;
      const originLng =
        typeof userLng === 'number' && !tooClose ? userLng : destLng - 0.0082;

      setPendingMarketRequest({
        id: `mkt-req-${Date.now()}`,
        itemId: item.id,
        itemTitle: item.title,
        itemCategory: item.category,
        itemPrice: item.price,
        itemImageUrl: item.imageUrl,
        itemArea: item.area,
        sellerName: item.sellerName,
        buyerName: userProfile.fullName.trim() || 'Local Buyer',
        buyerEmail: userProfile.email.trim() || DEFAULT_USER_EMAIL,
        buyerPhone: userProfile.phone.trim(),
        decision,
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng, label: item.area },
      });
      setMarketRequestPhase('sending');
    },
    [allMarketItems, gpsCoords, userProfile]
  );

  const handleAcceptMarketApplicant = () => {
    if (!pendingMarketRequest) return;

    const req = pendingMarketRequest;
    setActiveMarketNav({
      id: req.id,
      itemId: req.itemId,
      itemTitle: req.itemTitle,
      itemPrice: req.itemPrice,
      itemImageUrl: req.itemImageUrl,
      sellerName: req.sellerName,
      buyerName: req.buyerName,
      decision: req.decision,
      origin: req.origin,
      destination: req.destination,
      progress: 0,
      arrived: false,
    });
    setPendingMarketRequest(null);
    setMarketRequestPhase('idle');
    setFocusedMarketItemId(null);
    setSelectedSeekerId(null);
    setActiveTab('map');
    followUserRef.current = false;
    setFollowUser(false);

    const map = mapRef.current;
    if (map) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.fitBounds(
        [
          [req.origin.lat, req.origin.lng],
          [req.destination.lat, req.destination.lng],
        ],
        {
          padding: [64, 64],
          maxZoom: 16,
          animate: !reducedMotion,
        }
      );
    }
  };

  const handleRejectMarketApplicant = () => {
    if (!pendingMarketRequest) return;
    const req = pendingMarketRequest;
    setPendingMarketRequest(null);
    setMarketRequestPhase('idle');
    setMarketOutcome({
      variant: 'rejected',
      itemTitle: req.itemTitle,
      sellerName: req.sellerName,
    });
  };

  const handleCompleteMarketNavigation = () => {
    if (!activeMarketNav) return;
    const nav = activeMarketNav;
    if (nav.decision === 'buy') {
      setPurchasedMarketIds((prev) =>
        prev.includes(nav.itemId) ? prev : [...prev, nav.itemId]
      );
    }
    setActiveMarketNav(null);
    setMarketPendingRating({
      itemId: nav.itemId,
      itemTitle: nav.itemTitle,
      sellerName: nav.sellerName,
      decision: nav.decision,
      price: nav.itemPrice,
    });
  };

  const handleConfirmCancelMarketNavigation = (
    cancelledBy: 'User' | 'Item Owner',
    reason: string
  ) => {
    if (!activeMarketNav) return;
    const recipientLabel =
      cancelledBy === 'User' ? activeMarketNav.sellerName : activeMarketNav.buyerName;

    setMarketCancellationNotice({
      cancelledBy,
      recipientLabel,
      reason,
      itemTitle: activeMarketNav.itemTitle,
      sellerName: activeMarketNav.sellerName,
      buyerName: activeMarketNav.buyerName,
      decision: activeMarketNav.decision,
    });
    setMarketCancelModalOpen(false);
    setActiveMarketNav(null);
  };

  const handleSubmitMarketSellerRating = (rating: number, comment: string) => {
    if (!marketPendingRating) return;

    const sellerKey = marketPendingRating.sellerName.trim().toLowerCase();
    const newReview: MarketSellerReview = {
      id: `mkt-rev-${Date.now()}`,
      itemId: marketPendingRating.itemId,
      itemTitle: marketPendingRating.itemTitle,
      decision: marketPendingRating.decision,
      rating,
      comment,
      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    };

    setMarketSellerReviews((prev) => ({
      ...prev,
      [sellerKey]: [newReview, ...(prev[sellerKey] || [])],
    }));

    const info = {
      sellerName: marketPendingRating.sellerName,
      itemTitle: marketPendingRating.itemTitle,
      decision: marketPendingRating.decision,
      rating,
    };

    setMarketPendingRating(null);
    setMarketThankYouData(info);
  };

  const handleTabSelect = (tab: Exclude<BottomTab, 'map'>) => {
    setSelectedSeekerId(null);
    setActiveTab((prev) => (prev === tab ? 'map' : tab));
  };

  const currentUserEmail = (userProfile.email.trim() || DEFAULT_USER_EMAIL).toLowerCase();
  const isCurrentUserGigOwner =
    Boolean(activeGig) && activeGig?.ownerEmail.toLowerCase() === currentUserEmail;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-100">
      <main className="relative flex-1 overflow-hidden">
        {/* Live Satellite / OpenStreetMap Canvas */}
        <div
          ref={containerRef}
          className="h-full w-full"
          aria-label="Map showing your current location"
        />

        {/* Map View: Top Location Search Bar + Bubbles + Active Navigation Card */}
        {activeTab === 'map' && !selectedSeeker && (
          <>
            <div
              ref={searchBoxRef}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-[450] w-[min(92vw,440px)]"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex items-center rounded-full border border-slate-200 bg-white/95 shadow-md backdrop-blur-sm focus-within:border-black focus-within:ring-2 focus-within:ring-black/15"
              >
                <Search className="pointer-events-none ml-4 h-4 w-4 shrink-0 text-black" />
                <label htmlFor="map-location-search" className="sr-only">
                  Search any area, street address, location, or province
                </label>
                <input
                  id="map-location-search"
                  type="text"
                  value={query}
                  onFocus={() => {
                    if (results.length > 0 || searchError) setDropdownOpen(true);
                  }}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (!dropdownOpen || results.length === 0) return;
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setHighlightedIndex((i) => (i + 1) % results.length);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setHighlightedIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
                    } else if (e.key === 'Escape') {
                      setDropdownOpen(false);
                    }
                  }}
                  placeholder="Search area, street address, location, or province..."
                  autoComplete="off"
                  className="w-full bg-transparent py-2.5 pl-2.5 pr-20 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Clear search"
                    className="mr-1 rounded-full p-1.5 text-black hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5 text-black" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSearching || !query.trim()}
                  className="mr-1.5 shrink-0 rounded-full bg-black px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {isSearching ? '...' : 'Go'}
                </button>
              </form>

              {dropdownOpen && (isSearching || results.length > 0 || searchError) && (
                <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-lg backdrop-blur-sm">
                  {isSearching && results.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-500">Searching locations...</div>
                  ) : searchError && results.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-600">{searchError}</div>
                  ) : (
                    <ul role="listbox" className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {results.map((item, idx) => (
                        <li key={item.placeId}>
                          <button
                            type="button"
                            onClick={() => navigateToResult(item)}
                            className={`flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                              idx === highlightedIndex ? 'bg-slate-100' : 'hover:bg-slate-50'
                            }`}
                          >
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-black" />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-medium text-slate-900">
                                {item.primaryText}
                              </div>
                              {item.secondaryText && (
                                <div className="truncate text-xs text-slate-500">
                                  {item.secondaryText}
                                </div>
                              )}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {locationError && !hasLocation && !userProfile.isLiveForHire && !activeGig && (
              <div className="absolute top-18 left-1/2 -translate-x-1/2 z-[400] flex items-center gap-3 rounded-full border border-slate-200 bg-white/95 px-4 py-2 text-xs font-medium text-slate-800 shadow-md backdrop-blur-sm">
                <span>{locationError}</span>
                <button
                  type="button"
                  onClick={startWatchingLocation}
                  className="text-black font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Active Navigations Wrapper (Gig + Market Viewing/Buy + Business Services) */}
            {((activeGig && activeGig.status === 'en_route') ||
              activeMarketNav ||
              activeBusinessNav ||
              (focusedBusinessPlace && !activeBusinessNav)) && (
              <div className="pointer-events-none absolute bottom-5 left-4 right-20 z-[410] flex max-w-md flex-col gap-2.5">
                {/* Focused Business Service on Map (Directs to Location, Decide to Navigate) */}
                {focusedBusinessPlace && !activeBusinessNav && (
                  <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-sm space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {focusedBusinessPlace.category}
                        </span>
                        <h3 className="mt-1 text-base font-bold text-slate-900 leading-snug truncate">
                          {focusedBusinessPlace.name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">
                          {focusedBusinessPlace.address}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFocusedBusinessPlace(null)}
                        aria-label="Close location card"
                        className="rounded-full p-1 hover:bg-slate-100 cursor-pointer text-black shrink-0"
                      >
                        <X className="h-4 w-4 text-black" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                      <div className="flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-black text-black" />
                        <span>{focusedBusinessPlace.rating.toFixed(1)}</span>
                        <span className="font-normal text-slate-500">
                          ({focusedBusinessPlace.reviewsCount})
                        </span>
                      </div>
                      <span>{focusedBusinessPlace.hours}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStartBusinessNavigation(focusedBusinessPlace)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <Navigation className="h-4 w-4 text-white" />
                      Navigate to Location
                    </button>
                  </div>
                )}

                {/* Active Business Service Navigation Card */}
                {activeBusinessNav && (
                  <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-black bg-slate-100">
                        <MapPin className="h-5 w-5 text-black" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 truncate">
                          <span className="truncate">{activeBusinessNav.name}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                          <Navigation className="h-3.5 w-3.5 shrink-0 text-black" />
                          <span className="truncate">
                            {activeBusinessNav.arrived
                              ? `Arrived at ${activeBusinessNav.name}`
                              : `Navigating to ${activeBusinessNav.destination.label}...`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-black transition-all duration-100"
                        style={{ width: `${Math.round(activeBusinessNav.progress * 100)}%` }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-600 truncate max-w-[180px]">
                        {activeBusinessNav.address}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCancelBusinessNavigation}
                          className="rounded-xl border border-black bg-white px-3 py-2 text-xs font-semibold text-black hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={!activeBusinessNav.arrived}
                          onClick={handleCompleteBusinessNavigation}
                          className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {activeBusinessNav.arrived ? 'Arrived / Done' : 'En route...'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {/* Active Gig Navigation & Owner Completion Card */}
                {activeGig && activeGig.status === 'en_route' && (
                  <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-600 bg-slate-100">
                        {activeGig.seekerAvatarUrl ? (
                          <img
                            src={activeGig.seekerAvatarUrl}
                            alt={activeGig.seekerName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <User className="h-5 w-5 text-black" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 truncate">
                          <span>{activeGig.seekerName}</span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-700 font-medium truncate">
                            {activeGig.seekerService}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                          <Navigation className="h-3.5 w-3.5 shrink-0 text-black" />
                          <span>
                            {activeGig.arrived
                              ? `Arrived at ${activeGig.destination.label}`
                              : `Navigating to ${activeGig.destination.label}...`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Route Progress Bar */}
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-100"
                        style={{ width: `${Math.round(activeGig.progress * 100)}%` }}
                      />
                    </div>

                    {/* Owner-Only Gig Completed Action + Mutual Cancel Navigation */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-600 tabular-nums">
                        {userProfile.currencySymbol || '$'}{activeGig.ratePerHour}/hr
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCancelModalOpen(true)}
                          className="inline-flex items-center gap-1 rounded-xl border border-black bg-white px-3 py-2 text-xs font-semibold text-black hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Cancel
                        </button>

                        {isCurrentUserGigOwner ? (
                          <button
                            type="button"
                            disabled={!activeGig.arrived}
                            onClick={() => setRateModalOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {activeGig.arrived ? 'Gig Completed' : 'En route...'}
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                            <Lock className="h-3.5 w-3.5 text-black shrink-0" />
                            <span>Only gig owner ({activeGig.ownerEmail}) can complete</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Active Market Viewing / Buy Navigation Card */}
                {activeMarketNav && (
                  <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-black bg-slate-100">
                        {activeMarketNav.itemImageUrl ? (
                          <img
                            src={activeMarketNav.itemImageUrl}
                            alt={activeMarketNav.itemTitle}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Store className="h-5 w-5 text-black" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 truncate">
                          <span className="truncate">{activeMarketNav.itemTitle}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                          <Navigation className="h-3.5 w-3.5 shrink-0 text-black" />
                          <span className="truncate">
                            {activeMarketNav.arrived
                              ? `Arrived at ${activeMarketNav.sellerName} (${activeMarketNav.destination.label})`
                              : activeMarketNav.decision === 'viewing'
                                ? `Navigating to view item at ${activeMarketNav.destination.label}...`
                                : `Navigating to buy item at ${activeMarketNav.destination.label}...`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-black transition-all duration-100"
                        style={{ width: `${Math.round(activeMarketNav.progress * 100)}%` }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 tabular-nums">
                        ${activeMarketNav.itemPrice} ·{' '}
                        <span className="font-normal text-slate-600">
                          {activeMarketNav.decision === 'viewing' ? 'Viewing' : 'Buying'}
                        </span>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMarketCancelModalOpen(true)}
                          className="rounded-xl border border-black bg-white px-3 py-2 text-xs font-semibold text-black hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={!activeMarketNav.arrived}
                          onClick={handleCompleteMarketNavigation}
                          className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {activeMarketNav.arrived
                            ? activeMarketNav.decision === 'viewing'
                              ? 'Viewing Completed'
                              : 'Complete Purchase'
                            : 'En route...'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Attached Bubble Controls with Black Icons */}
            <div
              className="absolute bottom-5 right-4 z-[400] flex flex-col items-center gap-2"
              role="group"
              aria-label="Map controls"
            >
              <button
                type="button"
                onClick={handleRecenter}
                aria-label="Center map on my location"
                title="My location"
                className={`flex h-11 w-11 items-center justify-center rounded-full border shadow-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black cursor-pointer ${
                  hasLocation && followUser
                    ? 'border-black bg-white ring-2 ring-black/25 hover:bg-slate-50'
                    : 'border-slate-200 bg-white/95 hover:bg-slate-50'
                }`}
              >
                <LocateFixed className="h-5 w-5 text-black" />
              </button>

              <button
                type="button"
                onClick={toggleSatellite}
                aria-label={
                  mapMode === 'satellite' ? 'Switch to street map' : 'Switch to satellite view'
                }
                aria-pressed={mapMode === 'satellite'}
                title={mapMode === 'satellite' ? 'Street map' : 'Satellite view'}
                className={`flex h-11 w-11 items-center justify-center rounded-full border shadow-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black cursor-pointer ${
                  mapMode === 'satellite'
                    ? 'border-black bg-white ring-2 ring-black/25 hover:bg-slate-50'
                    : 'border-slate-200 bg-white/95 hover:bg-slate-50'
                }`}
              >
                <Satellite className="h-5 w-5 text-black" />
              </button>

              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom in"
                title="Zoom in"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 shadow-md hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black transition-colors cursor-pointer"
              >
                <Plus className="h-5 w-5 text-black" />
              </button>

              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Zoom out"
                title="Zoom out"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 shadow-md hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black transition-colors cursor-pointer"
              >
                <Minus className="h-5 w-5 text-black" />
              </button>
            </div>
          </>
        )}

        {/* Seekers Feature: Top search bar + Go Live icon button + Seekers list */}
        {activeTab === 'seekers' && !selectedSeeker && (
          <SeekersView
            seekers={filteredSeekers}
            searchQuery={seekerSearch}
            onSearchChange={setSeekerSearch}
            hiredSeekerIds={
              activeGig && activeGig.status !== 'completed' ? [activeGig.seekerId] : []
            }
            onSelectSeeker={(seeker) => setSelectedSeekerId(seeker.id)}
            userProfile={userProfile}
            onGoLiveWithRate={handleGoLiveWithRate}
            onGoOffline={handleGoOffline}
            onViewOnMap={handleViewLiveOnMap}
            onOpenProfile={() => handleTabSelect('profile')}
          />
        )}

        {/* Market Feature: Facebook Marketplace layout, shows only items for sale */}
        {activeTab === 'market' && !selectedSeeker && (
          <MarketView
            items={filteredMarketItems}
            allItems={allMarketItems}
            seekers={allSeekers}
            searchQuery={marketSearch}
            onSearchChange={setMarketSearch}
            purchasedItemIds={purchasedMarketIds}
            onSendMarketRequest={handleSendMarketRequest}
            onAddMarketItem={handleAddMarketItem}
            onViewItemOnMap={handleViewItemOnMap}
            focusedItemId={focusedMarketItemId}
            onClearFocusedItem={() => setFocusedMarketItemId(null)}
            userProfile={userProfile}
          />
        )}

        {/* Profile Feature */}
        {activeTab === 'profile' && !selectedSeeker && (
          <ProfileView
            profile={userProfile}
            seekerHistory={userSeekerHistory}
            userMarketItems={userMarketItems}
            userSellerReviews={userSellerReviews}
            onSaveProfile={handleSaveProfile}
            onUnlockProfile={handleUnlockProfile}
          />
        )}

        {/* Places Feature */}
        {activeTab === 'places' && !selectedSeeker && (
          <PlacesView
            places={places}
            userCoords={
              gpsCoords ??
              (lastCoordsRef.current
                ? { lat: lastCoordsRef.current.lat, lng: lastCoordsRef.current.lng }
                : null)
            }
            onSelectPlaceOnMap={handleSelectPlaceOnMap}
            onNavigateToPlace={handleStartBusinessNavigation}
          />
        )}

        {/* Referrals Feature */}
        {activeTab === 'referrals' && !selectedSeeker && (
          <ReferralsView
            referrals={referrals}
            onAddReferral={(record) => setReferrals((prev) => [record, ...prev])}
            userProfile={userProfile}
          />
        )}

        {/* View-Only Seeker Profile before Hiring */}
        {selectedSeeker && (
          <SeekerProfileView
            seeker={selectedSeeker}
            sellerMarketItems={selectedSeekerMarketItems}
            activeGig={activeGig}
            onHireSeeker={handleHireSeeker}
            onCancelWaiting={handleCancelWaiting}
            onCancelNavigation={() => setCancelModalOpen(true)}
            onViewActiveMap={() => {
              setSelectedSeekerId(null);
              setActiveTab('map');
            }}
            onBack={() => setSelectedSeekerId(null)}
          />
        )}
      </main>

      {/* Bottom Menu Bar: Seekers, Market, Referrals, Places, Profile with Black Icons */}
      <nav
        aria-label="Primary navigation"
        className="z-[500] flex h-16 shrink-0 items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur-sm px-1.5"
      >
        <button
          type="button"
          onClick={() => handleTabSelect('seekers')}
          aria-current={activeTab === 'seekers' ? 'page' : undefined}
          className={`flex min-w-[56px] sm:min-w-[68px] flex-col items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'seekers'
              ? 'bg-slate-100 text-black'
              : 'text-slate-600 hover:text-black'
          }`}
        >
          <Users className="h-5 w-5 text-black" />
          <span className="text-[11px] font-semibold">Seekers</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSelect('market')}
          aria-current={activeTab === 'market' ? 'page' : undefined}
          className={`flex min-w-[56px] sm:min-w-[68px] flex-col items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'market'
              ? 'bg-slate-100 text-black'
              : 'text-slate-600 hover:text-black'
          }`}
        >
          <Store className="h-5 w-5 text-black" />
          <span className="text-[11px] font-semibold">Market</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSelect('referrals')}
          aria-current={activeTab === 'referrals' ? 'page' : undefined}
          className={`flex min-w-[56px] sm:min-w-[68px] flex-col items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'referrals'
              ? 'bg-slate-100 text-black'
              : 'text-slate-600 hover:text-black'
          }`}
        >
          <Gift className="h-5 w-5 text-black" />
          <span className="text-[11px] font-semibold">Referrals</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSelect('places')}
          aria-current={activeTab === 'places' ? 'page' : undefined}
          className={`flex min-w-[56px] sm:min-w-[68px] flex-col items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'places'
              ? 'bg-slate-100 text-black'
              : 'text-slate-600 hover:text-black'
          }`}
        >
          <MapPin className="h-5 w-5 text-black" />
          <span className="text-[11px] font-semibold">Places</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSelect('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={`flex min-w-[56px] sm:min-w-[68px] flex-col items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-slate-100 text-black'
              : 'text-slate-600 hover:text-black'
          }`}
        >
          <User className="h-5 w-5 text-black" />
          <span className="text-[11px] font-semibold">Profile</span>
        </button>
      </nav>

      {/* Cancel Navigation Modal (Requires Reason for User or Seeker) */}
      {cancelModalOpen && activeGig && (
        <CancelNavigationModal
          seekerName={activeGig.seekerName}
          service={activeGig.seekerService}
          defaultRole={isCurrentUserGigOwner ? 'User' : 'Seeker'}
          onConfirmCancel={handleConfirmCancelNavigation}
          onClose={() => setCancelModalOpen(false)}
        />
      )}

      {/* Cancellation Reason Notice Modal */}
      {cancellationNotice && (
        <CancellationNoticeModal
          notice={cancellationNotice}
          onClose={() => setCancellationNotice(null)}
        />
      )}

      {/* Gig Owner Rating Modal */}
      {rateModalOpen && activeGig && isCurrentUserGigOwner && (
        <RateSeekerModal
          seekerName={activeGig.seekerName}
          service={activeGig.seekerService}
          onSubmit={handleSubmitGigRating}
          onClose={() => setRateModalOpen(false)}
        />
      )}

      {/* Thank You Pop-up for Gig Owner */}
      {thankYouData && (
        <ThankYouRatingModal
          seekerName={thankYouData.seekerName}
          rating={thankYouData.rating}
          onContinue={() => {
            const info = thankYouData;
            setThankYouData(null);
            setCongratsData(info);
          }}
        />
      )}

      {/* Congratulations Pop-up for Seeker */}
      {congratsData && (
        <SeekerCongratsModal
          seekerName={congratsData.seekerName}
          service={congratsData.service}
          rating={congratsData.rating}
          onClose={() => setCongratsData(null)}
        />
      )}

      {/* Market Circle Loading -> Successfully Sent Pop-up */}
      {(marketRequestPhase === 'sending' || marketRequestPhase === 'sent') &&
        pendingMarketRequest && (
          <MarketRequestSentModal
            phase={marketRequestPhase}
            itemTitle={pendingMarketRequest.itemTitle}
            sellerName={pendingMarketRequest.sellerName}
            decision={pendingMarketRequest.decision}
            onContinue={() => setMarketRequestPhase('owner_review')}
          />
        )}

      {/* Item Owner Pop-up of Applicant (Accept or Reject) */}
      {marketRequestPhase === 'owner_review' && pendingMarketRequest && (
        <MarketApplicantModal
          request={pendingMarketRequest}
          onAccept={handleAcceptMarketApplicant}
          onReject={handleRejectMarketApplicant}
        />
      )}

      {/* Market Decision Rejected Pop-up */}
      {marketOutcome && (
        <MarketOutcomeModal
          variant={marketOutcome.variant}
          itemTitle={marketOutcome.itemTitle}
          sellerName={marketOutcome.sellerName}
          onClose={() => setMarketOutcome(null)}
        />
      )}

      {/* User Rates Item Owner after Viewing or Buying */}
      {marketPendingRating && (
        <RateSellerModal
          sellerName={marketPendingRating.sellerName}
          itemTitle={marketPendingRating.itemTitle}
          decision={marketPendingRating.decision}
          price={marketPendingRating.price}
          onSubmit={handleSubmitMarketSellerRating}
          onClose={() => setMarketPendingRating(null)}
        />
      )}

      {/* Thank You Pop-up for User Rating the Item Owner */}
      {marketThankYouData && (
        <ThankYouSellerRatingModal
          sellerName={marketThankYouData.sellerName}
          itemTitle={marketThankYouData.itemTitle}
          decision={marketThankYouData.decision}
          rating={marketThankYouData.rating}
          onContinue={() => {
            const info = marketThankYouData;
            setMarketThankYouData(null);
            setMarketOwnerCongratsData(info);
          }}
        />
      )}

      {/* Congratulations Pop-up for Item Owner with Star Rating */}
      {marketOwnerCongratsData && (
        <OwnerCongratsModal
          sellerName={marketOwnerCongratsData.sellerName}
          itemTitle={marketOwnerCongratsData.itemTitle}
          decision={marketOwnerCongratsData.decision}
          rating={marketOwnerCongratsData.rating}
          onClose={() => setMarketOwnerCongratsData(null)}
        />
      )}

      {/* Cancel Market Navigation Modal (Requires Reason for User or Item Owner) */}
      {marketCancelModalOpen && activeMarketNav && (
        <CancelMarketNavigationModal
          itemTitle={activeMarketNav.itemTitle}
          sellerName={activeMarketNav.sellerName}
          buyerName={activeMarketNav.buyerName}
          decision={activeMarketNav.decision}
          onConfirmCancel={handleConfirmCancelMarketNavigation}
          onClose={() => setMarketCancelModalOpen(false)}
        />
      )}

      {/* Market Cancellation Reason Notice Modal */}
      {marketCancellationNotice && (
        <MarketCancellationNoticeModal
          notice={marketCancellationNotice}
          onClose={() => setMarketCancellationNotice(null)}
        />
      )}
    </div>
  );
}
