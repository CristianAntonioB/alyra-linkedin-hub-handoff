// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

export {
  getAIConfig,
  isAIConfigured,
  getAIConfigStatus,
  saveAIConfig,
  generateContent,
  generateHooks,
  generateCTAs,
  generateRepurpose,
  generateHashtagSuggestions,
  checkAIQuota,
  extractURLContext,
  generateContentWithContext,
  type AIConfigStatus,
} from './aiService'

export {
  buildSystemContext,
  saveChatMessage,
  loadChatHistory,
  linkChatSessionToPost,
  sendChatMessage,
  extractApplicableContent,
  type ChatContext,
  type ExtractedContent,
} from './chatService'

export {
  getVoiceProfile,
  analyzeVoice,
  saveVoiceProfile,
  formatVoiceForPrompt,
} from './voiceService'

export {
  generateRemixContent,
  buildRemixPrompt,
  REMIX_MODES,
  type RemixMode,
  type RemixModeInfo,
} from './remixService'
