import { fireEvent, render, screen } from '@testing-library/react';

import { DetailReviewList } from '@/components/detail-review-list';
import type { Review } from '@/types/review';

vi.mock('expo-symbols', () => ({
  SymbolView: () => null,
}));

describe('DetailReviewList', () => {
  const reviews: Review[] = [
    {
      reviewId: 'review-owned-1',
      userId: 'user-a',
      username: 'Owner',
      rating: 5,
      date: 'Dec 1, 2026',
      text: 'Great',
      isOwnedByCurrentUser: true,
    },
    {
      reviewId: 'review-owned-2',
      userId: 'user-a',
      username: 'Owner',
      rating: 4,
      date: 'Dec 2, 2026',
      text: 'Still great',
      isOwnedByCurrentUser: true,
    },
    {
      reviewId: 'review-other',
      userId: 'user-b',
      username: 'Other User',
      rating: 3,
      date: 'Dec 3, 2026',
      text: 'Okay',
      isOwnedByCurrentUser: false,
    },
  ];

  it('shows edit and delete controls only for owned reviews', () => {
    render(<DetailReviewList reviews={reviews} />);

    expect(screen.getAllByLabelText('Edit review')).toHaveLength(2);
    expect(screen.getAllByLabelText('Delete review')).toHaveLength(2);
  });

  it('supports multiple reviews by the same user and routes owner actions', () => {
    const onEditReview = vi.fn();
    const onDeleteReview = vi.fn();

    render(
      <DetailReviewList
        onDeleteReview={onDeleteReview}
        onEditReview={onEditReview}
        reviews={reviews}
      />,
    );

    fireEvent.click(screen.getAllByLabelText('Edit review')[0]);
    fireEvent.click(screen.getAllByLabelText('Delete review')[1]);

    expect(onEditReview).toHaveBeenCalledWith(
      expect.objectContaining({ reviewId: 'review-owned-1' }),
    );
    expect(onDeleteReview).toHaveBeenCalledWith(
      expect.objectContaining({ reviewId: 'review-owned-2' }),
    );
  });
});
