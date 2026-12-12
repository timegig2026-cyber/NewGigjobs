import { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  DollarSign,
  Gift,
  Mail,
  Search,
  Send,
  Share2,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import type { ReferralRecord, UserProfile } from '../types/app';
import { FloatingToolsWallpaper } from './FloatingToolsWallpaper';

interface ReferralsViewProps {
  referrals: ReferralRecord[];
  onAddReferral: (record: ReferralRecord) => void;
  userProfile: UserProfile;
}

export function ReferralsView({
  referrals,
  onAddReferral,
  userProfile,
}: ReferralsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const currSymbol = userProfile.currencySymbol || '$';
  const referralFilterTabs = useMemo(() => [
    'All Referrals',
    `Rewarded (${currSymbol}25)`,
    'Joined',
    'Pending',
    'Seekers',
    'Market Buyers',
  ], [currSymbol]);

  const [selectedFilter, setSelectedFilter] = useState('All Referrals');
  const [selectedReferral, setSelectedReferral] = useState<ReferralRecord | null>(null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Invite Form State
  const [friendName, setFriendName] = useState('');
  const [friendEmail, setFriendEmail] = useState('');
  const [friendRole, setFriendRole] = useState('Seeker · Casual Gigs');
  const [formError, setFormError] = useState<string | null>(null);
  const [inviteSentToast, setInviteSentToast] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const referralCode = userProfile.fullName.trim()
    ? `WAY-${userProfile.fullName.trim().replace(/\s+/g, '').toUpperCase().slice(0, 8)}`
    : 'WAY-TIMEGIG';
  const referralLink = `https://wayfinder.app/invite/${referralCode}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) {
      setFormError("Please enter your friend's name.");
      return;
    }
    const trimmedEmail = friendEmail.trim();
    if (!trimmedEmail) {
      setFormError('Please enter an email address or mobile phone.');
      return;
    }

    setFormError(null);
    const newRecord: ReferralRecord = {
      id: `ref-${Date.now()}`,
      name: friendName.trim(),
      email: trimmedEmail,
      role: friendRole,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      status: 'Joined',
      rewardEarned: 0,
      area: userProfile.location ? userProfile.location.split(',')[0].trim() : 'Local Area',
      rating: 5.0,
      reviewCount: 1,
      referredByLink: referralLink,
      completedActivity: 'Signed Up via Your Link · 1st Gig Pending',
      summary: `Referred by your link (${referralLink}). Profile initialized for ${friendRole}.`,
    };

    onAddReferral(newRecord);
    setFriendName('');
    setFriendEmail('');
    setInviteSentToast(true);
    window.setTimeout(() => setInviteSentToast(false), 3500);
    setInviteModalOpen(false);
  };

  const totalRewards = referrals.reduce((sum, r) => sum + r.rewardEarned, 0);
  const rewardedCount = referrals.filter((r) => r.status === 'Rewarded').length;

  const filteredReferrals = referrals.filter((record) => {
    // Filter pill check
    if (selectedFilter === `Rewarded (${currSymbol}25)` && record.status !== 'Rewarded') return false;
    if (selectedFilter === 'Joined' && record.status !== 'Joined') return false;
    if (selectedFilter === 'Pending' && record.status !== 'Pending') return false;
    if (selectedFilter === 'Seekers' && !record.role.toLowerCase().includes('seeker')) return false;
    if (selectedFilter === 'Market Buyers' && !record.role.toLowerCase().includes('buyer')) return false;

    // Search query check
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      record.name.toLowerCase().includes(q) ||
      record.role.toLowerCase().includes(q) ||
      (record.area && record.area.toLowerCase().includes(q)) ||
      record.email.toLowerCase().includes(q) ||
      (record.summary && record.summary.toLowerCase().includes(q)) ||
      (record.completedActivity && record.completedActivity.toLowerCase().includes(q))
    );
  });

  return (
    <section
      aria-label="Referrals referred by user link"
      className="absolute inset-0 z-[460] flex flex-col bg-slate-50"
    >
      <FloatingToolsWallpaper />

      {/* Top Search Bar + Share/Invite Action Button (Exact look as SeekersView) */}
      <div className="relative z-10 shrink-0 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2.5">
          <div className="flex flex-1 items-center rounded-full border border-slate-300 bg-slate-50 px-3.5 py-1 focus-within:border-black focus-within:bg-white transition-colors">
            <Search className="h-4 w-4 shrink-0 text-black" />
            <label htmlFor="referrals-search-input" className="sr-only">
              Search referrals by name, service, or area
            </label>
            <input
              id="referrals-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search referrals who used your link..."
              className="min-w-0 flex-1 bg-transparent py-1.5 px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear referral search"
                className="rounded-full p-1 hover:bg-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5 text-black" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setInviteModalOpen(true)}
            title="Invite friends with your link"
            aria-label="Invite friends with your referral link"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black cursor-pointer"
          >
            <Gift className="h-4 w-4 text-black" />
          </button>
        </div>

        {/* Sub-bar: Active Referral Link + Rewards Status */}
        <div className="mx-auto mt-2 flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-semibold text-slate-900">Your Link:</span>
            <span className="font-mono text-slate-700 truncate max-w-[200px] sm:max-w-[280px]">
              {referralLink}
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 font-semibold text-black underline underline-offset-2 hover:text-neutral-700 cursor-pointer shrink-0 ml-1"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 text-black" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-black" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-900 tabular-nums border border-slate-200">
              <Sparkles className="h-3 w-3 text-black" />
              ${totalRewards} Earned ({rewardedCount} Rewarded)
            </span>
          </div>
        </div>

        {/* Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter referrals"
          className="mx-auto mt-2.5 flex w-full max-w-2xl items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {referralFilterTabs.map((tab: string) => {
            const active = selectedFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedFilter(tab)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-black text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-black'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Referrals List (Structured identically to SeekersView) */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto w-full max-w-2xl">
          {inviteSentToast && (
            <div
              role="status"
              className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
            >
              <span>Invite successfully sent and added to your referrals!</span>
              <button
                type="button"
                onClick={() => setInviteSentToast(false)}
                className="text-emerald-900 hover:opacity-75 cursor-pointer"
              >
                <X className="h-3.5 w-3.5 text-black" />
              </button>
            </div>
          )}

          {filteredReferrals.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 space-y-2">
              <p className="font-semibold text-slate-900">
                {searchQuery
                  ? `No referrals match "${searchQuery}".`
                  : 'No referrals found in this category.'}
              </p>
              <p className="text-xs text-slate-500">
                Share your personal link to invite friends, seekers, and marketplace buyers. Both of
                you will get a {currSymbol}25 reward credit on their first gig or purchase.
              </p>
              <button
                type="button"
                onClick={handleCopyLink}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-black px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-white" />
                Copy Your Referral Link
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {filteredReferrals.map((referral) => {
                const isRewarded = referral.status === 'Rewarded';
                const isJoined = referral.status === 'Joined';

                return (
                  <li key={referral.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedReferral(referral)}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3.5">
                        {/* Seeker-Style Avatar */}
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100">
                          {referral.avatarUrl ? (
                            <img
                              src={referral.avatarUrl}
                              alt={`${referral.name} profile`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-6 w-6 text-black" />
                          )}
                        </div>

                        {/* Middle Content */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-slate-900">
                              {referral.name}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-sm font-medium text-slate-800">
                              {referral.role}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-200">
                              <Gift className="h-2.5 w-2.5 text-emerald-800" />
                              Referred by your link
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            {isRewarded ? (
                              <>
                                <span className="font-semibold text-emerald-700 tabular-nums">
                                  +{currSymbol}{referral.rewardEarned} Rewarded
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            ) : isJoined ? (
                              <>
                                <span className="font-medium text-slate-700">
                                  Joined · 1st Gig Pending
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            ) : (
                              <>
                                <span className="font-medium text-slate-500">Invite Pending</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}

                            {typeof referral.rating === 'number' && (
                              <>
                                <span className="inline-flex items-center gap-1 font-medium text-slate-900 tabular-nums">
                                  <Star className="h-3.5 w-3.5 fill-black text-black" />
                                  {referral.rating.toFixed(1)}
                                  {typeof referral.reviewCount === 'number' && (
                                    <span className="text-slate-500 font-normal">
                                      ({referral.reviewCount})
                                    </span>
                                  )}
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}

                            {referral.area && (
                              <>
                                <span>{referral.area}</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}

                            <span>Referred {referral.date}</span>
                          </div>

                          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                            {referral.summary ||
                              `Referred via your link (${referral.referredByLink || referralLink}).`}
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

      {/* Referral Details Modal */}
      {selectedReferral && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="referral-details-title"
          className="fixed inset-0 z-[650] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-black" />
                <h2 id="referral-details-title" className="text-base font-semibold text-slate-900">
                  Referral Details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReferral(null)}
                aria-label="Close modal"
                className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4 text-black" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100">
                  {selectedReferral.avatarUrl ? (
                    <img
                      src={selectedReferral.avatarUrl}
                      alt={selectedReferral.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-7 w-7 text-black" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedReferral.name}</h3>
                  <p className="text-xs text-slate-600">{selectedReferral.role}</p>
                  <p className="text-[11px] text-slate-400">{selectedReferral.email}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Referral Origin:</span>
                  <span className="font-semibold text-emerald-800">
                    Referred via your personal link
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Invite Link Used:</span>
                  <span className="font-mono text-slate-800 truncate max-w-[200px]">
                    {selectedReferral.referredByLink || referralLink}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Date Referred:</span>
                  <span className="font-medium text-slate-900">{selectedReferral.date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Reward Status:</span>
                  <span
                    className={`font-bold ${
                      selectedReferral.status === 'Rewarded'
                        ? 'text-emerald-700'
                        : 'text-slate-700'
                    }`}
                  >
                    {selectedReferral.status === 'Rewarded'
                      ? `+${currSymbol}${selectedReferral.rewardEarned} Rewarded to Balance`
                      : 'Pending First Gig / Purchase'}
                  </span>
                </div>
                {selectedReferral.completedActivity && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Activity:</span>
                    <span className="font-medium text-slate-800">
                      {selectedReferral.completedActivity}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-1">Referral Summary</h4>
                <p className="text-xs text-slate-600 leading-relaxed bg-white border border-slate-200 rounded-xl p-3">
                  {selectedReferral.summary ||
                    'Joined using your personal referral link and registered as an active member of the local Wayfinder community.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReferral(null)}
                className="w-full rounded-xl bg-black py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Friends Modal */}
      {inviteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-friends-title"
          className="fixed inset-0 z-[650] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-black" />
                <h2 id="invite-friends-title" className="text-base font-semibold text-slate-900">
                  Invite Friends with Your Link
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4 text-black" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-900">Your Shareable Link</div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={referralLink}
                    className="min-w-0 flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-800 select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="rounded-lg bg-black px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                  >
                    {copiedLink ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  When someone signs up using your link, they appear in your Referrals list and you
                  both earn {currSymbol}25 upon their first completed gig or purchase.
                </p>
              </div>

              <form onSubmit={handleSendInvite} className="space-y-3">
                <div className="text-xs font-semibold text-slate-900">Or Send a Direct Invite</div>

                <div>
                  <label
                    htmlFor="invite-name"
                    className="block text-[11px] font-medium text-slate-700 mb-1"
                  >
                    Friend&apos;s Full Name
                  </label>
                  <input
                    id="invite-name"
                    type="text"
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="e.g. Liam Foster"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="invite-email"
                    className="block text-[11px] font-medium text-slate-700 mb-1"
                  >
                    Email or Mobile Phone
                  </label>
                  <input
                    id="invite-email"
                    type="text"
                    value={friendEmail}
                    onChange={(e) => setFriendEmail(e.target.value)}
                    placeholder="friend@example.com or (416) 555-0199"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="invite-role"
                    className="block text-[11px] font-medium text-slate-700 mb-1"
                  >
                    Invite As
                  </label>
                  <select
                    id="invite-role"
                    value={friendRole}
                    onChange={(e) => setFriendRole(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-black focus:outline-none"
                  >
                    <option value="Seeker · Casual Gigs & Work Trades">
                      Seeker · Casual Gigs &amp; Work Trades
                    </option>
                    <option value="Market Buyer · Tools & Equipment">
                      Market Buyer · Tools &amp; Equipment
                    </option>
                    <option value="Item Owner · Marketplace Seller">
                      Item Owner · Marketplace Seller
                    </option>
                    <option value="Gig Client · Hiring Local Help">
                      Gig Client · Hiring Local Help
                    </option>
                  </select>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs font-medium text-red-800"
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-black py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5 text-white" />
                  Send Referral Invite
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
