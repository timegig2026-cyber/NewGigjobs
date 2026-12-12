import {
  ArrowLeft,
  Briefcase,
  History,
  Loader2,
  MapPin,
  Package,
  Star,
  Store,
  User,
  UserCheck,
} from 'lucide-react';
import type { ActiveGig, MarketItem, SeekerListing } from '../types/app';
import { FloatingToolsWallpaper } from './FloatingToolsWallpaper';

interface SeekerProfileViewProps {
  seeker: SeekerListing;
  sellerMarketItems?: MarketItem[];
  activeGig: ActiveGig | null;
  onHireSeeker: (seeker: SeekerListing) => void;
  onCancelWaiting: () => void;
  onCancelNavigation?: () => void;
  onViewActiveMap: () => void;
  onBack: () => void;
}

function renderStarRow(rating: number) {
  const rounded = Math.round(rating);
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => (
        <Star
          key={starIndex}
          className={`h-4 w-4 text-black ${
            starIndex <= rounded ? 'fill-black' : 'fill-transparent opacity-30'
          }`}
        />
      ))}
    </div>
  );
}

export function SeekerProfileView({
  seeker,
  sellerMarketItems = [],
  activeGig,
  onHireSeeker,
  onCancelWaiting,
  onCancelNavigation,
  onViewActiveMap,
  onBack,
}: SeekerProfileViewProps) {
  const historyList = seeker.history || [];
  const isWaitingForThisSeeker =
    activeGig?.seekerId === seeker.id && activeGig.status === 'waiting_acceptance';
  const isEnRouteForThisSeeker =
    activeGig?.seekerId === seeker.id && activeGig.status === 'en_route';
  const hasOtherActiveGig =
    Boolean(activeGig) &&
    activeGig?.seekerId !== seeker.id &&
    activeGig?.status !== 'completed';

  return (
    <section
      aria-label={`${seeker.name} Seeker Profile`}
      className="absolute inset-0 z-[480] flex flex-col bg-slate-50"
    >
      <FloatingToolsWallpaper />

      {/* Top Bar */}
      <div className="relative z-10 shrink-0 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-black hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-black" />
            Back
          </button>
          <span className="text-xs font-medium text-slate-500">Seeker Profile (View Only)</span>
        </div>
      </div>

      {/* Read-Only Profile Body */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto w-full max-w-2xl space-y-4">
          {/* Large Profile Picture Logo, Star Rating & Header */}
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <div
              className={`flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-slate-100 ${
                seeker.isUserProfile
                  ? 'border-[3px] border-emerald-600'
                  : 'border-2 border-black'
              }`}
            >
              {seeker.avatarUrl ? (
                <img
                  src={seeker.avatarUrl}
                  alt={`${seeker.name} profile logo`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-12 w-12 text-black" />
              )}
            </div>

            <h1 className="mt-4 text-lg font-bold text-slate-900">{seeker.name}</h1>
            <div className="mt-0.5 text-sm font-medium text-slate-800">{seeker.service}</div>

            {/* Star Rating Summary */}
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
              {typeof seeker.rating === 'number' ? (
                <>
                  {renderStarRow(seeker.rating)}
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {seeker.rating.toFixed(1)}
                  </span>
                  {typeof seeker.reviewCount === 'number' && (
                    <span className="tabular-nums">({seeker.reviewCount} reviews)</span>
                  )}
                  {typeof seeker.completedGigs === 'number' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{seeker.completedGigs} completed gigs</span>
                    </>
                  )}
                </>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <Star className="h-3.5 w-3.5 text-black" />
                  New seeker · 0 completed gigs yet
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
              {typeof seeker.ratePerHour === 'number' && (
                <>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    ${seeker.ratePerHour}/hr
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-black" />
                {seeker.area}
              </span>
              <span aria-hidden="true">·</span>
              <span>{seeker.availability}</span>
            </div>

            {seeker.summary && (
              <p className="mt-4 max-w-lg text-xs text-slate-600 leading-relaxed">
                {seeker.summary}
              </p>
            )}
          </div>

          {/* Seeker Gig History */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-black" />
                <h2 className="text-sm font-semibold text-slate-900">Seeker History</h2>
              </div>
              {typeof seeker.completedGigs === 'number' && (
                <span className="text-xs text-slate-500 tabular-nums">
                  {seeker.completedGigs} total completed
                </span>
              )}
            </div>

            {historyList.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                No completed gig history yet. Once hired and completed, past gigs and client ratings will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {historyList.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{item.gigTitle}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-black text-black" />
                        {item.clientRating.toFixed(1)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span>{item.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.area}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      &ldquo;{item.clientComment}&rdquo;
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Market Items & Star Ratings listed by this User */}
          {sellerMarketItems.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store className="h-4 w-4 text-black" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Market Items &amp; Star Ratings
                  </h2>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {sellerMarketItems.length}{' '}
                  {sellerMarketItems.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <ul className="divide-y divide-slate-100">
                {sellerMarketItems.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-4 w-4 text-black" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-slate-900">
                            {item.title}
                          </span>
                          <span className="shrink-0 text-xs font-bold text-slate-900 tabular-nums">
                            ${item.price}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          {item.sellerReviews > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-black text-black" />
                              {item.sellerRating.toFixed(1)}
                              <span className="font-normal text-slate-500">
                                ({item.sellerReviews}{' '}
                                {item.sellerReviews === 1 ? 'review' : 'reviews'})
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-500">No item ratings yet</span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{item.area}</span>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Experience Supporting Trade */}
          {seeker.experiences && seeker.experiences.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-black" />
                <h2 className="text-sm font-semibold text-slate-900">Experience</h2>
              </div>
              <ul className="divide-y divide-slate-100">
                {seeker.experiences.map((exp) => (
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
          )}

          {/* References Supporting Trade */}
          {seeker.references && seeker.references.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-black" />
                <h2 className="text-sm font-semibold text-slate-900">References</h2>
              </div>
              <ul className="divide-y divide-slate-100">
                {seeker.references.map((ref) => (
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
          )}
        </div>
      </div>

      {/* Hire / Waiting Circle Loading Footer */}
      <div className="relative z-10 shrink-0 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4">
          {isWaitingForThisSeeker ? (
            <div className="flex w-full items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Loader2 className="h-5 w-5 animate-spin text-black shrink-0" />
                <div className="text-xs font-medium text-slate-900">
                  Waiting for {seeker.name} to accept...
                </div>
              </div>
              <button
                type="button"
                onClick={onCancelWaiting}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </div>
          ) : isEnRouteForThisSeeker ? (
            <div className="flex w-full items-center justify-between gap-2.5">
              <div className="text-xs font-medium text-emerald-700">
                {seeker.name} accepted and is navigating to your destination.
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onCancelNavigation && (
                  <button
                    type="button"
                    onClick={onCancelNavigation}
                    className="rounded-xl border border-black bg-white px-3.5 py-2.5 text-xs font-semibold text-black hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={onViewActiveMap}
                  className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
                >
                  Track on Map
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-xs text-slate-600">
                {typeof seeker.ratePerHour === 'number' ? (
                  <>
                    Rate:{' '}
                    <strong className="text-sm text-slate-900 tabular-nums">
                      ${seeker.ratePerHour}/hr
                    </strong>
                  </>
                ) : (
                  <span>Ready to be hired</span>
                )}
              </div>

              <button
                type="button"
                disabled={hasOtherActiveGig}
                onClick={() => onHireSeeker(seeker)}
                className="inline-flex items-center justify-center rounded-xl bg-black px-6 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
              >
                {hasOtherActiveGig
                  ? 'Gig Already Active'
                  : `Hire ${seeker.name.split(' ')[0]}`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Circle Loading Overlay while waiting for seeker acceptance */}
      {isWaitingForThisSeeker && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[680] flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
              <Loader2 className="h-7 w-7 animate-spin text-black" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Waiting for {seeker.name}
            </h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Sending hire request for {seeker.service}. Please wait for seeker to accept...
            </p>
            <button
              type="button"
              onClick={onCancelWaiting}
              className="mt-4 w-full rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel Request
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
