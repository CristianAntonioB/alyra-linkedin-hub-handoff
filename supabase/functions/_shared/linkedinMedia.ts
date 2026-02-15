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

// --- Unicode Mathematical Bold/Italic → plain ASCII reverse map ---
// The RichTextEditor uses SMP characters (U+1D400+) for bold/italic formatting.
// LinkedIn's API may mishandle these multi-byte characters, so we strip them
// before sending the commentary field.

const REVERSE_UNICODE = new Map<string, string>()

// Bold A-Z (U+1D400–U+1D419)
for (let i = 0; i < 26; i++) {
  REVERSE_UNICODE.set(String.fromCodePoint(0x1d400 + i), String.fromCharCode(65 + i))
}
// Bold a-z (U+1D41A–U+1D433)
for (let i = 0; i < 26; i++) {
  REVERSE_UNICODE.set(String.fromCodePoint(0x1d41a + i), String.fromCharCode(97 + i))
}
// Bold 0-9 (U+1D7CE–U+1D7D7)
for (let i = 0; i < 10; i++) {
  REVERSE_UNICODE.set(String.fromCodePoint(0x1d7ce + i), String.fromCharCode(48 + i))
}
// Italic A-Z (U+1D434–U+1D44D)
for (let i = 0; i < 26; i++) {
  REVERSE_UNICODE.set(String.fromCodePoint(0x1d434 + i), String.fromCharCode(65 + i))
}
// Italic a-z (U+1D44E–U+1D467, except 'h' which is at U+210E)
for (let i = 0; i < 26; i++) {
  const italic = i === 7
    ? String.fromCodePoint(0x210e)
    : String.fromCodePoint(0x1d44e + i)
  REVERSE_UNICODE.set(italic, String.fromCharCode(97 + i))
}

/**
 * Strip Unicode Mathematical Bold/Italic characters back to plain ASCII.
 * Preserves all other characters (emojis, punctuation, etc.) unchanged.
 */
function stripUnicodeFormatting(text: string): string {
  let result = ''
  for (const char of text) {
    result += REVERSE_UNICODE.get(char) ?? char
  }
  return result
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
  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': contentType,
    },
    body: imageBytes,
  })

  if (!uploadResponse.ok) {
    const uploadError = await uploadResponse.text().catch(() => 'unknown error')
    throw new Error(
      `Failed to upload image to LinkedIn (binary): ${uploadError}`
    )
  }

  return imageUrn
}

/**
 * Create a LinkedIn post via the Posts API (`/rest/posts`).
 * Optionally attaches an image if `imageUrn` is provided.
 *
 * Returns the LinkedIn post URN.
 */
export async function createLinkedInPost(
  accessToken: string,
  memberId: string,
  text: string,
  imageUrn?: string | null
): Promise<string> {
  const authorUrn = `urn:li:person:${memberId}`

  // Strip Unicode Mathematical Bold/Italic back to plain ASCII before sending
  // to LinkedIn — SMP characters may cause their API to truncate content.
  const cleanText = stripUnicodeFormatting(text)

  // Diagnostic logging — content pipeline verification
  const textBytes = new TextEncoder().encode(cleanText).length
  console.log(`[LinkedIn Publish] commentary: ${cleanText.length} chars, ${textBytes} bytes`)
  console.log(`[LinkedIn Publish] first 200 chars: ${cleanText.slice(0, 200)}`)
  if (cleanText.length > 200) {
    console.log(`[LinkedIn Publish] last 200 chars: ${cleanText.slice(-200)}`)
  }
  console.log(`[LinkedIn Publish] imageUrn: ${imageUrn ?? 'none'}`)

  const payload: Record<string, unknown> = {
    author: authorUrn,
    commentary: cleanText,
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
  return linkedInUrn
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
