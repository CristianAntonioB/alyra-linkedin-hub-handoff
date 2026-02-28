// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Knowledge Base Service
 *
 * CRUD operations and file management for knowledge base items.
 * Items include text snippets, files, images, and links used as
 * contextual material for AI-powered LinkedIn post generation.
 */

import { supabase } from '@/lib/supabase'
import type {
  KnowledgeBaseItem,
  KnowledgeBaseItemInsert,
  KnowledgeBaseItemUpdate,
  KBItemType,
} from '@/lib/types'

const TABLE = 'knowledge_base_items'
const BUCKET = 'knowledge-base'

// ============================================
// Fetch Operations
// ============================================

/**
 * Fetch all knowledge base items with optional filtering.
 */
export async function fetchKBItems(filters?: {
  itemType?: KBItemType
  tags?: string[]
  search?: string
  limit?: number
  offset?: number
}): Promise<KnowledgeBaseItem[]> {
  let query = supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })

  if (filters?.itemType) {
    query = query.eq('item_type', filters.itemType)
  }

  if (filters?.tags && filters.tags.length > 0) {
    query = query.contains('tags', filters.tags)
  }

  if (filters?.search) {
    const term = `%${filters.search}%`
    query = query.or(`title.ilike.${term},description.ilike.${term}`)
  }

  const pageSize = Math.min(Math.max(filters?.limit ?? 100, 1), 200)
  const pageOffset = Math.max(filters?.offset ?? 0, 0)
  query = query.range(pageOffset, pageOffset + pageSize - 1)

  const { data, error } = await query

  if (error) throw error
  return data as KnowledgeBaseItem[]
}

/**
 * Fetch a single knowledge base item by ID.
 */
export async function fetchKBItem(id: string): Promise<KnowledgeBaseItem> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as KnowledgeBaseItem
}

// ============================================
// Mutation Operations
// ============================================

/**
 * Create a new knowledge base item.
 */
export async function createKBItem(item: KnowledgeBaseItemInsert): Promise<KnowledgeBaseItem> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert([item])
    .select()
    .single()

  if (error) throw error
  return data as KnowledgeBaseItem
}

/**
 * Update an existing knowledge base item.
 */
export async function updateKBItem(
  id: string,
  updates: KnowledgeBaseItemUpdate
): Promise<KnowledgeBaseItem> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as KnowledgeBaseItem
}

/**
 * Delete a knowledge base item. If a file path is provided,
 * also removes the file from Supabase Storage.
 */
export async function deleteKBItem(id: string, filePath?: string | null): Promise<void> {
  // Delete the file from storage first (if applicable)
  if (filePath) {
    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .remove([filePath])

    if (storageError) {
      console.error('Failed to delete file from storage:', storageError)
    }
  }

  const { error } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============================================
// File Operations
// ============================================

/**
 * Upload a file to Supabase Storage in the knowledge-base bucket.
 * Returns the storage path for the uploaded file.
 */
export async function uploadKBFile(file: File, userId: string): Promise<string> {
  const filePath = `${userId}/${Date.now()}-${file.name}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file)

  if (error) throw error
  return filePath
}

/**
 * Generate a signed URL for downloading or previewing a file.
 * URL expires after 1 hour (3600 seconds).
 */
export async function getKBFileUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 3600)

  if (error) throw error
  return data.signedUrl
}

// ============================================
// Favorites
// ============================================

/**
 * Fetch the current user's favorite KB item IDs.
 */
export async function fetchFavorites(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('kb_favorites')
    .select('item_id')
    .eq('user_id', userId)

  if (error) throw error
  return (data ?? []).map((row) => row.item_id)
}

/**
 * Add a KB item to the current user's favorites.
 */
export async function addFavorite(userId: string, itemId: string): Promise<void> {
  const { error } = await supabase
    .from('kb_favorites')
    .insert({ user_id: userId, item_id: itemId })

  if (error) throw error
}

/**
 * Remove a KB item from the current user's favorites.
 */
export async function removeFavorite(userId: string, itemId: string): Promise<void> {
  const { error } = await supabase
    .from('kb_favorites')
    .delete()
    .eq('user_id', userId)
    .eq('item_id', itemId)

  if (error) throw error
}

// ============================================
// Search
// ============================================

/**
 * Search knowledge base items by title or description.
 */
export async function searchKBItems(query: string): Promise<KnowledgeBaseItem[]> {
  const term = `%${query}%`

  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .or(`title.ilike.${term},description.ilike.${term}`)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as KnowledgeBaseItem[]
}
