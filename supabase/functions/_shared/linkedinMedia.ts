// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Shared LinkedIn media upload and post creation utilities.
 *
 * Used by both scheduled-publisher and linkedin-actions edge functions
 * to upload images to LinkedIn and create posts via the Posts API.
 */

// Keep edge-function client permissive (see scheduled-publisher for rationale)
type SupabaseEdgeClient = any

const STORAGE_BUCKET = 'post-images'
const LINKEDIN_API_VERSION = '202601'
const EDGE_FUNCTION_BUILD = '2026-02-23-1'

// --- LinkedIn "little text" reserved character escaping ---
// LinkedIn's commentary field uses the "little" text format which reserves
// these characters: { } | \ * _ ~ @ [ ] ( ) < > #
// ALL reserved characters must be escaped with a backslash for literal use
// (see https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/little-text-format).
// We escape everything EXCEPT # so that hashtags (#word) still work naturally.
const LITTLE_TEXT_RESERVED = /([{}|\\*_~@[\]()<>])/g

function escapeLittleText(text: string): string {
  return text.replace(LITTLE_TEXT_RESERVED, '\\$1')
}

const SUPPORTED_CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
}

/**
 * Download an image from Supabase Storage and return its bytes + content type.
 * Returns null if the file extension is not supported by LinkedIn (JPG/PNG/GIF only).
 */
export async function downloadImageFromStorage(
  supabaseAdmin: SupabaseEdgeClient,
  imagePath: string
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  const ext = imagePath.split('.').pop()?.toLowerCase() ?? ''
  const contentType = SUPPORTED_CONTENT_TYPES[ext]

  if (!contentType) {
    console.warn(`Unsupported image format ".${ext}" for LinkedIn — skipping image upload.`)
    return null
  }

  const { data, error } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .download(imagePath)

  if (error || !data) {
    throw new Error(`Failed to download image from storage: ${error?.message ?? 'unknown error'}`)
  }

  const arrayBuffer = await (data as Blob).arrayBuffer()
  return { bytes: new Uint8Array(arrayBuffer), contentType }
}

/**
 * Upload an image to LinkedIn via the Images API (two-step flow):
 *  1. Initialize upload → get uploadUrl + image URN
 *  2. PUT binary to uploadUrl
 *
 * Returns the LinkedIn image URN (e.g. "urn:li:image:C5610AQ…").
 */
export async function uploadImageToLinkedIn(
  accessToken: string,
  authorUrn: string,
  imageBytes: Uint8Array,
  contentType: string
): Promise<string> {
  // Step 1 — Initialize upload
  const initResponse = await fetch(
    'https://api.linkedin.com/rest/images?action=initializeUpload',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=utf-8',
        'LinkedIn-Version': LINKEDIN_API_VERSION,
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        initializeUploadRequest: { owner: authorUrn },
      }),
    }
  )

  const initBody = await initResponse.json().catch(async () => ({
    raw: await initResponse.text(),
  }))

  if (!initResponse.ok) {
    throw new Error(
      `Failed to upload image to LinkedIn (init): ${JSON.stringify(initBody)}`
    )
  }

  const uploadUrl: string | undefined = initBody?.value?.uploadUrl
  const imageUrn: string | undefined = initBody?.value?.image

  if (!uploadUrl || !imageUrn) {
    throw new Error(
      'LinkedIn initializeUpload response missing uploadUrl or image URN.'
    )
  }

  // Step 2 — Upload binary
  const uploadBytes = new Uint8Array(imageBytes.byteLength)
  uploadBytes.set(imageBytes)

  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': contentType,
    },
    body: new Blob([uploadBytes], { type: contentType }),
  })

  if (!uploadResponse.ok) {
    const uploadError = await uploadResponse.text().catch(() => 'unknown error')
    throw new Error(
      `Failed to upload image to LinkedIn (binary): ${uploadError}`
    )
  }

  return imageUrn
}

export interface CreatePostResult {
  linkedInUrn: string
  escapedCommentaryLength: number
  preEscapeLength: number
}

/**
 * Create a LinkedIn post via the Posts API (`/rest/posts`).
 * Optionally attaches an image if `imageUrn` is provided.
 *
 * Returns the LinkedIn post URN along with character counts for verification.
 */
