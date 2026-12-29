import { render, screen } from '@testing-library/react';

import { ReviewEditorForm } from '@/components/review-editor-form';
import type { ReviewDraft } from '@/lib/review-editor';

function createDraft(overrides?: Partial<ReviewDraft>): ReviewDraft {
  return {
    rating: 4,
    reviewText: '',
    image: null,
    ...overrides,
  };
}

describe('ReviewEditorForm', () => {
  const defaultProps = {
    submitLabel: 'Submit Review',
    isSubmitting: false,
    onSelectRating: vi.fn(),
    onChangeReviewText: vi.fn(),
    onPickImage: vi.fn(),
    onRemoveImage: vi.fn(),
    onSubmit: vi.fn(),
  };

  it('shows selected image preview for a newly chosen image', () => {
    render(
      <ReviewEditorForm
        {...defaultProps}
        draft={createDraft({
          image: {
            uri: 'file:///selected.jpg',
            mimeType: 'image/jpeg',
            fileSize: 1024,
          },
        })}
      />,
    );

    expect(screen.getByLabelText('Selected review image preview')).toBeTruthy();
    expect(screen.getByText('Remove Image')).toBeTruthy();
  });

  it('shows saved image preview when editing an existing review', () => {
    render(
      <ReviewEditorForm
        {...defaultProps}
        draft={createDraft({
          image: {
            uri: 'https://signed.example/review.jpg',
            mimeType: null,
            fileSize: null,
          },
        })}
      />,
    );

    expect(screen.getByLabelText('Selected review image preview')).toBeTruthy();
  });

  it('updates preview when replacing image and returns to placeholder after remove', () => {
    const { rerender } = render(
      <ReviewEditorForm
        {...defaultProps}
        draft={createDraft({
          image: {
            uri: 'file:///first.jpg',
            mimeType: 'image/jpeg',
            fileSize: 1024,
          },
        })}
      />,
    );

    rerender(
      <ReviewEditorForm
        {...defaultProps}
        draft={createDraft({
          image: {
            uri: 'file:///replacement.jpg',
            mimeType: 'image/jpeg',
            fileSize: 2048,
          },
        })}
      />,
    );
    expect(screen.getByLabelText('Selected review image preview')).toBeTruthy();

    rerender(<ReviewEditorForm {...defaultProps} draft={createDraft({ image: null })} />);

    expect(screen.queryByLabelText('Selected review image preview')).toBeNull();
    expect(screen.getByText('Upload Image')).toBeTruthy();
  });
});
