import { useState } from 'react';
import { AlertCircle, Award, CheckCircle2, Star, X } from 'lucide-react';
import type { CancellationNotice } from '../types/app';

interface RateSeekerModalProps {
  seekerName: string;
  service: string;
  onSubmit: (rating: number, comment: string) => void;
  onClose: () => void;
}

export function RateSeekerModal({
  seekerName,
  service,
  onSubmit,
  onClose,
}: RateSeekerModalProps) {
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');

  const displayRating = hoveredRating ?? selectedRating;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(
      selectedRating,
      comment.trim() || `Completed ${service} cleanly and on time.`
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-seeker-title"
      className="fixed inset-0 z-[700] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h2 id="rate-seeker-title" className="text-base font-semibold text-slate-900">
            Rate {seekerName}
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
          <p className="text-xs text-slate-600">
            Gig completed for <strong className="text-slate-900">{service}</strong>. Give {seekerName} a star rating:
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
                  className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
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
              htmlFor="gig-rating-comment"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Review Note (Optional)
            </label>
            <textarea
              id="gig-rating-comment"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share how the gig went..."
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

interface ThankYouModalProps {
  seekerName: string;
  rating: number;
  onContinue: () => void;
}

export function ThankYouRatingModal({
  seekerName,
  rating,
  onContinue,
}: ThankYouModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="thankyou-rating-title"
      className="fixed inset-0 z-[710] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
          <CheckCircle2 className="h-7 w-7 text-black" />
        </div>
        <h2 id="thankyou-rating-title" className="mt-4 text-lg font-bold text-slate-900">
          Thank You!
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Thank you for rating <strong className="text-slate-900">{seekerName}</strong> with{' '}
          <strong className="text-slate-900 tabular-nums">{rating}</strong>{' '}
          {rating === 1 ? 'star' : 'stars'}.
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

interface SeekerCongratsModalProps {
  seekerName: string;
  service: string;
  rating: number;
  onClose: () => void;
}

export function SeekerCongratsModal({
  seekerName,
  service,
  rating,
  onClose,
}: SeekerCongratsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="seeker-congrats-title"
      className="fixed inset-0 z-[720] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
          <Award className="h-7 w-7 text-black" />
        </div>
        <h2 id="seeker-congrats-title" className="mt-4 text-lg font-bold text-slate-900">
          Congratulations, {seekerName}!
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          You completed the <strong className="text-slate-900">{service}</strong> gig and received a{' '}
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

interface CancelNavigationModalProps {
  seekerName: string;
  service: string;
  defaultRole: 'User' | 'Seeker';
  onConfirmCancel: (cancelledBy: 'User' | 'Seeker', reason: string) => void;
  onClose: () => void;
}

const CANCEL_PRESETS_USER = [
  'Schedule changed',
  'Entered wrong destination',
  'No longer need this gig',
];

const CANCEL_PRESETS_SEEKER = [
  'Unable to reach location',
  'Traffic or route delay',
  'Emergency came up',
];

export function CancelNavigationModal({
  seekerName,
  service,
  defaultRole,
  onConfirmCancel,
  onClose,
}: CancelNavigationModalProps) {
  const [cancelledBy, setCancelledBy] = useState<'User' | 'Seeker'>(defaultRole);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const presets = cancelledBy === 'User' ? CANCEL_PRESETS_USER : CANCEL_PRESETS_SEEKER;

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
      aria-labelledby="cancel-nav-title"
      className="fixed inset-0 z-[700] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-black" />
            <h2 id="cancel-nav-title" className="text-base font-semibold text-slate-900">
              Cancel Navigation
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
          <p className="text-xs text-slate-600">
            Cancelling active navigation for <strong className="text-slate-900">{service}</strong> with{' '}
            <strong className="text-slate-900">{seekerName}</strong>. A reason must be sent to the other party.
          </p>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-1.5">Cancelling as</div>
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
                User (Gig Owner)
              </button>
              <button
                type="button"
                onClick={() => setCancelledBy('Seeker')}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  cancelledBy === 'Seeker'
                    ? 'bg-white text-black shadow-xs'
                    : 'text-slate-600 hover:text-black'
                }`}
              >
                Seeker ({seekerName.split(' ')[0]})
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-1.5">Quick Reasons</div>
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
              htmlFor="cancel-nav-reason"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Reason to send to {cancelledBy === 'User' ? seekerName : 'User'} (Required)
            </label>
            <textarea
              id="cancel-nav-reason"
              rows={2}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim()) setError(null);
              }}
              placeholder="Explain why navigation is being cancelled..."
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

interface CancellationNoticeModalProps {
  notice: CancellationNotice;
  onClose: () => void;
}

export function CancellationNoticeModal({
  notice,
  onClose,
}: CancellationNoticeModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-notice-title"
      className="fixed inset-0 z-[715] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-black bg-slate-100">
          <AlertCircle className="h-7 w-7 text-black" />
        </div>
        <h2 id="cancel-notice-title" className="mt-4 text-lg font-bold text-slate-900">
          Navigation Cancelled
        </h2>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          Cancelled by{' '}
          <strong className="text-slate-900">
            {notice.cancelledBy === 'Seeker' ? notice.seekerName : 'User'}
          </strong>{' '}
          for <strong className="text-slate-900">{notice.service}</strong>.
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
