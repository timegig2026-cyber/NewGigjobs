import { useState } from 'react';
import { ChevronRight, DollarSign, MapPin, Radio, Search, Star, User, X } from 'lucide-react';
import { CASUAL_GIGS } from '../data/gigs';
import type { SeekerListing, UserProfile } from '../types/app';
import { FloatingToolsWallpaper } from './FloatingToolsWallpaper';

interface SeekersViewProps {
  seekers: SeekerListing[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  hiredSeekerIds: string[];
  onSelectSeeker: (seeker: SeekerListing) => void;
  userProfile: UserProfile;
  onGoLiveWithRate: (payload: {
    ratePerHour: number;
    fullName?: string;
    trade?: string;
  }) => void;
  onGoOffline: () => void;
  onViewOnMap: () => void;
  onOpenProfile: () => void;
}

export function SeekersView({
  seekers,
  searchQuery,
  onSearchChange,
  hiredSeekerIds,
  onSelectSeeker,
  userProfile,
  onGoLiveWithRate,
  onGoOffline,
  onViewOnMap,
  onOpenProfile,
}: SeekersViewProps) {
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [rateInput, setRateInput] = useState(
    userProfile.ratePerHour ? String(userProfile.ratePerHour) : ''
  );
  const [quickName, setQuickName] = useState(userProfile.fullName || '');
  const [quickTrade, setQuickTrade] = useState(userProfile.trade || '');
  const [rateError, setRateError] = useState<string | null>(null);

  const openGoLiveModal = () => {
    setRateInput(userProfile.ratePerHour ? String(userProfile.ratePerHour) : '');
    setQuickName(userProfile.fullName || '');
    setQuickTrade(userProfile.trade || '');
    setRateError(null);
    setRateModalOpen(true);
  };

  const handleConfirmGoLive = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedRate = Number.parseFloat(rateInput);
    const currSymbol = userProfile.currencySymbol || '$';
    if (Number.isNaN(parsedRate) || parsedRate <= 0) {
      setRateError(`Please set a valid hourly rate greater than ${currSymbol}0.`);
      return;
    }

    const finalName = userProfile.fullName.trim() || quickName.trim();
    const finalTrade = userProfile.trade.trim() || quickTrade.trim();

    if (!finalName) {
      setRateError('Please enter your name or complete your profile first.');
      return;
    }

    if (!finalTrade) {
      setRateError('Please choose a service trade or complete your profile first.');
      return;
    }

    setRateError(null);
    onGoLiveWithRate({
      ratePerHour: Math.round(parsedRate),
      fullName: finalName,
      trade: finalTrade,
    });
    setRateModalOpen(false);
  };

