export type MapMode = 'osm' | 'satellite';
export type BottomTab = 'map' | 'seekers' | 'market' | 'places' | 'referrals' | 'profile';

export interface SearchResult {
  placeId: number;
  displayName: string;
  primaryText: string;
  secondaryText: string;
  lat: number;
  lng: number;
  boundingBox?: [number, number, number, number];
  addresstype?: string;
}

export interface SeekerHistoryItem {
  id: string;
  gigTitle: string;
  date: string;
  area: string;
  clientRating: number;
  clientComment: string;
}

export interface SeekerListing {
  id: string;
  name: string;
  service: string;
  ratePerHour?: number;
  area: string;
  availability: string;
  summary: string;
  avatarUrl?: string;
  initials: string;
  isUserProfile?: boolean;
  rating?: number;
  reviewCount?: number;
  completedGigs?: number;
  experiences?: ExperienceItem[];
  references?: ReferenceItem[];
  history?: SeekerHistoryItem[];
}

export interface MarketItem {
  id: string;
  title: string;
  category: string;
  price: number;
  condition: string;
  area: string;
  sellerName: string;
  sellerContact: string;
  sellerRating: number;
  sellerReviews: number;
  description: string;
  imageUrl?: string;
  forSale?: boolean;
  lat?: number;
  lng?: number;
  sellerReviewHistory?: MarketSellerReview[];
}

export interface MarketSellerReview {
  id: string;
  itemId: string;
  itemTitle: string;
  decision: MarketDecisionType;
  rating: number;
  comment: string;
  date: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  duration: string;
  details: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  relationship: string;
  contact: string;
}

export interface UserProfile {
  avatarUrl: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  trade: string;
  ratePerHour: number | null;
  isLiveForHire: boolean;
  liveLat?: number;
  liveLng?: number;
  experiences: ExperienceItem[];
  references: ReferenceItem[];
  isLocked: boolean;
  isAuthenticated?: boolean;
  authProvider?: 'google' | 'email' | null;
  currencyCode?: string;
  currencySymbol?: string;
}

export type ActiveGigStatus = 'waiting_acceptance' | 'en_route' | 'completed';

export interface ActiveGig {
  id: string;
  seekerId: string;
  seekerName: string;
  seekerService: string;
  seekerAvatarUrl?: string;
  seekerArea: string;
  ratePerHour: number;
  ownerEmail: string;
  status: ActiveGigStatus;
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number; label: string };
  progress: number;
  arrived: boolean;
  ratingGiven?: number;
  commentGiven?: string;
}

export interface CancellationNotice {
  cancelledBy: 'User' | 'Seeker';
  recipientLabel: string;
  reason: string;
  seekerName: string;
  service: string;
}

export type MarketDecisionType = 'viewing' | 'buy';

export interface MarketApplicantRequest {
  id: string;
  itemId: string;
  itemTitle: string;
  itemCategory: string;
  itemPrice: number;
  itemImageUrl?: string;
  itemArea: string;
  sellerName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  decision: MarketDecisionType;
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number; label: string };
}

export interface ActiveMarketNavigation {
  id: string;
  itemId: string;
  itemTitle: string;
  itemPrice: number;
  itemImageUrl?: string;
  sellerName: string;
  buyerName: string;
  decision: MarketDecisionType;
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number; label: string };
  progress: number;
  arrived: boolean;
}

export interface MarketCancellationNotice {
  cancelledBy: 'User' | 'Item Owner';
  recipientLabel: string;
  reason: string;
  itemTitle: string;
  sellerName: string;
  buyerName: string;
  decision: MarketDecisionType;
}

export interface CommunityPlace {
  id: string;
  name: string;
  category: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  rating: number;
  reviewsCount: number;
  description: string;
  hours: string;
  phone?: string;
  verified: boolean;
  tags: string[];
  logoUrl?: string;
}

export interface ReferralRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  date: string;
  status: 'Pending' | 'Joined' | 'Rewarded';
  rewardEarned: number;
  avatarUrl?: string;
  area?: string;
  rating?: number;
  reviewCount?: number;
  summary?: string;
  referredByLink?: string;
  completedActivity?: string;
}

export interface ActiveBusinessNavigation {
  id: string;
  placeId: string;
  name: string;
  category: string;
  address: string;
  phone?: string;
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number; label: string };
  progress: number;
  arrived: boolean;
}
