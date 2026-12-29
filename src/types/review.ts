export type ReviewRating = number;

export type ReviewImage =
  | {
      kind: 'fallback';
      accessibilityLabel: string;
    }
  | {
      kind: 'uri';
      accessibilityLabel: string;
      uri: string;
    };

export type Review = {
  reviewId: string;
  userId?: string;
  imagePath?: string | null;
  username: string;
  rating: ReviewRating;
  text?: string;
  date: string;
  image?: ReviewImage;
  isOwnedByCurrentUser?: boolean;
};
