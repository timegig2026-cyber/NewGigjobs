import { useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  Star,
  User,
  X,
  XCircle,
} from 'lucide-react';
import type {
  MarketApplicantRequest,
  MarketCancellationNotice,
  MarketDecisionType,
} from '../types/app';

interface MarketRequestSentModalProps {
  phase: 'sending' | 'sent';
  itemTitle: string;
  sellerName: string;
  decision: MarketDecisionType;
  onContinue: () => void;
}

export function MarketRequestSentModal({
  phase,
  itemTitle,
  sellerName,
  decision,
  onContinue,
}: MarketRequestSentModalProps) {
  const actionLabel = decision === 'viewing' ? 'Viewing Request' : 'Purchase Request';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-send-title"
      className="fixed inset-0 z-[700] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        {phase === 'sending' ? (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
              <Loader2 className="h-7 w-7 animate-spin text-black" />
            </div>
            <h2 id="market-send-title" className="mt-4 text-base font-semibold text-slate-900">
              Sending {actionLabel}
            </h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Sending your {decision === 'viewing' ? 'viewing arrangement' : 'buy request'} for{' '}
              <strong className="text-slate-900">{itemTitle}</strong> to {sellerName}...
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
              <CheckCircle2 className="h-7 w-7 text-black" />
            </div>
            <h2 id="market-send-title" className="mt-4 text-lg font-bold text-slate-900">
              Successfully Sent!
            </h2>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Your {decision === 'viewing' ? 'viewing request' : 'purchase request'} for{' '}
              <strong className="text-slate-900">{itemTitle}</strong> was successfully sent to{' '}
              <strong className="text-slate-900">{sellerName}</strong>.
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="mt-5 w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              OK
            </button>
          </>
        )}
      </div>
    </div>
  );
}

interface MarketApplicantModalProps {
  request: MarketApplicantRequest;
  onAccept: () => void;
  onReject: () => void;
}