  return (
    <section
      aria-label="Seekers available for hire"
      className="absolute inset-0 z-[460] flex flex-col bg-slate-50"
    >
      <FloatingToolsWallpaper />

      {/* Very Top Search Bar + External Go-Live Icon */}
      <div className="relative z-10 shrink-0 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2.5">
          <div className="flex flex-1 items-center rounded-full border border-slate-300 bg-slate-50 px-3.5 py-1 focus-within:border-black focus-within:bg-white transition-colors">
            <Search className="h-4 w-4 shrink-0 text-black" />
            <label htmlFor="seekers-search-input" className="sr-only">
              Search seekers by service, skill, name, or area
            </label>
            <input
              id="seekers-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search seekers by service, skill, or area..."
              className="min-w-0 flex-1 bg-transparent py-1.5 px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear seeker search"
                className="rounded-full p-1 hover:bg-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5 text-black" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={openGoLiveModal}
            title={
              userProfile.isLiveForHire
                ? 'Live in Seekers (click to edit rate or go offline)'
                : 'Go live in Seekers to get hired'
            }
            aria-label={
              userProfile.isLiveForHire
                ? 'Live in Seekers, manage status'
                : 'Go live in Seekers to get hired'
            }
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black cursor-pointer ${
              userProfile.isLiveForHire
                ? 'border-black bg-slate-100 ring-2 ring-black/20 hover:bg-slate-200'
                : 'border-slate-300 bg-white hover:bg-slate-100'
            }`}
          >
            <Radio className="h-4 w-4 text-black" />
          </button>
        </div>

        {userProfile.isLiveForHire && (
          <div className="mx-auto mt-2 flex w-full max-w-2xl items-center justify-between gap-2 text-xs text-slate-700">
            <span>
              You are live for hire at{' '}
              <strong className="text-slate-900 tabular-nums">
                {userProfile.currencySymbol || '$'}{userProfile.ratePerHour}/hr
              </strong>{' '}
              and shown green on the map.
            </span>
            <button
              type="button"
              onClick={onViewOnMap}
              className="inline-flex items-center gap-1 font-semibold text-black underline underline-offset-2 hover:text-neutral-700 cursor-pointer shrink-0"
            >
              <MapPin className="h-3.5 w-3.5 text-black" />
              View on map
            </button>
          </div>
        )}
      </div>

      {/* Seekers List (Click to View Profile Only, then decide to Hire) */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto w-full max-w-2xl">
          {seekers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              No seekers match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {seekers.map((seeker) => {
                const isHired = hiredSeekerIds.includes(seeker.id);
                return (
                  <li key={seeker.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSeeker(seeker)}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3.5">
                        {/* Seeker Profile Logo */}
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 ${
                            seeker.isUserProfile
                              ? 'border-2 border-emerald-600'
                              : 'border border-slate-300'
                          }`}
                        >
                          {seeker.avatarUrl ? (
                            <img
                              src={seeker.avatarUrl}
                              alt={`${seeker.name} profile`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-6 w-6 text-black" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-slate-900">
                              {seeker.name}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-sm font-medium text-slate-800">
                              {seeker.service}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            {typeof seeker.ratePerHour === 'number' && (
                              <>
                                <span className="font-semibold text-slate-900 tabular-nums">
                                  {userProfile.currencySymbol || '$'}{seeker.ratePerHour}/hr
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            {typeof seeker.rating === 'number' ? (
                              <>
                                <span className="inline-flex items-center gap-1 font-medium text-slate-900 tabular-nums">
                                  <Star className="h-3.5 w-3.5 fill-black text-black" />
                                  {seeker.rating.toFixed(1)}
                                  {typeof seeker.reviewCount === 'number' && (
                                    <span className="text-slate-500 font-normal">
                                      ({seeker.reviewCount})
                                    </span>
                                  )}
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                                  <Star className="h-3.5 w-3.5 text-black" />
                                  New
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span>{seeker.area}</span>
                            <span aria-hidden="true">·</span>
                            <span>{isHired ? 'Hire requested' : seeker.availability}</span>
                          </div>

                          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                            {seeker.summary}
                          </p>
                        </div>
                      </div>

                      <ChevronRight className="h-4 w-4 shrink-0 text-black" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Set Rate & Go Live Modal */}
      {rateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="go-live-title"
          className="fixed inset-0 z-[650] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Radio className="h-5 w-5 text-black" />
                <h2 id="go-live-title" className="text-base font-semibold text-slate-900">
                  {userProfile.isLiveForHire ? 'Manage Live Availability' : 'Set Rate to Go Live'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRateModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4 text-black" />
              </button>
            </div>

            <form onSubmit={handleConfirmGoLive} className="mt-4 space-y-4">
              {!userProfile.fullName.trim() && (
                <div>
                  <label
                    htmlFor="live-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Your Name
                  </label>
                  <input
                    id="live-name"
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-black focus:outline-none"
                  />
                </div>
              )}

              {!userProfile.trade.trim() && (
                <div>
                  <label
                    htmlFor="live-trade"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Work Trade
                  </label>
                  <select
                    id="live-trade"
                    value={quickTrade}
                    onChange={(e) => setQuickTrade(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-black focus:outline-none"
                  >
                    <option value="">Choose a casual gig...</option>
                    {CASUAL_GIGS.map((gig) => (
                      <option key={gig} value={gig}>
                        {gig}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="live-hourly-rate"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Set Hourly Rate ({userProfile.currencySymbol || '$'}/hr)
                </label>
                <div className="relative flex items-center">
                  <DollarSign className="pointer-events-none absolute left-3 h-4 w-4 text-black" />
                  <input
                    id="live-hourly-rate"
                    type="number"
                    min="1"
                    step="1"
                    value={rateInput}
                    onChange={(e) => setRateInput(e.target.value)}
                    placeholder="35"
                    autoFocus
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-14 text-sm text-slate-900 tabular-nums focus:border-black focus:outline-none"
                  />
                  <span className="pointer-events-none absolute right-3 text-xs text-slate-500">
                    / hr
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Once live, you appear in Seekers and show green on the map at your location ready to be hired.
                </p>
              </div>

              {(!userProfile.fullName.trim() || !userProfile.trade.trim()) && (
                <div className="text-xs text-slate-600">
                  Want to add experience &amp; references?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setRateModalOpen(false);
                      onOpenProfile();
                    }}
                    className="font-semibold text-black underline underline-offset-2 cursor-pointer"
                  >
                    Open Profile
                  </button>
                </div>
              )}

              {rateError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                >
                  {rateError}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  {userProfile.isLiveForHire ? 'Update Rate & Stay Live' : 'Go Live Now'}
                </button>
                {userProfile.isLiveForHire && (
                  <button
                    type="button"
                    onClick={() => {
                      onGoOffline();
                      setRateModalOpen(false);
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Go Offline
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