export async function createLinkedInPost(
  accessToken: string,
  memberId: string,
  text: string,
  imageUrn?: string | null
): Promise<CreatePostResult> {
  const authorUrn = `urn:li:person:${memberId}`

  console.log(`[LinkedIn Publish] build: ${EDGE_FUNCTION_BUILD}, API: ${LINKEDIN_API_VERSION}`)

  // Escape reserved "little text" format characters to prevent LinkedIn
  // from misinterpreting user content as template syntax.
  // Unicode bold/italic characters are preserved — they render as formatted
  // text on LinkedIn (same approach used by Typegrow, AuthoredUp, etc.).
  const commentary = escapeLittleText(text)

  // Validate post-escape length against LinkedIn's 3000 char limit
  const LINKEDIN_MAX_COMMENTARY = 3000
  if (commentary.length > LINKEDIN_MAX_COMMENTARY) {
    throw new Error(
      `Post content is ${commentary.length} characters after formatting, which exceeds LinkedIn's ${LINKEDIN_MAX_COMMENTARY} character limit. Please shorten your post by at least ${commentary.length - LINKEDIN_MAX_COMMENTARY} characters.`
    )
  }

  // Diagnostic logging — content pipeline verification
  const preEscapeLen = text.length
  const preEscapeBytes = new TextEncoder().encode(text).length
  const postEscapeLen = commentary.length
  const postEscapeBytes = new TextEncoder().encode(commentary).length
  console.log(`[LinkedIn Publish] pre-escape: ${preEscapeLen} chars / ${preEscapeBytes} bytes`)
  console.log(`[LinkedIn Publish] post-escape: ${postEscapeLen} chars / ${postEscapeBytes} bytes`)
  console.log(`[LinkedIn Publish] first 500 chars: ${commentary.slice(0, 500)}`)
  if (commentary.length > 500) {
    console.log(`[LinkedIn Publish] last 500 chars: ${commentary.slice(-500)}`)
  }
  console.log(`[LinkedIn Publish] imageUrn: ${imageUrn ?? 'none'}`)

  const payload: Record<string, unknown> = {
    author: authorUrn,
    commentary,
    visibility: 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: 'PUBLISHED',
  }

  if (imageUrn) {
    payload.content = {
      media: { id: imageUrn },
    }
  }

  const jsonBody = JSON.stringify(payload)
  console.log(`[LinkedIn Publish] JSON body length: ${jsonBody.length}`)

  const response = await fetch('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=utf-8',
      'LinkedIn-Version': LINKEDIN_API_VERSION,
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: jsonBody,
  })

  console.log(`[LinkedIn Publish] response status: ${response.status}`)

  if (!response.ok) {
    const errorBody = await response.json().catch(async () => ({
      raw: await response.text(),
    }))
    throw new Error(
      `Failed to publish LinkedIn post: ${JSON.stringify(errorBody)}`
    )
  }

  // Posts API returns 201 with URN in x-restli-id header
  const linkedInUrn = response.headers.get('x-restli-id')

  if (!linkedInUrn) {
    throw new Error('LinkedIn response did not include a post URN.')
  }

  console.log(`[LinkedIn Publish] success — URN: ${linkedInUrn}`)
  return { linkedInUrn, escapedCommentaryLength: commentary.length, preEscapeLength: text.length }
}

export interface PostVerificationResult {
  verified: boolean
  truncated: boolean
  actualLength: number
  expectedLength: number
  truncatedAtChar?: number
  autoDeleted?: boolean
  warning?: string
  error?: string
}

/**
 * Fetch a published post back from LinkedIn and verify the content matches
 * what we sent. If LinkedIn truncated the content, auto-deletes the
 * truncated post and returns a fatal error.
 *
 * @param originalText - The pre-escape text we intended to publish
 * @param escapedCommentaryLength - Length of text after escapeLittleText()
 */
