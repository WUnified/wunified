// The database barrel is the feature-facing persistence boundary. Individual
// features import repositories here rather than reaching into Supabase directly.
export {
  ChatRepository,
  ChatRepositoryError,
  chatRepository,
  type ChatConversationDto,
  type ChatLastMessageDto,
  type ChatListingSummaryDto,
  type ChatMessageEvent,
  type ChatSubscriptionStatus,
  type SubscribeChatMessagesOptions,
  type ChatMemberRole,
  type ChatMessageCursor,
  type ChatMessageDto,
  type ChatMessagePage,
  type ChatParticipantDto,
  type ChatRepositoryErrorCode,
  type ChatUserSearchResult,
  type ChatType,
  type CreateClubChatInput,
  type CreateDirectChatInput,
  type CreateGroupChatInput,
  type CreateMarketplaceChatInput,
  type ListChatMessagesOptions,
  type ListChatsOptions,
  type SendChatMessageInput,
} from './chat';
export {
  BoardPostsRepository,
  BoardPostsRepositoryError,
  boardPostsRepository,
  type BoardAuthorDto,
  type BoardCommentDto,
  type BoardPage,
  type BoardPageOptions,
  type BoardPostDto,
  type CreateBoardCommentInput,
  type CreateBoardPostInput,
  type BoardPostsRepositoryErrorCode,
} from './board_posts';
export {
  ClubsRepository,
  clubsRepository,
  type ClubDto,
  type ClubScope,
  type CreateClubInput,
  type ListClubsOptions,
  type UpdateClubInput,
} from './clubs';
export {
  ClubMembershipsRepository,
  clubMembershipsRepository,
  type ClubMemberDto,
  type ClubMembershipDto,
  type ListClubMembersOptions,
  type ManageableMemberRole,
  type ManageableMemberStatus,
  type MyClubMembershipDto,
} from './club_memberships';
export {
  ClubsRepositoryError,
  type ClubPage,
  type ClubPageOptions,
  type ClubsRepositoryErrorCode,
} from './club_shared';
export { deleteCurrentAccount, type OwnedFiles } from './account';
export {
  RECENT_POST_LIMIT,
  fetchProfileSummary,
  type ProfilePostPreview,
  type ProfileSummary,
} from './profileSummary';
export {
  DATA_EXPORT_VERSION,
  exportCurrentUserData,
  type PersonalDataExport,
} from './accountExport';
export {
  fetchCurrentUserProfile,
  fetchProfileByUserId,
  updateCurrentUserProfile,
  type Profile,
} from './profiles';
export {
  StorageRepository,
  storageRepository,
  type ImageUploadProgress,
  type ImageUploadSource,
} from './storage';
export {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_IMAGES_PER_ENTITY,
  StorageRepositoryError,
  buildAvatarPath,
  buildChatMediaPath,
  buildClubImagePath,
  buildOwnedEntityImagePath,
  isRemoteImageUrl,
  parseImageRefs,
  type AllowedImageType,
  type ImageRef,
  type PublicStorageBucket,
  type StorageBucket,
  type StorageRepositoryErrorCode,
  type UploadedImage,
} from './imagePaths';
export {
  ListingsRepository,
  ListingsRepositoryError,
  listingsRepository,
  type CreateListingInput,
  type ListingDto,
  type ListingStatus,
  type ListingSellerDto,
  type ListingsRepositoryErrorCode,
} from './listings';
export {
  ListingReportsRepository,
  ListingReportsError,
  listingReportsRepository,
  type ListingReportDecision,
  type ListingReportDto,
  type ListingReportPageOptions,
  type ListingReportStatus,
  type ListListingReportsOptions,
  type ListingModerationActionDto,
  type ListingReportsErrorCode,
} from './listingReports';
export {
  ContentReportsRepository,
  ContentReportsError,
  contentReportsRepository,
  type ContentModerationActionDto,
  type ContentReportDecision,
  type ContentReportDto,
  type ContentReportStatus,
  type ContentReportsErrorCode,
  type ListContentReportsOptions,
  type ReportableContentType,
} from './contentReports';
export {
  UserModerationRepository,
  UserModerationError,
  userModerationRepository,
  type UserModerationErrorCode,
  type UserModerationHistoryItem,
  type WriteRestriction,
} from './userModeration';
export {
  EventsRepository,
  EventsRepositoryError,
  eventsRepository,
  type EventDto,
  type CreateEventInput,
  type EventRsvpStatus,
  type EventsRepositoryErrorCode,
  type MyEventRsvpDto,
} from './events';
