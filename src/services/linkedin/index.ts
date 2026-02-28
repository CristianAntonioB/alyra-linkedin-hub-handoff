// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

export {
  getAuthorizationUrl,
  exchangeCodeForTokens,
  exchangeCodeForTeamTokens,
  refreshAccessToken,
  disconnectLinkedInConnection,
  getTeamLinkedInConnection,
  generateState,
  calculateExpiresAt,
  isTokenExpired,
  isOAuthConfigured,
  isLinkedInMaintenanceMode,
  checkTokenHealth,
} from './linkedinAuth'

export {
  syncAllPostAnalytics,
  getLastSyncTime,
  type SyncResult,
} from './analyticsSync'

export {
  processScheduledPosts,
  publishPostNow,
  deletePostFromLinkedIn,
  enableAutoSchedule,
  disableAutoSchedule,
  type ScheduledPostResult,
  type ProcessScheduledPostsResult,
  type DeleteFromLinkedInResult,
} from './schedulingService'

export {
  getLinkedInAppConfig,
  getLinkedInPublicConfig,
  saveLinkedInAppConfig,
  type LinkedInAppConfig,
  type LinkedInPublicConfig,
} from './linkedinAppConfig'