export async function verifyLinkedInPost(
  accessToken: string,
  postUrn: string,
  originalText: string,
  escapedCommentaryLength: number
): Promise<PostVerificationResult> {
  const expectedLength = originalText.length

  try {
    const encodedUrn = encodeURIComponent(postUrn)
    const response = await fetch(
      `https://api.linkedin.com/rest/posts/${encodedUrn}?viewContext=AUTHOR`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Restli-Protocol-Version': '2.0.0',
          'LinkedIn-Version': LINKEDIN_API_VERSION,
        },
      }
    )

    if (!response.ok) {
      const errBody = await response.text().catch(() => 'unknown')
      console.warn(`[LinkedIn Verify] Failed to fetch post ${postUrn}: ${response.status} ${errBody}`)
      return { verified: false, truncated: false, actualLength: -1, expectedLength, warning: `Verification request failed (${response.status})` }
    }

    const post = await response.json()
    const storedCommentary: string = post.commentary ?? ''
    const actualLength = storedCommentary.length

    // LinkedIn may return content with escape backslashes stripped (rendered form)
    // or with escapes intact. We compare against both pre-escape length and a
    // generous lower bound to detect real truncation vs minor formatting differences.
    // Use the SHORTER of pre-escape and stored length to find truncation point.
    const minExpected = Math.min(expectedLength, escapedCommentaryLength)
    const isTruncated = actualLength < (minExpected - 5) // 5-char tolerance for minor formatting diffs

    if (isTruncated) {
      // Find the exact truncation point by comparing character-by-character
      let truncatedAtChar = 0
      const compareLen = Math.min(storedCommentary.length, originalText.length)
      for (let i = 0; i < compareLen; i++) {
        if (storedCommentary[i] !== originalText[i]) break
        truncatedAtChar = i + 1
      }

      console.error(`[LinkedIn Verify] TRUNCATION DETECTED at char ~${truncatedAtChar}`)
      console.error(`[LinkedIn Verify] Expected ${expectedLength} chars (pre-escape) / ${escapedCommentaryLength} chars (post-escape), got ${actualLength} chars`)
      console.error(`[LinkedIn Verify] Content around truncation: "...${originalText.slice(Math.max(0, truncatedAtChar - 60), truncatedAtChar + 60)}..."`)

      // Auto-delete the truncated post from LinkedIn
      let autoDeleted = false
      try {
        const deleteResponse = await fetch(
          `https://api.linkedin.com/rest/posts/${encodedUrn}`,
          {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'LinkedIn-Version': LINKEDIN_API_VERSION,
              'X-Restli-Protocol-Version': '2.0.0',
            },
          }
        )
        autoDeleted = deleteResponse.ok || deleteResponse.status === 404
        console.log(`[LinkedIn Verify] Auto-delete ${autoDeleted ? 'succeeded' : 'FAILED'}: ${postUrn}`)
      } catch (deleteErr) {
        console.error(`[LinkedIn Verify] Auto-delete threw:`, deleteErr)
      }

      const errorMsg = `LinkedIn truncated post content at character ~${truncatedAtChar} (sent ${expectedLength}, stored ${actualLength}). The truncated post was ${autoDeleted ? 'automatically deleted from LinkedIn' : 'NOT deleted — manual cleanup needed'}. Please try publishing again.`

      return {
        verified: false,
        truncated: true,
        actualLength,
        expectedLength,
        truncatedAtChar,
        autoDeleted,
        error: errorMsg,
      }
    }

    console.log(`[LinkedIn Verify] Post verified — ${actualLength} chars stored (expected pre-escape: ${expectedLength}, post-escape: ${escapedCommentaryLength}). URN: ${postUrn}`)
    return { verified: true, truncated: false, actualLength, expectedLength }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unknown error'
    console.warn(`[LinkedIn Verify] Verification threw: ${msg}`)
    return { verified: false, truncated: false, actualLength: -1, expectedLength, warning: `Verification error: ${msg}` }
  }
}

export interface ImageUploadResult {
  imageUrn: string | null
  imageError: string | null
}

/**
 * Helper: attempt to upload a post's image to LinkedIn.
 * Returns a structured result so callers can surface errors to the user
 * instead of silently falling back to text-only.
 */
export async function tryUploadPostImage(
  supabaseAdmin: SupabaseEdgeClient,
  accessToken: string,
  memberId: string,
  imagePath: string | null
): Promise<ImageUploadResult> {
  if (!imagePath) return { imageUrn: null, imageError: null }

  try {
    const imageData = await downloadImageFromStorage(supabaseAdmin, imagePath)
    if (!imageData) {
      const ext = imagePath.split('.').pop()?.toLowerCase() ?? ''
      return { imageUrn: null, imageError: `Unsupported image format ".${ext}" for LinkedIn. Only JPG, PNG, and GIF are supported.` }
    }

    const authorUrn = `urn:li:person:${memberId}`
    const imageUrn = await uploadImageToLinkedIn(
      accessToken,
      authorUrn,
      imageData.bytes,
      imageData.contentType
    )
    return { imageUrn, imageError: null }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown image upload error'
    console.error('Image upload to LinkedIn failed:', message)
    return { imageUrn: null, imageError: message }
  }
}
