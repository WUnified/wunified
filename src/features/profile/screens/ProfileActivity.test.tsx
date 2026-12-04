import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { ProfileRecentPosts, ProfileStats } from './ProfileActivity';
import type { ProfileSummary } from '../../../lib/db';

const summary: ProfileSummary = {
  listingCount: 3,
  postCount: 2,
  clubCount: 4,
  recentPosts: [
    {
      id: 'post-1',
      title: 'Selling my calculus book',
      body: 'Barely used, highlights only in chapter 2.',
      createdAt: '2026-11-06T18:00:00.000Z',
      commentCount: 3,
    },
    {
      id: 'post-2',
      title: 'Study group?',
      body: 'Anyone for Friday?',
      createdAt: '2026-11-04T18:00:00.000Z',
      commentCount: 0,
    },
  ],
};

describe('ProfileStats', () => {
  it('shows real listing, post and club counts', () => {
    render(<ProfileStats summary={summary} />);

    expect(screen.getByLabelText('3 Listings')).toBeTruthy();
    expect(screen.getByLabelText('2 Posts')).toBeTruthy();
    expect(screen.getByLabelText('4 Clubs')).toBeTruthy();
  });

  it('shows a dash instead of a fake zero while loading', () => {
    render(<ProfileStats summary={null} />);

    expect(screen.getAllByText('–')).toHaveLength(3);
  });
});

describe('ProfileRecentPosts', () => {
  it('lists recent posts with their date and comment count', () => {
    render(<ProfileRecentPosts error={null} loading={false} summary={summary} />);

    expect(screen.getByText('Selling my calculus book')).toBeTruthy();
    expect(screen.getByText('Nov 6 · 3 comments')).toBeTruthy();
    expect(screen.getByText('Nov 4 · No comments yet')).toBeTruthy();
  });

  it('explains where posts come from when there are none', () => {
    render(
      <ProfileRecentPosts error={null} loading={false} summary={{ ...summary, recentPosts: [] }} />,
    );

    expect(screen.getByText('No posts yet')).toBeTruthy();
  });

  it('shows loading and errors instead of an empty profile', () => {
    const { rerender } = render(<ProfileRecentPosts error={null} loading summary={null} />);
    expect(screen.getByLabelText('Loading your posts')).toBeTruthy();

    rerender(
      <ProfileRecentPosts
        error="Failed to load profile activity: offline"
        loading={false}
        summary={null}
      />,
    );
    expect(screen.getByRole('alert').props.children).toBe(
      'Failed to load profile activity: offline',
    );
  });
});