export function MarketApplicantModal({
  request,
  onAccept,
  onReject,
}: MarketApplicantModalProps) {
  const isViewing = request.decision === 'viewing';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-applicant-title"
      className="fixed inset-0 z-[710] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <div className="text-[11px] font-medium text-slate-500">
              Item Owner Notification · {request.sellerName}
            </div>
            <h2 id="market-applicant-title" className="text-base font-bold text-slate-900">
              New Market Applicant
            </h2>
          </div>
          <button
            type="button"
            onClick={onReject}
            aria-label="Decline applicant"
            className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4 text-black" />
          </button>
        </div>

        {/* Item Summary */}
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
            {request.itemImageUrl ? (
              <img
                src={request.itemImageUrl}
                alt={request.itemTitle}
                className="h-full w-full object-cover"
              />
            ) : (
              <Package className="h-5 w-5 text-black" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900">
              {request.itemTitle}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-900 tabular-nums">
                ${request.itemPrice}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-black">
                {isViewing ? 'Wants to Arrange Viewing' : 'Wants to Buy Immediately'}
              </span>
            </div>
          </div>
        </div>

        {/* Applicant Details */}
        <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <User className="h-4 w-4 text-black shrink-0" />
            <span>{request.buyerName}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Mail className="h-3.5 w-3.5 text-black shrink-0" />
            <span>{request.buyerEmail}</span>
          </div>
          {request.buyerPhone && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Phone className="h-3.5 w-3.5 text-black shrink-0" />
              <span>{request.buyerPhone}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-black shrink-0" />
            <span>Pickup area: {request.itemArea}</span>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-600 leading-relaxed">
          If accepted, {request.buyerName} will be navigated on the map to your location to{' '}
          {isViewing ? 'view the item.' : 'buy and pick up the item.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onReject}
            className="rounded-xl border border-black bg-white py-2.5 text-sm font-semibold text-black hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

interface MarketOutcomeModalProps {
  variant: 'rejected';
  itemTitle: string;
  sellerName: string;
  onClose: () => void;
}

export function MarketOutcomeModal({
  itemTitle,
  sellerName,
  onClose,
}: MarketOutcomeModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-outcome-title"
      className="fixed inset-0 z-[720] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
          <XCircle className="h-7 w-7 text-black" />
        </div>
        <h2 id="market-outcome-title" className="mt-4 text-lg font-bold text-slate-900">
          Applicant Declined
        </h2>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          <strong className="text-slate-900">{sellerName}</strong> declined the request for{' '}
          <strong className="text-slate-900">{itemTitle}</strong>.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}

interface RateSellerModalProps {
  sellerName: string;
  itemTitle: string;
  decision: MarketDecisionType;
  price: number;
  onSubmit: (rating: number, comment: string) => void;
  onClose: () => void;
}

export function RateSellerModal({
  sellerName,
  itemTitle,
  decision,
  price,
  onSubmit,
  onClose,
}: RateSellerModalProps) {
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');

  const displayRating = hoveredRating ?? selectedRating;
  const isViewing = decision === 'viewing';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(
      selectedRating,
      comment.trim() ||
        (isViewing
          ? `Smooth viewing for ${itemTitle}.`
          : `Great purchase experience for ${itemTitle}.`)
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-seller-title"
      className="fixed inset-0 z-[720] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h2 id="rate-seller-title" className="text-base font-semibold text-slate-900">
            Rate {sellerName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rating modal"
            className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4 text-black" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            {isViewing ? (
              <>
                Item viewing completed for <strong className="text-slate-900">{itemTitle}</strong>.
                Give item owner <strong className="text-slate-900">{sellerName}</strong> a star rating:
              </>
            ) : (
              <>
                Purchase completed for <strong className="text-slate-900">{itemTitle}</strong> (
                <strong className="text-slate-900 tabular-nums">${price}</strong>). Give item owner{' '}
                <strong className="text-slate-900">{sellerName}</strong> a star rating:
              </>
            )}
          </p>

          <div className="flex items-center justify-center gap-2 py-2">
            {[1, 2, 3, 4, 5].map((starValue) => {
              const active = starValue <= displayRating;
              return (
                <button
                  key={starValue}
                  type="button"
                  onMouseEnter={() => setHoveredRating(starValue)}
                  onMouseLeave={() => setHoveredRating(null)}
                  onClick={() => setSelectedRating(starValue)}
                  aria-label={`Rate ${starValue} star${starValue > 1 ? 's' : ''}`}
                  className="rounded-lg p-1.5 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Star
                    className={`h-7 w-7 text-black transition-transform ${
                      active ? 'fill-black scale-105' : 'fill-transparent opacity-30'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="text-center text-xs font-semibold text-slate-900 tabular-nums">
            {selectedRating}.0 / 5.0 Stars
          </div>

          <div>
            <label
              htmlFor="seller-rating-comment"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Review Note (Optional)
            </label>
            <textarea
              id="seller-rating-comment"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Share your experience with ${sellerName}...`}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Submit Star Rating
          </button>
        </form>
      </div>
    </div>
  );
}

interface ThankYouSellerRatingModalProps {
  sellerName: string;
  itemTitle: string;
  decision: MarketDecisionType;
  rating: number;
  onContinue: () => void;
}

export function ThankYouSellerRatingModal({
  sellerName,
  itemTitle,
  decision,
  rating,
  onContinue,
}: ThankYouSellerRatingModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-thankyou-title"
      className="fixed inset-0 z-[730] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
          <CheckCircle2 className="h-7 w-7 text-black" />
        </div>
        <h2 id="market-thankyou-title" className="mt-4 text-lg font-bold text-slate-900">
          Thank You!
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Thank you for rating <strong className="text-slate-900">{sellerName}</strong> with{' '}
          <strong className="text-slate-900 tabular-nums">{rating}</strong>{' '}
          {rating === 1 ? 'star' : 'stars'} after{' '}
          {decision === 'viewing' ? 'viewing' : 'buying'}{' '}
          <strong className="text-slate-900">{itemTitle}</strong>.
        </p>
        <div className="mt-3 flex items-center justify-center gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              className={`h-4 w-4 text-black ${
                s <= rating ? 'fill-black' : 'fill-transparent opacity-25'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onContinue}
          className="mt-5 w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}

interface OwnerCongratsModalProps {
  sellerName: string;
  itemTitle: string;
  decision: MarketDecisionType;
  rating: number;
  onClose: () => void;
}

export function OwnerCongratsModal({
  sellerName,
  itemTitle,
  decision,
  rating,
  onClose,
}: OwnerCongratsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-congrats-title"
      className="fixed inset-0 z-[740] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
          <Award className="h-7 w-7 text-black" />
        </div>
        <div className="mt-3 text-[11px] font-medium text-slate-500">
          Item Owner Notification
        </div>
        <h2 id="owner-congrats-title" className="mt-1 text-lg font-bold text-slate-900">
          Congratulations, {sellerName}!
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Your {decision === 'viewing' ? 'item viewing' : 'item sale'} for{' '}
          <strong className="text-slate-900">{itemTitle}</strong> was completed and you received a{' '}
          <strong className="text-slate-900 tabular-nums">{rating}-star</strong> rating!
        </p>
        <div className="mt-3 flex items-center justify-center gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              className={`h-4 w-4 text-black ${
                s <= rating ? 'fill-black' : 'fill-transparent opacity-25'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

const MARKET_CANCEL_PRESETS_USER = [
  'Schedule changed',
  'Found another item',
  'Unable to reach pickup location',
];

const MARKET_CANCEL_PRESETS_OWNER = [
  'Item no longer available',
  'Unable to meet at pickup area',
  'Emergency came up',
];

interface CancelMarketNavigationModalProps {
  itemTitle: string;
  sellerName: string;
  buyerName: string;
  decision: MarketDecisionType;
  onConfirmCancel: (cancelledBy: 'User' | 'Item Owner', reason: string) => void;
  onClose: () => void;
}

export function CancelMarketNavigationModal({
  itemTitle,
  sellerName,
  buyerName,
  decision,
  onConfirmCancel,
  onClose,
}: CancelMarketNavigationModalProps) {
  const [cancelledBy, setCancelledBy] = useState<'User' | 'Item Owner'>('User');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const presets =
    cancelledBy === 'User' ? MARKET_CANCEL_PRESETS_USER : MARKET_CANCEL_PRESETS_OWNER;
  const recipientLabel = cancelledBy === 'User' ? sellerName : buyerName;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('You must provide a cancellation reason to notify the other party.');
      return;
    }
    setError(null);
    onConfirmCancel(cancelledBy, trimmed);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-market-nav-title"
      className="fixed inset-0 z-[725] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-black" />
            <h2 id="cancel-market-nav-title" className="text-base font-semibold text-slate-900">
              Cancel Item Navigation
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cancel modal"
            className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4 text-black" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Cancelling active {decision === 'viewing' ? 'viewing' : 'purchase'} navigation for{' '}
            <strong className="text-slate-900">{itemTitle}</strong> with{' '}
            <strong className="text-slate-900">{sellerName}</strong>. A reason must be sent to the
            other party.
          </p>

          <div>
            <div className="mb-1.5 text-xs font-medium text-slate-700">Cancelling as</div>
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setCancelledBy('User')}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  cancelledBy === 'User'
                    ? 'bg-white text-black shadow-xs'
                    : 'text-slate-600 hover:text-black'
                }`}
              >
                User ({buyerName.split(' ')[0]})
              </button>
              <button
                type="button"
                onClick={() => setCancelledBy('Item Owner')}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  cancelledBy === 'Item Owner'
                    ? 'bg-white text-black shadow-xs'
                    : 'text-slate-600 hover:text-black'
                }`}
              >
                Item Owner ({sellerName.split(' ')[0]})
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-medium text-slate-700">Quick Reasons</div>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    setError(null);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                    reason === preset
                      ? 'border-black bg-black text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="cancel-market-nav-reason"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Reason to send to {recipientLabel} (Required)
            </label>
            <textarea
              id="cancel-market-nav-reason"
              rows={2}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim()) setError(null);
              }}
              placeholder={`Explain why navigation is being cancelled to ${recipientLabel}...`}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Keep Going
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-black py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Confirm Cancel &amp; Send Reason
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface MarketCancellationNoticeModalProps {
  notice: MarketCancellationNotice;
  onClose: () => void;
}

export function MarketCancellationNoticeModal({
  notice,
  onClose,
}: MarketCancellationNoticeModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-cancel-notice-title"
      className="fixed inset-0 z-[730] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
          <AlertCircle className="h-7 w-7 text-black" />
        </div>
        <h2 id="market-cancel-notice-title" className="mt-4 text-lg font-bold text-slate-900">
          Navigation Cancelled
        </h2>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          Cancelled by{' '}
          <strong className="text-slate-900">
            {notice.cancelledBy === 'Item Owner' ? notice.sellerName : notice.buyerName}
          </strong>{' '}
          for {notice.decision === 'viewing' ? 'viewing' : 'buying'}{' '}
          <strong className="text-slate-900">{notice.itemTitle}</strong>.
        </p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left">
          <div className="text-[11px] font-medium text-slate-500">
            Reason sent to {notice.recipientLabel}:
          </div>
          <div className="mt-0.5 text-xs font-medium text-slate-900">
            &ldquo;{notice.reason}&rdquo;
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          OK
        </button>
      </div>
    </div>
  );
}
