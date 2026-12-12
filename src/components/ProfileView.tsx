import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Camera,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Star,
  Store,
  Trash2,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { CASUAL_GIGS } from '../data/gigs';
import type {
  MarketItem,
  MarketSellerReview,
  SearchResult,
  SeekerHistoryItem,
  UserProfile,
} from '../types/app';
import { fetchNominatimPlaces } from '../utils/nominatim';
import { FloatingToolsWallpaper } from './FloatingToolsWallpaper';

export const WORLD_CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar ($)' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar (CA$)' },
  { code: 'EUR', symbol: '€', name: 'Euro (€)' },
  { code: 'GBP', symbol: '£', name: 'British Pound (£)' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar (A$)' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee (₹)' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen (¥)' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand (R)' },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso (MX$)' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real (R$)' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc (CHF)' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar (NZ$)' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (S$)' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar (HK$)' },
];

interface ProfileViewProps {
  profile: UserProfile;
  seekerHistory: SeekerHistoryItem[];
  userMarketItems: MarketItem[];
  userSellerReviews: MarketSellerReview[];
  onSaveProfile: (updated: UserProfile) => void;
  onUnlockProfile: () => void;
}

export function ProfileView({
  profile,
  seekerHistory,
  userMarketItems,
  userSellerReviews,
  onSaveProfile,
  onUnlockProfile,
}: ProfileViewProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [tradeFilter, setTradeFilter] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showCongratsModal, setShowCongratsModal] = useState(false);

  // Auth screen form state (Email / Password or Google sign-in)
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Location autocomplete states
  const [locationSuggestions, setLocationSuggestions] = useState<SearchResult[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const skipNextLocationFetchRef = useRef(false);
  const locationAbortRef = useRef<AbortController | null>(null);
  const locationBoxRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  // Close location dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (locationBoxRef.current && !locationBoxRef.current.contains(e.target as Node)) {
        setShowLocationDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Live location suggestions when typing
  useEffect(() => {
    if (draft.isLocked) {
      setShowLocationDropdown(false);
      return;
    }

    if (skipNextLocationFetchRef.current) {
      skipNextLocationFetchRef.current = false;
      return;
    }

    const trimmed = draft.location.trim();
    if (trimmed.length < 2) {
      locationAbortRef.current?.abort();
      setLocationSuggestions([]);
      setLoadingSuggestions(false);
      setShowLocationDropdown(false);
      return;
    }

    setShowLocationDropdown(true);
    setLoadingSuggestions(true);

    const timer = window.setTimeout(async () => {
      locationAbortRef.current?.abort();
      const controller = new AbortController();
      locationAbortRef.current = controller;

      try {
        const items = await fetchNominatimPlaces(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setLocationSuggestions(items);
          setShowLocationDropdown(true);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setLocationSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingSuggestions(false);
        }
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [draft.location, draft.isLocked]);

  useEffect(() => {
    return () => {
      locationAbortRef.current?.abort();
    };
  }, []);

  const filteredGigs = useMemo(() => {
    const q = tradeFilter.trim().toLowerCase();
    if (!q) return CASUAL_GIGS;
    return CASUAL_GIGS.filter((g) => g.toLowerCase().includes(q));
  }, [tradeFilter]);

  const handleGoogleSignIn = () => {
    const simulatedEmail = `user.${Date.now().toString().slice(-4)}@gmail.com`;
    const simulatedName = 'Google Account User';
    const updated: UserProfile = {
      ...draft,
      email: simulatedEmail,
      fullName: draft.fullName.trim() || simulatedName,
      avatarUrl:
        draft.avatarUrl ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
      isAuthenticated: true,
      authProvider: 'google',
    };
    onSaveProfile(updated);
  };

  const handleEmailAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailVal = authEmail.trim();
    if (!emailVal || !emailVal.includes('@') || !emailVal.includes('.')) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (!authPassword.trim() || authPassword.trim().length < 6) {
      setAuthError('Please enter a password of at least 6 characters.');
      return;
    }

    setAuthError(null);
    const updated: UserProfile = {
      ...draft,
      email: emailVal,
      fullName: draft.fullName.trim() || emailVal.split('@')[0],
      isAuthenticated: true,
      authProvider: 'email',
    };
    onSaveProfile(updated);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setValidationError('Profile photo must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, avatarUrl: reader.result as string }));
        setValidationError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddExperience = () => {
    setDraft((prev) => ({
      ...prev,
      experiences: [
        ...prev.experiences,
        {
          id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: '',
          duration: '',
          details: '',
        },
      ],
    }));
  };

  const handleUpdateExperience = (
    id: string,
    field: 'title' | 'duration' | 'details',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.map((exp) =>
        exp.id === id ? { ...exp, [field]: value } : exp
      ),
    }));
  };

  const handleRemoveExperience = (id: string) => {
    setDraft((prev) => {
      if (prev.experiences.length <= 1) return prev;
      return {
        ...prev,
        experiences: prev.experiences.filter((exp) => exp.id !== id),
      };
    });
  };

  const handleAddReference = () => {
    setDraft((prev) => ({
      ...prev,
      references: [
        ...prev.references,
        {
          id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: '',
          relationship: '',
          contact: '',
        },
      ],
    }));
  };

  const handleUpdateReference = (
    id: string,
    field: 'name' | 'relationship' | 'contact',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      references: prev.references.map((ref) =>
        ref.id === id ? { ...ref, [field]: value } : ref
      ),
    }));
  };

  const handleRemoveReference = (id: string) => {
    setDraft((prev) => {
      if (prev.references.length <= 1) return prev;
      return {
        ...prev,
        references: prev.references.filter((ref) => ref.id !== id),
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!draft.fullName.trim()) {
      setValidationError('Please enter your full name.');
      return;
    }

    const emailTrimmed = draft.email.trim();
    if (!emailTrimmed || !emailTrimmed.includes('@') || !emailTrimmed.includes('.')) {
      setValidationError('Please enter a valid email address.');
      return;
    }

    if (!draft.phone.trim()) {
      setValidationError('Please enter your contact information (phone number).');
      return;
    }

    if (!draft.location.trim()) {
      setValidationError('Please enter and select your location.');
      return;
    }

    if (!draft.trade.trim()) {
      setValidationError('Please choose a casual work trade.');
      return;
    }

    const validExperiences = draft.experiences.filter(
      (exp) => exp.title.trim() && exp.details.trim()
    );
    if (validExperiences.length < 1) {
      setValidationError(
        `Please provide at least 1 experience (title and description) supporting ${draft.trade}.`
      );
      return;
    }

    const validReferences = draft.references.filter(
      (ref) => ref.name.trim() && ref.contact.trim()
    );
    if (validReferences.length < 1) {
      setValidationError(
        `Please provide at least 1 reference (name and contact info) supporting ${draft.trade}.`
      );
      return;
    }

    setValidationError(null);
    const lockedProfile: UserProfile = {
      ...draft,
      fullName: draft.fullName.trim(),
      email: emailTrimmed,
      phone: draft.phone.trim(),
      location: draft.location.trim(),
      experiences: validExperiences,
      references: validReferences,
      isLocked: true,
      isAuthenticated: true,
    };

    onSaveProfile(lockedProfile);
    setShowCongratsModal(true);
  };

  const isAuthenticated = Boolean(draft.isAuthenticated);
  const isLocked = draft.isLocked;

  const seekerRatingStats = useMemo(() => {
    if (seekerHistory.length === 0) {
      return { avg: null as number | null, count: 0 };
    }
    const sum = seekerHistory.reduce((acc, item) => acc + item.clientRating, 0);
    return {
      avg: sum / seekerHistory.length,
      count: seekerHistory.length,
    };
  }, [seekerHistory]);

  const itemRatingStats = useMemo(() => {
    if (userSellerReviews.length > 0) {
      const sum = userSellerReviews.reduce((acc, rev) => acc + rev.rating, 0);
      return {
        avg: sum / userSellerReviews.length,
        count: userSellerReviews.length,
      };
    }
    const ratedItems = userMarketItems.filter((it) => it.sellerReviews > 0);
    if (ratedItems.length === 0) {
      return { avg: null as number | null, count: 0 };
    }
    const totalWeight = ratedItems.reduce((acc, it) => acc + it.sellerReviews, 0);
    const weightedSum = ratedItems.reduce(
      (acc, it) => acc + it.sellerRating * it.sellerReviews,
      0
    );
    return {
      avg: totalWeight > 0 ? weightedSum / totalWeight : null,
      count: totalWeight,
    };
  }, [userSellerReviews, userMarketItems]);

  // If user is not signed in, show clean Signup / Sign-in screen with Google Sign-in
  if (!isAuthenticated) {
    return (
      <section
        aria-label="Sign up or sign in"
        className="absolute inset-0 z-[460] overflow-hidden bg-slate-50 flex flex-col items-center justify-center p-4"
      >
        <FloatingToolsWallpaper />

        <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-black text-white">
              <User className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Welcome to Wayfinder</h1>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Sign in or create your account to hire local seekers, trade items in the marketplace, and go live for hire.
            </p>
          </div>

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white py-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.15v3.15C3.12 21.32 7.23 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.15C.42 8.09 0 9.77 0 11.5s.42 3.41 1.15 4.89l4.12-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.12 2.68 1.15 6.61l4.12 3.15c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <span className="relative bg-white px-3 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Or sign in with email
            </span>
          </div>

          <form onSubmit={handleEmailAuthSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
              />
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-800"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-black py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Sign In or Register
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="User Profile"
      className="absolute inset-0 z-[460] overflow-hidden bg-slate-50"
    >
      <FloatingToolsWallpaper />
      <div className="relative z-10 h-full overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl px-4 py-6 space-y-6">
        {/* Top Bar with Lock Indicator & Edit Button */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            {isLocked ? (
              <Lock className="h-5 w-5 text-black" />
            ) : (
              <User className="h-5 w-5 text-black" />
            )}
            <h1 className="text-lg font-semibold text-slate-900">
              {isLocked ? 'Locked Profile' : 'Profile Setup'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {isLocked && (
              <button
                type="button"
                onClick={onUnlockProfile}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5 text-black" />
                Edit Profile
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const updated: UserProfile = {
                  ...draft,
                  isAuthenticated: false,
                  authProvider: null,
                };
                onSaveProfile(updated);
              }}
              title="Sign out"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Big Profile Picture Logo Header */}
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-black bg-slate-100">
            {draft.avatarUrl ? (
              <img
                src={draft.avatarUrl}
                alt="Your profile logo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-14 w-14 text-black" />
            )}
          </div>

          {!isLocked && (
            <div className="mt-3 flex items-center gap-2">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-black hover:bg-slate-50 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-black" />
                {draft.avatarUrl ? 'Change Photo' : 'Upload Profile Logo'}
              </button>
              {draft.avatarUrl && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, avatarUrl: '' }))}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          )}

          {isLocked && (
            <div className="mt-4 space-y-1">
              <div className="text-lg font-semibold text-slate-900">{draft.fullName}</div>
              <div className="text-sm font-medium text-slate-700">{draft.trade}</div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 pt-1">
                <span>{draft.email}</span>
                <span aria-hidden="true">·</span>
                <span>{draft.phone}</span>
                <span aria-hidden="true">·</span>
                <span>{draft.location}</span>
              </div>
            </div>
          )}

          {/* Quick Star Rating Badges on User Profile Header */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
              <Briefcase className="h-3.5 w-3.5 text-black" />
              <span className="text-slate-600">Seeker:</span>
              {seekerRatingStats.avg !== null ? (
                <span className="inline-flex items-center gap-1 font-bold text-slate-900 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-black text-black" />
                  {seekerRatingStats.avg.toFixed(1)}
                  <span className="font-normal text-slate-500">
                    ({seekerRatingStats.count})
                  </span>
                </span>
              ) : (
                <span className="font-medium text-slate-500">No ratings yet</span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
              <Store className="h-3.5 w-3.5 text-black" />
              <span className="text-slate-600">Market Items:</span>
              {itemRatingStats.avg !== null ? (
                <span className="inline-flex items-center gap-1 font-bold text-slate-900 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-black text-black" />
                  {itemRatingStats.avg.toFixed(1)}
                  <span className="font-normal text-slate-500">
                    ({itemRatingStats.count})
                  </span>
                </span>
              ) : (
                <span className="font-medium text-slate-500">No ratings yet</span>
              )}
            </div>
          </div>
        </div>

        {/* Seeker & Market Item Star Ratings Section */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Seeker Star Ratings Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-black" />
                <h2 className="text-sm font-semibold text-slate-900">Seeker Star Rating</h2>
              </div>
              {seekerRatingStats.avg !== null && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-black text-black" />
                  {seekerRatingStats.avg.toFixed(1)} ({seekerRatingStats.count})
                </span>
              )}
            </div>

            {seekerHistory.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                No seeker gig ratings yet. Complete a hired gig to receive your star rating here.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {seekerHistory.slice(0, 4).map((rev) => (
                  <li key={rev.id} className="py-2 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {rev.gigTitle}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-slate-900 tabular-nums">
                        <Star className="h-3 w-3 fill-black text-black" />
                        {rev.clientRating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                      &ldquo;{rev.clientComment}&rdquo;
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Item Owner / Market Item Star Ratings Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-black" />
                <h2 className="text-sm font-semibold text-slate-900">Item Star Ratings</h2>
              </div>
              {itemRatingStats.avg !== null && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-black text-black" />
                  {itemRatingStats.avg.toFixed(1)} ({itemRatingStats.count})
                </span>
              )}
            </div>

            {userSellerReviews.length === 0 && userMarketItems.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                No item ratings yet. List an item in Market and complete a viewing or sale to receive star ratings.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {userSellerReviews.slice(0, 4).map((rev) => (
                  <li key={rev.id} className="py-2 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {rev.itemTitle}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-slate-900 tabular-nums">
                        <Star className="h-3 w-3 fill-black text-black" />
                        {rev.rating.toFixed(1)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {rev.decision === 'viewing' ? 'Viewing' : 'Purchase'} · {rev.date}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </li>
                ))}

                {userSellerReviews.length === 0 &&
                  userMarketItems.slice(0, 4).map((item) => (
                    <li key={item.id} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-slate-900">
                          {item.title}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-900 tabular-nums">
                          {item.sellerReviews > 0 ? (
                            <>
                              <Star className="h-3 w-3 fill-black text-black" />
                              {item.sellerRating.toFixed(1)}
                            </>
                          ) : (
                            <span className="font-normal text-slate-500">No ratings</span>
                          )}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        ${item.price} · {item.area}
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>

        {/* Locked Read-Only Summary vs Editable Form */}
        {isLocked ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-black" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Experience Supporting {draft.trade}
                </h2>
              </div>
              <ul className="divide-y divide-slate-100">
                {draft.experiences.map((exp) => (
                  <li key={exp.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                      <span>{exp.title}</span>
                      {exp.duration && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs font-normal text-slate-500">
                            {exp.duration}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{exp.details}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-black" />
                <h2 className="text-sm font-semibold text-slate-900">
                  References Supporting {draft.trade}
                </h2>
              </div>
              <ul className="divide-y divide-slate-100">
                {draft.references.map((ref) => (
                  <li key={ref.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="text-sm font-medium text-slate-900">{ref.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {ref.relationship && (
                        <>
                          <span>{ref.relationship}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="text-slate-700">{ref.contact}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Contact & Location Info */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900">Contact & Location</h2>

              <div>
                <label
                  htmlFor="profile-fullname"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Full Name
                </label>
                <div className="relative flex items-center">
                  <User className="pointer-events-none absolute left-3 h-4 w-4 text-black" />
                  <input
                    id="profile-fullname"
                    type="text"
                    value={draft.fullName}
                    onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Your full name"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-black focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative flex items-center">
                    <Mail className="pointer-events-none absolute left-3 h-4 w-4 text-black" />
                    <input
                      id="profile-email"
                      type="email"
                      value={draft.email}
                      onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-black focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-phone"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Contact Information (Phone)
                  </label>
                  <div className="relative flex items-center">
                    <Phone className="pointer-events-none absolute left-3 h-4 w-4 text-black" />
                    <input
                      id="profile-phone"
                      type="tel"
                      value={draft.phone}
                      onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="(555) 123-4567"
                      className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-black focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Location Input with Live Suggestions */}
              <div ref={locationBoxRef} className="relative">
                <label
                  htmlFor="profile-location"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Location (City, Neighborhood, Street, or Province)
                </label>
                <div className="relative flex items-center">
                  <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-black" />
                  <input
                    id="profile-location"
                    type="text"
                    value={draft.location}
                    onFocus={() => {
                      if (locationSuggestions.length > 0) setShowLocationDropdown(true);
                    }}
                    onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
                    placeholder="Type location for suggestions..."
                    autoComplete="off"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-9 text-sm text-slate-900 focus:border-black focus:outline-none"
                  />
                  {draft.location && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((p) => ({ ...p, location: '' }));
                        setLocationSuggestions([]);
                        setShowLocationDropdown(false);
                      }}
                      aria-label="Clear location"
                      className="absolute right-2.5 p-1 text-black hover:bg-slate-100 rounded-full cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5 text-black" />
                    </button>
                  )}
                </div>

                {showLocationDropdown && (loadingSuggestions || locationSuggestions.length > 0) && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                    {loadingSuggestions && locationSuggestions.length === 0 ? (
                      <div className="px-3.5 py-2.5 text-xs text-slate-500">
                        Searching location suggestions...
                      </div>
                    ) : (
                      <ul className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                        {locationSuggestions.map((item) => (
                          <li key={item.placeId}>
                            <button
                              type="button"
                              onClick={() => {
                                skipNextLocationFetchRef.current = true;
                                setDraft((p) => ({ ...p, location: item.displayName }));
                                setShowLocationDropdown(false);
                              }}
                              className="flex w-full items-start gap-2 px-3.5 py-2.5 text-left hover:bg-slate-50 cursor-pointer"
                            >
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-black" />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-medium text-slate-900">
                                  {item.primaryText}
                                </div>
                                {item.secondaryText && (
                                  <div className="truncate text-[11px] text-slate-500">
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
            </div>

            {/* App Currency Selector */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">App Currency</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select your country's currency for marketplace items, gig rates, and referrals.
                </p>
              </div>

              <select
                value={draft.currencyCode || 'USD'}
                onChange={(e) => {
                  const selected = WORLD_CURRENCIES.find((c) => c.code === e.target.value);
                  if (selected) {
                    setDraft((p) => ({
                      ...p,
                      currencyCode: selected.code,
                      currencySymbol: selected.symbol,
                    }));
                  }
                }}
                className="w-full rounded-lg border border-slate-300 py-2.5 px-3 text-sm font-medium text-slate-900 bg-white focus:border-black focus:outline-none cursor-pointer"
              >
                {WORLD_CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Work Trade Selector (Simple Casual Gigs) */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-black" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Choose Work Trade (Casual Gigs)
                  </h2>
                </div>
                {draft.trade && (
                  <span className="text-xs font-medium text-slate-700">
                    Selected: <strong className="text-slate-900">{draft.trade}</strong>
                  </span>
                )}
              </div>

              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-black" />
                <input
                  type="text"
                  value={tradeFilter}
                  onChange={(e) => setTradeFilter(e.target.value)}
                  placeholder="Filter casual gigs..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-black focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-56 overflow-y-auto pr-1">
                {filteredGigs.map((gig) => {
                  const selected = draft.trade === gig;
                  return (
                    <button
                      key={gig}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, trade: gig }))}
                      className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-black bg-black text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {gig}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Experience Supporting the Trade (At least 1 required) */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Experience Supporting Trade
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    At least 1 experience is required.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddExperience}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-black hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-black" />
                  Add
                </button>
              </div>

              <div className="space-y-4 divide-y divide-slate-100">
                {draft.experiences.map((exp, index) => (
                  <div key={exp.id} className="pt-3 first:pt-0 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Experience #{index + 1}
                      </span>
                      {draft.experiences.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveExperience(exp.id)}
                          aria-label={`Remove experience ${index + 1}`}
                          className="rounded p-1 hover:bg-slate-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-black" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={exp.title}
                        onChange={(e) =>
                          handleUpdateExperience(exp.id, 'title', e.target.value)
                        }
                        placeholder="Role or gig performed (e.g. Lawn Care Helper)"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                      />
                      <input
                        type="text"
                        value={exp.duration}
                        onChange={(e) =>
                          handleUpdateExperience(exp.id, 'duration', e.target.value)
                        }
                        placeholder="Duration or year (e.g. 2 years / 2024)"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={exp.details}
                      onChange={(e) =>
                        handleUpdateExperience(exp.id, 'details', e.target.value)
                      }
                      placeholder="Describe what you did supporting this trade..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Reference Supporting the Trade (At least 1 required) */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Reference Supporting Trade
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    At least 1 reference is required.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddReference}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-black hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-black" />
                  Add
                </button>
              </div>

              <div className="space-y-4 divide-y divide-slate-100">
                {draft.references.map((ref, index) => (
                  <div key={ref.id} className="pt-3 first:pt-0 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Reference #{index + 1}
                      </span>
                      {draft.references.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveReference(ref.id)}
                          aria-label={`Remove reference ${index + 1}`}
                          className="rounded p-1 hover:bg-slate-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-black" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={ref.name}
                        onChange={(e) =>
                          handleUpdateReference(ref.id, 'name', e.target.value)
                        }
                        placeholder="Reference name"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                      />
                      <input
                        type="text"
                        value={ref.relationship}
                        onChange={(e) =>
                          handleUpdateReference(ref.id, 'relationship', e.target.value)
                        }
                        placeholder="Client / Employer"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                      />
                      <input
                        type="text"
                        value={ref.contact}
                        onChange={(e) =>
                          handleUpdateReference(ref.id, 'contact', e.target.value)
                        }
                        placeholder="Phone or email"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {validationError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
              >
                {validationError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-black py-3 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Save Profile
            </button>
          </form>
        )}
        </div>
      </div>

      {/* Congratulatory Pop-Up Modal */}
      {showCongratsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="congrats-title"
          className="fixed inset-0 z-[600] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
              <Award className="h-7 w-7 text-black" />
            </div>
            <h2 id="congrats-title" className="mt-4 text-lg font-bold text-slate-900">
              Congratulations!
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Your profile for <strong className="text-slate-900">{draft.trade}</strong> is saved and locked. You can edit your profile anytime.
            </p>
            <button
              type="button"
              onClick={() => setShowCongratsModal(false)}
              className="mt-5 w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
