import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  createCommunityComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  loadCommunityPosts,
} from './api';
import type { CommunityComment, CommunityPost } from './types';
import { boardPostsRepository, storageRepository } from '../../lib/db';

jest.mock('../../lib/db', () => ({
  boardPostsRepository: {
    listPosts: jest.fn(),
    listComments: jest.fn(),
    createPost: jest.fn(),
    createComment: jest.fn(),
    deletePost: jest.fn(),
    deleteComment: jest.fn(),
  },
  storageRepository: { remove: jest.fn() },
}));

const repository = jest.mocked(boardPostsRepository);
const storage = jest.mocked(storageRepository);

const post: CommunityPost = {
  id: 'post-1',
  authorId: 'user-1',
  title: 'Campus swap',
  body: 'Anyone interested?',
  images: [],
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
  commentCount: 0,
  author: {
    userId: 'user-1',
    username: 'shockers',
    displayName: 'Shocker',
    avatar: null,
    wsuVerified: true,
  },
};

const comment: CommunityComment = {
  id: 'comment-1',
  postId: 'post-1',
  authorId: 'user-2',
  body: 'I am interested.',
  createdAt: '2026-10-01T12:30:00.000Z',
  updatedAt: '2026-10-01T12:30:00.000Z',
  author: null,
};

describe('community API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a post without accepting author identity from the feature input', async () => {
    repository.createPost.mockResolvedValue(post);

    await expect(
      createCommunityPost({ title: 'Campus swap', body: 'Anyone interested?' }),
    ).resolves.toBe(post);
    expect(repository.createPost.mock.calls).toEqual([
      [{ title: 'Campus swap', body: 'Anyone interested?' }],
    ]);
  });

  it('maps the comment post ID to the database contract', async () => {
    repository.createComment.mockResolvedValue(comment);

    await expect(
      createCommunityComment({ postId: 'post-1', body: 'I am interested.' }),
    ).resolves.toBe(comment);
    expect(repository.createComment.mock.calls).toEqual([
      [{ post_id: 'post-1', body: 'I am interested.' }],
    ]);
  });

  it('adds feature context to query errors', async () => {
    repository.listPosts.mockRejectedValue(new Error('network unavailable'));

    await expect(loadCommunityPosts()).rejects.toThrow(
      'Failed to load community posts: network unavailable',
    );
  });

  it('deletes a post and cleans up its photos', async () => {
    repository.deletePost.mockResolvedValue(undefined);
    storage.remove.mockResolvedValue(undefined);
    const withPhoto: CommunityPost = {
      ...post,
      images: [{ path: 'user-1/post-1/a.jpg', contentType: 'image/jpeg' }],
    };

    await deleteCommunityPost(withPhoto);

    expect(repository.deletePost.mock.calls).toEqual([['post-1']]);
    expect(storage.remove.mock.calls).toEqual([['post-images', ['user-1/post-1/a.jpg']]]);
  });

  it('still reports a post as deleted when photo cleanup fails', async () => {
    repository.deletePost.mockResolvedValue(undefined);
    storage.remove.mockRejectedValue(new Error('storage down'));

    await expect(deleteCommunityPost(post)).resolves.toBeUndefined();
  });

  it('names the operation when a delete fails and keeps the photos', async () => {
    repository.deletePost.mockRejectedValue(new Error('not yours to delete'));

    await expect(deleteCommunityPost(post)).rejects.toThrow(
      'Failed to delete community post: not yours to delete',
    );
    expect(storage.remove.mock.calls).toEqual([]);
  });

  it('deletes a comment by ID', async () => {
    repository.deleteComment.mockResolvedValue(undefined);

    await deleteCommunityComment('comment-1');

    expect(repository.deleteComment.mock.calls).toEqual([['comment-1']]);
  });
});
