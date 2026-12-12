import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Camera,
  DollarSign,
  Eye,
  History,
  MapPin,
  Package,
  Plus,
  Search,
  Star,
  Store,
  User,
  X,
} from 'lucide-react';
import { MARKET_CATEGORIES } from '../data/market';
import type {
  MarketDecisionType,
  MarketItem,
  SearchResult,
  SeekerListing,
  UserProfile,
} from '../types/app';
import { fetchNominatimPlaces } from '../utils/nominatim';
import { FloatingToolsWallpaper } from './FloatingToolsWallpaper';

interface MarketViewProps {
  items: MarketItem[];
  allItems?: MarketItem[];
  seekers?: SeekerListing[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  purchasedItemIds: string[];
  onSendMarketRequest: (item: MarketItem, decision: MarketDecisionType) => void;
  onAddMarketItem: (item: MarketItem) => void;
  onViewItemOnMap: (item: MarketItem) => void;
  focusedItemId?: string | null;
  onClearFocusedItem?: () => void;
  userProfile: UserProfile;
}

export function MarketView({
  items,
  allItems,
  seekers = [],
  searchQuery,
  onSearchChange,
  purchasedItemIds,
  onSendMarketRequest,
  onAddMarketItem,
  onViewItemOnMap,
  focusedItemId,
  onClearFocusedItem,
  userProfile,
}: MarketViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const areaBoxRef = useRef<HTMLDivElement | null>(null);
  const areaAbortRef = useRef<AbortController | null>(null);
  const skipNextAreaFetchRef = useRef(false);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedItem, setSelectedItem] = useState<MarketItem | null>(null);
  const [sellerProfileOpen, setSellerProfileOpen] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(MARKET_CATEGORIES[0]);
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState('Like New');
  const [area, setArea] = useState(
    userProfile.location ? userProfile.location.split(',').slice(0, 2).join(', ') : ''
  );
  const [selectedAreaCoords, setSelectedAreaCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [areaSuggestions, setAreaSuggestions] = useState<SearchResult[]>([]);
  const [loadingAreaSuggestions, setLoadingAreaSuggestions] = useState(false);
  const [showAreaDropdown, setShowAreaDropdown] = useState(false);
  const [isSubmittingItem, setIsSubmittingItem] = useState(false);
  const [description, setDescription] = useState('');
  const [itemPhotoUrl, setItemPhotoUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Sync externally focused item (e.g., when clicking "View Listing" on a map pin)
  useEffect(() => {
    if (!focusedItemId) return;
    const match = items.find(
      (it) =>
        it.id === focusedItemId &&
        it.forSale !== false &&
        !purchasedItemIds.includes(it.id)
    );
    if (match) {
      setSelectedItem(match);
    }
    onClearFocusedItem?.();
  }, [focusedItemId, items, purchasedItemIds, onClearFocusedItem]);

  // Close Pickup Area suggestion dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (areaBoxRef.current && !areaBoxRef.current.contains(e.target as Node)) {
        setShowAreaDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Live Pickup Area autocomplete suggestions when typing
  useEffect(() => {
    if (!postModalOpen) {
      setShowAreaDropdown(false);
      return;
    }

    if (skipNextAreaFetchRef.current) {
      skipNextAreaFetchRef.current = false;
      return;
    }

    const trimmed = area.trim();
    if (trimmed.length < 2) {
      areaAbortRef.current?.abort();
      setAreaSuggestions([]);
      setLoadingAreaSuggestions(false);
      setShowAreaDropdown(false);
      return;
    }

    setShowAreaDropdown(true);
    setLoadingAreaSuggestions(true);

    const timer = window.setTimeout(async () => {
      areaAbortRef.current?.abort();
      const controller = new AbortController();
      areaAbortRef.current = controller;

      try {
        const results = await fetchNominatimPlaces(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setAreaSuggestions(results);
          setShowAreaDropdown(true);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setAreaSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingAreaSuggestions(false);
        }
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [area, postModalOpen]);

  useEffect(() => {
    return () => {
      areaAbortRef.current?.abort();
    };
  }, []);

  const itemsForSale = items.filter((item) => {
    if (item.forSale === false || purchasedItemIds.includes(item.id)) {
      return false;
    }
    if (selectedCategory !== 'All' && item.category !== selectedCategory) {
      return false;
    }
    return true;
  });

  const handleOpenPostModal = () => {
    const defaultArea = userProfile.location
      ? userProfile.location.split(',').slice(0, 2).join(', ')
      : '';
    skipNextAreaFetchRef.current = true;
    setArea(defaultArea);
    setSelectedAreaCoords(
      typeof userProfile.liveLat === 'number' && typeof userProfile.liveLng === 'number'
        ? { lat: userProfile.liveLat, lng: userProfile.liveLng }
        : null
    );
    setAreaSuggestions([]);
    setShowAreaDropdown(false);
    setItemPhotoUrl('');
    setFormError(null);
    setPostModalOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setItemPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number.parseFloat(price);
    const currSymbol = userProfile.currencySymbol || '$';
    if (!title.trim()) {
      setFormError('Please enter the item name.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setFormError(`Please enter a valid sale price greater than ${currSymbol}0.`);
      return;
    }
    if (!area.trim()) {
      setFormError('Please enter a pickup area.');
      return;
    }
    if (!description.trim()) {
      setFormError('Please add a short item description.');
      return;
    }

    let finalLat = selectedAreaCoords?.lat;
    let finalLng = selectedAreaCoords?.lng;

    if (typeof finalLat !== 'number' || typeof finalLng !== 'number') {
      setIsSubmittingItem(true);
      try {
        const matches = await fetchNominatimPlaces(area.trim());
        if (matches[0]) {
          finalLat = matches[0].lat;
          finalLng = matches[0].lng;
        }
      } catch {
        // Fallback to default map coordinates if lookup fails
      } finally {
        setIsSubmittingItem(false);
      }
    }

    const newItem: MarketItem = {
      id: `mkt-${Date.now()}`,
      title: title.trim(),
      category,
      price: Math.round(parsedPrice),
      condition,
      area: area.trim(),
      sellerName: userProfile.fullName.trim() || 'Local Seller',
      sellerContact: userProfile.email.trim() || 'timegig2026@gmail.com',
      sellerRating: 0,
      sellerReviews: 0,
      description: description.trim(),
      imageUrl: itemPhotoUrl || undefined,
      forSale: true,
      lat: finalLat,
      lng: finalLng,
    };

    onAddMarketItem(newItem);
    setTitle('');
    setPrice('');
    setDescription('');
    setItemPhotoUrl('');
    setSelectedAreaCoords(null);
    setAreaSuggestions([]);
    setShowAreaDropdown(false);
    setFormError(null);
    setPostModalOpen(false);
  };

  const activeSelectedItem = selectedItem
    ? (allItems || items).find((it) => it.id === selectedItem.id) || selectedItem
    : null;

  // Facebook Marketplace Style Listing Detail Page
  if (activeSelectedItem) {
    const sellerKey = activeSelectedItem.sellerName.trim().toLowerCase();
    const matchingSeeker = seekers.find(
      (s) => s.name.trim().toLowerCase() === sellerKey
    );
    const sellerItems = (allItems || items).filter(
      (it) => it.sellerName.trim().toLowerCase() === sellerKey
    );
    const itemReviews = activeSelectedItem.sellerReviewHistory || [];

    return (
      <section
        aria-label={`${activeSelectedItem.title} For Sale`}
        className="absolute inset-0 z-[480] flex flex-col bg-slate-50"
      >
        <FloatingToolsWallpaper />

        <div className="relative z-10 shrink-0 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xs">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSellerProfileOpen(false);
                setSelectedItem(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-black hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4 text-black" />
              Back to Market
            </button>
            <span className="text-xs font-medium text-slate-500">Item For Sale</span>
          </div>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-[1.25fr_1fr] items-start">
            {/* Left: Large Item Photo */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-[4/3]">
              {activeSelectedItem.imageUrl ? (
                <img
                  src={activeSelectedItem.imageUrl}
                  alt={activeSelectedItem.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500">
                  <Package className="h-12 w-12 text-black" />
                  <span className="text-xs font-medium">{activeSelectedItem.title}</span>
                </div>
              )}
            </div>

            {/* Right: Contiguous Purchase & Details Module */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {userProfile.currencySymbol || '$'}{activeSelectedItem.price}
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 tabular-nums">
                    {activeSelectedItem.sellerReviews > 0 ? (
                      <>
                        <Star className="h-4 w-4 fill-black text-black" />
                        <span>{activeSelectedItem.sellerRating.toFixed(1)}</span>
                        <span className="font-normal text-slate-500">
                          ({activeSelectedItem.sellerReviews}{' '}
                          {activeSelectedItem.sellerReviews === 1 ? 'rating' : 'ratings'})
                        </span>
                      </>
                    ) : (
                      <span className="font-normal text-slate-500">No ratings yet</span>
                    )}
                  </div>
                </div>
                <h1 className="mt-1 text-lg font-bold text-slate-900 leading-snug">
                  {activeSelectedItem.title}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span>{activeSelectedItem.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSelectedItem.condition}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-900">For Sale</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-black shrink-0" />
                    <span>Pickup in {activeSelectedItem.area}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewItemOnMap(activeSelectedItem)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-black underline underline-offset-2 hover:text-neutral-700 cursor-pointer whitespace-nowrap"
                  >
                    <MapPin className="h-3.5 w-3.5 text-black" />
                    Show on map
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h2 className="text-xs font-semibold text-slate-900">Description</h2>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {activeSelectedItem.description}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-slate-900">Seller Profile &amp; Ratings</h2>
                  <button
                    type="button"
                    onClick={() => setSellerProfileOpen(true)}
                    className="text-xs font-semibold text-black underline underline-offset-2 hover:text-neutral-700 cursor-pointer"
                  >
                    View User Profile
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSellerProfileOpen(true)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-white">
                      {matchingSeeker?.avatarUrl ? (
                        <img
                          src={matchingSeeker.avatarUrl}
                          alt={activeSelectedItem.sellerName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-5 w-5 text-black" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {activeSelectedItem.sellerName}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                          <Store className="h-3 w-3 text-black" />
                          {activeSelectedItem.sellerReviews > 0 ? (
                            <>
                              <Star className="h-3 w-3 fill-black text-black" />
                              {activeSelectedItem.sellerRating.toFixed(1)} (
                              {activeSelectedItem.sellerReviews})
                            </>
                          ) : (
                            <span className="font-normal text-slate-500">New seller</span>
                          )}
                        </span>
                        {matchingSeeker && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                              <Briefcase className="h-3 w-3 text-black" />
                              {typeof matchingSeeker.rating === 'number' ? (
                                <>
                                  <Star className="h-3 w-3 fill-black text-black" />
                                  {matchingSeeker.rating.toFixed(1)} (
                                  {matchingSeeker.reviewCount ?? 0})
                                </>
                              ) : (
                                <span className="font-normal text-slate-500">Seeker</span>
                              )}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-black">Profile</span>
                </button>

                {itemReviews.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-700">
                      Recent Buyer &amp; Viewer Ratings
                    </div>
                    <ul className="space-y-1.5">
                      {itemReviews.slice(0, 2).map((rev) => (
                        <li
                          key={rev.id}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-medium text-slate-900">
                              {rev.decision === 'viewing' ? 'Viewing' : 'Purchase'} · {rev.date}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-bold text-slate-900 tabular-nums">
                              <Star className="h-3 w-3 fill-black text-black" />
                              {rev.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                            &ldquo;{rev.comment}&rdquo;
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4 flex flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSendMarketRequest(activeSelectedItem, 'viewing')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black bg-white py-3 px-3 text-xs sm:text-sm font-semibold text-black hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="h-4 w-4 text-black shrink-0" />
                    Arrange Viewing
                  </button>

                  <button
                    type="button"
                    onClick={() => onSendMarketRequest(activeSelectedItem, 'buy')}
                    className="inline-flex items-center justify-center rounded-xl bg-black py-3 px-3 text-xs sm:text-sm font-semibold text-white hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Buy Item · {userProfile.currencySymbol || '$'}{activeSelectedItem.price}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onViewItemOnMap(activeSelectedItem)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-semibold text-black hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <MapPin className="h-4 w-4 text-black" />
                  View Item Location on Map
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Seller User Profile Modal showing both Seeker & Item Star Ratings */}
        {sellerProfileOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="seller-user-profile-title"
            className="fixed inset-0 z-[680] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          >
            <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <h2
                  id="seller-user-profile-title"
                  className="text-base font-bold text-slate-900"
                >
                  User Profile · {activeSelectedItem.sellerName}
                </h2>
                <button
                  type="button"
                  onClick={() => setSellerProfileOpen(false)}
                  aria-label="Close user profile"
                  className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4 text-black" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-black bg-slate-100">
                  {matchingSeeker?.avatarUrl ? (
                    <img
                      src={matchingSeeker.avatarUrl}
                      alt={activeSelectedItem.sellerName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-7 w-7 text-black" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-base font-bold text-slate-900 truncate">
                    {activeSelectedItem.sellerName}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {activeSelectedItem.sellerContact}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {matchingSeeker?.area || activeSelectedItem.area}
                  </div>
                </div>
              </div>

              {/* Seeker Star Rating Summary */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-black" />
                    <h3 className="text-xs font-bold text-slate-900">Seeker Star Rating</h3>
                  </div>
                  {matchingSeeker && typeof matchingSeeker.rating === 'number' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-black text-black" />
                      {matchingSeeker.rating.toFixed(1)} ({matchingSeeker.reviewCount ?? 0} reviews)
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">No seeker ratings yet</span>
                  )}
                </div>

                {matchingSeeker ? (
                  <>
                    <div className="text-xs text-slate-700">
                      {matchingSeeker.service}
                      {typeof matchingSeeker.ratePerHour === 'number' && (
                        <> · ${matchingSeeker.ratePerHour}/hr</>
                      )}
                      {typeof matchingSeeker.completedGigs === 'number' && (
                        <> · {matchingSeeker.completedGigs} completed gigs</>
                      )}
                    </div>
                    {matchingSeeker.history && matchingSeeker.history.length > 0 && (
                      <ul className="space-y-1.5 pt-1">
                        {matchingSeeker.history.slice(0, 2).map((h) => (
                          <li
                            key={h.id}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-900 truncate">
                                {h.gigTitle}
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-slate-900 tabular-nums">
                                <Star className="h-3 w-3 fill-black text-black" />
                                {h.clientRating.toFixed(1)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-600">
                              &ldquo;{h.clientComment}&rdquo;
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    This user has not listed a Seeker trade yet.
                  </p>
                )}
              </div>

              {/* Item Star Ratings Summary */}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-black" />
                    <h3 className="text-xs font-bold text-slate-900">Item Star Ratings</h3>
                  </div>
                  {activeSelectedItem.sellerReviews > 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-black text-black" />
                      {activeSelectedItem.sellerRating.toFixed(1)} (
                      {activeSelectedItem.sellerReviews} reviews)
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">No item ratings yet</span>
                  )}
                </div>

                <ul className="space-y-2">
                  {sellerItems.map((it) => (
                    <li
                      key={it.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {it.title}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          ${it.price} · {it.area}
                        </div>
                      </div>
                      <div className="shrink-0 text-right text-xs font-bold text-slate-900 tabular-nums">
                        {it.sellerReviews > 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3 w-3 fill-black text-black" />
                            {it.sellerRating.toFixed(1)}
                            <span className="font-normal text-slate-500">
                              ({it.sellerReviews})
                            </span>
                          </span>
                        ) : (
                          <span className="font-normal text-slate-500">New</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {itemReviews.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                      <History className="h-3.5 w-3.5 text-black" />
                      <span>Recent Item Reviews</span>
                    </div>
                    {itemReviews.slice(0, 3).map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-slate-900">
                            {rev.itemTitle} ({rev.decision === 'viewing' ? 'Viewing' : 'Buy'})
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-bold text-slate-900 tabular-nums">
                            <Star className="h-3 w-3 fill-black text-black" />
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSellerProfileOpen(false)}
                className="mt-5 w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Back to Item
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="Marketplace items for sale"
      className="absolute inset-0 z-[460] flex flex-col bg-slate-50"
    >
      <FloatingToolsWallpaper />

      {/* Top Bar: Search Marketplace + Sell (+) Button + Category Filter Tabs */}
      <div className="relative z-10 shrink-0 border-b border-slate-200 bg-white/90 px-4 pt-3 pb-2.5 backdrop-blur-xs">
        <div className="mx-auto w-full max-w-5xl space-y-2.5">
          <div className="flex items-center gap-2.5">
            <h1 className="hidden sm:block text-base font-bold text-slate-900 whitespace-nowrap shrink-0 mr-2">
              Marketplace
            </h1>

            <div className="flex flex-1 items-center rounded-full border border-slate-300 bg-slate-100 px-3.5 py-1 focus-within:border-black focus-within:bg-white transition-colors">
              <Search className="h-4 w-4 shrink-0 text-black" />
              <label htmlFor="market-search-input" className="sr-only">
                Search Marketplace items for sale
              </label>
              <input
                id="market-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search Marketplace..."
                className="min-w-0 flex-1 bg-transparent py-1.5 px-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear market search"
                  className="rounded-full p-1 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 text-black" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleOpenPostModal}
              title="Sell item in Market"
              aria-label="Sell item in Market"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 text-black" />
            </button>
          </div>

          {/* Horizontal Category Tabs (Interactive filter controls) */}
          <div
            role="tablist"
            aria-label="Filter items by category"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {['All', ...MARKET_CATEGORIES].map((cat) => {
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

      {/* Facebook Marketplace Style Photo Card Grid */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto w-full max-w-5xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              {selectedCategory === 'All' ? "Today's picks" : selectedCategory}
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {itemsForSale.length} {itemsForSale.length === 1 ? 'item' : 'items'} for sale
            </span>
          </div>

          {itemsForSale.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              {searchQuery.trim()
                ? `No items for sale match "${searchQuery}".`
                : 'No items for sale in this category yet. Tap + to list an item.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
              {itemsForSale.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="group flex flex-col text-left transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                >
                  {/* Item Photo */}
                  <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-[4/3]">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 px-3 text-center">
                        <Package className="h-7 w-7 text-black" />
                        <span className="text-[11px] font-medium text-slate-600 line-clamp-1">
                          {item.category}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Facebook Marketplace Card Copy: Price + Star Rating -> Title -> Area */}
                  <div className="mt-2 px-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-bold text-slate-900 tabular-nums">
                        {userProfile.currencySymbol || '$'}{item.price}
                      </div>
                      {item.sellerReviews > 0 && (
                        <div className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-900 tabular-nums">
                          <Star className="h-3 w-3 fill-black text-black" />
                          <span>{item.sellerRating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-slate-900 truncate">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                      {item.area}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sell Item Modal */}
      {postModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-market-title"
          className="fixed inset-0 z-[650] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-black" />
                <h2 id="post-market-title" className="text-base font-semibold text-slate-900">
                  Sell an Item in Market
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPostModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4 text-black" />
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="mt-4 space-y-3.5">
              {/* Optional Photo Upload */}
              <div>
                <div className="block text-xs font-medium text-slate-700 mb-1">
                  Item Photo (Optional)
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-slate-100">
                    {itemPhotoUrl ? (
                      <img
                        src={itemPhotoUrl}
                        alt="New item preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-6 w-6 text-black" />
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <Camera className="h-4 w-4 text-black" />
                    {itemPhotoUrl ? 'Change Photo' : 'Add Photo'}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="market-item-title"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Item Name
                </label>
                <input
                  id="market-item-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Electric Pressure Washer"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-black focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="market-item-category"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="market-item-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                  >
                    {MARKET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="market-item-condition"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Condition
                  </label>
                  <select
                    id="market-item-condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                  >
                    <option value="New">New</option>
                    <option value="Like New">Like New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="market-item-price"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Sale Price ($)
                </label>
                <div className="relative flex items-center">
                  <DollarSign className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-black" />
                  <input
                    id="market-item-price"
                    type="number"
                    min="1"
                    step="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="50"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-3 text-sm text-slate-900 tabular-nums focus:border-black focus:outline-none"
                  />
                </div>
              </div>

              {/* Pickup Area with Live Autocomplete Suggestions */}
              <div ref={areaBoxRef} className="relative">
                <label
                  htmlFor="market-item-area"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Pickup Area
                </label>
                <div className="relative flex items-center">
                  <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-black" />
                  <input
                    id="market-item-area"
                    type="text"
                    value={area}
                    autoComplete="off"
                    onFocus={() => {
                      if (areaSuggestions.length > 0) setShowAreaDropdown(true);
                    }}
                    onChange={(e) => {
                      setArea(e.target.value);
                      setSelectedAreaCoords(null);
                    }}
                    placeholder="Type neighborhood, street, or city..."
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-black focus:outline-none"
                  />
                </div>

                {showAreaDropdown && (loadingAreaSuggestions || areaSuggestions.length > 0) && (
                  <div className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                    {loadingAreaSuggestions && areaSuggestions.length === 0 ? (
                      <div className="px-3.5 py-2.5 text-xs text-slate-500">
                        Searching pickup locations...
                      </div>
                    ) : (
                      <ul className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                        {areaSuggestions.map((suggestion) => (
                          <li key={suggestion.placeId}>
                            <button
                              type="button"
                              onClick={() => {
                                skipNextAreaFetchRef.current = true;
                                const shortLabel = suggestion.secondaryText
                                  ? `${suggestion.primaryText}, ${suggestion.secondaryText
                                      .split(',')
                                      .slice(0, 1)
                                      .join('')
                                      .trim()}`
                                  : suggestion.primaryText;
                                setArea(shortLabel);
                                setSelectedAreaCoords({
                                  lat: suggestion.lat,
                                  lng: suggestion.lng,
                                });
                                setShowAreaDropdown(false);
                              }}
                              className="flex w-full items-start gap-2.5 px-3.5 py-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-black" />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-medium text-slate-900">
                                  {suggestion.primaryText}
                                </div>
                                {suggestion.secondaryText && (
                                  <div className="truncate text-[11px] text-slate-500">
                                    {suggestion.secondaryText}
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

              <div>
                <label
                  htmlFor="market-item-desc"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Description
                </label>
                <textarea
                  id="market-item-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe item condition and pickup details..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                >
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingItem}
                className="w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isSubmittingItem ? 'Locating Pickup Area...' : 'Post Item For Sale'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
