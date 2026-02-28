// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

type NoWrite = Record<string, never>
// Database types for Supabase
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: {
          id: string
          email: string
          name: string
          role_id?: string
          avatar_url?: string | null
          first_name?: string | null
          last_name?: string | null
          nickname?: string | null
          onboarding_completed?: boolean
          notification_prefs?: NotificationPrefs
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string
          role_id?: string
          avatar_url?: string | null
          first_name?: string | null
          last_name?: string | null
          nickname?: string | null
          onboarding_completed?: boolean
          notification_prefs?: NotificationPrefs
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      custom_roles: {
        Row: CustomRole
        Insert: {
          id?: string
          name: string
          description?: string | null
          permissions?: RolePermissions
          is_owner_role?: boolean
          color?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          description?: string | null
          permissions?: RolePermissions
          is_owner_role?: boolean
          color?: string
          updated_at?: string
        }
        Relationships: []
      }
      branding_config: {
        Row: BrandingConfig
        Insert: {
          id?: string
          app_name?: string
          tagline?: string
          footer_text?: string
          logo_url?: string | null
          welcome_heading?: string
          welcome_subtitle?: string
          feature_highlights?: FeatureHighlight[]
          gradient_start?: string
          gradient_end?: string
          accent_color?: string
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          app_name?: string
          tagline?: string
          footer_text?: string
          logo_url?: string | null
          welcome_heading?: string
          welcome_subtitle?: string
          feature_highlights?: FeatureHighlight[]
          gradient_start?: string
          gradient_end?: string
          accent_color?: string
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: PlatformSettings
        Insert: {
          id?: string
          registration_mode?: RegistrationMode
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          registration_mode?: RegistrationMode
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      invitations: {
        Row: Invitation
        Insert: {
          id?: string
          email: string
          role_id?: string
          invited_by: string
          status?: InvitationStatus
          expires_at?: string
          accepted_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          email?: string
          role_id?: string
          status?: InvitationStatus
          expires_at?: string
          accepted_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: Post
        Insert: {
          id?: string
          post_date: string
          scheduled_time?: string | null
          timezone?: string
          topic: string
          hook?: string | null
          content_body?: string | null
          content_pillar_id?: number | null
          post_type_id?: number | null
          growth_loop_stage?: number | null
          cta_type?: CTAType | null
          cta_link?: string | null
          lead_magnet_id?: string | null
          target_audience_id?: number | null
          draft_link?: string | null
          status?: PostStatus
          owner_id?: string | null
          notes?: string | null
          approved_by?: string | null
          approved_at?: string | null
          experiment_tag?: string | null
          linkedin_post_urn?: string | null
          posted_at?: string | null
          // Phase 5 fields
          auto_schedule_enabled?: boolean
          linkedin_post_content?: string | null
          post_failure_reason?: string | null
          // Phase 28 fields
          ai_chat_session_id?: string | null
          framework_id?: string | null
          // Phase 29 fields
          image_path?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          post_date?: string
          scheduled_time?: string | null
          timezone?: string
          topic?: string
          hook?: string | null
          content_body?: string | null
          content_pillar_id?: number | null
          post_type_id?: number | null
          growth_loop_stage?: number | null
          cta_type?: CTAType | null
          cta_link?: string | null
          lead_magnet_id?: string | null
          target_audience_id?: number | null
          draft_link?: string | null
          status?: PostStatus
          owner_id?: string | null
          notes?: string | null
          approved_by?: string | null
          approved_at?: string | null
          experiment_tag?: string | null
          linkedin_post_urn?: string | null
          posted_at?: string | null
          // Phase 5 fields
          auto_schedule_enabled?: boolean
          linkedin_post_content?: string | null
          post_failure_reason?: string | null
          // Phase 28 fields
          ai_chat_session_id?: string | null
          framework_id?: string | null
          // Phase 29 fields
          image_path?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'posts_content_pillar_id_fkey'
            columns: ['content_pillar_id']
            isOneToOne: false
            referencedRelation: 'content_pillars'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'posts_post_type_id_fkey'
            columns: ['post_type_id']
            isOneToOne: false
            referencedRelation: 'post_types'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'posts_growth_loop_stage_fkey'
            columns: ['growth_loop_stage']
            isOneToOne: false
            referencedRelation: 'growth_loop_stages'
            referencedColumns: ['stage_number']
          },
          {
            foreignKeyName: 'posts_lead_magnet_id_fkey'
            columns: ['lead_magnet_id']
            isOneToOne: false
            referencedRelation: 'lead_magnets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'posts_target_audience_id_fkey'
            columns: ['target_audience_id']
            isOneToOne: false
            referencedRelation: 'target_audiences'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'posts_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'posts_approved_by_fkey'
            columns: ['approved_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      status_history: {
        Row: StatusHistoryEntry
        Insert: {
          id?: string
          post_id?: string | null
          previous_status?: PostStatus | null
          new_status: PostStatus
          changed_by?: string | null
          notes?: string | null
          changed_at?: string
        }
        Update: NoWrite
        Relationships: [
          {
            foreignKeyName: 'status_history_post_id_fkey'
            columns: ['post_id']
            isOneToOne: false
            referencedRelation: 'posts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'status_history_changed_by_fkey'
            columns: ['changed_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      growth_loop_stages: {
        Row: GrowthLoopStage
        Insert: {
          id?: number
          stage_number: number
          stage_name: string
          alyra_translation: string
          cadence?: string | null
          primary_kpi?: string | null
          owner?: string | null
          description?: string | null
          sort_order?: number
          is_active?: boolean
        }
        Update: {
          stage_number?: number
          stage_name?: string
          alyra_translation?: string
          cadence?: string | null
          primary_kpi?: string | null
          owner?: string | null
          description?: string | null
          sort_order?: number
          is_active?: boolean
        }
        Relationships: []
      }
      content_pillars: {
        Row: ContentPillar
        Insert: {
          id?: number
          name: string
          description?: string | null
          color?: string | null
          sort_order?: number
          is_active?: boolean
        }
        Update: {
          name?: string
          description?: string | null
          color?: string | null
          sort_order?: number
          is_active?: boolean
        }
        Relationships: []
      }
      post_types: {
        Row: PostType
        Insert: {
          id?: number
          name: string
          description?: string | null
          structure_template?: string | null
          sort_order?: number
          is_active?: boolean
        }
        Update: {
          name?: string
          description?: string | null
          structure_template?: string | null
          sort_order?: number
          is_active?: boolean
        }
        Relationships: []
      }
      cta_types: {
        Row: CTATypeRecord
        Insert: {
          id?: number
          name: string
          label: string
          description?: string | null
          example_copy?: string | null
          best_for?: string | null
          sort_order?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          label?: string
          description?: string | null
          example_copy?: string | null
          best_for?: string | null
          sort_order?: number
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      target_audiences: {
        Row: TargetAudience
        Insert: {
          id?: number
          name: string
          description?: string | null
          sort_order?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          description?: string | null
          sort_order?: number
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      strategy_category_config: {
        Row: StrategyCategoryConfig
        Insert: {
          id?: number
          category_key: string
          label: string
          is_visible?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          category_key?: string
          label?: string
          is_visible?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      lead_magnets: {
        Row: LeadMagnet
        Insert: {
          id?: string
          magnet_id: string
          name: string
          target_persona?: string | null
          promise?: string | null
          format?: 'PDF' | 'Video' | 'Template' | 'Checklist' | 'Other' | null
          cta_copy?: string | null
          landing_page_url?: string | null
          owner_id?: string | null
          status?: 'Drafting' | 'Ready' | 'Active' | 'Retired'
          launch_date?: string | null
          total_optins?: number
          created_at?: string
        }
        Update: {
          id?: string
          magnet_id?: string
          name?: string
          target_persona?: string | null
          promise?: string | null
          format?: 'PDF' | 'Video' | 'Template' | 'Checklist' | 'Other' | null
          cta_copy?: string | null
          landing_page_url?: string | null
          owner_id?: string | null
          status?: 'Drafting' | 'Ready' | 'Active' | 'Retired'
          launch_date?: string | null
          total_optins?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'lead_magnets_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      // Analytics tables (Phase 4)
      linkedin_connections: {
        Row: LinkedInConnection
        Insert: {
          id?: string
          profile_id: string
          linkedin_member_id: string
          access_token: string
          refresh_token?: string | null
          token_expires_at: string
          scopes: string[]
          is_active?: boolean
          is_team_connection?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          linkedin_member_id?: string
          access_token?: string
          refresh_token?: string | null
          token_expires_at?: string
          scopes?: string[]
          is_active?: boolean
          is_team_connection?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'linkedin_connections_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      linkedin_app_config: {
        Row: {
          id: string
          client_id: string
          client_secret_encrypted: string
          redirect_uri: string
          configured_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          client_id: string
          client_secret_encrypted: string
          redirect_uri: string
          configured_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          client_secret_encrypted?: string
          redirect_uri?: string
          configured_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'linkedin_app_config_configured_by_fkey'
            columns: ['configured_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      post_analytics: {
        Row: PostAnalytics
        Insert: {
          id?: string
          post_id: string
          linkedin_post_urn?: string | null
          impressions?: number
          reach?: number
          reactions_total?: number
          comments_count?: number
          reposts_count?: number
          clicks_total?: number
          reactions_breakdown?: ReactionsBreakdown
          engagement_rate?: number | null
          synced_at?: string
          sync_source?: 'linkedin_api' | 'manual'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          linkedin_post_urn?: string | null
          impressions?: number
          reach?: number
          reactions_total?: number
          comments_count?: number
          reposts_count?: number
          clicks_total?: number
          reactions_breakdown?: ReactionsBreakdown
          engagement_rate?: number | null
          synced_at?: string
          sync_source?: 'linkedin_api' | 'manual'
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'post_analytics_post_id_fkey'
            columns: ['post_id']
            isOneToOne: true
            referencedRelation: 'posts'
            referencedColumns: ['id']
          },
        ]
      }
      analytics_history: {
        Row: AnalyticsHistoryEntry
        Insert: {
          id?: string
          post_id: string
          snapshot_date: string
          impressions?: number
          reactions_total?: number
          comments_count?: number
          engagement_rate?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          snapshot_date?: string
          impressions?: number
          reactions_total?: number
          comments_count?: number
          engagement_rate?: number | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'analytics_history_post_id_fkey'
            columns: ['post_id']
            isOneToOne: false
            referencedRelation: 'posts'
            referencedColumns: ['id']
          },
        ]
      }
      sync_logs: {
        Row: SyncLog
        Insert: {
          id?: string
          profile_id?: string | null
          sync_type: 'full' | 'incremental' | 'single_post'
          status: 'pending' | 'running' | 'completed' | 'failed'
          posts_synced?: number
          error_message?: string | null
          started_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          profile_id?: string | null
          sync_type?: 'full' | 'incremental' | 'single_post'
          status?: 'pending' | 'running' | 'completed' | 'failed'
          posts_synced?: number
          error_message?: string | null
          started_at?: string
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sync_logs_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      // Phase 5 Tables
      conversations: {
        Row: Conversation
        Insert: {
          id?: string
          profile_id: string
          contact_name: string
          contact_linkedin_url?: string | null
          contact_company?: string | null
          source_post_id?: string | null
          source_type?: ConversationSource | null
          stage?: ConversationStage
          notes?: string | null
          next_action?: string | null
          next_action_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          contact_name?: string
          contact_linkedin_url?: string | null
          contact_company?: string | null
          source_post_id?: string | null
          source_type?: ConversationSource | null
          stage?: ConversationStage
          notes?: string | null
          next_action?: string | null
          next_action_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'conversations_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'conversations_source_post_id_fkey'
            columns: ['source_post_id']
            isOneToOne: false
            referencedRelation: 'posts'
            referencedColumns: ['id']
          },
        ]
      }
      direct_messages: {
        Row: DirectMessage
        Insert: {
          id?: string
          conversation_id: string
          direction: MessageDirection
          message_text?: string | null
          sent_at: string
          logged_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          direction?: MessageDirection
          message_text?: string | null
          sent_at?: string
          logged_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'direct_messages_conversation_id_fkey'
            columns: ['conversation_id']
            isOneToOne: false
            referencedRelation: 'conversations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'direct_messages_logged_by_fkey'
            columns: ['logged_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      calls: {
        Row: Call
        Insert: {
          id?: string
          conversation_id: string
          call_type?: CallType | null
          scheduled_at?: string | null
          completed_at?: string | null
          duration_minutes?: number | null
          outcome?: string | null
          notes?: string | null
          logged_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          call_type?: CallType | null
          scheduled_at?: string | null
          completed_at?: string | null
          duration_minutes?: number | null
          outcome?: string | null
          notes?: string | null
          logged_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'calls_conversation_id_fkey'
            columns: ['conversation_id']
            isOneToOne: false
            referencedRelation: 'conversations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'calls_logged_by_fkey'
            columns: ['logged_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      hook_templates: {
        Row: HookTemplate
        Insert: {
          id?: string
          category: string
          template_text: string
          example_usage?: string | null
          performance_score?: number | null
          times_used?: number
          is_active?: boolean
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          category?: string
          template_text?: string
          example_usage?: string | null
          performance_score?: number | null
          times_used?: number
          is_active?: boolean
          created_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'hook_templates_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      prompt_templates: {
        Row: PromptTemplate
        Insert: {
          id?: string
          name: string
          description?: string | null
          prompt_text: string
          category?: string | null
          variables?: string[]
          is_active?: boolean
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          prompt_text?: string
          category?: string | null
          variables?: string[]
          is_active?: boolean
          created_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'prompt_templates_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      ai_generation_config: {
        Row: AIGenerationConfig
        Insert: {
          id?: string
          profile_id: string
          provider?: AIProvider
          api_key_encrypted?: string | null
          model_preference?: string
          is_enabled?: boolean
          web_research_enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          provider?: AIProvider
          api_key_encrypted?: string | null
          model_preference?: string
          is_enabled?: boolean
          web_research_enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'ai_generation_config_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      repurpose_suggestions: {
        Row: RepurposeSuggestion
        Insert: {
          id?: string
          source_post_id: string
          suggested_format: RepurposeFormat
          suggested_angle?: string | null
          ai_generated_outline?: string | null
          status?: RepurposeStatus
          result_post_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          source_post_id?: string
          suggested_format?: RepurposeFormat
          suggested_angle?: string | null
          ai_generated_outline?: string | null
          status?: RepurposeStatus
          result_post_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'repurpose_suggestions_source_post_id_fkey'
            columns: ['source_post_id']
            isOneToOne: false
            referencedRelation: 'posts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'repurpose_suggestions_result_post_id_fkey'
            columns: ['result_post_id']
            isOneToOne: false
            referencedRelation: 'posts'
            referencedColumns: ['id']
          },
        ]
      }
      // Phase 7 Tables
      post_comments: {
        Row: PostComment
        Insert: {
          id?: string
          post_id: string
          author_id: string
          parent_comment_id?: string | null
          body: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          author_id?: string
          parent_comment_id?: string | null
          body?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'post_comments_post_id_fkey'
            columns: ['post_id']
            isOneToOne: false
            referencedRelation: 'posts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'post_comments_author_id_fkey'
            columns: ['author_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'post_comments_parent_comment_id_fkey'
            columns: ['parent_comment_id']
            isOneToOne: false
            referencedRelation: 'post_comments'
            referencedColumns: ['id']
          },
        ]
      }
      notifications: {
        Row: Notification
        Insert: {
          id?: string
          recipient_id: string
          type: NotificationType
          entity_type: NotificationEntityType
          entity_id: string
          message: string
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          recipient_id?: string
          type?: NotificationType
          entity_type?: NotificationEntityType
          entity_id?: string
          message?: string
          is_read?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_recipient_id_fkey'
            columns: ['recipient_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      audit_log: {
        Row: AuditLogEntry
        Insert: NoWrite
        Update: NoWrite
        Relationships: [
          {
            foreignKeyName: 'audit_log_actor_id_fkey'
            columns: ['actor_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      // Phase 8 tables
      ai_usage_metrics: {
        Row: AIUsageMetric
        Insert: AIUsageMetricInsert
        Update: never
        Relationships: [
          {
            foreignKeyName: 'ai_usage_metrics_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      ai_quota_usage: {
        Row: AIQuotaUsage
        Insert: AIQuotaUsageInsert
        Update: AIQuotaUsageUpdate
        Relationships: [
          {
            foreignKeyName: 'ai_quota_usage_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      tavily_usage: {
        Row: TavilyUsage
        Insert: TavilyUsageInsert
        Update: TavilyUsageUpdate
        Relationships: [
          {
            foreignKeyName: 'tavily_usage_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      workflow_preferences: {
        Row: WorkflowPreference
        Insert: WorkflowPreferenceInsert
        Update: WorkflowPreferenceUpdate
        Relationships: [
          {
            foreignKeyName: 'workflow_preferences_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      // Knowledge Base table
      knowledge_base_items: {
        Row: KnowledgeBaseItem
        Insert: KnowledgeBaseItemInsert & { id?: string; created_at?: string; updated_at?: string }
        Update: KnowledgeBaseItemUpdate & { id?: string; created_at?: string; updated_at?: string }
        Relationships: [
          {
            foreignKeyName: 'knowledge_base_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      // Knowledge Base Favorites (junction table)
      kb_favorites: {
        Row: { user_id: string; item_id: string; created_at: string }
        Insert: { user_id: string; item_id: string; created_at?: string }
        Update: { user_id?: string; item_id?: string; created_at?: string }
        Relationships: [
          {
            foreignKeyName: 'kb_favorites_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'kb_favorites_item_id_fkey'
            columns: ['item_id']
            isOneToOne: false
            referencedRelation: 'knowledge_base_items'
            referencedColumns: ['id']
          },
        ]
      }
      // Phase 28 tables
      post_frameworks: {
        Row: PostFramework
        Insert: NoWrite
        Update: NoWrite
        Relationships: []
      }
      ai_chat_messages: {
        Row: AIChatMessage
        Insert: {
          id?: string
          post_id?: string | null
          session_id: string
          profile_id: string
          role: AIChatRole
          content: string
          metadata?: Record<string, unknown>
          created_at?: string
        }
        Update: {
          post_id?: string | null
          content?: string
          metadata?: Record<string, unknown>
        }
        Relationships: [
          {
            foreignKeyName: 'ai_chat_messages_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      voice_profiles: {
        Row: VoiceProfile
        Insert: {
          id?: string
          profile_id: string
          voice_data: VoiceProfileData
          posts_analyzed?: number
          last_trained_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          voice_data?: VoiceProfileData
          posts_analyzed?: number
          last_trained_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'voice_profiles_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      ai_generation_config_public: {
        Row: AIGenerationConfigPublic
        Insert: NoWrite
        Update: NoWrite
        Relationships: []
      }
    }
    Functions: {
      get_linkedin_public_config: {
        Args: Record<string, never>
        Returns: { client_id: string; redirect_uri: string }[]
      }
      get_ai_public_config: {
        Args: Record<string, never>
        Returns: {
          id: string
          provider: AIProvider
          model_preference: string
          is_enabled: boolean
          monthly_ai_quota: number
          monthly_cost_budget_cents: number | null
          web_research_enabled: boolean
          api_key_configured: boolean
          created_at: string
          updated_at: string
        }[]
      }
      check_and_consume_ai_quota: {
        Args: {
          p_profile_id: string
          p_usage_at?: string | null
        }
        Returns: {
          within_quota: boolean
          used: number
          quota_limit: number
          remaining: number
        }[]
      }
      increment_tavily_usage: {
        Args: { p_profile_id: string }
        Returns: undefined
      }
      transition_post_status: {
        Args: {
          p_post_id: string
          p_new_status: PostStatus
          p_notes?: string | null
        }
        Returns: Post
      }
      get_user_effective_quota: {
        Args: { p_profile_id: string }
        Returns: {
          monthly_ai_quota: number
          monthly_cost_budget_cents: number | null
          is_custom_quota: boolean
          is_custom_budget: boolean
        }[]
      }
      set_user_quota: {
        Args: {
          p_profile_id: string
          p_quota?: number | null
          p_budget_cents?: number | null
        }
        Returns: undefined
      }
      check_registration_access: {
        Args: { p_email: string }
        Returns: {
          allowed: boolean
          assigned_role_id: string | null
          is_first_user: boolean
          invitation_id: string | null
        }[]
      }
      deactivate_user: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      reactivate_user: {
        Args: { p_user_id: string }
        Returns: undefined
      }
    }
  }
}

// Role permissions carried by each custom role
export type RolePermissions = {
  can_create_post: boolean
  can_edit_post: boolean
  can_delete_post: boolean
  can_approve_post: boolean
  can_move_to_review: boolean
  can_view_all_users: boolean
  can_manage_users: boolean
  can_configure_ai: boolean
  can_use_ai_generation: boolean
  can_manage_templates: boolean
  can_view_ai_metrics: boolean
  can_access_settings: boolean
  can_manage_branding: boolean
  can_manage_strategy: boolean
  can_publish_linkedin: boolean
  can_schedule_linkedin: boolean
  can_manage_publishing_status: boolean
}

// Custom role definition (stored in custom_roles table)
export type CustomRole = {
  id: string
  name: string
  description: string | null
  permissions: RolePermissions
  is_owner_role: boolean
  color: string
  created_at: string
  updated_at: string
}

// Notification preference keys (matches NotificationType)
export type NotificationPrefs = {
  comment_on_post?: boolean
  comment_reply?: boolean
  mention?: boolean
  approval_pending?: boolean
  approval_done?: boolean
  changes_requested?: boolean
  performance_milestone?: boolean
  deadline_warning?: boolean
  content_gap?: boolean
  engagement_spike?: boolean
  mute_all?: boolean
}

// Profile (extends auth.users)
export type Profile = {
  id: string
  email: string
  name: string
  role_id: string
  role: CustomRole | null  // Joined from custom_roles
  avatar_url: string | null
  first_name: string | null
  last_name: string | null
  nickname: string | null
  onboarding_completed: boolean
  is_active: boolean
  notification_prefs: NotificationPrefs
  created_at: string
  updated_at: string
}

// Post status workflow
export type PostStatus = 'Planned' | 'Drafting' | 'Review' | 'Approved' | 'Scheduled' | 'Posted'

// CTA types
export type CTAType = 'Question' | 'DM' | 'Comment' | 'Link' | 'Poll' | 'None'

// Content pillar
export type ContentPillar = {
  id: number
  name: string
  description: string | null
  color: string | null
  sort_order: number
  is_active: boolean
}

// Post type
export type PostType = {
  id: number
  name: string
  description: string | null
  structure_template: string | null
  sort_order: number
  is_active: boolean
}

// Growth loop stage
export type GrowthLoopStage = {
  id: number
  stage_number: number
  stage_name: string
  alyra_translation: string
  cadence: string | null
  primary_kpi: string | null
  owner: string | null
  description: string | null
  sort_order: number
  is_active: boolean
}

// Lead magnet
export type LeadMagnet = {
  id: string
  magnet_id: string
  name: string
  target_persona: string | null
  promise: string | null
  format: 'PDF' | 'Video' | 'Template' | 'Checklist' | 'Other' | null
  cta_copy: string | null
  landing_page_url: string | null
  owner_id: string | null
  status: 'Drafting' | 'Ready' | 'Active' | 'Retired'
  launch_date: string | null
  total_optins: number
  sort_order: number
  created_at: string
}

// CTA type (DB-driven, replaces hardcoded CTA_TYPE_INFO)
export type CTATypeRecord = {
  id: number
  name: string
  label: string
  description: string | null
  example_copy: string | null
  best_for: string | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

// Target audience
export type TargetAudience = {
  id: number
  name: string
  description: string | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

// Strategy category visibility config
export type StrategyCategoryConfig = {
  id: number
  category_key: string
  label: string
  is_visible: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

// Post
export type Post = {
  id: string
  post_date: string
  scheduled_time: string | null
  timezone: string
  topic: string
  hook: string | null
  content_body: string | null       // Full post content (Phase 9)
  content_pillar_id: number | null
  post_type_id: number | null
  growth_loop_stage: number | null
  cta_type: CTAType | null
  cta_link: string | null
  lead_magnet_id: string | null
  target_audience_id: number | null
  draft_link: string | null
  status: PostStatus
  owner_id: string | null
  notes: string | null
  approved_by: string | null
  approved_at: string | null
  experiment_tag: string | null
  linkedin_post_urn: string | null  // LinkedIn URN for syncing analytics
  posted_at: string | null          // Actual posting timestamp
  // Phase 5 fields
  auto_schedule_enabled: boolean
  linkedin_post_content: string | null
  post_failure_reason: string | null
  // Phase 28 fields
  ai_chat_session_id: string | null
  framework_id: string | null
  // Phase 29 fields
  image_path: string | null
  created_at: string
  updated_at: string
}

// Post insert type (for creating new posts)
export type PostInsert = Omit<Post, 'id' | 'created_at' | 'updated_at'>

// Post with joined data
export type PostWithRelations = Post & {
  content_pillar?: ContentPillar | null
  post_type?: PostType | null
  growth_loop?: GrowthLoopStage | null
  target_audience?: TargetAudience | null
  owner?: Profile | null
  approver?: Profile | null
  analytics?: PostAnalytics | null
}

// Status history entry
export type StatusHistoryEntry = {
  id: string
  post_id: string
  previous_status: PostStatus | null
  new_status: PostStatus
  changed_by: string | null
  notes: string | null
  changed_at: string
  changed_by_profile?: Profile | null
}

// Dashboard stats
export type DashboardStats = {
  next7DaysCount: number
  awaitingApprovalCount: number
  atRiskCount: number
  statusBreakdown: Record<PostStatus, number>
}

// Filter options for posts
export type PostFilters = {
  status?: PostStatus | null
  contentPillarId?: number | null
  growthLoopStage?: number | null
  ownerId?: string | null
  dateFrom?: string | null
  dateTo?: string | null
  limit?: number | null
  offset?: number | null
}

// ============================================
// Analytics Types (Phase 4)
// ============================================

// LinkedIn OAuth connection
export type LinkedInConnection = {
  id: string
  profile_id: string
  linkedin_member_id: string
  access_token: string
  refresh_token: string | null
  token_expires_at: string
  scopes: string[]
  is_active: boolean
  is_team_connection: boolean
  created_at: string
  updated_at: string
}

// Client-safe LinkedIn connection (tokens excluded from frontend runtime)
export type LinkedInConnectionSafe = Omit<LinkedInConnection, 'access_token' | 'refresh_token'>

// Reaction types breakdown
export type ReactionsBreakdown = {
  like?: number
  celebrate?: number
  support?: number
  love?: number
  insightful?: number
  funny?: number
}

// Post analytics data
export type PostAnalytics = {
  id: string
  post_id: string
  linkedin_post_urn: string | null
  impressions: number
  reach: number
  reactions_total: number
  comments_count: number
  reposts_count: number
  clicks_total: number
  reactions_breakdown: ReactionsBreakdown
  engagement_rate: number | null
  synced_at: string
  sync_source: 'linkedin_api' | 'manual'
  created_at: string
  updated_at: string
}

// Analytics history entry (daily snapshots)
export type AnalyticsHistoryEntry = {
  id: string
  post_id: string
  snapshot_date: string
  impressions: number
  reactions_total: number
  comments_count: number
  engagement_rate: number | null
  created_at: string
}

// Aggregated analytics for dashboard
export type AggregatedAnalytics = {
  totalImpressions: number
  totalReach: number
  totalReactions: number
  totalComments: number
  totalReposts: number
  totalClicks: number
  avgEngagementRate: number
  postCount: number
}

// Analytics filters
export type AnalyticsFilters = {
  dateFrom?: string | null
  dateTo?: string | null
  contentPillarId?: number | null
  growthLoopStage?: number | null
  postTypeId?: number | null
}

// Post with analytics joined
export type PostWithAnalytics = PostWithRelations & {
  analytics?: PostAnalytics | null
}

// Pillar analytics aggregation
export type PillarAnalytics = {
  pillar: ContentPillar
  impressions: number
  reactions: number
  comments: number
  engagement_rate: number
  post_count: number
}

// Growth stage analytics aggregation
export type GrowthStageAnalytics = {
  stage: GrowthLoopStage
  impressions: number
  reactions: number
  comments: number
  engagement_rate: number
  post_count: number
}

// Sync log entry
export type SyncLog = {
  id: string
  profile_id: string | null
  sync_type: 'full' | 'incremental' | 'single_post'
  status: 'pending' | 'running' | 'completed' | 'failed'
  posts_synced: number
  error_message: string | null
  started_at: string
  completed_at: string | null
}

// ============================================
// Lead Tracking Types (Phase 5)
// ============================================

export type ConversationStage = 'new' | 'engaged' | 'qualified' | 'proposal' | 'closed_won' | 'closed_lost'
export type ConversationSource = 'dm' | 'comment' | 'external' | 'referral'
export type MessageDirection = 'inbound' | 'outbound'
export type CallType = 'discovery' | 'demo' | 'follow_up' | 'co_build' | 'other'

export type Conversation = {
  id: string
  profile_id: string
  contact_name: string
  contact_linkedin_url: string | null
  contact_company: string | null
  source_post_id: string | null
  source_type: ConversationSource | null
  stage: ConversationStage
  notes: string | null
  next_action: string | null
  next_action_date: string | null
  created_at: string
  updated_at: string
}

export type ConversationInsert = Omit<Conversation, 'id' | 'created_at' | 'updated_at'>

export type ConversationUpdate = Partial<Omit<Conversation, 'id' | 'created_at' | 'updated_at'>>

export type DirectMessage = {
  id: string
  conversation_id: string
  direction: MessageDirection
  message_text: string | null
  sent_at: string
  logged_by: string | null
  created_at: string
}

export type DirectMessageInsert = Omit<DirectMessage, 'id' | 'created_at'>

export type Call = {
  id: string
  conversation_id: string
  call_type: CallType | null
  scheduled_at: string | null
  completed_at: string | null
  duration_minutes: number | null
  outcome: string | null
  notes: string | null
  logged_by: string | null
  created_at: string
}

export type CallInsert = Omit<Call, 'id' | 'created_at'>

export type ConversationWithDetails = Conversation & {
  source_post?: Pick<Post, 'id' | 'topic' | 'hook' | 'status'> | null
  messages?: DirectMessage[]
  calls?: Call[]
  profile?: Pick<Profile, 'id' | 'name' | 'email'> | null
}

export type ConversationFilters = {
  stage?: ConversationStage | null
  source_type?: ConversationSource | null
  dateFrom?: string | null
  dateTo?: string | null
}

// Pipeline stats for leads dashboard
export type LeadPipelineStats = {
  new: number
  engaged: number
  qualified: number
  proposal: number
  closed_won: number
  closed_lost: number
  total: number
}

// ============================================
// AI Content Infrastructure Types (Phase 5)
// ============================================

export type AIProvider = 'openai' | 'anthropic' | 'none'

export type HookTemplate = {
  id: string
  category: string
  template_text: string
  formula: string | null
  variables: string[]
  example_usage: string | null
  persuasion_principle: string | null
  performance_score: number | null
  times_used: number
  sort_order: number
  is_active: boolean
  created_by: string | null
  created_at: string
}

export type HookTemplateInsert = Omit<HookTemplate, 'id' | 'created_at' | 'times_used'> & {
  times_used?: number
}

export type PromptTemplate = {
  id: string
  name: string
  description: string | null
  prompt_text: string
  category: string | null
  variables: string[]
  is_active: boolean
  created_by: string | null
  created_at: string
}

export type PromptTemplateInsert = Omit<PromptTemplate, 'id' | 'created_at'>

export type AIGenerationConfig = {
  id: string
  profile_id: string
  provider: AIProvider
  api_key_encrypted: string | null
  model_preference: string
  is_enabled: boolean
  monthly_ai_quota: number
  monthly_cost_budget_cents: number | null
  web_research_enabled: boolean
  created_at: string
  updated_at: string
}

export type AIGenerationConfigPublic = {
  id: string
  provider: AIProvider
  model_preference: string
  is_enabled: boolean
  monthly_ai_quota: number
  monthly_cost_budget_cents: number | null
  web_research_enabled: boolean
  api_key_configured: boolean
  created_at: string
  updated_at: string
}

export type AIGenerationConfigInsert = Omit<AIGenerationConfig, 'id' | 'created_at' | 'updated_at'>

export type AIGenerationConfigUpdate = Partial<Omit<AIGenerationConfig, 'id' | 'profile_id' | 'created_at' | 'updated_at'>>

// ============================================
// Branding Config Types (Phase 42 + Phase 44)
// ============================================

export type FeatureHighlight = {
  icon: string
  title: string
  description: string
}

export type BrandingConfig = {
  id: string
  app_name: string
  tagline: string
  footer_text: string
  logo_url: string | null
  welcome_heading: string
  welcome_subtitle: string
  feature_highlights: FeatureHighlight[]
  gradient_start: string
  gradient_end: string
  accent_color: string
  updated_by: string | null
  created_at: string
  updated_at: string
}

// ============================================
// Platform Settings & Invitations
// ============================================

export type RegistrationMode = 'open' | 'invitation_only'

export type PlatformSettings = {
  id: string
  registration_mode: RegistrationMode
  updated_by: string | null
  created_at: string
  updated_at: string
}

export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired'

export type Invitation = {
  id: string
  email: string
  role_id: string
  invited_by: string
  status: InvitationStatus
  expires_at: string
  accepted_at: string | null
  created_at: string
  updated_at: string
}

export type InvitationWithRelations = Invitation & {
  role: CustomRole | null
  invited_by_profile: Pick<Profile, 'id' | 'name' | 'email'> | null
}

// ============================================
// AI Usage Metrics Types (Phase 8)
// ============================================

export type AIAction = 'content' | 'hooks' | 'ctas' | 'repurpose' | 'extract_url' | 'chat' | 'analyze_voice'

export type AIUsageMetric = {
  id: string
  profile_id: string
  provider: 'openai' | 'anthropic'
  model: string
  action: AIAction
  input_tokens: number
  output_tokens: number
  estimated_cost_cents: number
  entity_type: string | null
  entity_id: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export type AIUsageMetricInsert = Omit<AIUsageMetric, 'id' | 'created_at'>

export type AIQuotaUsage = {
  profile_id: string
  period_start: string
  usage_count: number
  updated_at: string
}

export type AIQuotaUsageInsert = {
  profile_id: string
  period_start: string
  usage_count?: number
  updated_at?: string
}

export type AIQuotaUsageUpdate = {
  usage_count?: number
  updated_at?: string
}

// ============================================
// Tavily Usage Types (Phase 41)
// ============================================

export type TavilyUsage = {
  profile_id: string
  period_start: string
  search_count: number
  updated_at: string
}

export type TavilyUsageInsert = {
  profile_id: string
  period_start: string
  search_count?: number
  updated_at?: string
}

export type TavilyUsageUpdate = {
  search_count?: number
  updated_at?: string
}

// ============================================
// Workflow Preferences Types (Phase 8)
// ============================================

export type WorkflowView = 'calendar' | 'pipeline' | 'list'

export type WorkflowPreference = {
  id: string
  profile_id: string
  default_view: WorkflowView
  pipeline_collapsed_columns: string[]
  growth_loop_favorites: number[]
  created_at: string
  updated_at: string
}

export type WorkflowPreferenceInsert = Omit<WorkflowPreference, 'id' | 'created_at' | 'updated_at'>

export type WorkflowPreferenceUpdate = Partial<Omit<WorkflowPreference, 'id' | 'profile_id' | 'created_at' | 'updated_at'>>

// Hook template filters
export type HookTemplateFilters = {
  category?: string | null
  isActive?: boolean | null
}

// Prompt template filters
export type PromptTemplateFilters = {
  category?: string | null
  isActive?: boolean | null
}

// ============================================
// Repurpose Engine Types (Phase 5)
// ============================================

export type RepurposeFormat = 'carousel' | 'video_script' | 'thread' | 'newsletter' | 'blog'
export type RepurposeStatus = 'pending' | 'accepted' | 'dismissed' | 'completed'

export type RepurposeSuggestion = {
  id: string
  source_post_id: string
  suggested_format: RepurposeFormat
  suggested_angle: string | null
  ai_generated_outline: string | null
  status: RepurposeStatus
  result_post_id: string | null
  created_at: string
}

export type RepurposeSuggestionInsert = Omit<RepurposeSuggestion, 'id' | 'created_at'>

export type RepurposeSuggestionUpdate = Partial<Omit<RepurposeSuggestion, 'id' | 'source_post_id' | 'created_at'>>

export type RepurposeSuggestionWithPost = RepurposeSuggestion & {
  source_post?: PostWithAnalytics | null
  result_post?: Post | null
}

export type RepurposeSuggestionFilters = {
  status?: RepurposeStatus | null
  format?: RepurposeFormat | null
}

// Top performer criteria for repurpose engine
export type TopPerformerCriteria = {
  minImpressions?: number
  minEngagementRate?: number
  topPercentile?: number
}

// ============================================
// Extended Post Type (Phase 5)
// ============================================

// Post with new Phase 5 fields
export type PostExtended = Post & {
  auto_schedule_enabled: boolean
  linkedin_post_content: string | null
  post_failure_reason: string | null
}

// ============================================
// Comments & Notifications Types (Phase 7)
// ============================================

export type PostComment = {
  id: string
  post_id: string
  author_id: string
  parent_comment_id: string | null
  body: string
  created_at: string
  updated_at: string
}

export type PostCommentWithAuthor = PostComment & {
  author: Profile
}

export type NotificationType =
  | 'comment_on_post'
  | 'comment_reply'
  | 'mention'
  | 'approval_pending'
  | 'approval_done'
  | 'changes_requested'
  | 'performance_milestone'
  | 'deadline_warning'
  | 'content_gap'
  | 'engagement_spike'

export type NotificationEntityType = 'post' | 'comment' | 'analytics' | 'system'

export type Notification = {
  id: string
  recipient_id: string
  type: NotificationType
  entity_type: NotificationEntityType
  entity_id: string
  message: string
  is_read: boolean
  created_at: string
}

// ============================================
// Audit Log Types (Phase 7)
// ============================================

export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE'

export type AuditLogEntry = {
  id: string
  actor_id: string | null
  action: AuditAction
  table_name: string
  entity_id: string
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown> | null
  created_at: string
}

export type AuditLogEntryWithActor = AuditLogEntry & {
  actor: Profile | null
}

export type AuditLogFilters = {
  tableName?: string | null
  action?: AuditAction | null
  actorId?: string | null
  dateFrom?: string | null
  dateTo?: string | null
}

// ============================================
// Analytics Intelligence Types (Phase 12)
// ============================================

export type PerformanceTier = 'excellent' | 'good' | 'average' | 'poor'

export type PostSortField = 'impressions' | 'reactions_total' | 'comments_count' | 'reposts_count' | 'engagement_rate'
export type SortDirection = 'asc' | 'desc'

// ============================================
// Content Creation Intelligence Types (Phase 13)
// ============================================

export type ContentQualityScore = {
  overall: number
  hookStrength: number
  readability: number
  ctaClarity: number
  lengthOptimality: number
  structure: number
  hashtagQuality: number
  formatting: number
  originality: number
  wordCount: number
  readTimeMinutes: number
  issues: ContentQualityIssue[]
  suggestions: string[]
}

export type ContentQualityIssue = {
  type: 'warning' | 'info' | 'success'
  category: 'hook' | 'length' | 'readability' | 'cta' | 'structure' | 'hashtags' | 'formatting' | 'originality'
  message: string
}

export type CTATypeInfo = {
  type: CTAType
  label: string
  description: string
  exampleCopy: string
  bestFor: string
}

// ============================================
// Knowledge Base Types (Phase 26)
// ============================================

export type KBItemType = 'text' | 'file' | 'image' | 'link'

export type KnowledgeBaseItem = {
  id: string
  title: string
  description: string | null
  content_text: string | null
  item_type: KBItemType
  file_path: string | null
  file_name: string | null
  file_size: number | null
  file_mime_type: string | null
  tags: string[]
  is_swipe_file: boolean
  source_url: string | null
  source_author: string | null
  inspiration_notes: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export type KnowledgeBaseItemInsert = Omit<KnowledgeBaseItem, 'id' | 'created_at' | 'updated_at'>

export type KnowledgeBaseItemUpdate = Partial<Omit<KnowledgeBaseItem, 'id' | 'created_by' | 'created_at' | 'updated_at'>>

// ============================================
// AI Chat Types (Phase 28)
// ============================================

export type AIChatRole = 'user' | 'assistant' | 'system'

export type AIChatMessage = {
  id: string
  post_id: string | null
  session_id: string
  profile_id: string
  role: AIChatRole
  content: string
  metadata: Record<string, unknown>
  created_at: string
}

export type AIChatMessageInsert = Omit<AIChatMessage, 'id' | 'created_at'>

// ============================================
// Post Framework Types (Phase 28)
// ============================================

export type PostFrameworkSection = {
  section: string
  placeholder: string
  guidance: string
}

export type PostFramework = {
  id: string
  name: string
  description: string
  category: string
  structure: PostFrameworkSection[]
  example_post: string | null
  effectiveness: string | null
  hook_types: string[]
  recommended_length_words: number
  sort_order: number
  is_active: boolean
  created_at: string
}

// ============================================
// Voice Profile Types (Phase 28)
// ============================================

export type VoiceProfileData = {
  summary: string
  tone: string[]
  sentence_style: { avg_length: string; variety: string; uses_fragments: boolean }
  formatting: { uses_emojis: boolean; uses_bullet_points: boolean; uses_line_breaks_for_emphasis: boolean; paragraph_length: string }
  vocabulary: { preferred_words: string[]; avoided_words: string[]; technical_level: string }
  hook_style: string
  cta_style: string
  signature_patterns: string[]
}

export type VoiceProfile = {
  id: string
  profile_id: string
  voice_data: VoiceProfileData
  posts_analyzed: number
  last_trained_at: string | null
  created_at: string
  updated_at: string
}
