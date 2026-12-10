export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_profiles: {
        Row: {
          active: boolean
          created_at: string
          department: string | null
          id: string
          permission_level: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          department?: string | null
          id?: string
          permission_level?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          department?: string | null
          id?: string
          permission_level?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      alux_evaluations: {
        Row: {
          created_at: string
          expected_entities: string[]
          forbidden_terms: string[]
          id: string
          last_answer: string | null
          last_hallucination_risk: number | null
          last_latency_ms: number | null
          last_matched_entities: string[] | null
          last_missing_entities: string[] | null
          last_ok: boolean | null
          last_run_at: string | null
          last_score: number | null
          locale: string
          meta: NonNullable<Json>
          question: string
          suite: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expected_entities?: string[]
          forbidden_terms?: string[]
          id?: string
          last_answer?: string | null
          last_hallucination_risk?: number | null
          last_latency_ms?: number | null
          last_matched_entities?: string[] | null
          last_missing_entities?: string[] | null
          last_ok?: boolean | null
          last_run_at?: string | null
          last_score?: number | null
          locale?: string
          meta?: NonNullable<Json>
          question: string
          suite: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expected_entities?: string[]
          forbidden_terms?: string[]
          id?: string
          last_answer?: string | null
          last_hallucination_risk?: number | null
          last_latency_ms?: number | null
          last_matched_entities?: string[] | null
          last_missing_entities?: string[] | null
          last_ok?: boolean | null
          last_run_at?: string | null
          last_score?: number | null
          locale?: string
          meta?: NonNullable<Json>
          question?: string
          suite?: string
          updated_at?: string
        }
        Relationships: []
      }
      alux_feedback: {
        Row: {
          capability: string
          created_at: string
          id: string
          knowledge_ids: string[] | null
          latency_ms: number | null
          meta: NonNullable<Json>
          model: string | null
          rating: number
          reason: string | null
          suggestion_excerpt: string | null
          suggestion_hash: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          capability: string
          created_at?: string
          id?: string
          knowledge_ids?: string[] | null
          latency_ms?: number | null
          meta?: NonNullable<Json>
          model?: string | null
          rating: number
          reason?: string | null
          suggestion_excerpt?: string | null
          suggestion_hash?: string | null
          user_id: string
        }
        Update: {
          capability?: string
          created_at?: string
          id?: string
          knowledge_ids?: string[] | null
          latency_ms?: number | null
          meta?: NonNullable<Json>
          model?: string | null
          rating?: number
          reason?: string | null
          suggestion_excerpt?: string | null
          suggestion_hash?: string | null
          user_id?: string
        }
        Relationships: []
      }
      alux_knowledge_entries: {
        Row: {
          body: string
          category: Database["public"]["Enums"]["alux_knowledge_category"]
          created_at: string
          created_by: string | null
          embedded_at: string | null
          embedding: string | null
          embedding_model: string | null
          id: string
          priority: number
          slug: string
          source_url: string | null
          status: Database["public"]["Enums"]["alux_knowledge_status"]
          summary: string | null
          tags: string[]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: Database["public"]["Enums"]["alux_knowledge_category"]
          created_at?: string
          created_by?: string | null
          embedded_at?: string | null
          embedding?: string | null
          embedding_model?: string | null
          id?: string
          priority?: number
          slug: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["alux_knowledge_status"]
          summary?: string | null
          tags?: string[]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          category?: Database["public"]["Enums"]["alux_knowledge_category"]
          created_at?: string
          created_by?: string | null
          embedded_at?: string | null
          embedding?: string | null
          embedding_model?: string | null
          id?: string
          priority?: number
          slug?: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["alux_knowledge_status"]
          summary?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      alux_knowledge_gaps: {
        Row: {
          channel: string
          created_at: string
          destination_slug: string | null
          id: string
          knowledge_entry_id: string | null
          last_seen_at: string
          occurrences: number
          question: string
          question_key: string
          reason: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          destination_slug?: string | null
          id?: string
          knowledge_entry_id?: string | null
          last_seen_at?: string
          occurrences?: number
          question: string
          question_key: string
          reason?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          channel?: string
          created_at?: string
          destination_slug?: string | null
          id?: string
          knowledge_entry_id?: string | null
          last_seen_at?: string
          occurrences?: number
          question?: string
          question_key?: string
          reason?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "alux_knowledge_gaps_knowledge_entry_id_fkey"
            columns: ["knowledge_entry_id"]
            isOneToOne: false
            referencedRelation: "alux_knowledge_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      alux_knowledge_translations: {
        Row: {
          body: string
          created_at: string
          embedded_at: string | null
          embedding: string | null
          embedding_model: string | null
          entry_id: string
          id: string
          locale: string
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          summary: string | null
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          embedded_at?: string | null
          embedding?: string | null
          embedding_model?: string | null
          entry_id: string
          id?: string
          locale: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          summary?: string | null
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          embedded_at?: string | null
          embedding?: string | null
          embedding_model?: string | null
          entry_id?: string
          id?: string
          locale?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          summary?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alux_knowledge_translations_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "alux_knowledge_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      alux_plan_proposals: {
        Row: {
          created_at: string
          created_plan_item_id: string | null
          decided_at: string | null
          decision_note: string | null
          entity_id: string | null
          entity_slug: string | null
          entity_type: string
          id: string
          image_url: string | null
          plan_id: string | null
          rationale: string | null
          source_session_id: string | null
          sources: NonNullable<Json>
          status: string
          subtitle: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_plan_item_id?: string | null
          decided_at?: string | null
          decision_note?: string | null
          entity_id?: string | null
          entity_slug?: string | null
          entity_type: string
          id?: string
          image_url?: string | null
          plan_id?: string | null
          rationale?: string | null
          source_session_id?: string | null
          sources?: NonNullable<Json>
          status?: string
          subtitle?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_plan_item_id?: string | null
          decided_at?: string | null
          decision_note?: string | null
          entity_id?: string | null
          entity_slug?: string | null
          entity_type?: string
          id?: string
          image_url?: string | null
          plan_id?: string | null
          rationale?: string | null
          source_session_id?: string | null
          sources?: NonNullable<Json>
          status?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alux_plan_proposals_created_plan_item_id_fkey"
            columns: ["created_plan_item_id"]
            isOneToOne: false
            referencedRelation: "travel_plan_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alux_plan_proposals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "travel_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      alux_public_messages: {
        Row: {
          author: string | null
          channel: string
          content: string
          created_at: string
          created_by: string | null
          external_id: string | null
          id: string
          ip_hash: string
          knowledge_ids: string[]
          latency_ms: number | null
          model: string | null
          original_text: string | null
          role: string
          send_status: string | null
          session_id: string
          tokens_in: number | null
          tokens_out: number | null
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          channel?: string
          content: string
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          id?: string
          ip_hash: string
          knowledge_ids?: string[]
          latency_ms?: number | null
          model?: string | null
          original_text?: string | null
          role: string
          send_status?: string | null
          session_id: string
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Update: {
          author?: string | null
          channel?: string
          content?: string
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          id?: string
          ip_hash?: string
          knowledge_ids?: string[]
          latency_ms?: number | null
          model?: string | null
          original_text?: string | null
          role?: string
          send_status?: string | null
          session_id?: string
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "alux_public_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "alux_public_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      alux_public_sessions: {
        Row: {
          alux_mode: string
          business_contact_id: string | null
          channel: string
          contact_capture_count: number
          contact_offer_count: number
          contact_offer_last_message_count: number | null
          conversation_language: string | null
          created_at: string
          destination_visit_count: number
          device_proof_hash: string | null
          first_seen_at: string
          handoff_reason: string | null
          handoff_requested_at: string | null
          human_reply_at: string | null
          id: string
          ip_hash: string
          last_category_slug: string | null
          last_destination_slug: string | null
          last_lat: number | null
          last_lng: number | null
          last_seen_at: string
          last_signals: Json | null
          last_spatial_state: string | null
          message_count: number
          owner_business_id: string | null
          prospect_id: string | null
          reply_lock_until: string | null
          session_key: string
          summary: string | null
          summary_message_count: number
          summary_updated_at: string | null
          traveler_user_id: string | null
          user_agent: string | null
          visited_categories: NonNullable<Json>
          visited_destinations: NonNullable<Json>
          wa_remote_jid: string | null
          whatsapp_line_id: string | null
        }
        ComputedFields: never
        Insert: {
          alux_mode?: string
          business_contact_id?: string | null
          channel?: string
          contact_capture_count?: number
          contact_offer_count?: number
          contact_offer_last_message_count?: number | null
          conversation_language?: string | null
          created_at?: string
          destination_visit_count?: number
          device_proof_hash?: string | null
          first_seen_at?: string
          handoff_reason?: string | null
          handoff_requested_at?: string | null
          human_reply_at?: string | null
          id?: string
          ip_hash: string
          last_category_slug?: string | null
          last_destination_slug?: string | null
          last_lat?: number | null
          last_lng?: number | null
          last_seen_at?: string
          last_signals?: Json | null
          last_spatial_state?: string | null
          message_count?: number
          owner_business_id?: string | null
          prospect_id?: string | null
          reply_lock_until?: string | null
          session_key: string
          summary?: string | null
          summary_message_count?: number
          summary_updated_at?: string | null
          traveler_user_id?: string | null
          user_agent?: string | null
          visited_categories?: NonNullable<Json>
          visited_destinations?: NonNullable<Json>
          wa_remote_jid?: string | null
          whatsapp_line_id?: string | null
        }
        Update: {
          alux_mode?: string
          business_contact_id?: string | null
          channel?: string
          contact_capture_count?: number
          contact_offer_count?: number
          contact_offer_last_message_count?: number | null
          conversation_language?: string | null
          created_at?: string
          destination_visit_count?: number
          device_proof_hash?: string | null
          first_seen_at?: string
          handoff_reason?: string | null
          handoff_requested_at?: string | null
          human_reply_at?: string | null
          id?: string
          ip_hash?: string
          last_category_slug?: string | null
          last_destination_slug?: string | null
          last_lat?: number | null
          last_lng?: number | null
          last_seen_at?: string
          last_signals?: Json | null
          last_spatial_state?: string | null
          message_count?: number
          owner_business_id?: string | null
          prospect_id?: string | null
          reply_lock_until?: string | null
          session_key?: string
          summary?: string | null
          summary_message_count?: number
          summary_updated_at?: string | null
          traveler_user_id?: string | null
          user_agent?: string | null
          visited_categories?: NonNullable<Json>
          visited_destinations?: NonNullable<Json>
          wa_remote_jid?: string | null
          whatsapp_line_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alux_public_sessions_business_contact_id_fkey"
            columns: ["business_contact_id"]
            isOneToOne: false
            referencedRelation: "business_whatsapp_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alux_public_sessions_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "concierge_prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alux_public_sessions_whatsapp_line_id_fkey"
            columns: ["whatsapp_line_id"]
            isOneToOne: false
            referencedRelation: "crm_whatsapp_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      alux_settings: {
        Row: {
          capability_overrides: NonNullable<Json>
          default_model: string
          flags: NonNullable<Json>
          guardrails: string
          id: string
          max_tokens: number
          persona: string
          singleton: boolean
          temperature: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          capability_overrides?: NonNullable<Json>
          default_model?: string
          flags?: NonNullable<Json>
          guardrails?: string
          id?: string
          max_tokens?: number
          persona?: string
          singleton?: boolean
          temperature?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          capability_overrides?: NonNullable<Json>
          default_model?: string
          flags?: NonNullable<Json>
          guardrails?: string
          id?: string
          max_tokens?: number
          persona?: string
          singleton?: boolean
          temperature?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      alux_traveler_suggestions: {
        Row: {
          capability: string
          created_at: string
          id: string
          meta: NonNullable<Json>
          plan_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          capability: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          plan_id?: string | null
          user_id: string
        }
        Update: {
          capability?: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          plan_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alux_traveler_suggestions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "travel_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          author_user_id: string | null
          body: string | null
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          destination_id: string | null
          excerpt: string | null
          id: string
          locale: Database["public"]["Enums"]["locale_code"]
          metadata: NonNullable<Json>
          published_at: string | null
          scheduled_at: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tags: string[]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          author_user_id?: string | null
          body?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          destination_id?: string | null
          excerpt?: string | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          metadata?: NonNullable<Json>
          published_at?: string | null
          scheduled_at?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tags?: string[]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          author_user_id?: string | null
          body?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          destination_id?: string | null
          excerpt?: string | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          metadata?: NonNullable<Json>
          published_at?: string | null
          scheduled_at?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tags?: string[]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      banners: {
        Row: {
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          cta_label: string | null
          cta_url: string | null
          deleted_at: string | null
          deleted_by: string | null
          ends_at: string | null
          id: string
          locale: Database["public"]["Enums"]["locale_code"]
          palette: Database["public"]["Enums"]["hero_palette"] | null
          placement: string
          position: number
          published_at: string | null
          slug: string
          starts_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          subtitle: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          ends_at?: string | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          palette?: Database["public"]["Enums"]["hero_palette"] | null
          placement?: string
          position?: number
          published_at?: string | null
          slug: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          subtitle?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          ends_at?: string | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          palette?: Database["public"]["Enums"]["hero_palette"] | null
          placement?: string
          position?: number
          published_at?: string | null
          slug?: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          subtitle?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banners_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      block_definitions: {
        Row: {
          capabilities: NonNullable<Json>
          category: Database["public"]["Enums"]["block_category"]
          constraints: NonNullable<Json>
          created_at: string
          current_version: string
          data_sources: NonNullable<Json>
          description: string | null
          display_name: string
          i18n: NonNullable<Json>
          id: string
          is_deprecated: boolean
          responsive: NonNullable<Json>
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capabilities?: NonNullable<Json>
          category: Database["public"]["Enums"]["block_category"]
          constraints?: NonNullable<Json>
          created_at?: string
          current_version: string
          data_sources?: NonNullable<Json>
          description?: string | null
          display_name: string
          i18n?: NonNullable<Json>
          id?: string
          is_deprecated?: boolean
          responsive?: NonNullable<Json>
          type: string
          updated_at?: string
        }
        Update: {
          capabilities?: NonNullable<Json>
          category?: Database["public"]["Enums"]["block_category"]
          constraints?: NonNullable<Json>
          created_at?: string
          current_version?: string
          data_sources?: NonNullable<Json>
          description?: string | null
          display_name?: string
          i18n?: NonNullable<Json>
          id?: string
          is_deprecated?: boolean
          responsive?: NonNullable<Json>
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      block_versions: {
        Row: {
          block_id: string
          capabilities: NonNullable<Json>
          constraints: NonNullable<Json>
          data_sources: NonNullable<Json>
          i18n: NonNullable<Json>
          id: string
          notes: string | null
          published_at: string
          published_by: string | null
          responsive: NonNullable<Json>
          schema: NonNullable<Json>
          status: Database["public"]["Enums"]["block_version_status"]
          version: string
        }
        ComputedFields: never
        Insert: {
          block_id: string
          capabilities?: NonNullable<Json>
          constraints?: NonNullable<Json>
          data_sources?: NonNullable<Json>
          i18n?: NonNullable<Json>
          id?: string
          notes?: string | null
          published_at?: string
          published_by?: string | null
          responsive?: NonNullable<Json>
          schema: NonNullable<Json>
          status?: Database["public"]["Enums"]["block_version_status"]
          version: string
        }
        Update: {
          block_id?: string
          capabilities?: NonNullable<Json>
          constraints?: NonNullable<Json>
          data_sources?: NonNullable<Json>
          i18n?: NonNullable<Json>
          id?: string
          notes?: string | null
          published_at?: string
          published_by?: string | null
          responsive?: NonNullable<Json>
          schema?: NonNullable<Json>
          status?: Database["public"]["Enums"]["block_version_status"]
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "block_versions_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "block_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      business_categories: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          icon: string | null
          id: string
          listing_family_key: string | null
          metadata: NonNullable<Json>
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          listing_family_key?: string | null
          metadata?: NonNullable<Json>
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          listing_family_key?: string | null
          metadata?: NonNullable<Json>
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "business_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      business_category_links: {
        Row: {
          business_id: string
          category_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          category_id: string
          created_at?: string
        }
        Update: {
          business_id?: string
          category_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_category_links_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_category_links_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_category_links_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "business_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      business_claim_snapshots: {
        Row: {
          actor_user_id: string | null
          audit_ref: string | null
          business_id: string
          claim_id: string | null
          created_at: string
          id: string
          reason: string
          snapshot: NonNullable<Json>
          snapshot_hash: string
          snapshot_version: number
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          audit_ref?: string | null
          business_id: string
          claim_id?: string | null
          created_at?: string
          id?: string
          reason: string
          snapshot: NonNullable<Json>
          snapshot_hash: string
          snapshot_version?: number
        }
        Update: {
          actor_user_id?: string | null
          audit_ref?: string | null
          business_id?: string
          claim_id?: string | null
          created_at?: string
          id?: string
          reason?: string
          snapshot?: NonNullable<Json>
          snapshot_hash?: string
          snapshot_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_claim_snapshots_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_claim_snapshots_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_claim_snapshots_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "business_ownership_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      business_contacts: {
        Row: {
          business_id: string
          contact_type: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_public: boolean
          label: string | null
          sort_order: number
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          contact_type: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_public?: boolean
          label?: string | null
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          business_id?: string
          contact_type?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_public?: boolean
          label?: string | null
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_contacts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_contacts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_hours: {
        Row: {
          business_id: string
          closes_at: string | null
          created_at: string
          day_of_week: number
          id: string
          is_closed: boolean
          notes: string | null
          opens_at: string | null
          source_verified_at: string | null
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          closes_at?: string | null
          created_at?: string
          day_of_week: number
          id?: string
          is_closed?: boolean
          notes?: string | null
          opens_at?: string | null
          source_verified_at?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          business_id?: string
          closes_at?: string | null
          created_at?: string
          day_of_week?: number
          id?: string
          is_closed?: boolean
          notes?: string | null
          opens_at?: string | null
          source_verified_at?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_hours_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_hours_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_locations: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          business_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          destination_zone_id: string | null
          id: string
          is_primary: boolean
          label: string | null
          latitude: number | null
          longitude: number | null
          metadata: NonNullable<Json>
          postal_code: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          business_id: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          destination_zone_id?: string | null
          id?: string
          is_primary?: boolean
          label?: string | null
          latitude?: number | null
          longitude?: number | null
          metadata?: NonNullable<Json>
          postal_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          business_id?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          destination_zone_id?: string | null
          id?: string
          is_primary?: boolean
          label?: string | null
          latitude?: number | null
          longitude?: number | null
          metadata?: NonNullable<Json>
          postal_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_locations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_locations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_locations_destination_zone_id_fkey"
            columns: ["destination_zone_id"]
            isOneToOne: false
            referencedRelation: "destination_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      business_media: {
        Row: {
          business_id: string
          created_at: string
          id: string
          media_asset_id: string
          role: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          media_asset_id: string
          role?: string
          sort_order?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          media_asset_id?: string
          role?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_media_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_media_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_media_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      business_menu_items: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          id: string
          is_available: boolean
          name: string
          price_amount: number | null
          price_currency: string
          section: string
          section_order: number
          sort_order: number
          tags: string[]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_available?: boolean
          name: string
          price_amount?: number | null
          price_currency?: string
          section?: string
          section_order?: number
          sort_order?: number
          tags?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_available?: boolean
          name?: string
          price_amount?: number | null
          price_currency?: string
          section?: string
          section_order?: number
          sort_order?: number
          tags?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_menu_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_menu_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_monthly_reports: {
        Row: {
          business_id: string
          created_at: string
          email_status: string
          id: string
          period_month: string
          stats: NonNullable<Json>
          updated_at: string
          whatsapp_status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          email_status?: string
          id?: string
          period_month: string
          stats?: NonNullable<Json>
          updated_at?: string
          whatsapp_status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          email_status?: string
          id?: string
          period_month?: string
          stats?: NonNullable<Json>
          updated_at?: string
          whatsapp_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_monthly_reports_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_monthly_reports_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_online_sales: {
        Row: {
          booking_modes: string[]
          business_id: string
          calendar_sources: string[]
          channels: string[]
          created_at: string
          delivery_modes: string[]
          enabled: boolean
          modes: string[]
          note: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          booking_modes?: string[]
          business_id: string
          calendar_sources?: string[]
          channels?: string[]
          created_at?: string
          delivery_modes?: string[]
          enabled?: boolean
          modes?: string[]
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          booking_modes?: string[]
          business_id?: string
          calendar_sources?: string[]
          channels?: string[]
          created_at?: string
          delivery_modes?: string[]
          enabled?: boolean
          modes?: string[]
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_online_sales_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_online_sales_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_ownership_transfers: {
        Row: {
          business_id: string
          created_at: string
          expires_at: string
          from_user_id: string | null
          id: string
          notes: string | null
          requested_at: string
          responded_at: string | null
          status: Database["public"]["Enums"]["ownership_transfer_status"]
          to_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          expires_at?: string
          from_user_id?: string | null
          id?: string
          notes?: string | null
          requested_at?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["ownership_transfer_status"]
          to_user_id: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          expires_at?: string
          from_user_id?: string | null
          id?: string
          notes?: string | null
          requested_at?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["ownership_transfer_status"]
          to_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_ownership_transfers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_ownership_transfers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_social_links: {
        Row: {
          business_id: string
          created_at: string
          id: string
          platform: string
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          platform: string
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          platform?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_social_links_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_social_links_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_users: {
        Row: {
          business_id: string
          created_at: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["business_user_role"]
          status: Database["public"]["Enums"]["membership_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["business_user_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["business_user_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_users_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_users_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_venue_links: {
        Row: {
          created_at: string
          created_by: string | null
          host_business_id: string
          id: string
          sort_order: number
          venue_business_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          host_business_id: string
          id?: string
          sort_order?: number
          venue_business_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          host_business_id?: string
          id?: string
          sort_order?: number
          venue_business_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_venue_links_host_business_id_fkey"
            columns: ["host_business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_venue_links_host_business_id_fkey"
            columns: ["host_business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_venue_links_venue_business_id_fkey"
            columns: ["venue_business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_venue_links_venue_business_id_fkey"
            columns: ["venue_business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_view_events: {
        Row: {
          business_id: string
          country_code: string | null
          entity_id: string | null
          entity_kind: string | null
          event_type: string
          grant_id: string | null
          id: string
          occurred_at: string
          placement: string | null
          rail: string | null
          referer: string | null
          session_hash: string | null
          source: string | null
          surface: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          country_code?: string | null
          entity_id?: string | null
          entity_kind?: string | null
          event_type: string
          grant_id?: string | null
          id?: string
          occurred_at?: string
          placement?: string | null
          rail?: string | null
          referer?: string | null
          session_hash?: string | null
          source?: string | null
          surface?: string | null
        }
        Update: {
          business_id?: string
          country_code?: string | null
          entity_id?: string | null
          entity_kind?: string | null
          event_type?: string
          grant_id?: string | null
          id?: string
          occurred_at?: string
          placement?: string | null
          rail?: string | null
          referer?: string | null
          session_hash?: string | null
          source?: string | null
          surface?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_view_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_view_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_view_events_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "business_visibility_grants"
            referencedColumns: ["id"]
          },
        ]
      }
      business_visibility_grants: {
        Row: {
          amount_paid_mxn: number | null
          auto_renew: boolean
          business_id: string
          cancelled_at: string | null
          cancelled_reason: string | null
          created_at: string
          created_by: string | null
          cycle: string
          expires_at: string
          id: string
          notes: string | null
          notified_activated_at: string | null
          notified_expired_at: string | null
          notified_expiring_1d_at: string | null
          notified_expiring_7d_at: string | null
          notified_rejected_at: string | null
          plan_id: string
          source: string
          source_order_id: string | null
          starts_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid_mxn?: number | null
          auto_renew?: boolean
          business_id: string
          cancelled_at?: string | null
          cancelled_reason?: string | null
          created_at?: string
          created_by?: string | null
          cycle?: string
          expires_at: string
          id?: string
          notes?: string | null
          notified_activated_at?: string | null
          notified_expired_at?: string | null
          notified_expiring_1d_at?: string | null
          notified_expiring_7d_at?: string | null
          notified_rejected_at?: string | null
          plan_id: string
          source?: string
          source_order_id?: string | null
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_paid_mxn?: number | null
          auto_renew?: boolean
          business_id?: string
          cancelled_at?: string | null
          cancelled_reason?: string | null
          created_at?: string
          created_by?: string | null
          cycle?: string
          expires_at?: string
          id?: string
          notes?: string | null
          notified_activated_at?: string | null
          notified_expired_at?: string | null
          notified_expiring_1d_at?: string | null
          notified_expiring_7d_at?: string | null
          notified_rejected_at?: string | null
          plan_id?: string
          source?: string
          source_order_id?: string | null
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_visibility_grants_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "business_visibility_grants_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_visibility_grants_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "visibility_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_visibility_grants_source_order_id_fkey"
            columns: ["source_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      business_whatsapp_contacts: {
        Row: {
          business_id: string
          created_at: string
          first_name: string
          id: string
          language: string
          last_activity_at: string
          notes: string | null
          phone_e164: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          first_name?: string
          id?: string
          language?: string
          last_activity_at?: string
          notes?: string | null
          phone_e164: string
          stage?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          first_name?: string
          id?: string
          language?: string
          last_activity_at?: string
          notes?: string | null
          phone_e164?: string
          stage?: string
        }
        Relationships: []
      }
      businesses: {
        Row: {
          can_self_publish: boolean
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          description: string | null
          destination_id: string
          display_name: string
          filter_attributes: NonNullable<Json>
          google_place_id: string | null
          google_place_matched_at: string | null
          id: string
          is_demo_seed: boolean
          last_verified_at: string | null
          legal_name: string | null
          logo_media_id: string | null
          metadata: NonNullable<Json>
          primary_category_id: string | null
          published_at: string | null
          record_origin: string
          review_notes: string | null
          slug: string
          source_review_state: string
          status: Database["public"]["Enums"]["content_status"]
          submitted_for_review_at: string | null
          tagline: string | null
          updated_at: string
          updated_by: string | null
          verification_document_url: string | null
          verification_due_at: string | null
          verification_notes: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          can_self_publish?: boolean
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          destination_id: string
          display_name: string
          filter_attributes?: NonNullable<Json>
          google_place_id?: string | null
          google_place_matched_at?: string | null
          id?: string
          is_demo_seed?: boolean
          last_verified_at?: string | null
          legal_name?: string | null
          logo_media_id?: string | null
          metadata?: NonNullable<Json>
          primary_category_id?: string | null
          published_at?: string | null
          record_origin?: string
          review_notes?: string | null
          slug: string
          source_review_state?: string
          status?: Database["public"]["Enums"]["content_status"]
          submitted_for_review_at?: string | null
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
          verification_document_url?: string | null
          verification_due_at?: string | null
          verification_notes?: string | null
          verified?: boolean
        }
        Update: {
          can_self_publish?: boolean
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          destination_id?: string
          display_name?: string
          filter_attributes?: NonNullable<Json>
          google_place_id?: string | null
          google_place_matched_at?: string | null
          id?: string
          is_demo_seed?: boolean
          last_verified_at?: string | null
          legal_name?: string | null
          logo_media_id?: string | null
          metadata?: NonNullable<Json>
          primary_category_id?: string | null
          published_at?: string | null
          record_origin?: string
          review_notes?: string | null
          slug?: string
          source_review_state?: string
          status?: Database["public"]["Enums"]["content_status"]
          submitted_for_review_at?: string | null
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
          verification_document_url?: string | null
          verification_due_at?: string | null
          verification_notes?: string | null
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "businesses_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "businesses_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "businesses_logo_media_id_fkey"
            columns: ["logo_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "businesses_primary_category_id_fkey"
            columns: ["primary_category_id"]
            isOneToOne: false
            referencedRelation: "business_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      cc_case_evaluations: {
        Row: {
          case_id: string
          comment: string | null
          created_at: string
          id: string
          nps: number | null
          payload: NonNullable<Json>
          rating: number
          traveler_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          comment?: string | null
          created_at?: string
          id?: string
          nps?: number | null
          payload?: NonNullable<Json>
          rating: number
          traveler_user_id: string
          updated_at?: string
        }
        Update: {
          case_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          nps?: number | null
          payload?: NonNullable<Json>
          rating?: number
          traveler_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cc_case_evaluations_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_blackouts: {
        Row: {
          business_id: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          product_id: string | null
          reason: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          product_id?: string | null
          reason: string
          starts_at: string
          updated_at?: string
        }
        Update: {
          business_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          product_id?: string | null
          reason?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commerce_blackouts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "commerce_blackouts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commerce_blackouts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_departures: {
        Row: {
          capacity_reservable: number
          capacity_total: number
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          notes: string | null
          product_id: string
          starts_at: string
          status: string
          template_id: string | null
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity_reservable: number
          capacity_total: number
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          notes?: string | null
          product_id: string
          starts_at: string
          status?: string
          template_id?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          capacity_reservable?: number
          capacity_total?: number
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          notes?: string | null
          product_id?: string
          starts_at?: string
          status?: string
          template_id?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commerce_departures_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commerce_departures_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "commerce_schedule_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_inventory_adjustments: {
        Row: {
          created_at: string
          created_by: string | null
          delta: number
          departure_id: string
          id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          delta: number
          departure_id: string
          id?: string
          reason: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delta?: number
          departure_id?: string
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "commerce_inventory_adjustments_departure_id_fkey"
            columns: ["departure_id"]
            isOneToOne: false
            referencedRelation: "commerce_departures"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_reservation_holds: {
        Row: {
          created_at: string
          departure_id: string
          expires_at: string
          id: string
          idempotency_key: string
          order_id: string | null
          product_id: string
          quantity: number
          released_reason: string | null
          status: string
          traveler_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          departure_id: string
          expires_at: string
          id?: string
          idempotency_key: string
          order_id?: string | null
          product_id: string
          quantity: number
          released_reason?: string | null
          status?: string
          traveler_user_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          departure_id?: string
          expires_at?: string
          id?: string
          idempotency_key?: string
          order_id?: string | null
          product_id?: string
          quantity?: number
          released_reason?: string | null
          status?: string
          traveler_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commerce_reservation_holds_departure_id_fkey"
            columns: ["departure_id"]
            isOneToOne: false
            referencedRelation: "commerce_departures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commerce_reservation_holds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "concierge_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commerce_reservation_holds_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_schedule_templates: {
        Row: {
          active: boolean
          capacity_reservable: number | null
          capacity_total: number
          created_at: string
          created_by: string | null
          cutoff_minutes: number
          duration_minutes: number
          id: string
          label: string | null
          max_participants: number | null
          min_lead_hours: number
          min_participants: number
          product_id: string
          sale_horizon_days: number
          start_times: string[]
          timezone: string
          updated_at: string
          valid_from: string
          valid_until: string | null
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          capacity_reservable?: number | null
          capacity_total?: number
          created_at?: string
          created_by?: string | null
          cutoff_minutes?: number
          duration_minutes?: number
          id?: string
          label?: string | null
          max_participants?: number | null
          min_lead_hours?: number
          min_participants?: number
          product_id: string
          sale_horizon_days?: number
          start_times: string[]
          timezone?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
          weekdays?: number[]
        }
        Update: {
          active?: boolean
          capacity_reservable?: number | null
          capacity_total?: number
          created_at?: string
          created_by?: string | null
          cutoff_minutes?: number
          duration_minutes?: number
          id?: string
          label?: string | null
          max_participants?: number | null
          min_lead_hours?: number
          min_participants?: number
          product_id?: string
          sale_horizon_days?: number
          start_times?: string[]
          timezone?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "commerce_schedule_templates_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_stay_night_rates: {
        Row: {
          night: string
          price_cents: number
          product_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          night: string
          price_cents: number
          product_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          night?: string
          price_cents?: number
          product_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commerce_stay_night_rates_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      composition_preview_tokens: {
        Row: {
          composition_id: string
          created_at: string
          created_by: string | null
          expires_at: string
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          snapshot: Json | null
          snapshot_hash: string | null
          token: string
          token_digest: string | null
        }
        ComputedFields: never
        Insert: {
          composition_id: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          snapshot?: Json | null
          snapshot_hash?: string | null
          token: string
          token_digest?: string | null
        }
        Update: {
          composition_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          snapshot?: Json | null
          snapshot_hash?: string | null
          token?: string
          token_digest?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "composition_preview_tokens_composition_id_fkey"
            columns: ["composition_id"]
            isOneToOne: false
            referencedRelation: "page_compositions"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_assignments: {
        Row: {
          assigned_at: string
          assigned_by_user_id: string
          case_id: string
          concierge_user_id: string
          created_at: string
          id: string
          payload: NonNullable<Json>
          reason: string | null
          released_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by_user_id: string
          case_id: string
          concierge_user_id: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          reason?: string | null
          released_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_at?: string
          assigned_by_user_id?: string
          case_id?: string
          concierge_user_id?: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          reason?: string | null
          released_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_assignments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_case_links: {
        Row: {
          case_id: string
          created_at: string
          id: string
          link_type: string
          meta: NonNullable<Json>
          target_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          link_type: string
          meta?: NonNullable<Json>
          target_id: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          link_type?: string
          meta?: NonNullable<Json>
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_case_links_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_case_notes: {
        Row: {
          author_user_id: string | null
          body: string
          case_id: string
          created_at: string
          id: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_user_id?: string | null
          body: string
          case_id: string
          created_at?: string
          id?: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          author_user_id?: string | null
          body?: string
          case_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_case_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_case_participants: {
        Row: {
          case_id: string
          created_at: string
          id: string
          is_active: boolean
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_case_participants_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_case_requests: {
        Row: {
          business_id: string | null
          case_id: string
          created_at: string
          id: string
          kind: string
          notes: string | null
          product_id: string | null
          source_ref: string | null
          source_type: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          case_id: string
          created_at?: string
          id?: string
          kind?: string
          notes?: string | null
          product_id?: string | null
          source_ref?: string | null
          source_type: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          business_id?: string | null
          case_id?: string
          created_at?: string
          id?: string
          kind?: string
          notes?: string | null
          product_id?: string | null
          source_ref?: string | null
          source_type?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_case_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "concierge_case_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_case_requests_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_case_requests_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_case_timeline: {
        Row: {
          actor_user_id: string | null
          case_id: string
          event_type: string
          id: string
          occurred_at: string
          payload: NonNullable<Json>
          severity: string
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          case_id: string
          event_type: string
          id?: string
          occurred_at?: string
          payload?: NonNullable<Json>
          severity?: string
          summary?: string | null
        }
        Update: {
          actor_user_id?: string | null
          case_id?: string
          event_type?: string
          id?: string
          occurred_at?: string
          payload?: NonNullable<Json>
          severity?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "concierge_case_timeline_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_cases: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          last_activity_at: string
          priority: string
          priority_reason: string | null
          priority_source: string
          source: string
          status: string
          summary: string | null
          target_response_at: string | null
          traveler_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          last_activity_at?: string
          priority?: string
          priority_reason?: string | null
          priority_source?: string
          source?: string
          status?: string
          summary?: string | null
          target_response_at?: string | null
          traveler_user_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          last_activity_at?: string
          priority?: string
          priority_reason?: string | null
          priority_source?: string
          source?: string
          status?: string
          summary?: string | null
          target_response_at?: string | null
          traveler_user_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      concierge_order_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          event_type: string
          id: string
          order_id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          order_id: string
          payload?: NonNullable<Json>
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          order_id?: string
          payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "concierge_order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "concierge_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_order_items: {
        Row: {
          business_id: string | null
          commission_amount: number
          commission_bps: number
          commission_source: string
          created_at: string
          currency: string
          description: string | null
          entity_id: string | null
          entity_kind: string
          fulfillment_status: string
          guest_notes: string | null
          id: string
          image_url: string | null
          metadata: NonNullable<Json>
          order_id: string
          quantity: number
          scheduled_for: string | null
          subtotal_amount: number
          title: string
          unit_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          commission_amount?: number
          commission_bps?: number
          commission_source?: string
          created_at?: string
          currency?: string
          description?: string | null
          entity_id?: string | null
          entity_kind: string
          fulfillment_status?: string
          guest_notes?: string | null
          id?: string
          image_url?: string | null
          metadata?: NonNullable<Json>
          order_id: string
          quantity?: number
          scheduled_for?: string | null
          subtotal_amount?: number
          title: string
          unit_amount: number
          updated_at?: string
        }
        Update: {
          business_id?: string | null
          commission_amount?: number
          commission_bps?: number
          commission_source?: string
          created_at?: string
          currency?: string
          description?: string | null
          entity_id?: string | null
          entity_kind?: string
          fulfillment_status?: string
          guest_notes?: string | null
          id?: string
          image_url?: string | null
          metadata?: NonNullable<Json>
          order_id?: string
          quantity?: number
          scheduled_for?: string | null
          subtotal_amount?: number
          title?: string
          unit_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_order_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "concierge_order_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "concierge_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_orders: {
        Row: {
          cancelled_at: string | null
          cancelled_reason: string | null
          commission_amount: number
          created_at: string
          created_by: string | null
          currency: string
          destination_name: string | null
          discount_amount: number
          editorial_summary: string | null
          editorial_title: string | null
          email_booking_cancelled_at: string | null
          email_booking_created_at: string | null
          email_booking_paid_at: string | null
          email_booking_refunded_at: string | null
          email_post_sent_at: string | null
          email_t14_sent_at: string | null
          email_t3_sent_at: string | null
          email_welcome_sent_at: string | null
          expires_at: string | null
          folio: string
          id: string
          metadata: NonNullable<Json>
          paid_at: string | null
          payment_provider: string | null
          payment_provider_intent_id: string | null
          source_case_id: string | null
          source_kind: string
          source_proposal_id: string | null
          status: string
          subtotal_amount: number
          tax_amount: number
          total_amount: number
          travel_plan_id: string | null
          traveler_email: string | null
          traveler_locale: string | null
          traveler_name: string | null
          traveler_phone: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          cancelled_reason?: string | null
          commission_amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          destination_name?: string | null
          discount_amount?: number
          editorial_summary?: string | null
          editorial_title?: string | null
          email_booking_cancelled_at?: string | null
          email_booking_created_at?: string | null
          email_booking_paid_at?: string | null
          email_booking_refunded_at?: string | null
          email_post_sent_at?: string | null
          email_t14_sent_at?: string | null
          email_t3_sent_at?: string | null
          email_welcome_sent_at?: string | null
          expires_at?: string | null
          folio: string
          id?: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          payment_provider?: string | null
          payment_provider_intent_id?: string | null
          source_case_id?: string | null
          source_kind: string
          source_proposal_id?: string | null
          status?: string
          subtotal_amount?: number
          tax_amount?: number
          total_amount?: number
          travel_plan_id?: string | null
          traveler_email?: string | null
          traveler_locale?: string | null
          traveler_name?: string | null
          traveler_phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancelled_at?: string | null
          cancelled_reason?: string | null
          commission_amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          destination_name?: string | null
          discount_amount?: number
          editorial_summary?: string | null
          editorial_title?: string | null
          email_booking_cancelled_at?: string | null
          email_booking_created_at?: string | null
          email_booking_paid_at?: string | null
          email_booking_refunded_at?: string | null
          email_post_sent_at?: string | null
          email_t14_sent_at?: string | null
          email_t3_sent_at?: string | null
          email_welcome_sent_at?: string | null
          expires_at?: string | null
          folio?: string
          id?: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          payment_provider?: string | null
          payment_provider_intent_id?: string | null
          source_case_id?: string | null
          source_kind?: string
          source_proposal_id?: string | null
          status?: string
          subtotal_amount?: number
          tax_amount?: number
          total_amount?: number
          travel_plan_id?: string | null
          traveler_email?: string | null
          traveler_locale?: string | null
          traveler_name?: string | null
          traveler_phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "concierge_orders_source_case_id_fkey"
            columns: ["source_case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_orders_source_proposal_id_fkey"
            columns: ["source_proposal_id"]
            isOneToOne: false
            referencedRelation: "concierge_proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_orders_travel_plan_id_fkey"
            columns: ["travel_plan_id"]
            isOneToOne: false
            referencedRelation: "travel_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_profiles: {
        Row: {
          active: boolean
          created_at: string
          display_name: string | null
          id: string
          languages: NonNullable<Json>
          max_active_requests: number
          specialties: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          display_name?: string | null
          id?: string
          languages?: NonNullable<Json>
          max_active_requests?: number
          specialties?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string | null
          id?: string
          languages?: NonNullable<Json>
          max_active_requests?: number
          specialties?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      concierge_proposal_items: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          day_index: number | null
          duration_minutes: number | null
          id: string
          is_suggestion: boolean
          notes: string | null
          position: number
          proposal_id: string
          quote_id: string | null
          request_id: string | null
          source: string
          starts_at_local: string | null
          target_id: string | null
          target_kind: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          created_at?: string
          currency?: string
          day_index?: number | null
          duration_minutes?: number | null
          id?: string
          is_suggestion?: boolean
          notes?: string | null
          position?: number
          proposal_id: string
          quote_id?: string | null
          request_id?: string | null
          source?: string
          starts_at_local?: string | null
          target_id?: string | null
          target_kind?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          day_index?: number | null
          duration_minutes?: number | null
          id?: string
          is_suggestion?: boolean
          notes?: string | null
          position?: number
          proposal_id?: string
          quote_id?: string | null
          request_id?: string | null
          source?: string
          starts_at_local?: string | null
          target_id?: string | null
          target_kind?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_proposal_items_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "concierge_proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_proposal_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "concierge_quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_proposal_items_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "concierge_case_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_proposal_templates: {
        Row: {
          created_at: string
          description: string | null
          id: string
          items: NonNullable<Json>
          owner_user_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          items?: NonNullable<Json>
          owner_user_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          items?: NonNullable<Json>
          owner_user_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      concierge_proposals: {
        Row: {
          case_id: string
          created_at: string
          created_by_user_id: string | null
          currency: string
          id: string
          pay_reminder_r1_sent_at: string | null
          pay_reminder_r2_sent_at: string | null
          pay_reminder_r3_sent_at: string | null
          pay_reminder_team_sent_at: string | null
          payload: NonNullable<Json>
          responded_at: string | null
          sent_at: string | null
          status: string
          summary: string | null
          supersedes_proposal_id: string | null
          terms: string | null
          total_amount_cents: number
          updated_at: string
          valid_until: string | null
          version: number
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          created_by_user_id?: string | null
          currency?: string
          id?: string
          pay_reminder_r1_sent_at?: string | null
          pay_reminder_r2_sent_at?: string | null
          pay_reminder_r3_sent_at?: string | null
          pay_reminder_team_sent_at?: string | null
          payload?: NonNullable<Json>
          responded_at?: string | null
          sent_at?: string | null
          status?: string
          summary?: string | null
          supersedes_proposal_id?: string | null
          terms?: string | null
          total_amount_cents?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
          viewed_at?: string | null
        }
        Update: {
          case_id?: string
          created_at?: string
          created_by_user_id?: string | null
          currency?: string
          id?: string
          pay_reminder_r1_sent_at?: string | null
          pay_reminder_r2_sent_at?: string | null
          pay_reminder_r3_sent_at?: string | null
          pay_reminder_team_sent_at?: string | null
          payload?: NonNullable<Json>
          responded_at?: string | null
          sent_at?: string | null
          status?: string
          summary?: string | null
          supersedes_proposal_id?: string | null
          terms?: string | null
          total_amount_cents?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "concierge_proposals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_proposals_supersedes_proposal_id_fkey"
            columns: ["supersedes_proposal_id"]
            isOneToOne: false
            referencedRelation: "concierge_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_prospect_events: {
        Row: {
          actor_user_id: string | null
          body: string | null
          created_at: string
          id: string
          kind: string
          meta: NonNullable<Json>
          prospect_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          meta?: NonNullable<Json>
          prospect_id: string
        }
        Update: {
          actor_user_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          prospect_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "concierge_prospect_events_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "concierge_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      concierge_prospects: {
        Row: {
          assigned_concierge_user_id: string | null
          capture_reason: string | null
          case_id: string | null
          consent_at: string
          consent_contact: boolean
          consent_text: string
          converted_at: string | null
          created_at: string
          destination_slug: string | null
          email: string | null
          first_name: string
          handoff_summary: string | null
          id: string
          language: string
          last_activity_at: string
          linked_user_id: string | null
          lost_reason: string | null
          next_followup_at: string | null
          phone_e164: string
          recontact_due_at: string | null
          recontact_trip_date: string | null
          rescue_since: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          stage: string
          temperature: string
          travel_plan_id: string | null
          trip_brief: NonNullable<Json>
          trip_items: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_concierge_user_id?: string | null
          capture_reason?: string | null
          case_id?: string | null
          consent_at?: string
          consent_contact: boolean
          consent_text: string
          converted_at?: string | null
          created_at?: string
          destination_slug?: string | null
          email?: string | null
          first_name: string
          handoff_summary?: string | null
          id?: string
          language?: string
          last_activity_at?: string
          linked_user_id?: string | null
          lost_reason?: string | null
          next_followup_at?: string | null
          phone_e164: string
          recontact_due_at?: string | null
          recontact_trip_date?: string | null
          rescue_since?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          stage?: string
          temperature?: string
          travel_plan_id?: string | null
          trip_brief?: NonNullable<Json>
          trip_items?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          assigned_concierge_user_id?: string | null
          capture_reason?: string | null
          case_id?: string | null
          consent_at?: string
          consent_contact?: boolean
          consent_text?: string
          converted_at?: string | null
          created_at?: string
          destination_slug?: string | null
          email?: string | null
          first_name?: string
          handoff_summary?: string | null
          id?: string
          language?: string
          last_activity_at?: string
          linked_user_id?: string | null
          lost_reason?: string | null
          next_followup_at?: string | null
          phone_e164?: string
          recontact_due_at?: string | null
          recontact_trip_date?: string | null
          rescue_since?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          stage?: string
          temperature?: string
          travel_plan_id?: string | null
          trip_brief?: NonNullable<Json>
          trip_items?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      concierge_quotes: {
        Row: {
          business_id: string
          case_id: string
          created_at: string
          currency: string
          expired_at: string | null
          id: string
          notes: string | null
          payload: NonNullable<Json>
          request_id: string
          status: string
          submitted_at: string | null
          submitted_by_user_id: string | null
          terms: string | null
          total_amount_cents: number | null
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          case_id: string
          created_at?: string
          currency?: string
          expired_at?: string | null
          id?: string
          notes?: string | null
          payload?: NonNullable<Json>
          request_id: string
          status?: string
          submitted_at?: string | null
          submitted_by_user_id?: string | null
          terms?: string | null
          total_amount_cents?: number | null
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          business_id?: string
          case_id?: string
          created_at?: string
          currency?: string
          expired_at?: string | null
          id?: string
          notes?: string | null
          payload?: NonNullable<Json>
          request_id?: string
          status?: string
          submitted_at?: string | null
          submitted_by_user_id?: string | null
          terms?: string | null
          total_amount_cents?: number | null
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "concierge_quotes_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "concierge_quotes_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_quotes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concierge_quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "concierge_case_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      content_audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity_id: string
          entity_kind: Database["public"]["Enums"]["entity_kind"]
          from_status: Database["public"]["Enums"]["content_status"] | null
          id: string
          metadata: NonNullable<Json>
          notes: string | null
          to_status: Database["public"]["Enums"]["content_status"] | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity_id: string
          entity_kind: Database["public"]["Enums"]["entity_kind"]
          from_status?: Database["public"]["Enums"]["content_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          notes?: string | null
          to_status?: Database["public"]["Enums"]["content_status"] | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string
          entity_kind?: Database["public"]["Enums"]["entity_kind"]
          from_status?: Database["public"]["Enums"]["content_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          notes?: string | null
          to_status?: Database["public"]["Enums"]["content_status"] | null
        }
        Relationships: []
      }
      countries: {
        Row: {
          created_at: string
          created_by: string | null
          default_locale: Database["public"]["Enums"]["locale_code"]
          deleted_at: string | null
          deleted_by: string | null
          id: string
          iso_code: string
          metadata: NonNullable<Json>
          name: string
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          default_locale?: Database["public"]["Enums"]["locale_code"]
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          iso_code: string
          metadata?: NonNullable<Json>
          name: string
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_locale?: Database["public"]["Enums"]["locale_code"]
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          iso_code?: string
          metadata?: NonNullable<Json>
          name?: string
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      crm_prospect_invites: {
        Row: {
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          channel: string
          created_at: string
          created_by: string | null
          currency: string | null
          expired_at: string | null
          expires_at: string
          folio: string | null
          id: string
          opened_at: string | null
          order_id: string | null
          product_id: string | null
          prospect_id: string
          purpose: string
          quantity: number
          token_hash: string
          total_amount: number | null
          ttl_hours: number | null
          unit_amount: number | null
          used_at: string | null
          used_by: string | null
          visit_date: string | null
        }
        ComputedFields: never
        Insert: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          channel?: string
          created_at?: string
          created_by?: string | null
          currency?: string | null
          expired_at?: string | null
          expires_at?: string
          folio?: string | null
          id?: string
          opened_at?: string | null
          order_id?: string | null
          product_id?: string | null
          prospect_id: string
          purpose: string
          quantity?: number
          token_hash: string
          total_amount?: number | null
          ttl_hours?: number | null
          unit_amount?: number | null
          used_at?: string | null
          used_by?: string | null
          visit_date?: string | null
        }
        Update: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          channel?: string
          created_at?: string
          created_by?: string | null
          currency?: string | null
          expired_at?: string | null
          expires_at?: string
          folio?: string | null
          id?: string
          opened_at?: string | null
          order_id?: string | null
          product_id?: string | null
          prospect_id?: string
          purpose?: string
          quantity?: number
          token_hash?: string
          total_amount?: number | null
          ttl_hours?: number | null
          unit_amount?: number | null
          used_at?: string | null
          used_by?: string | null
          visit_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_prospect_invites_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "concierge_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_prospect_invites_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "concierge_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_whatsapp_inbox: {
        Row: {
          attempts: number
          delivery_key: string
          event: string
          id: string
          lease_until: string | null
          line_id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          delivery_key: string
          event: string
          id?: string
          lease_until?: string | null
          line_id: string
          next_attempt_at?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Update: {
          attempts?: number
          delivery_key?: string
          event?: string
          id?: string
          lease_until?: string | null
          line_id?: string
          next_attempt_at?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_whatsapp_inbox_line_id_fkey"
            columns: ["line_id"]
            isOneToOne: false
            referencedRelation: "crm_whatsapp_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_whatsapp_lines: {
        Row: {
          alux_enabled: boolean
          alux_greeting: string | null
          alux_highlights: string | null
          alux_tone: string
          auto_recontact: boolean
          created_at: string
          created_by: string | null
          id: string
          instance_name: string
          label: string
          last_state_at: string | null
          owner_business_id: string | null
          phone_e164: string | null
          profile_name: string | null
          qr_code: string | null
          qr_updated_at: string | null
          status: string
          updated_at: string
          webhook_base_url: string | null
        }
        ComputedFields: never
        Insert: {
          alux_enabled?: boolean
          alux_greeting?: string | null
          alux_highlights?: string | null
          alux_tone?: string
          auto_recontact?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          instance_name: string
          label: string
          last_state_at?: string | null
          owner_business_id?: string | null
          phone_e164?: string | null
          profile_name?: string | null
          qr_code?: string | null
          qr_updated_at?: string | null
          status?: string
          updated_at?: string
          webhook_base_url?: string | null
        }
        Update: {
          alux_enabled?: boolean
          alux_greeting?: string | null
          alux_highlights?: string | null
          alux_tone?: string
          auto_recontact?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          instance_name?: string
          label?: string
          last_state_at?: string | null
          owner_business_id?: string | null
          phone_e164?: string | null
          profile_name?: string | null
          qr_code?: string | null
          qr_updated_at?: string | null
          status?: string
          updated_at?: string
          webhook_base_url?: string | null
        }
        Relationships: []
      }
      crm_whatsapp_outbox: {
        Row: {
          attempts: number
          created_at: string
          dedupe_key: string
          id: string
          kind: string
          last_error: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          prospect_id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          dedupe_key: string
          id?: string
          kind: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          prospect_id: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          dedupe_key?: string
          id?: string
          kind?: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          prospect_id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_whatsapp_outbox_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "concierge_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      destination_media: {
        Row: {
          created_at: string
          destination_id: string
          id: string
          media_asset_id: string
          role: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_id: string
          id?: string
          media_asset_id: string
          role?: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          destination_id?: string
          id?: string
          media_asset_id?: string
          role?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "destination_media_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "destination_media_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      destination_zone_media: {
        Row: {
          created_at: string
          id: string
          media_asset_id: string
          role: string
          sort_order: number
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_asset_id: string
          role?: string
          sort_order?: number
          zone_id: string
        }
        Update: {
          created_at?: string
          id?: string
          media_asset_id?: string
          role?: string
          sort_order?: number
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "destination_zone_media_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "destination_zone_media_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "destination_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      destination_zones: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          description: string | null
          destination_id: string
          id: string
          is_demo_seed: boolean
          metadata: NonNullable<Json>
          name: string
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          destination_id: string
          id?: string
          is_demo_seed?: boolean
          metadata?: NonNullable<Json>
          name: string
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          destination_id?: string
          id?: string
          is_demo_seed?: boolean
          metadata?: NonNullable<Json>
          name?: string
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "destination_zones_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      destinations: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          description: string | null
          hero_media_id: string | null
          hero_palette: Database["public"]["Enums"]["hero_palette"]
          highlights: string[]
          id: string
          is_demo_seed: boolean
          latitude: number | null
          longitude: number | null
          metadata: NonNullable<Json>
          name: string
          published_at: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tagline: string | null
          tourism_region_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          hero_media_id?: string | null
          hero_palette?: Database["public"]["Enums"]["hero_palette"]
          highlights?: string[]
          id?: string
          is_demo_seed?: boolean
          latitude?: number | null
          longitude?: number | null
          metadata?: NonNullable<Json>
          name: string
          published_at?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          tourism_region_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          hero_media_id?: string | null
          hero_palette?: Database["public"]["Enums"]["hero_palette"]
          highlights?: string[]
          id?: string
          is_demo_seed?: boolean
          latitude?: number | null
          longitude?: number | null
          metadata?: NonNullable<Json>
          name?: string
          published_at?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          tourism_region_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "destinations_hero_media_id_fkey"
            columns: ["hero_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "destinations_tourism_region_id_fkey"
            columns: ["tourism_region_id"]
            isOneToOne: false
            referencedRelation: "tourism_regions"
            referencedColumns: ["id"]
          },
        ]
      }
      eb_block_comments: {
        Row: {
          author_id: string
          block_id: string
          body: string
          composition_id: string
          created_at: string
          id: string
          resolved_at: string | null
          resolved_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          block_id: string
          body: string
          composition_id: string
          created_at?: string
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          block_id?: string
          body?: string
          composition_id?: string
          created_at?: string
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eb_block_comments_composition_id_fkey"
            columns: ["composition_id"]
            isOneToOne: false
            referencedRelation: "page_compositions"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_route_stops: {
        Row: {
          created_at: string
          created_by: string | null
          day_number: number | null
          duration_minutes: number | null
          entity_id: string | null
          entity_kind: string
          id: string
          note: string | null
          position: number
          route_id: string
          title: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          day_number?: number | null
          duration_minutes?: number | null
          entity_id?: string | null
          entity_kind: string
          id?: string
          note?: string | null
          position?: number
          route_id: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day_number?: number | null
          duration_minutes?: number | null
          entity_id?: string | null
          entity_kind?: string
          id?: string
          note?: string | null
          position?: number
          route_id?: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "editorial_route_stops_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "editorial_routes"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_routes: {
        Row: {
          audiences: string[]
          body: string | null
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          destination_ids: string[]
          difficulty: string | null
          duration_days: number
          duration_hours: number | null
          gallery_media_ids: string[]
          id: string
          interests: string[]
          is_demo_seed: boolean
          locale: Database["public"]["Enums"]["locale_code"]
          name: string
          origin_destination_id: string | null
          pace: string | null
          palette: Database["public"]["Enums"]["hero_palette"] | null
          published_at: string | null
          region_slug: string
          seasons: string[]
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          summary: string | null
          updated_at: string
          updated_by: string | null
          zone_ids: string[]
        }
        ComputedFields: never
        Insert: {
          audiences?: string[]
          body?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          destination_ids?: string[]
          difficulty?: string | null
          duration_days?: number
          duration_hours?: number | null
          gallery_media_ids?: string[]
          id?: string
          interests?: string[]
          is_demo_seed?: boolean
          locale?: Database["public"]["Enums"]["locale_code"]
          name: string
          origin_destination_id?: string | null
          pace?: string | null
          palette?: Database["public"]["Enums"]["hero_palette"] | null
          published_at?: string | null
          region_slug?: string
          seasons?: string[]
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          summary?: string | null
          updated_at?: string
          updated_by?: string | null
          zone_ids?: string[]
        }
        Update: {
          audiences?: string[]
          body?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          destination_ids?: string[]
          difficulty?: string | null
          duration_days?: number
          duration_hours?: number | null
          gallery_media_ids?: string[]
          id?: string
          interests?: string[]
          is_demo_seed?: boolean
          locale?: Database["public"]["Enums"]["locale_code"]
          name?: string
          origin_destination_id?: string | null
          pace?: string | null
          palette?: Database["public"]["Enums"]["hero_palette"] | null
          published_at?: string | null
          region_slug?: string
          seasons?: string[]
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          summary?: string | null
          updated_at?: string
          updated_by?: string | null
          zone_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "editorial_routes_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_routes_origin_destination_id_fkey"
            columns: ["origin_destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      entity_field_provenance: {
        Row: {
          captured_at: string
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          evidence_checksum: string | null
          evidence_ref: string | null
          field_path: string
          id: string
          metadata: NonNullable<Json>
          observed_at: string
          source_kind: string
          source_owner: string
          source_url: string
          superseded_at: string | null
          superseded_by: string | null
          updated_at: string
          verification_level: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          evidence_checksum?: string | null
          evidence_ref?: string | null
          field_path: string
          id?: string
          metadata?: NonNullable<Json>
          observed_at: string
          source_kind: string
          source_owner: string
          source_url: string
          superseded_at?: string | null
          superseded_by?: string | null
          updated_at?: string
          verification_level?: string
        }
        Update: {
          captured_at?: string
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          evidence_checksum?: string | null
          evidence_ref?: string | null
          field_path?: string
          id?: string
          metadata?: NonNullable<Json>
          observed_at?: string
          source_kind?: string
          source_owner?: string
          source_url?: string
          superseded_at?: string | null
          superseded_by?: string | null
          updated_at?: string
          verification_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_field_provenance_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "entity_field_provenance"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_presentation_mode_history: {
        Row: {
          action: string
          actor_user_id: string | null
          cover_media_asset_id: string | null
          created_at: string
          entity_id: string
          entity_kind: string
          from_mode: string | null
          from_state: string | null
          id: string
          reason: string | null
          to_mode: string | null
          to_state: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          cover_media_asset_id?: string | null
          created_at?: string
          entity_id: string
          entity_kind: string
          from_mode?: string | null
          from_state?: string | null
          id?: string
          reason?: string | null
          to_mode?: string | null
          to_state?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          cover_media_asset_id?: string | null
          created_at?: string
          entity_id?: string
          entity_kind?: string
          from_mode?: string | null
          from_state?: string | null
          id?: string
          reason?: string | null
          to_mode?: string | null
          to_state?: string | null
        }
        Relationships: []
      }
      entity_presentation_modes: {
        Row: {
          approved_mode: string
          cover_media_asset_id: string | null
          created_at: string
          entity_id: string
          entity_kind: string
          id: string
          reason: string | null
          requested_at: string | null
          requested_by: string | null
          requested_mode: string
          review_state: string
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_mode?: string
          cover_media_asset_id?: string | null
          created_at?: string
          entity_id: string
          entity_kind: string
          id?: string
          reason?: string | null
          requested_at?: string | null
          requested_by?: string | null
          requested_mode?: string
          review_state?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
        }
        Update: {
          approved_mode?: string
          cover_media_asset_id?: string | null
          created_at?: string
          entity_id?: string
          entity_kind?: string
          id?: string
          reason?: string | null
          requested_at?: string | null
          requested_by?: string | null
          requested_mode?: string
          review_state?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_presentation_modes_cover_media_asset_id_fkey"
            columns: ["cover_media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          body: string | null
          business_id: string | null
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          destination_id: string | null
          ends_at: string | null
          event_timezone: string
          exception_dates: NonNullable<Json>
          external_url: string | null
          filter_attributes: NonNullable<Json>
          google_place_id: string | null
          google_place_matched_at: string | null
          id: string
          is_demo_seed: boolean
          is_free: boolean
          latitude: number | null
          locale: Database["public"]["Enums"]["locale_code"]
          longitude: number | null
          published_at: string | null
          recurrence_frequency: string | null
          recurrence_interval: number
          recurrence_until: string | null
          recurrence_weekdays: number[]
          schedule_times: NonNullable<Json>
          slug: string
          starts_at: string
          status: Database["public"]["Enums"]["content_status"]
          summary: string | null
          title: string
          updated_at: string
          updated_by: string | null
          venue_name: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          business_id?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          destination_id?: string | null
          ends_at?: string | null
          event_timezone?: string
          exception_dates?: NonNullable<Json>
          external_url?: string | null
          filter_attributes?: NonNullable<Json>
          google_place_id?: string | null
          google_place_matched_at?: string | null
          id?: string
          is_demo_seed?: boolean
          is_free?: boolean
          latitude?: number | null
          locale?: Database["public"]["Enums"]["locale_code"]
          longitude?: number | null
          published_at?: string | null
          recurrence_frequency?: string | null
          recurrence_interval?: number
          recurrence_until?: string | null
          recurrence_weekdays?: number[]
          schedule_times?: NonNullable<Json>
          slug: string
          starts_at: string
          status?: Database["public"]["Enums"]["content_status"]
          summary?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          venue_name?: string | null
        }
        Update: {
          body?: string | null
          business_id?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          destination_id?: string | null
          ends_at?: string | null
          event_timezone?: string
          exception_dates?: NonNullable<Json>
          external_url?: string | null
          filter_attributes?: NonNullable<Json>
          google_place_id?: string | null
          google_place_matched_at?: string | null
          id?: string
          is_demo_seed?: boolean
          is_free?: boolean
          latitude?: number | null
          locale?: Database["public"]["Enums"]["locale_code"]
          longitude?: number | null
          published_at?: string | null
          recurrence_frequency?: string | null
          recurrence_interval?: number
          recurrence_until?: string | null
          recurrence_weekdays?: number[]
          schedule_times?: NonNullable<Json>
          slug?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["content_status"]
          summary?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          venue_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      faqs: {
        Row: {
          answer: string
          category: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          entity_id: string | null
          entity_kind: Database["public"]["Enums"]["entity_kind"] | null
          id: string
          locale: Database["public"]["Enums"]["locale_code"]
          position: number
          published_at: string | null
          question: string
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id?: string | null
          entity_kind?: Database["public"]["Enums"]["entity_kind"] | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          position?: number
          published_at?: string | null
          question: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          answer?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id?: string | null
          entity_kind?: Database["public"]["Enums"]["entity_kind"] | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          position?: number
          published_at?: string | null
          question?: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      founder_spotlights: {
        Row: {
          boost: number
          business_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          headline: string | null
          id: string
          is_active: boolean
          reason: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          boost?: number
          business_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          headline?: string | null
          id?: string
          is_active?: boolean
          reason: string
          starts_at?: string
          updated_at?: string
        }
        Update: {
          boost?: number
          business_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          headline?: string | null
          id?: string
          is_active?: boolean
          reason?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "founder_spotlights_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "founder_spotlights_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          scope_id: string | null
          scope_type: string | null
          status: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by?: string | null
          role: Database["public"]["Enums"]["app_role"]
          scope_id?: string | null
          scope_type?: string | null
          status?: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          scope_id?: string | null
          scope_type?: string | null
          status?: Database["public"]["Enums"]["invitation_status"]
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      marketplace_search_metrics: {
        Row: {
          category_slug: string | null
          created_at: string
          destination_slug: string | null
          duration_ms: number
          id: string
          q: string | null
          result_count: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category_slug?: string | null
          created_at?: string
          destination_slug?: string | null
          duration_ms?: number
          id?: string
          q?: string | null
          result_count?: number
          user_id?: string | null
        }
        Update: {
          category_slug?: string | null
          created_at?: string
          destination_slug?: string | null
          duration_ms?: number
          id?: string
          q?: string | null
          result_count?: number
          user_id?: string | null
        }
        Relationships: []
      }
      mcp_rate_buckets: {
        Row: {
          count: number
          id: number
          scope_key: string
          tool_name: string
          updated_at: string
          window_seconds: number
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          id?: number
          scope_key: string
          tool_name: string
          updated_at?: string
          window_seconds: number
          window_started_at: string
        }
        Update: {
          count?: number
          id?: number
          scope_key?: string
          tool_name?: string
          updated_at?: string
          window_seconds?: number
          window_started_at?: string
        }
        Relationships: []
      }
      mcp_tool_invocations: {
        Row: {
          client_id: string | null
          contract_version: string
          created_at: string
          duration_ms: number | null
          error_code: string | null
          input_hash: string | null
          invocation_id: string
          locale: string | null
          result_count: number | null
          success: boolean
          tool_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          contract_version: string
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          input_hash?: string | null
          invocation_id?: string
          locale?: string | null
          result_count?: number | null
          success: boolean
          tool_name: string
          user_id?: string | null
        }
        Update: {
          client_id?: string | null
          contract_version?: string
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          input_hash?: string | null
          invocation_id?: string
          locale?: string | null
          result_count?: number | null
          success?: boolean
          tool_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      media_asset_signed_urls: {
        Row: {
          asset_id: string
          attempt_count: number
          bucket: string
          created_at: string
          expires_at: string
          issued_at: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          next_retry_at: string | null
          path: string
          refresh_after: string
          servable_until: string
          signed_url: string
          state: string
          updated_at: string
          variant_id: string
          variant_key: string
          worker_generation: number
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          attempt_count?: number
          bucket: string
          created_at?: string
          expires_at: string
          issued_at: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          next_retry_at?: string | null
          path: string
          refresh_after: string
          servable_until: string
          signed_url: string
          state?: string
          updated_at?: string
          variant_id: string
          variant_key: string
          worker_generation?: number
        }
        Update: {
          asset_id?: string
          attempt_count?: number
          bucket?: string
          created_at?: string
          expires_at?: string
          issued_at?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          next_retry_at?: string | null
          path?: string
          refresh_after?: string
          servable_until?: string
          signed_url?: string
          state?: string
          updated_at?: string
          variant_id?: string
          variant_key?: string
          worker_generation?: number
        }
        Relationships: [
          {
            foreignKeyName: "media_asset_signed_urls_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_asset_signed_urls_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "media_asset_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      media_asset_translations: {
        Row: {
          alt_text: string | null
          alt_text_ai: string | null
          caption: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          intelligence: NonNullable<Json>
          locale: string
          media_id: string
          review_state: Database["public"]["Enums"]["media_review_state"]
          source: Database["public"]["Enums"]["media_text_source"]
          title: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          alt_text_ai?: string | null
          caption?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          intelligence?: NonNullable<Json>
          locale: string
          media_id: string
          review_state?: Database["public"]["Enums"]["media_review_state"]
          source?: Database["public"]["Enums"]["media_text_source"]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          alt_text?: string | null
          alt_text_ai?: string | null
          caption?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          intelligence?: NonNullable<Json>
          locale?: string
          media_id?: string
          review_state?: Database["public"]["Enums"]["media_review_state"]
          source?: Database["public"]["Enums"]["media_text_source"]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_asset_translations_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      media_asset_variants: {
        Row: {
          asset_id: string
          bucket: string
          bytes: number | null
          checksum: string | null
          created_at: string
          engine: string
          engine_version: string | null
          error: string | null
          format: string
          height: number | null
          id: string
          is_current: boolean
          metadata: NonNullable<Json>
          path: string
          processing_ms: number | null
          quality: number | null
          quality_effective: number | null
          source_checksum: string | null
          status: string
          superseded_at: string | null
          superseded_by: string | null
          updated_at: string
          usage_context: string | null
          variant_key: string | null
          width: number
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          bucket?: string
          bytes?: number | null
          checksum?: string | null
          created_at?: string
          engine: string
          engine_version?: string | null
          error?: string | null
          format: string
          height?: number | null
          id?: string
          is_current?: boolean
          metadata?: NonNullable<Json>
          path: string
          processing_ms?: number | null
          quality?: number | null
          quality_effective?: number | null
          source_checksum?: string | null
          status?: string
          superseded_at?: string | null
          superseded_by?: string | null
          updated_at?: string
          usage_context?: string | null
          variant_key?: never
          width: number
        }
        Update: {
          asset_id?: string
          bucket?: string
          bytes?: number | null
          checksum?: string | null
          created_at?: string
          engine?: string
          engine_version?: string | null
          error?: string | null
          format?: string
          height?: number | null
          id?: string
          is_current?: boolean
          metadata?: NonNullable<Json>
          path?: string
          processing_ms?: number | null
          quality?: number | null
          quality_effective?: number | null
          source_checksum?: string | null
          status?: string
          superseded_at?: string | null
          superseded_by?: string | null
          updated_at?: string
          usage_context?: string | null
          variant_key?: never
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "media_asset_variants_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_asset_variants_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "media_asset_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          alt_text: string | null
          alt_text_ai: string | null
          alt_text_locale: string
          alt_text_source: Database["public"]["Enums"]["media_text_source"]
          caption: string | null
          created_at: string
          created_by: string | null
          credit: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          description: string | null
          duration_seconds: number | null
          entity_id: string | null
          entity_kind: string | null
          height: number | null
          id: string
          intelligence: NonNullable<Json>
          is_demo_seed: boolean
          kind: Database["public"]["Enums"]["media_kind"]
          metadata: NonNullable<Json>
          mime_type: string | null
          original_bucket: string | null
          original_bytes: number | null
          original_checksum: string | null
          original_height: number | null
          original_immutable: boolean
          original_mime: string | null
          original_path: string | null
          original_width: number | null
          pipeline_engine: string | null
          pipeline_last_error: string | null
          pipeline_processed_at: string | null
          pipeline_status: string
          review_state: Database["public"]["Enums"]["media_review_state"]
          reviewed_at: string | null
          reviewed_by: string | null
          size_bytes: number | null
          status: Database["public"]["Enums"]["content_status"]
          storage_bucket: string
          storage_path: string
          title: string | null
          updated_at: string
          updated_by: string | null
          usage_context: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          alt_text_ai?: string | null
          alt_text_locale?: string
          alt_text_source?: Database["public"]["Enums"]["media_text_source"]
          caption?: string | null
          created_at?: string
          created_by?: string | null
          credit?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          duration_seconds?: number | null
          entity_id?: string | null
          entity_kind?: string | null
          height?: number | null
          id?: string
          intelligence?: NonNullable<Json>
          is_demo_seed?: boolean
          kind: Database["public"]["Enums"]["media_kind"]
          metadata?: NonNullable<Json>
          mime_type?: string | null
          original_bucket?: string | null
          original_bytes?: number | null
          original_checksum?: string | null
          original_height?: number | null
          original_immutable?: boolean
          original_mime?: string | null
          original_path?: string | null
          original_width?: number | null
          pipeline_engine?: string | null
          pipeline_last_error?: string | null
          pipeline_processed_at?: string | null
          pipeline_status?: string
          review_state?: Database["public"]["Enums"]["media_review_state"]
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes?: number | null
          status?: Database["public"]["Enums"]["content_status"]
          storage_bucket: string
          storage_path: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          usage_context?: string | null
          width?: number | null
        }
        Update: {
          alt_text?: string | null
          alt_text_ai?: string | null
          alt_text_locale?: string
          alt_text_source?: Database["public"]["Enums"]["media_text_source"]
          caption?: string | null
          created_at?: string
          created_by?: string | null
          credit?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          duration_seconds?: number | null
          entity_id?: string | null
          entity_kind?: string | null
          height?: number | null
          id?: string
          intelligence?: NonNullable<Json>
          is_demo_seed?: boolean
          kind?: Database["public"]["Enums"]["media_kind"]
          metadata?: NonNullable<Json>
          mime_type?: string | null
          original_bucket?: string | null
          original_bytes?: number | null
          original_checksum?: string | null
          original_height?: number | null
          original_immutable?: boolean
          original_mime?: string | null
          original_path?: string | null
          original_width?: number | null
          pipeline_engine?: string | null
          pipeline_last_error?: string | null
          pipeline_processed_at?: string | null
          pipeline_status?: string
          review_state?: Database["public"]["Enums"]["media_review_state"]
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes?: number | null
          status?: Database["public"]["Enums"]["content_status"]
          storage_bucket?: string
          storage_path?: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          usage_context?: string | null
          width?: number | null
        }
        Relationships: []
      }
      media_pipeline_benchmarks: {
        Row: {
          asset_id: string | null
          cache_status: string | null
          created_at: string
          delivery_ms: number | null
          engine: string
          format: string
          id: string
          metadata: NonNullable<Json>
          output_bytes: number | null
          processing_ms: number | null
          psnr: number | null
          quality: number | null
          run_id: string
          sample_label: string
          source_bytes: number | null
          source_height: number | null
          source_width: number | null
          ssim: number | null
          target_width: number
          visual_notes: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          cache_status?: string | null
          created_at?: string
          delivery_ms?: number | null
          engine: string
          format: string
          id?: string
          metadata?: NonNullable<Json>
          output_bytes?: number | null
          processing_ms?: number | null
          psnr?: number | null
          quality?: number | null
          run_id: string
          sample_label: string
          source_bytes?: number | null
          source_height?: number | null
          source_width?: number | null
          ssim?: number | null
          target_width: number
          visual_notes?: string | null
        }
        Update: {
          asset_id?: string | null
          cache_status?: string | null
          created_at?: string
          delivery_ms?: number | null
          engine?: string
          format?: string
          id?: string
          metadata?: NonNullable<Json>
          output_bytes?: number | null
          processing_ms?: number | null
          psnr?: number | null
          quality?: number | null
          run_id?: string
          sample_label?: string
          source_bytes?: number | null
          source_height?: number | null
          source_width?: number | null
          ssim?: number | null
          target_width?: number
          visual_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_pipeline_benchmarks_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      media_signature_renew_nonces: {
        Row: {
          expires_at: string
          issued_at: string
          nonce: string
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          issued_at?: string
          nonce: string
          used_by?: string | null
        }
        Update: {
          expires_at?: string
          issued_at?: string
          nonce?: string
          used_by?: string | null
        }
        Relationships: []
      }
      notification_deliveries: {
        Row: {
          attempt_count: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload_ref: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          delivered_at?: string | null
          event_id: string
          event_type: string
          id?: string
          last_error?: string | null
          payload_ref?: NonNullable<Json>
          read_at?: string | null
          recipient_user_id?: string | null
          status?: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          audience?: string
          category?: Database["public"]["Enums"]["notification_category"]
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          delivered_at?: string | null
          event_id?: string
          event_type?: string
          id?: string
          last_error?: string | null
          payload_ref?: NonNullable<Json>
          read_at?: string | null
          recipient_user_id?: string | null
          status?: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          consent_at: string | null
          created_at: string
          enabled: boolean
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          consent_at?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["notification_category"]
          channel?: Database["public"]["Enums"]["notification_channel"]
          consent_at?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_seen_at: string
          p256dh: string
          revoked_at: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_seen_at?: string
          p256dh: string
          revoked_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_seen_at?: string
          p256dh?: string
          revoked_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      notification_subscriptions: {
        Row: {
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          event_type: string
          id: string
          is_active: boolean
          sender_identity: string | null
          template_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          event_type: string
          id?: string
          is_active?: boolean
          sender_identity?: string | null
          template_key?: string | null
          updated_at?: string
        }
        Update: {
          audience?: string
          category?: Database["public"]["Enums"]["notification_category"]
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          event_type?: string
          id?: string
          is_active?: boolean
          sender_identity?: string | null
          template_key?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notification_webhook_endpoints: {
        Row: {
          business_id: string | null
          created_at: string
          id: string
          is_active: boolean
          label: string | null
          owner_user_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          owner_user_id: string
          updated_at?: string
          url: string
        }
        Update: {
          business_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          owner_user_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_webhook_endpoints_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "notification_webhook_endpoints_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          event_type: Database["public"]["Enums"]["order_event_type"]
          id: string
          order_id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          event_type: Database["public"]["Enums"]["order_event_type"]
          id?: string
          order_id: string
          payload?: NonNullable<Json>
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          event_type?: Database["public"]["Enums"]["order_event_type"]
          id?: string
          order_id?: string
          payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          business_id: string
          created_at: string
          currency: string
          id: string
          order_id: string
          product_id: string
          quantity: number
          snapshot_name: string
          snapshot_slug: string
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          currency: string
          id?: string
          order_id: string
          product_id: string
          quantity: number
          snapshot_name: string
          snapshot_slug: string
          unit_price: number
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          currency?: string
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          snapshot_name?: string
          snapshot_slug?: string
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "order_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cancelled_at: string | null
          client_request_id: string | null
          confirmed_at: string | null
          created_at: string
          currency: string
          id: string
          notes: string | null
          paid_at: string | null
          payment_intent_id: string | null
          payment_provider: string | null
          payment_status: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal_amount: number
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          client_request_id?: string | null
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_provider?: string | null
          payment_status?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_amount?: number
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          client_request_id?: string | null
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_provider?: string | null
          payment_status?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_amount?: number
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      page_compositions: {
        Row: {
          active_revision_id: string | null
          approved_at: string | null
          approved_by: string | null
          approved_revision_id: string | null
          approved_snapshot_hash: string | null
          canonical_override: string | null
          created_at: string
          created_by: string | null
          current_draft: NonNullable<Json>
          description: string | null
          draft_author_id: string | null
          draft_hash: string | null
          draft_version: number
          editing_lock: Json | null
          id: string
          is_template: boolean
          kind: Database["public"]["Enums"]["eb_page_kind"]
          page_type: string
          previous_slug: string | null
          published_at: string | null
          published_by: string | null
          robots_directive: string
          scheduled_publish_at: string | null
          scheduled_publish_by: string | null
          scheduled_publish_notes: string | null
          scheduled_revision_id: string | null
          scheduled_snapshot_hash: string | null
          sitemap_changefreq: string | null
          sitemap_priority: number | null
          slug: string
          status: string
          template_of_kind: Database["public"]["Enums"]["eb_page_kind"] | null
          title: string
          updated_at: string
          updated_by: string | null
          variant_key: string
          workflow_notes: string | null
          workflow_state: string
          workflow_updated_at: string | null
          workflow_updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          active_revision_id?: string | null
          approved_at?: string | null
          approved_by?: string | null
          approved_revision_id?: string | null
          approved_snapshot_hash?: string | null
          canonical_override?: string | null
          created_at?: string
          created_by?: string | null
          current_draft?: NonNullable<Json>
          description?: string | null
          draft_author_id?: string | null
          draft_hash?: string | null
          draft_version?: number
          editing_lock?: Json | null
          id?: string
          is_template?: boolean
          kind?: Database["public"]["Enums"]["eb_page_kind"]
          page_type?: string
          previous_slug?: string | null
          published_at?: string | null
          published_by?: string | null
          robots_directive?: string
          scheduled_publish_at?: string | null
          scheduled_publish_by?: string | null
          scheduled_publish_notes?: string | null
          scheduled_revision_id?: string | null
          scheduled_snapshot_hash?: string | null
          sitemap_changefreq?: string | null
          sitemap_priority?: number | null
          slug: string
          status?: string
          template_of_kind?: Database["public"]["Enums"]["eb_page_kind"] | null
          title: string
          updated_at?: string
          updated_by?: string | null
          variant_key?: string
          workflow_notes?: string | null
          workflow_state?: string
          workflow_updated_at?: string | null
          workflow_updated_by?: string | null
        }
        Update: {
          active_revision_id?: string | null
          approved_at?: string | null
          approved_by?: string | null
          approved_revision_id?: string | null
          approved_snapshot_hash?: string | null
          canonical_override?: string | null
          created_at?: string
          created_by?: string | null
          current_draft?: NonNullable<Json>
          description?: string | null
          draft_author_id?: string | null
          draft_hash?: string | null
          draft_version?: number
          editing_lock?: Json | null
          id?: string
          is_template?: boolean
          kind?: Database["public"]["Enums"]["eb_page_kind"]
          page_type?: string
          previous_slug?: string | null
          published_at?: string | null
          published_by?: string | null
          robots_directive?: string
          scheduled_publish_at?: string | null
          scheduled_publish_by?: string | null
          scheduled_publish_notes?: string | null
          scheduled_revision_id?: string | null
          scheduled_snapshot_hash?: string | null
          sitemap_changefreq?: string | null
          sitemap_priority?: number | null
          slug?: string
          status?: string
          template_of_kind?: Database["public"]["Enums"]["eb_page_kind"] | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          variant_key?: string
          workflow_notes?: string | null
          workflow_state?: string
          workflow_updated_at?: string | null
          workflow_updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_compositions_active_revision_fk"
            columns: ["active_revision_id"]
            isOneToOne: false
            referencedRelation: "page_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_compositions_approved_revision_id_fkey"
            columns: ["approved_revision_id"]
            isOneToOne: false
            referencedRelation: "page_revisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_compositions_scheduled_revision_id_fkey"
            columns: ["scheduled_revision_id"]
            isOneToOne: false
            referencedRelation: "page_revisions"
            referencedColumns: ["id"]
          },
        ]
      }
      page_redirects: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          from_path: string
          http_status: number
          id: string
          page_composition_id: string | null
          reason: string | null
          to_path: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          from_path: string
          http_status?: number
          id?: string
          page_composition_id?: string | null
          reason?: string | null
          to_path: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          from_path?: string
          http_status?: number
          id?: string
          page_composition_id?: string | null
          reason?: string | null
          to_path?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_redirects_page_composition_id_fkey"
            columns: ["page_composition_id"]
            isOneToOne: false
            referencedRelation: "page_compositions"
            referencedColumns: ["id"]
          },
        ]
      }
      page_revisions: {
        Row: {
          composition_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          revision_number: number
          snapshot: NonNullable<Json>
          snapshot_hash: string | null
        }
        ComputedFields: never
        Insert: {
          composition_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          revision_number: number
          snapshot: NonNullable<Json>
          snapshot_hash?: string | null
        }
        Update: {
          composition_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          revision_number?: number
          snapshot?: NonNullable<Json>
          snapshot_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_revisions_composition_id_fkey"
            columns: ["composition_id"]
            isOneToOne: false
            referencedRelation: "page_compositions"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          blocks: NonNullable<Json>
          body: string | null
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_system: boolean
          locale: Database["public"]["Enums"]["locale_code"]
          published_at: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          blocks?: NonNullable<Json>
          body?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_system?: boolean
          locale?: Database["public"]["Enums"]["locale_code"]
          published_at?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          blocks?: NonNullable<Json>
          body?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_system?: boolean
          locale?: Database["public"]["Enums"]["locale_code"]
          published_at?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pages_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          event_type: string
          id: string
          order_id: string | null
          payload: NonNullable<Json>
          processed_at: string | null
          provider: string
          provider_event_id: string
          received_at: string
        }
        ComputedFields: never
        Insert: {
          event_type: string
          id?: string
          order_id?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          provider: string
          provider_event_id: string
          received_at?: string
        }
        Update: {
          event_type?: string
          id?: string
          order_id?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          provider?: string
          provider_event_id?: string
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          action: string
          category: string
          created_at: string
          description: string | null
          id: string
          is_dangerous: boolean
          key: string
          label: string
          resource: string
        }
        ComputedFields: never
        Insert: {
          action: string
          category: string
          created_at?: string
          description?: string | null
          id?: string
          is_dangerous?: boolean
          key: string
          label: string
          resource: string
        }
        Update: {
          action?: string
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_dangerous?: boolean
          key?: string
          label?: string
          resource?: string
        }
        Relationships: []
      }
      permissions_audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          role: Database["public"]["Enums"]["app_role"] | null
          scope_id: string | null
          scope_type: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role?: Database["public"]["Enums"]["app_role"] | null
          scope_id?: string | null
          scope_type?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role?: Database["public"]["Enums"]["app_role"] | null
          scope_id?: string | null
          scope_type?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      place_authorities: {
        Row: {
          authority_kind_id: string
          authority_name: string | null
          business_id: string | null
          created_at: string
          id: string
          is_primary: boolean
          notes: string | null
          place_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authority_kind_id: string
          authority_name?: string | null
          business_id?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          notes?: string | null
          place_id: string
          updated_at?: string
        }
        Update: {
          authority_kind_id?: string
          authority_name?: string | null
          business_id?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          notes?: string | null
          place_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_authorities_authority_kind_id_fkey"
            columns: ["authority_kind_id"]
            isOneToOne: false
            referencedRelation: "place_authority_kinds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_authorities_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "place_authorities_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_authorities_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "points_of_interest"
            referencedColumns: ["id"]
          },
        ]
      }
      place_authority_kinds: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      place_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      place_category_links: {
        Row: {
          category_id: string
          created_at: string
          place_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          place_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          place_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_category_links_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "place_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_category_links_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "points_of_interest"
            referencedColumns: ["id"]
          },
        ]
      }
      place_events: {
        Row: {
          created_at: string
          event_id: string
          id: string
          notes: string | null
          place_id: string
          relation_kind: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          notes?: string | null
          place_id: string
          relation_kind?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          notes?: string | null
          place_id?: string
          relation_kind?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_events_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_events_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "points_of_interest"
            referencedColumns: ["id"]
          },
        ]
      }
      place_hours: {
        Row: {
          closes_at: string | null
          created_at: string
          day_of_week: number
          id: string
          is_closed: boolean
          notes: string | null
          opens_at: string | null
          place_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closes_at?: string | null
          created_at?: string
          day_of_week: number
          id?: string
          is_closed?: boolean
          notes?: string | null
          opens_at?: string | null
          place_id: string
          updated_at?: string
        }
        Update: {
          closes_at?: string | null
          created_at?: string
          day_of_week?: number
          id?: string
          is_closed?: boolean
          notes?: string | null
          opens_at?: string | null
          place_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_hours_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "points_of_interest"
            referencedColumns: ["id"]
          },
        ]
      }
      place_media: {
        Row: {
          created_at: string
          id: string
          media_asset_id: string
          place_id: string
          role: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_asset_id: string
          place_id: string
          role?: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          media_asset_id?: string
          place_id?: string
          role?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "place_media_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_media_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "points_of_interest"
            referencedColumns: ["id"]
          },
        ]
      }
      place_products: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          place_id: string
          product_id: string
          relation_kind: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          place_id: string
          product_id: string
          relation_kind?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          place_id?: string
          product_id?: string
          relation_kind?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_products_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "points_of_interest"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      place_types: {
        Row: {
          attraction_family: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attraction_family?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          attraction_family?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      platform_locales: {
        Row: {
          code: string
          created_at: string
          flag: string
          is_active: boolean
          is_default: boolean
          label: string
          native_label: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          flag?: string
          is_active?: boolean
          is_default?: boolean
          label: string
          native_label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          flag?: string
          is_active?: boolean
          is_default?: boolean
          label?: string
          native_label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          created_at: string
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      points_of_interest: {
        Row: {
          accessibility: NonNullable<Json>
          address_line: string | null
          admission_kind: string | null
          amenities: NonNullable<Json>
          attraction_family: string | null
          best_time_to_visit: string | null
          contact_email: string | null
          contact_phone: string | null
          contact_website: string | null
          contact_whatsapp: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          description: string | null
          destination_id: string
          destination_zone_id: string | null
          directions: string | null
          entry_fee_notes: string | null
          google_place_id: string | null
          google_place_matched_at: string | null
          highlights: NonNullable<Json>
          id: string
          is_demo_seed: boolean
          latitude: number | null
          longitude: number | null
          metadata: NonNullable<Json>
          name: string
          official_name: string | null
          place_type_id: string | null
          price_currency: string
          price_from: number | null
          price_to: number | null
          published_at: string | null
          short_description: string | null
          slug: string
          social_links: NonNullable<Json>
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
          visit_duration_minutes: number | null
        }
        ComputedFields: never
        Insert: {
          accessibility?: NonNullable<Json>
          address_line?: string | null
          admission_kind?: string | null
          amenities?: NonNullable<Json>
          attraction_family?: string | null
          best_time_to_visit?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          destination_id: string
          destination_zone_id?: string | null
          directions?: string | null
          entry_fee_notes?: string | null
          google_place_id?: string | null
          google_place_matched_at?: string | null
          highlights?: NonNullable<Json>
          id?: string
          is_demo_seed?: boolean
          latitude?: number | null
          longitude?: number | null
          metadata?: NonNullable<Json>
          name: string
          official_name?: string | null
          place_type_id?: string | null
          price_currency?: string
          price_from?: number | null
          price_to?: number | null
          published_at?: string | null
          short_description?: string | null
          slug: string
          social_links?: NonNullable<Json>
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
          visit_duration_minutes?: number | null
        }
        Update: {
          accessibility?: NonNullable<Json>
          address_line?: string | null
          admission_kind?: string | null
          amenities?: NonNullable<Json>
          attraction_family?: string | null
          best_time_to_visit?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          destination_id?: string
          destination_zone_id?: string | null
          directions?: string | null
          entry_fee_notes?: string | null
          google_place_id?: string | null
          google_place_matched_at?: string | null
          highlights?: NonNullable<Json>
          id?: string
          is_demo_seed?: boolean
          latitude?: number | null
          longitude?: number | null
          metadata?: NonNullable<Json>
          name?: string
          official_name?: string | null
          place_type_id?: string | null
          price_currency?: string
          price_from?: number | null
          price_to?: number | null
          published_at?: string | null
          short_description?: string | null
          slug?: string
          social_links?: NonNullable<Json>
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
          visit_duration_minutes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "points_of_interest_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_of_interest_destination_zone_id_fkey"
            columns: ["destination_zone_id"]
            isOneToOne: false
            referencedRelation: "destination_zones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_of_interest_place_type_id_fkey"
            columns: ["place_type_id"]
            isOneToOne: false
            referencedRelation: "place_types"
            referencedColumns: ["id"]
          },
        ]
      }
      product_direct_sale_requests: {
        Row: {
          business_id: string
          commission_bps: number | null
          created_at: string
          currency: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          product_id: string
          proposed_price_amount: number | null
          request_note: string | null
          requested_at: string
          requested_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          commission_bps?: number | null
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          product_id: string
          proposed_price_amount?: number | null
          request_note?: string | null
          requested_at?: string
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          commission_bps?: number | null
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          product_id?: string
          proposed_price_amount?: number | null
          request_note?: string | null
          requested_at?: string
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_direct_sale_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "product_direct_sale_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_direct_sale_requests_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_media: {
        Row: {
          created_at: string
          id: string
          media_asset_id: string
          product_id: string
          role: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_asset_id: string
          product_id: string
          role?: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          media_asset_id?: string
          product_id?: string
          role?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_media_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_media_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          accepts_online_payment: boolean
          business_id: string
          capacity: number | null
          conversion_mode: Database["public"]["Enums"]["product_conversion_mode"]
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          description: string | null
          direct_sale_cancellation_policy: string | null
          direct_sale_commission_bps: number | null
          direct_sale_currency: string | null
          direct_sale_enabled: boolean
          direct_sale_max_quantity: number | null
          direct_sale_min_lead_hours: number | null
          direct_sale_price_amount: number | null
          direct_sale_stock: number | null
          direct_sale_terms: string | null
          duration_minutes: number | null
          eligible_for_ems_campaigns: boolean
          filter_attributes: NonNullable<Json>
          generates_commission: boolean
          id: string
          is_demo_seed: boolean
          location_id: string | null
          metadata: NonNullable<Json>
          name: string
          price_amount: number | null
          price_currency: string
          primary_action_label: string | null
          product_type: Database["public"]["Enums"]["product_type"]
          published_at: string | null
          requires_availability: boolean
          secondary_action_label: string | null
          secondary_action_mode: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tagline: string | null
          updated_at: string
          updated_by: string | null
          visibility_level: Database["public"]["Enums"]["product_visibility_level"]
        }
        ComputedFields: never
        Insert: {
          accepts_online_payment?: boolean
          business_id: string
          capacity?: number | null
          conversion_mode?: Database["public"]["Enums"]["product_conversion_mode"]
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          direct_sale_cancellation_policy?: string | null
          direct_sale_commission_bps?: number | null
          direct_sale_currency?: string | null
          direct_sale_enabled?: boolean
          direct_sale_max_quantity?: number | null
          direct_sale_min_lead_hours?: number | null
          direct_sale_price_amount?: number | null
          direct_sale_stock?: number | null
          direct_sale_terms?: string | null
          duration_minutes?: number | null
          eligible_for_ems_campaigns?: boolean
          filter_attributes?: NonNullable<Json>
          generates_commission?: boolean
          id?: string
          is_demo_seed?: boolean
          location_id?: string | null
          metadata?: NonNullable<Json>
          name: string
          price_amount?: number | null
          price_currency?: string
          primary_action_label?: string | null
          product_type: Database["public"]["Enums"]["product_type"]
          published_at?: string | null
          requires_availability?: boolean
          secondary_action_label?: string | null
          secondary_action_mode?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
          visibility_level?: Database["public"]["Enums"]["product_visibility_level"]
        }
        Update: {
          accepts_online_payment?: boolean
          business_id?: string
          capacity?: number | null
          conversion_mode?: Database["public"]["Enums"]["product_conversion_mode"]
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          demo_seed_batch?: string | null
          demo_source_url?: string | null
          description?: string | null
          direct_sale_cancellation_policy?: string | null
          direct_sale_commission_bps?: number | null
          direct_sale_currency?: string | null
          direct_sale_enabled?: boolean
          direct_sale_max_quantity?: number | null
          direct_sale_min_lead_hours?: number | null
          direct_sale_price_amount?: number | null
          direct_sale_stock?: number | null
          direct_sale_terms?: string | null
          duration_minutes?: number | null
          eligible_for_ems_campaigns?: boolean
          filter_attributes?: NonNullable<Json>
          generates_commission?: boolean
          id?: string
          is_demo_seed?: boolean
          location_id?: string | null
          metadata?: NonNullable<Json>
          name?: string
          price_amount?: number | null
          price_currency?: string
          primary_action_label?: string | null
          product_type?: Database["public"]["Enums"]["product_type"]
          published_at?: string | null
          requires_availability?: boolean
          secondary_action_label?: string | null
          secondary_action_mode?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
          visibility_level?: Database["public"]["Enums"]["product_visibility_level"]
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active_mode: Database["public"]["Enums"]["profile_mode"]
          avatar_url: string | null
          country: string | null
          created_at: string
          display_name: string | null
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          phone: string | null
          preferred_language: string
          status: string
          timezone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_mode?: Database["public"]["Enums"]["profile_mode"]
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          preferred_language?: string
          status?: string
          timezone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active_mode?: Database["public"]["Enums"]["profile_mode"]
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          preferred_language?: string
          status?: string
          timezone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          business_id: string | null
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          discount_percent: number | null
          ends_at: string | null
          id: string
          locale: Database["public"]["Enums"]["locale_code"]
          product_id: string | null
          published_at: string | null
          slug: string
          starts_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          terms: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          discount_percent?: number | null
          ends_at?: string | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          product_id?: string | null
          published_at?: string | null
          slug: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          terms?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_id?: string | null
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          discount_percent?: number | null
          ends_at?: string | null
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          product_id?: string | null
          published_at?: string | null
          slug?: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          terms?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promotions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "promotions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotions_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      public_read_cache: {
        Row: {
          key: string
          refreshed_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          refreshed_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          refreshed_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      related_overrides: {
        Row: {
          created_at: string
          created_by: string | null
          demo_seed_batch: string | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["related_entity_kind"]
          id: string
          is_demo_seed: boolean
          mode: Database["public"]["Enums"]["related_override_mode"]
          note: string | null
          position: number | null
          related_entity_id: string
          related_entity_type: Database["public"]["Enums"]["related_entity_kind"]
          surface: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          demo_seed_batch?: string | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["related_entity_kind"]
          id?: string
          is_demo_seed?: boolean
          mode: Database["public"]["Enums"]["related_override_mode"]
          note?: string | null
          position?: number | null
          related_entity_id: string
          related_entity_type: Database["public"]["Enums"]["related_entity_kind"]
          surface: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          demo_seed_batch?: string | null
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["related_entity_kind"]
          id?: string
          is_demo_seed?: boolean
          mode?: Database["public"]["Enums"]["related_override_mode"]
          note?: string | null
          position?: number | null
          related_entity_id?: string
          related_entity_type?: Database["public"]["Enums"]["related_entity_kind"]
          surface?: string
          updated_at?: string
        }
        Relationships: []
      }
      restaurant_booking_settings: {
        Row: {
          billing_enabled: boolean
          billing_mode: string
          business_id: string
          cashier_fail_count: number
          cashier_locked_until: string | null
          cashier_pin_hash: string | null
          confirm_mode: string
          created_at: string
          duration_minutes: number
          floor_plan: NonNullable<Json>
          hours: NonNullable<Json>
          max_days_ahead: number
          max_party: number
          min_notice_minutes: number
          min_party: number
          policies: string | null
          slot_minutes: number
          tables: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          billing_enabled?: boolean
          billing_mode?: string
          business_id: string
          cashier_fail_count?: number
          cashier_locked_until?: string | null
          cashier_pin_hash?: string | null
          confirm_mode?: string
          created_at?: string
          duration_minutes?: number
          floor_plan?: NonNullable<Json>
          hours?: NonNullable<Json>
          max_days_ahead?: number
          max_party?: number
          min_notice_minutes?: number
          min_party?: number
          policies?: string | null
          slot_minutes?: number
          tables?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          billing_enabled?: boolean
          billing_mode?: string
          business_id?: string
          cashier_fail_count?: number
          cashier_locked_until?: string | null
          cashier_pin_hash?: string | null
          confirm_mode?: string
          created_at?: string
          duration_minutes?: number
          floor_plan?: NonNullable<Json>
          hours?: NonNullable<Json>
          max_days_ahead?: number
          max_party?: number
          min_notice_minutes?: number
          min_party?: number
          policies?: string | null
          slot_minutes?: number
          tables?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_booking_settings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "restaurant_booking_settings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_cashier_sessions: {
        Row: {
          business_id: string
          created_at: string
          expires_at: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          expires_at: string
          token_hash: string
        }
        Update: {
          business_id?: string
          created_at?: string
          expires_at?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_cashier_sessions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "restaurant_cashier_sessions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_guest_notes: {
        Row: {
          business_id: string
          note: string | null
          phone_key: string
          tags: string[]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          note?: string | null
          phone_key: string
          tags?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_id?: string
          note?: string | null
          phone_key?: string
          tags?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_guest_notes_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "restaurant_guest_notes_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_reservations: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          folio: string
          guest_email: string | null
          guest_name: string
          guest_phone: string | null
          id: string
          manage_token: string
          note: string | null
          notices_sent_at: string | null
          occasion: string | null
          party_size: number
          source: string
          starts_at: string
          status: string
          status_changed_at: string
          table_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          folio: string
          guest_email?: string | null
          guest_name: string
          guest_phone?: string | null
          id?: string
          manage_token?: string
          note?: string | null
          notices_sent_at?: string | null
          occasion?: string | null
          party_size: number
          source?: string
          starts_at: string
          status?: string
          status_changed_at?: string
          table_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          folio?: string
          guest_email?: string | null
          guest_name?: string
          guest_phone?: string | null
          id?: string
          manage_token?: string
          note?: string | null
          notices_sent_at?: string | null
          occasion?: string | null
          party_size?: number
          source?: string
          starts_at?: string
          status?: string
          status_changed_at?: string
          table_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_reservations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "restaurant_reservations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_slot_holds: {
        Row: {
          business_id: string
          created_at: string
          ends_at: string
          expires_at: string
          party_size: number
          starts_at: string
          table_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          ends_at: string
          expires_at: string
          party_size: number
          starts_at: string
          table_id?: string | null
          token?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          ends_at?: string
          expires_at?: string
          party_size?: number
          starts_at?: string
          table_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_slot_holds_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "restaurant_slot_holds_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_waitlist: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          guest_name: string
          guest_phone: string | null
          id: string
          note: string | null
          party_size: number
          quoted_minutes: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          guest_name: string
          guest_phone?: string | null
          id?: string
          note?: string | null
          party_size: number
          quoted_minutes?: number
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          guest_name?: string
          guest_phone?: string | null
          id?: string
          note?: string | null
          party_size?: number
          quoted_minutes?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_waitlist_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "restaurant_waitlist_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author_display_name: string | null
          author_user_id: string | null
          body: string | null
          business_response: string | null
          business_response_at: string | null
          business_response_by: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          helpful_count: number
          id: string
          language: Database["public"]["Enums"]["locale_code"]
          metadata: NonNullable<Json>
          published_at: string | null
          rating: number
          report_count: number
          status: Database["public"]["Enums"]["content_status"]
          subject_id: string
          subject_kind: Database["public"]["Enums"]["entity_kind"]
          title: string | null
          updated_at: string
          updated_by: string | null
          verified_source: string | null
          visit_date: string | null
          visit_type: string | null
          weight: number
        }
        ComputedFields: never
        Insert: {
          author_display_name?: string | null
          author_user_id?: string | null
          body?: string | null
          business_response?: string | null
          business_response_at?: string | null
          business_response_by?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          helpful_count?: number
          id?: string
          language?: Database["public"]["Enums"]["locale_code"]
          metadata?: NonNullable<Json>
          published_at?: string | null
          rating: number
          report_count?: number
          status?: Database["public"]["Enums"]["content_status"]
          subject_id: string
          subject_kind: Database["public"]["Enums"]["entity_kind"]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          verified_source?: string | null
          visit_date?: string | null
          visit_type?: string | null
          weight?: number
        }
        Update: {
          author_display_name?: string | null
          author_user_id?: string | null
          body?: string | null
          business_response?: string | null
          business_response_at?: string | null
          business_response_by?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          helpful_count?: number
          id?: string
          language?: Database["public"]["Enums"]["locale_code"]
          metadata?: NonNullable<Json>
          published_at?: string | null
          rating?: number
          report_count?: number
          status?: Database["public"]["Enums"]["content_status"]
          subject_id?: string
          subject_kind?: Database["public"]["Enums"]["entity_kind"]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          verified_source?: string | null
          visit_date?: string | null
          visit_type?: string | null
          weight?: number
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          granted_at: string
          granted_by: string | null
          permission_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          permission_id: string
          role_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      roles_catalog: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          icon: string | null
          id: string
          is_system: boolean
          name: string
          slug: string
          sort_order: number
          system_role: Database["public"]["Enums"]["app_role"] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_system?: boolean
          name: string
          slug: string
          sort_order?: number
          system_role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_system?: boolean
          name?: string
          slug?: string
          sort_order?: number
          system_role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Relationships: []
      }
      seo_metadata: {
        Row: {
          canonical_url: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          entity_id: string
          entity_kind: Database["public"]["Enums"]["entity_kind"]
          id: string
          json_ld: Json | null
          locale: Database["public"]["Enums"]["locale_code"]
          meta_description: string | null
          meta_title: string | null
          noindex: boolean
          og_description: string | null
          og_image_media_id: string | null
          og_image_url: string | null
          og_title: string | null
          slug: string | null
          twitter_card: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id: string
          entity_kind: Database["public"]["Enums"]["entity_kind"]
          id?: string
          json_ld?: Json | null
          locale?: Database["public"]["Enums"]["locale_code"]
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_description?: string | null
          og_image_media_id?: string | null
          og_image_url?: string | null
          og_title?: string | null
          slug?: string | null
          twitter_card?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          canonical_url?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id?: string
          entity_kind?: Database["public"]["Enums"]["entity_kind"]
          id?: string
          json_ld?: Json | null
          locale?: Database["public"]["Enums"]["locale_code"]
          meta_description?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_description?: string | null
          og_image_media_id?: string | null
          og_image_url?: string | null
          og_title?: string | null
          slug?: string | null
          twitter_card?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seo_metadata_og_image_media_id_fkey"
            columns: ["og_image_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      states: {
        Row: {
          country_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          iso_code: string | null
          metadata: NonNullable<Json>
          name: string
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          country_id: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          iso_code?: string | null
          metadata?: NonNullable<Json>
          name: string
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          country_id?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          iso_code?: string | null
          metadata?: NonNullable<Json>
          name?: string
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "states_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      system_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          first_seen_at: string
          id: string
          kind: string
          last_seen_at: string
          message: string
          occurrences: number
          payload: NonNullable<Json>
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["system_alert_severity"]
          status: Database["public"]["Enums"]["system_alert_status"]
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          first_seen_at?: string
          id?: string
          kind: string
          last_seen_at?: string
          message: string
          occurrences?: number
          payload?: NonNullable<Json>
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["system_alert_severity"]
          status?: Database["public"]["Enums"]["system_alert_status"]
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          first_seen_at?: string
          id?: string
          kind?: string
          last_seen_at?: string
          message?: string
          occurrences?: number
          payload?: NonNullable<Json>
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["system_alert_severity"]
          status?: Database["public"]["Enums"]["system_alert_status"]
        }
        Relationships: []
      }
      taxi_driver_invitations: {
        Row: {
          applicant_notes: string | null
          created_at: string
          created_by: string | null
          driver_id: string | null
          email: string | null
          english: boolean
          full_name: string | null
          id: string
          insurance_reference: string | null
          invited_email: string | null
          invited_name: string | null
          languages: string[]
          license_number: string | null
          phone: string | null
          plates: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          token: string
          union_name: string | null
          vehicle_class: string
          vehicle_color: string | null
          vehicle_description: string | null
          vehicle_number: string | null
          vehicle_year: number | null
        }
        ComputedFields: never
        Insert: {
          applicant_notes?: string | null
          created_at?: string
          created_by?: string | null
          driver_id?: string | null
          email?: string | null
          english?: boolean
          full_name?: string | null
          id?: string
          insurance_reference?: string | null
          invited_email?: string | null
          invited_name?: string | null
          languages?: string[]
          license_number?: string | null
          phone?: string | null
          plates?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          token?: string
          union_name?: string | null
          vehicle_class?: string
          vehicle_color?: string | null
          vehicle_description?: string | null
          vehicle_number?: string | null
          vehicle_year?: number | null
        }
        Update: {
          applicant_notes?: string | null
          created_at?: string
          created_by?: string | null
          driver_id?: string | null
          email?: string | null
          english?: boolean
          full_name?: string | null
          id?: string
          insurance_reference?: string | null
          invited_email?: string | null
          invited_name?: string | null
          languages?: string[]
          license_number?: string | null
          phone?: string | null
          plates?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          token?: string
          union_name?: string | null
          vehicle_class?: string
          vehicle_color?: string | null
          vehicle_description?: string | null
          vehicle_number?: string | null
          vehicle_year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "taxi_driver_invitations_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "taxi_drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      taxi_drivers: {
        Row: {
          approved: boolean
          created_at: string
          created_by: string | null
          display_name: string
          email: string
          english: boolean
          id: string
          insurance_reference: string | null
          is_available: boolean
          languages: string[]
          last_location_lat: number | null
          last_location_lng: number | null
          license_number: string | null
          location_updated_at: string | null
          phone: string | null
          plates: string
          union_name: string | null
          updated_at: string
          user_id: string
          vehicle_class: string
          vehicle_color: string | null
          vehicle_description: string
          vehicle_number: string | null
          vehicle_year: number | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          created_at?: string
          created_by?: string | null
          display_name: string
          email: string
          english?: boolean
          id?: string
          insurance_reference?: string | null
          is_available?: boolean
          languages?: string[]
          last_location_lat?: number | null
          last_location_lng?: number | null
          license_number?: string | null
          location_updated_at?: string | null
          phone?: string | null
          plates: string
          union_name?: string | null
          updated_at?: string
          user_id: string
          vehicle_class?: string
          vehicle_color?: string | null
          vehicle_description: string
          vehicle_number?: string | null
          vehicle_year?: number | null
        }
        Update: {
          approved?: boolean
          created_at?: string
          created_by?: string | null
          display_name?: string
          email?: string
          english?: boolean
          id?: string
          insurance_reference?: string | null
          is_available?: boolean
          languages?: string[]
          last_location_lat?: number | null
          last_location_lng?: number | null
          license_number?: string | null
          location_updated_at?: string | null
          phone?: string | null
          plates?: string
          union_name?: string | null
          updated_at?: string
          user_id?: string
          vehicle_class?: string
          vehicle_color?: string | null
          vehicle_description?: string
          vehicle_number?: string | null
          vehicle_year?: number | null
        }
        Relationships: []
      }
      taxi_ride_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          event_type: string
          from_status: string | null
          id: string
          note: string | null
          ride_id: string
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          event_type: string
          from_status?: string | null
          id?: string
          note?: string | null
          ride_id: string
          to_status?: string | null
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          event_type?: string
          from_status?: string | null
          id?: string
          note?: string | null
          ride_id?: string
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "taxi_ride_events_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "taxi_rides"
            referencedColumns: ["id"]
          },
        ]
      }
      taxi_rides: {
        Row: {
          accepted_at: string | null
          arrived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cash_paid: boolean
          completed_at: string | null
          created_at: string
          currency: string
          destination_label: string
          destination_lat: number
          destination_lng: number
          distance_km: number
          driver_id: string | null
          driver_rating: number | null
          estimated_minutes: number
          fare_amount: number
          fare_breakdown: Json | null
          folio: string
          hours: number | null
          id: string
          notes: string | null
          origin_label: string
          origin_lat: number
          origin_lng: number
          passengers: number
          payment_method: string
          requested_for: string
          share_token: string | null
          started_at: string | null
          status: string
          stops: NonNullable<Json>
          traveler_comment: string | null
          traveler_id: string
          traveler_name: string
          traveler_phone: string
          traveler_rating: number | null
          trip_mode: string
          updated_at: string
          vehicle_class: string
          wait_charge_cents: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          arrived_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cash_paid?: boolean
          completed_at?: string | null
          created_at?: string
          currency?: string
          destination_label: string
          destination_lat: number
          destination_lng: number
          distance_km: number
          driver_id?: string | null
          driver_rating?: number | null
          estimated_minutes: number
          fare_amount: number
          fare_breakdown?: Json | null
          folio: string
          hours?: number | null
          id?: string
          notes?: string | null
          origin_label: string
          origin_lat: number
          origin_lng: number
          passengers?: number
          payment_method?: string
          requested_for?: string
          share_token?: string | null
          started_at?: string | null
          status?: string
          stops?: NonNullable<Json>
          traveler_comment?: string | null
          traveler_id: string
          traveler_name: string
          traveler_phone: string
          traveler_rating?: number | null
          trip_mode?: string
          updated_at?: string
          vehicle_class?: string
          wait_charge_cents?: number
        }
        Update: {
          accepted_at?: string | null
          arrived_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cash_paid?: boolean
          completed_at?: string | null
          created_at?: string
          currency?: string
          destination_label?: string
          destination_lat?: number
          destination_lng?: number
          distance_km?: number
          driver_id?: string | null
          driver_rating?: number | null
          estimated_minutes?: number
          fare_amount?: number
          fare_breakdown?: Json | null
          folio?: string
          hours?: number | null
          id?: string
          notes?: string | null
          origin_label?: string
          origin_lat?: number
          origin_lng?: number
          passengers?: number
          payment_method?: string
          requested_for?: string
          share_token?: string | null
          started_at?: string | null
          status?: string
          stops?: NonNullable<Json>
          traveler_comment?: string | null
          traveler_id?: string
          traveler_name?: string
          traveler_phone?: string
          traveler_rating?: number | null
          trip_mode?: string
          updated_at?: string
          vehicle_class?: string
          wait_charge_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "taxi_rides_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "taxi_drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      tourism_attribute_definitions: {
        Row: {
          active: boolean
          attribute_key: string
          created_at: string
          family_key: string
          filter_group: string
          filterable: boolean
          help_text: string | null
          id: string
          input_type: string
          label: string
          required: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          attribute_key: string
          created_at?: string
          family_key: string
          filter_group: string
          filterable?: boolean
          help_text?: string | null
          id?: string
          input_type: string
          label: string
          required?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          attribute_key?: string
          created_at?: string
          family_key?: string
          filter_group?: string
          filterable?: boolean
          help_text?: string | null
          id?: string
          input_type?: string
          label?: string
          required?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      tourism_attribute_options: {
        Row: {
          active: boolean
          created_at: string
          definition_id: string
          id: string
          label: string
          sort_order: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          definition_id: string
          id?: string
          label: string
          sort_order?: number
          updated_at?: string
          value: string
        }
        Update: {
          active?: boolean
          created_at?: string
          definition_id?: string
          id?: string
          label?: string
          sort_order?: number
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "tourism_attribute_options_definition_id_fkey"
            columns: ["definition_id"]
            isOneToOne: false
            referencedRelation: "tourism_attribute_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      tourism_regions: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          hero_media_id: string | null
          id: string
          metadata: NonNullable<Json>
          name: string
          slug: string
          state_id: string
          status: Database["public"]["Enums"]["content_status"]
          tagline: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          hero_media_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          name: string
          slug: string
          state_id: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          hero_media_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          name?: string
          slug?: string
          state_id?: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tourism_regions_hero_media_id_fkey"
            columns: ["hero_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tourism_regions_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
        ]
      }
      translations: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          entity_id: string
          entity_kind: Database["public"]["Enums"]["entity_kind"]
          field: string
          id: string
          locale: Database["public"]["Enums"]["locale_code"]
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id: string
          entity_kind: Database["public"]["Enums"]["entity_kind"]
          field: string
          id?: string
          locale: Database["public"]["Enums"]["locale_code"]
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id?: string
          entity_kind?: Database["public"]["Enums"]["entity_kind"]
          field?: string
          id?: string
          locale?: Database["public"]["Enums"]["locale_code"]
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      travel_memories: {
        Row: {
          body: string
          created_at: string
          id: string
          item_id: string | null
          order_id: string | null
          photo_url: string | null
          plan_id: string | null
          rating: number | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          item_id?: string | null
          order_id?: string | null
          photo_url?: string | null
          plan_id?: string | null
          rating?: number | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          item_id?: string | null
          order_id?: string | null
          photo_url?: string | null
          plan_id?: string | null
          rating?: number | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_memories_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "travel_plan_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_memories_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "concierge_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_memories_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "travel_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_plan_items: {
        Row: {
          created_at: string
          day_index: number | null
          duration_minutes: number | null
          id: string
          item_kind: Database["public"]["Enums"]["travel_item_kind"]
          notes: string | null
          plan_id: string
          position: number
          schedule_source: string | null
          snapshot: NonNullable<Json>
          starts_at_local: string | null
          target_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_index?: number | null
          duration_minutes?: number | null
          id?: string
          item_kind: Database["public"]["Enums"]["travel_item_kind"]
          notes?: string | null
          plan_id: string
          position?: number
          schedule_source?: string | null
          snapshot?: NonNullable<Json>
          starts_at_local?: string | null
          target_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_index?: number | null
          duration_minutes?: number | null
          id?: string
          item_kind?: Database["public"]["Enums"]["travel_item_kind"]
          notes?: string | null
          plan_id?: string
          position?: number
          schedule_source?: string | null
          snapshot?: NonNullable<Json>
          starts_at_local?: string | null
          target_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_plan_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "travel_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_plans: {
        Row: {
          archived_at: string | null
          case_id: string | null
          cover_image_url: string | null
          created_at: string
          end_date: string | null
          id: string
          meta: NonNullable<Json>
          notes: string | null
          party_size: number | null
          share_token: string | null
          shared_at: string | null
          source: Database["public"]["Enums"]["travel_plan_source"]
          start_date: string | null
          status: Database["public"]["Enums"]["travel_plan_status"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          case_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          meta?: NonNullable<Json>
          notes?: string | null
          party_size?: number | null
          share_token?: string | null
          shared_at?: string | null
          source?: Database["public"]["Enums"]["travel_plan_source"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["travel_plan_status"]
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          case_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          meta?: NonNullable<Json>
          notes?: string | null
          party_size?: number | null
          share_token?: string | null
          shared_at?: string | null
          source?: Database["public"]["Enums"]["travel_plan_source"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["travel_plan_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_plans_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "concierge_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      traveler_coupons: {
        Row: {
          business_id: string | null
          code: string
          created_at: string
          discount_percent: number | null
          id: string
          promotion_id: string | null
          promotion_slug: string
          qr_token: string
          redeemed_at: string | null
          redeemed_by: string | null
          redeemed_channel:
            | Database["public"]["Enums"]["traveler_coupon_channel"]
            | null
          review_reminder_1_sent_at: string | null
          review_reminder_2_sent_at: string | null
          status: Database["public"]["Enums"]["traveler_coupon_status"]
          terms: string | null
          title: string
          updated_at: string
          user_id: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          code: string
          created_at?: string
          discount_percent?: number | null
          id?: string
          promotion_id?: string | null
          promotion_slug: string
          qr_token?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          redeemed_channel?:
            | Database["public"]["Enums"]["traveler_coupon_channel"]
            | null
          review_reminder_1_sent_at?: string | null
          review_reminder_2_sent_at?: string | null
          status?: Database["public"]["Enums"]["traveler_coupon_status"]
          terms?: string | null
          title: string
          updated_at?: string
          user_id: string
          valid_until: string
        }
        Update: {
          business_id?: string | null
          code?: string
          created_at?: string
          discount_percent?: number | null
          id?: string
          promotion_id?: string | null
          promotion_slug?: string
          qr_token?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          redeemed_channel?:
            | Database["public"]["Enums"]["traveler_coupon_channel"]
            | null
          review_reminder_1_sent_at?: string | null
          review_reminder_2_sent_at?: string | null
          status?: Database["public"]["Enums"]["traveler_coupon_status"]
          terms?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          valid_until?: string
        }
        Relationships: []
      }
      traveler_favorites: {
        Row: {
          created_at: string
          entity_id: string
          entity_kind: Database["public"]["Enums"]["favorite_entity_kind"]
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_kind: Database["public"]["Enums"]["favorite_entity_kind"]
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_kind?: Database["public"]["Enums"]["favorite_entity_kind"]
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      traveler_memory_projection: {
        Row: {
          anonymous_subject_hash: string | null
          created_at: string
          expires_at: string
          id: string
          linked_at: string | null
          personalization: string
          summary: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anonymous_subject_hash?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          linked_at?: string | null
          personalization?: string
          summary?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          anonymous_subject_hash?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          linked_at?: string | null
          personalization?: string
          summary?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      traveler_profiles: {
        Row: {
          accessibility: string[]
          accessibility_needs: string | null
          avatar_url: string | null
          budget_band: string | null
          budget_range: string | null
          consent_personalize: boolean
          consent_share_alux: boolean
          created_at: string
          dietary: string[]
          dietary_restrictions: string | null
          home_country: string | null
          id: string
          interests: NonNullable<Json>
          is_public: boolean
          languages: string[]
          preferred_destinations: NonNullable<Json>
          preferred_language: string | null
          public_bio: string | null
          public_display_name: string | null
          public_handle: string | null
          signals: NonNullable<Json>
          travel_party: NonNullable<Json>
          travel_style: string | null
          travel_style_tags: string[]
          trip_context: NonNullable<Json>
          updated_at: string
          user_id: string
          whatsapp_contact_consent: boolean
          whatsapp_contact_consented_at: string | null
        }
        ComputedFields: never
        Insert: {
          accessibility?: string[]
          accessibility_needs?: string | null
          avatar_url?: string | null
          budget_band?: string | null
          budget_range?: string | null
          consent_personalize?: boolean
          consent_share_alux?: boolean
          created_at?: string
          dietary?: string[]
          dietary_restrictions?: string | null
          home_country?: string | null
          id?: string
          interests?: NonNullable<Json>
          is_public?: boolean
          languages?: string[]
          preferred_destinations?: NonNullable<Json>
          preferred_language?: string | null
          public_bio?: string | null
          public_display_name?: string | null
          public_handle?: string | null
          signals?: NonNullable<Json>
          travel_party?: NonNullable<Json>
          travel_style?: string | null
          travel_style_tags?: string[]
          trip_context?: NonNullable<Json>
          updated_at?: string
          user_id: string
          whatsapp_contact_consent?: boolean
          whatsapp_contact_consented_at?: string | null
        }
        Update: {
          accessibility?: string[]
          accessibility_needs?: string | null
          avatar_url?: string | null
          budget_band?: string | null
          budget_range?: string | null
          consent_personalize?: boolean
          consent_share_alux?: boolean
          created_at?: string
          dietary?: string[]
          dietary_restrictions?: string | null
          home_country?: string | null
          id?: string
          interests?: NonNullable<Json>
          is_public?: boolean
          languages?: string[]
          preferred_destinations?: NonNullable<Json>
          preferred_language?: string | null
          public_bio?: string | null
          public_display_name?: string | null
          public_handle?: string | null
          signals?: NonNullable<Json>
          travel_party?: NonNullable<Json>
          travel_style?: string | null
          travel_style_tags?: string[]
          trip_context?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          whatsapp_contact_consent?: boolean
          whatsapp_contact_consented_at?: string | null
        }
        Relationships: []
      }
      ui_translation_cache: {
        Row: {
          created_at: string
          locale: string
          source_hash: string
          source_text: string
          target_text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          locale: string
          source_hash: string
          source_text: string
          target_text: string
        }
        Update: {
          created_at?: string
          locale?: string
          source_hash?: string
          source_text?: string
          target_text?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          role_id: string | null
          scope_id: string | null
          scope_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          role_id?: string | null
          scope_id?: string | null
          scope_type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          role_id?: string | null
          scope_id?: string | null
          scope_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      user_zone_scopes: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          notes: string | null
          role: Database["public"]["Enums"]["app_role"]
          scope_id: string
          scope_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          notes?: string | null
          role: Database["public"]["Enums"]["app_role"]
          scope_id: string
          scope_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          notes?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          scope_id?: string
          scope_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      visibility_plans: {
        Row: {
          badge_variant: string
          base_price_mxn: number
          color_token: string
          commercial_rules: NonNullable<Json>
          created_at: string
          cycles: NonNullable<Json>
          description_long: string | null
          description_short: string | null
          display_order: number
          id: string
          is_active: boolean
          is_public: boolean
          limits: NonNullable<Json>
          name: string
          reporting: NonNullable<Json>
          slug: string
          updated_at: string
          updated_by: string | null
          visibility_levers: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          badge_variant?: string
          base_price_mxn?: number
          color_token?: string
          commercial_rules?: NonNullable<Json>
          created_at?: string
          cycles?: NonNullable<Json>
          description_long?: string | null
          description_short?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_public?: boolean
          limits?: NonNullable<Json>
          name: string
          reporting?: NonNullable<Json>
          slug: string
          updated_at?: string
          updated_by?: string | null
          visibility_levers?: NonNullable<Json>
        }
        Update: {
          badge_variant?: string
          base_price_mxn?: number
          color_token?: string
          commercial_rules?: NonNullable<Json>
          created_at?: string
          cycles?: NonNullable<Json>
          description_long?: string | null
          description_short?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_public?: boolean
          limits?: NonNullable<Json>
          name?: string
          reporting?: NonNullable<Json>
          slug?: string
          updated_at?: string
          updated_by?: string | null
          visibility_levers?: NonNullable<Json>
        }
        Relationships: []
      }
      whatsapp_agent_alux_notices: {
        Row: {
          created_at: string
          destination_slug: string | null
          id: string
          registered: boolean
          sent_at: string | null
          session_id: string
          skipped_reason: string | null
          started_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_slug?: string | null
          id?: string
          registered?: boolean
          sent_at?: string | null
          session_id: string
          skipped_reason?: string | null
          started_at?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          destination_slug?: string | null
          id?: string
          registered?: boolean
          sent_at?: string | null
          session_id?: string
          skipped_reason?: string | null
          started_at?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      whatsapp_agent_inbound: {
        Row: {
          attempts: number
          body: string | null
          last_error: string | null
          message_id: string
          message_type: string
          processed_at: string | null
          received_at: string
          reply_message_id: string | null
          reply_status: string
          sender: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body?: string | null
          last_error?: string | null
          message_id: string
          message_type: string
          processed_at?: string | null
          received_at?: string
          reply_message_id?: string | null
          reply_status?: string
          sender: string
          sent_at: string
        }
        Update: {
          attempts?: number
          body?: string | null
          last_error?: string | null
          message_id?: string
          message_type?: string
          processed_at?: string | null
          received_at?: string
          reply_message_id?: string | null
          reply_status?: string
          sender?: string
          sent_at?: string
        }
        Relationships: []
      }
      whatsapp_agent_state: {
        Row: {
          id: number
          last_error: string | null
          last_poll_at: string | null
          lease_until: string | null
          next_offset: number | null
          recipient_id: string | null
          setup_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          last_error?: string | null
          last_poll_at?: string | null
          lease_until?: string | null
          next_offset?: number | null
          recipient_id?: string | null
          setup_at?: string
          updated_at?: string
        }
        Update: {
          id?: number
          last_error?: string | null
          last_poll_at?: string | null
          lease_until?: string | null
          next_offset?: number | null
          recipient_id?: string | null
          setup_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      active_founder_spotlights: {
        Row: {
          boost: number | null
          business_id: string | null
          ends_at: string | null
          headline: string | null
          starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          boost?: number | null
          business_id?: string | null
          ends_at?: string | null
          headline?: string | null
          starts_at?: string | null
        }
        Update: {
          boost?: number | null
          business_id?: string | null
          ends_at?: string | null
          headline?: string | null
          starts_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "founder_spotlights_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_effective_visibility"
            referencedColumns: ["business_id"]
          },
          {
            foreignKeyName: "founder_spotlights_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_effective_visibility: {
        Row: {
          badge_variant: string | null
          base_price_mxn: number | null
          business_id: string | null
          business_slug: string | null
          color_token: string | null
          cycle: string | null
          expires_at: string | null
          grant_id: string | null
          is_default: boolean | null
          levers: Json | null
          limits: Json | null
          plan_id: string | null
          plan_name: string | null
          plan_slug: string | null
          starts_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      demo_seed_inventory: {
        Row: {
          demo_seed_batch: string | null
          entity: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _business_venue_actor_ok: {
        Args: { _actor: string; _host: string; _venue: string }
        Returns: boolean
      }
      _cashier_business: { Args: { _token: string }; Returns: string }
      _cashier_hash: {
        Args: { _business_id: string; _secret: string }
        Returns: string
      }
      _commerce_notify_booking: {
        Args: {
          _category: Database["public"]["Enums"]["notification_category"]
          _event: string
          _order: Omit<
            Database["public"]["Tables"]["concierge_orders"]["Row"],
            Database["public"]["Tables"]["concierge_orders"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      _commerce_stay_night_blocked: {
        Args: { _business_id: string; _night: string; _product_id: string }
        Returns: boolean
      }
      _commerce_stay_night_price: {
        Args: { _night: string; _product_id: string }
        Returns: number
      }
      _commerce_stay_rooms_taken: {
        Args: { _night: string; _product_id: string }
        Returns: number
      }
      _concierge_first_response_at: {
        Args: { _case_id: string }
        Returns: string
      }
      _concierge_proposal_publish_to_traveler: {
        Args: {
          _case_id: string
          _category: Database["public"]["Enums"]["notification_category"]
          _email_template?: string
          _event_id: string
          _event_type: string
          _payload: Json
        }
        Returns: undefined
      }
      _concierge_publish_case_created: {
        Args: { _case_id: string; _source: string; _traveler: string }
        Returns: undefined
      }
      _concierge_publish_request_created: {
        Args: { _case_id: string; _request_id: string }
        Returns: undefined
      }
      _concierge_quote_publish_to_business: {
        Args: {
          _business_id: string
          _category: Database["public"]["Enums"]["notification_category"]
          _email_template?: string
          _event_id: string
          _event_type: string
          _payload: Json
        }
        Returns: undefined
      }
      _concierge_quote_publish_to_case_staff: {
        Args: {
          _case_id: string
          _category: Database["public"]["Enums"]["notification_category"]
          _email_template?: string
          _event_id: string
          _event_type: string
          _payload: Json
        }
        Returns: undefined
      }
      _concierge_sla_status: {
        Args: {
          _created_at: string
          _first_response_at: string
          _target_response_at: string
        }
        Returns: string
      }
      _concierge_target_for_priority: {
        Args: { _priority: string }
        Returns: string
      }
      _cv11_can_view_travel_ops: {
        Args: { _uid: string }
        Returns: {
          can_view: boolean
          is_admin: boolean
        }[]
      }
      _cv41_generate_folio: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _order_recompute_totals: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      _restaurant_booking_on: {
        Args: { _business_id: string }
        Returns: boolean
      }
      _restaurant_fits: {
        Args: {
          _business_id: string
          _exclude?: string
          _party: number
          _start: string
        }
        Returns: boolean
      }
      _restaurant_free_table: {
        Args: {
          _business_id: string
          _exclude: string
          _party: number
          _start: string
          _zone: string
        }
        Returns: string
      }
      _restaurant_notify: {
        Args: {
          _event: string
          _r: Omit<
            Database["public"]["Tables"]["restaurant_reservations"]["Row"],
            Database["public"]["Tables"]["restaurant_reservations"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      _restaurant_staff: { Args: { _business_id: string }; Returns: boolean }
      _restaurant_table_free: {
        Args: {
          _business_id: string
          _exclude: string
          _party: number
          _start: string
          _table_id: string
        }
        Returns: boolean
      }
      _taxi_notify: {
        Args: {
          _audience: string
          _event: string
          _r: Omit<
            Database["public"]["Tables"]["taxi_rides"]["Row"],
            Database["public"]["Tables"]["taxi_rides"]["ComputedFields"]
          >
          _recipient: string
        }
        Returns: undefined
      }
      accept_business_invitation: { Args: { _token: string }; Returns: Json }
      accept_business_ownership_transfer: {
        Args: { _transfer_id: string }
        Returns: Json
      }
      admin_acknowledge_system_alert: {
        Args: { p_id: string }
        Returns: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          first_seen_at: string
          id: string
          kind: string
          last_seen_at: string
          message: string
          occurrences: number
          payload: NonNullable<Json>
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["system_alert_severity"]
          status: Database["public"]["Enums"]["system_alert_status"]
        }
        SetofOptions: {
          from: "*"
          to: "system_alerts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_assign_custom_role: {
        Args: { _role_id: string; _target_user_id: string }
        Returns: undefined
      }
      admin_assign_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _target_user_id: string
        }
        Returns: undefined
      }
      admin_create_place: {
        Args: {
          _description?: string
          _destination_id: string
          _name: string
          _place_type_id: string
          _slug: string
        }
        Returns: string
      }
      admin_create_store_products: {
        Args: { _business_id: string; _items: Json }
        Returns: number
      }
      admin_evaluate_functional_alerts: {
        Args: { p_window_minutes?: number }
        Returns: Json
      }
      admin_get_travel_plan_detail: {
        Args: { p_plan_id: string }
        Returns: Json
      }
      admin_list_active_travel_plans: {
        Args: {
          p_include_closed?: boolean
          p_kpi_filter?: string
          p_limit?: number
          p_offset?: number
          p_only_mine?: boolean
          p_plan_status?: string
          p_priority?: string
          p_search?: string
        }
        Returns: Json
      }
      admin_list_system_alerts: {
        Args: { p_limit?: number; p_status?: string }
        Returns: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          first_seen_at: string
          id: string
          kind: string
          last_seen_at: string
          message: string
          occurrences: number
          payload: NonNullable<Json>
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["system_alert_severity"]
          status: Database["public"]["Enums"]["system_alert_status"]
        }[]
        SetofOptions: {
          from: "*"
          to: "system_alerts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_users_with_roles: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          custom_roles: Json
          display_name: string
          email: string
          last_sign_in_at: string
          roles: Database["public"]["Enums"]["app_role"][]
          user_id: string
        }[]
      }
      admin_marketplace_funnel: { Args: { p_days?: number }; Returns: Json }
      admin_ops_attention_queue: {
        Args: { p_limit?: number; p_only_mine?: boolean }
        Returns: Json
      }
      admin_resolve_system_alert: {
        Args: { p_id: string }
        Returns: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          first_seen_at: string
          id: string
          kind: string
          last_seen_at: string
          message: string
          occurrences: number
          payload: NonNullable<Json>
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["system_alert_severity"]
          status: Database["public"]["Enums"]["system_alert_status"]
        }
        SetofOptions: {
          from: "*"
          to: "system_alerts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_revoke_custom_role: {
        Args: { _role_id: string; _target_user_id: string }
        Returns: undefined
      }
      admin_revoke_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _target_user_id: string
        }
        Returns: undefined
      }
      admin_search_metrics_summary: { Args: { p_days?: number }; Returns: Json }
      admin_set_business_online_sales: {
        Args: {
          _business_id: string
          _channels: string[]
          _enabled: boolean
          _modes: string[]
          _note?: string
        }
        Returns: undefined
      }
      admin_set_place_categories: {
        Args: { _category_ids: string[]; _place_id: string }
        Returns: undefined
      }
      admin_set_place_presentation_mode: {
        Args: { _mode: string; _place_id: string }
        Returns: undefined
      }
      admin_set_restaurant_booking_billing: {
        Args: { _business_id: string; _enabled: boolean; _mode: string }
        Returns: undefined
      }
      admin_top_products: {
        Args: { p_days?: number; p_kind?: string; p_limit?: number }
        Returns: {
          business_name: string
          metric: number
          product_id: string
          product_name: string
          product_slug: string
        }[]
      }
      admin_travel_plan_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_update_place_details: {
        Args: { _patch: Json; _place_id: string }
        Returns: undefined
      }
      admin_visibility_performance: {
        Args: { _window_days?: number }
        Returns: {
          business_id: string
          business_name: string
          business_slug: string
          clicks: number
          expires_at: string
          grant_id: string
          impressions: number
          last_seen: string
          plan_name: string
          plan_slug: string
          starts_at: string
          status: string
          surfaces: Json
        }[]
      }
      alux_get_concierge_context_for_user: {
        Args: { _user_id: string }
        Returns: Json
      }
      alux_public_check_rate: {
        Args: { _day_limit?: number; _hour_limit?: number; _ip_hash: string }
        Returns: {
          allowed: boolean
          day_count: number
          day_limit: number
          hour_count: number
          hour_limit: number
        }[]
      }
      alux_record_knowledge_gap: {
        Args: {
          _channel: string
          _destination_slug: string
          _question: string
          _question_key: string
          _reason: string
        }
        Returns: string
      }
      alux_traveler_log_suggestion: {
        Args: { _capability: string; _meta: Json; _plan_id: string }
        Returns: string
      }
      approve_business_registration: {
        Args: { _approve: boolean; _business_id: string; _notes?: string }
        Returns: undefined
      }
      approve_ownership_claim: {
        Args: { _approve: boolean; _notes?: string; _transfer_id: string }
        Returns: undefined
      }
      archive_business_product: {
        Args: { _product_id: string }
        Returns: undefined
      }
      archive_business_promotion: {
        Args: { _promotion_id: string }
        Returns: undefined
      }
      assign_zone_scope: {
        Args: {
          _notes?: string
          _role: Database["public"]["Enums"]["app_role"]
          _scope_id: string
          _scope_type: string
          _user_id: string
        }
        Returns: string
      }
      business_online_sale_allows: {
        Args: {
          _business_id: string
          _channel?: string
          _product_type: Database["public"]["Enums"]["product_type"]
        }
        Returns: boolean
      }
      business_online_sales_public: {
        Args: { _business_ids: string[] }
        Returns: {
          business_id: string
          channels: string[]
          modes: string[]
        }[]
      }
      business_profile_signals: {
        Args: { _business_ids: string[] }
        Returns: {
          business_id: string
          description_length: number
          faq_count: number
          gallery_count: number
          has_cover: boolean
          has_google: boolean
          has_location: boolean
          has_whatsapp: boolean
          hours_days: number
          published_products: number
          quotes_90d: number
          quotes_fast_90d: number
          sellable_experiences: number
          verified: boolean
        }[]
      }
      business_public_hosts: { Args: { _business_id: string }; Returns: Json }
      business_public_source_summary: {
        Args: { _business_id: string }
        Returns: Json
      }
      business_public_venues: { Args: { _business_id: string }; Returns: Json }
      business_review_state: {
        Args: { _business_ids?: string[] }
        Returns: {
          business_id: string
          has_verification_document: boolean
          review_notes: string
          submitted_for_review_at: string
        }[]
      }
      business_venue_candidates: { Args: { _term: string }; Returns: Json }
      business_venue_link_add: {
        Args: { _host: string; _venue: string }
        Returns: Json
      }
      business_venue_link_remove: { Args: { _link_id: string }; Returns: Json }
      business_venue_links_view: {
        Args: { _business_id: string }
        Returns: Json
      }
      business_visibility_performance: {
        Args: { _business_id: string; _window_days?: number }
        Returns: {
          clicks: number
          impressions: number
          placement: string
          surface: string
        }[]
      }
      business_whatsapp_notify: {
        Args: {
          _alt: string
          _business_id: string
          _event_id: string
          _event_type: string
          _url: string
        }
        Returns: undefined
      }
      business_whatsapp_touch_contact: {
        Args: { _business_id: string; _first_name: string; _phone_e164: string }
        Returns: {
          contact_id: string
          is_new: boolean
        }[]
      }
      cancel_business_ownership_transfer: {
        Args: { _transfer_id: string }
        Returns: undefined
      }
      cart_add_item: {
        Args: {
          p_client_request_id?: string
          p_product_id: string
          p_quantity?: number
        }
        Returns: string
      }
      cart_ensure: { Args: Record<PropertyKey, never>; Returns: string }
      cart_remove_item: { Args: { p_item_id: string }; Returns: undefined }
      cart_update_qty: {
        Args: { p_item_id: string; p_quantity: number }
        Returns: undefined
      }
      cc_accept_proposal: { Args: { _proposal_id: string }; Returns: Json }
      cc_case_assign: {
        Args: { _case_id: string; _concierge_user_id: string; _reason?: string }
        Returns: string
      }
      cc_case_create_from_plan: {
        Args: { _items?: Json; _summary: string; _travel_plan_id?: string }
        Returns: string
      }
      cc_case_evaluate: {
        Args: {
          _case_id: string
          _comment?: string
          _nps?: number
          _payload?: Json
          _rating: number
        }
        Returns: string
      }
      cc_case_set_status: {
        Args: { _case_id: string; _reason?: string; _status: string }
        Returns: undefined
      }
      cc_create_proposal: {
        Args: {
          _case_id: string
          _items: Json
          _summary?: string
          _supersedes_proposal_id?: string
          _terms?: string
          _valid_until?: string
        }
        Returns: string
      }
      cc_quote_request: {
        Args: {
          _business_id: string
          _request_id: string
          _valid_for_hours?: number
        }
        Returns: string
      }
      cc_quote_submit: {
        Args: {
          _currency?: string
          _notes?: string
          _payload?: Json
          _quote_id: string
          _terms?: string
          _total_amount_cents: number
        }
        Returns: undefined
      }
      cc_reject_proposal: {
        Args: { _proposal_id: string; _reason?: string }
        Returns: undefined
      }
      cc_send_proposal: { Args: { _proposal_id: string }; Returns: undefined }
      cc_timeline_append: {
        Args: {
          _case_id: string
          _event_type: string
          _payload?: Json
          _severity?: string
          _summary?: string
        }
        Returns: string
      }
      check_traveler_handle_available: {
        Args: { _handle: string }
        Returns: Json
      }
      claim_business: {
        Args: { _business_id: string; _notes?: string }
        Returns: string
      }
      cms_media_transition: {
        Args: {
          _media_id: string
          _notes?: string
          _to: Database["public"]["Enums"]["content_status"]
        }
        Returns: {
          alt_text: string | null
          alt_text_ai: string | null
          alt_text_locale: string
          alt_text_source: Database["public"]["Enums"]["media_text_source"]
          caption: string | null
          created_at: string
          created_by: string | null
          credit: string | null
          deleted_at: string | null
          deleted_by: string | null
          demo_seed_batch: string | null
          demo_source_url: string | null
          description: string | null
          duration_seconds: number | null
          entity_id: string | null
          entity_kind: string | null
          height: number | null
          id: string
          intelligence: NonNullable<Json>
          is_demo_seed: boolean
          kind: Database["public"]["Enums"]["media_kind"]
          metadata: NonNullable<Json>
          mime_type: string | null
          original_bucket: string | null
          original_bytes: number | null
          original_checksum: string | null
          original_height: number | null
          original_immutable: boolean
          original_mime: string | null
          original_path: string | null
          original_width: number | null
          pipeline_engine: string | null
          pipeline_last_error: string | null
          pipeline_processed_at: string | null
          pipeline_status: string
          review_state: Database["public"]["Enums"]["media_review_state"]
          reviewed_at: string | null
          reviewed_by: string | null
          size_bytes: number | null
          status: Database["public"]["Enums"]["content_status"]
          storage_bucket: string
          storage_path: string
          title: string | null
          updated_at: string
          updated_by: string | null
          usage_context: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "media_assets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      commerce_booking_start: {
        Args: {
          _departure_id: string
          _idempotency_key: string
          _product_id: string
          _quantity: number
        }
        Returns: Json
      }
      commerce_booking_start_tiered: {
        Args: {
          _departure_id: string
          _idempotency_key: string
          _product_id: string
          _tiers: Json
        }
        Returns: Json
      }
      commerce_calendar_set_rooms: {
        Args: { _product_id: string; _rooms: number }
        Returns: number
      }
      commerce_can_manage_order_holds: {
        Args: { _order_id: string }
        Returns: boolean
      }
      commerce_can_view_product_inventory: {
        Args: { _product_id: string; _user_id: string }
        Returns: boolean
      }
      commerce_create_menu_order: {
        Args: { _business_id: string; _channel?: string; _items: Json }
        Returns: string
      }
      commerce_day_calendar_manage: {
        Args: { _days?: number; _from?: string; _product_id: string }
        Returns: {
          blocked: boolean
          business_closed: boolean
          custom_price: boolean
          day: string
          departures: number
          price_cents: number
          rooms: number
          seats_left: number
          taken: number
        }[]
      }
      commerce_day_calendar_set: {
        Args: {
          _action: string
          _days: string[]
          _price_cents?: number
          _product_id: string
        }
        Returns: number
      }
      commerce_decide_stay: {
        Args: { _accept: boolean; _note?: string; _order_id: string }
        Returns: string
      }
      commerce_departure_adjust: {
        Args: { _delta: number; _departure_id: string; _reason: string }
        Returns: string
      }
      commerce_departure_availability: {
        Args: { _departure_id: string }
        Returns: number
      }
      commerce_departure_set_status: {
        Args: { _departure_id: string; _reason?: string; _status: string }
        Returns: undefined
      }
      commerce_experience_agenda: {
        Args: {
          _business_id?: string
          _day?: string
          _limit?: number
          _offset?: number
          _order_id?: string
          _search?: string
        }
        Returns: {
          arrived_at: string
          arrived_by: string
          business_id: string
          can_mark: boolean
          folio: string
          item_id: string
          order_id: string
          order_status: string
          quantity: number
          starts_at: string
          timezone: string
          title: string
          traveler_name: string
        }[]
      }
      commerce_experience_arrive: {
        Args: { _channel?: string; _item_id: string }
        Returns: Json
      }
      commerce_generate_departures: {
        Args: { _template_id: string; _until?: string }
        Returns: number
      }
      commerce_hold_confirm: {
        Args: { _hold_id: string; _order_id?: string }
        Returns: undefined
      }
      commerce_hold_create: {
        Args: {
          _departure_id: string
          _idempotency_key: string
          _quantity: number
          _traveler_user_id?: string
          _ttl_minutes?: number
        }
        Returns: {
          created_at: string
          departure_id: string
          expires_at: string
          id: string
          idempotency_key: string
          order_id: string | null
          product_id: string
          quantity: number
          released_reason: string | null
          status: string
          traveler_user_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "commerce_reservation_holds"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      commerce_hold_release: {
        Args: { _hold_id: string; _reason?: string }
        Returns: undefined
      }
      commerce_holds_expire: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      commerce_list_departures: {
        Args: { _from?: string; _product_id: string; _to?: string }
        Returns: {
          adjustments: number
          available: number
          blacked_out: boolean
          capacity_reservable: number
          capacity_total: number
          confirmed: number
          ends_at: string
          held: number
          id: string
          notes: string
          starts_at: string
          status: string
          timezone: string
        }[]
      }
      commerce_order_booking: {
        Args: { _order_id: string }
        Returns: {
          departure_id: string
          ends_at: string
          expires_at: string
          hold_id: string
          product_name: string
          quantity: number
          starts_at: string
          status: string
          timezone: string
        }[]
      }
      commerce_order_holds_confirm: {
        Args: { _order_id: string }
        Returns: number
      }
      commerce_order_holds_release: {
        Args: { _order_id: string; _reason?: string }
        Returns: number
      }
      commerce_public_departures: {
        Args: { _from?: string; _product_id: string; _to?: string }
        Returns: {
          available: number
          ends_at: string
          id: string
          price_cents: number
          starts_at: string
          timezone: string
        }[]
      }
      commerce_public_stay_calendar: {
        Args: { _days?: number; _from?: string; _product_id: string }
        Returns: {
          available: number
          night: string
          price_cents: number
        }[]
      }
      commerce_request_stay: {
        Args: {
          _channel?: string
          _check_in: string
          _check_out: string
          _guests: number
          _product_id: string
        }
        Returns: string
      }
      commerce_set_store_note: {
        Args: { _note: string; _order_id: string }
        Returns: undefined
      }
      commerce_setting_int: {
        Args: { _default: number; _key: string }
        Returns: number
      }
      concierge_alux_context_for_case: {
        Args: { _case_id: string }
        Returns: Json
      }
      concierge_alux_log_suggestion: {
        Args: { _capability: string; _case_id: string; _meta?: Json }
        Returns: string
      }
      concierge_assert_can_create_for: {
        Args: { _traveler: string }
        Returns: undefined
      }
      concierge_assignments_list_for_case: {
        Args: { _case_id: string }
        Returns: Json[]
      }
      concierge_can_view_case: {
        Args: { _case_id: string; _user_id: string }
        Returns: boolean
      }
      concierge_case_assign: {
        Args: { _case_id: string; _concierge_user_id: string; _reason?: string }
        Returns: string
      }
      concierge_case_attach_handoff_context: {
        Args: { _case_id: string; _payload: Json }
        Returns: string
      }
      concierge_case_create: {
        Args: { _source?: string; _summary?: string; _traveler_user_id: string }
        Returns: string
      }
      concierge_case_file_v1: { Args: { _case_id: string }; Returns: Json }
      concierge_case_from_marketplace_product: {
        Args: {
          _notes?: string
          _product_id: string
          _summary: string
          _traveler_user_id: string
        }
        Returns: string
      }
      concierge_case_from_travel_plan: {
        Args: {
          _items?: Json
          _summary: string
          _travel_plan_id?: string
          _traveler_user_id: string
        }
        Returns: string
      }
      concierge_case_get: { Args: { _case_id: string }; Returns: Json }
      concierge_case_get_handoff_context: {
        Args: { _case_id: string }
        Returns: Json
      }
      concierge_case_list_for_role: {
        Args: {
          _assigned_concierge_user_id?: string
          _limit?: number
          _min_idle_minutes?: number
          _priority?: string[]
          _scope?: string
          _sla_status?: string[]
          _sort?: string
        }
        Returns: Json[]
      }
      concierge_case_proposals_list: {
        Args: { _case_id: string }
        Returns: Json[]
      }
      concierge_case_quotes_list: {
        Args: { _case_id: string }
        Returns: Json[]
      }
      concierge_case_reassign: {
        Args: {
          _case_id: string
          _new_concierge_user_id: string
          _reason?: string
        }
        Returns: string
      }
      concierge_case_release: {
        Args: { _case_id: string; _reason?: string }
        Returns: undefined
      }
      concierge_case_set_priority: {
        Args: {
          _case_id: string
          _priority: string
          _reason?: string
          _source?: string
        }
        Returns: undefined
      }
      concierge_case_set_status: {
        Args: { _case_id: string; _next_status: string; _reason?: string }
        Returns: undefined
      }
      concierge_case_set_target_response: {
        Args: {
          _case_id: string
          _reason?: string
          _target_response_at: string
        }
        Returns: undefined
      }
      concierge_case_timeline_append: {
        Args: {
          _case_id: string
          _event_type: string
          _payload?: Json
          _severity: string
          _summary: string
        }
        Returns: string
      }
      concierge_case_touch_activity: {
        Args: { _case_id: string }
        Returns: undefined
      }
      concierge_create_direct_sale_order: {
        Args: { _product_id: string; _quantity?: number }
        Returns: string
      }
      concierge_create_order_from_proposal: {
        Args: { _proposal_id: string }
        Returns: string
      }
      concierge_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          display_name: string
          user_id: string
        }[]
      }
      concierge_is_internal: { Args: { _user_id: string }; Returns: boolean }
      concierge_my_workload: { Args: Record<PropertyKey, never>; Returns: Json }
      concierge_order_create_adjustment: {
        Args: { _amount_cents: number; _case_id: string; _title?: string }
        Returns: string
      }
      concierge_order_has_business_member: {
        Args: { _order_id: string; _user_id: string }
        Returns: boolean
      }
      concierge_order_mark_paid_cash: {
        Args: { _note?: string; _order_id: string }
        Returns: Json
      }
      concierge_order_mark_paid_online: {
        Args: {
          _event_id: string
          _intent_id: string
          _order_id: string
          _provider: string
        }
        Returns: {
          cancelled_at: string | null
          cancelled_reason: string | null
          commission_amount: number
          created_at: string
          created_by: string | null
          currency: string
          destination_name: string | null
          discount_amount: number
          editorial_summary: string | null
          editorial_title: string | null
          email_booking_cancelled_at: string | null
          email_booking_created_at: string | null
          email_booking_paid_at: string | null
          email_booking_refunded_at: string | null
          email_post_sent_at: string | null
          email_t14_sent_at: string | null
          email_t3_sent_at: string | null
          email_welcome_sent_at: string | null
          expires_at: string | null
          folio: string
          id: string
          metadata: NonNullable<Json>
          paid_at: string | null
          payment_provider: string | null
          payment_provider_intent_id: string | null
          source_case_id: string | null
          source_kind: string
          source_proposal_id: string | null
          status: string
          subtotal_amount: number
          tax_amount: number
          total_amount: number
          travel_plan_id: string | null
          traveler_email: string | null
          traveler_locale: string | null
          traveler_name: string | null
          traveler_phone: string | null
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "concierge_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      concierge_order_refund: {
        Args: { _amount?: number; _order_id: string; _reason?: string }
        Returns: Json
      }
      concierge_order_start_online_payment:
        | {
            Args: { _intent_id: string; _order_id: string; _provider: string }
            Returns: {
              cancelled_at: string | null
              cancelled_reason: string | null
              commission_amount: number
              created_at: string
              created_by: string | null
              currency: string
              destination_name: string | null
              discount_amount: number
              editorial_summary: string | null
              editorial_title: string | null
              email_booking_cancelled_at: string | null
              email_booking_created_at: string | null
              email_booking_paid_at: string | null
              email_booking_refunded_at: string | null
              email_post_sent_at: string | null
              email_t14_sent_at: string | null
              email_t3_sent_at: string | null
              email_welcome_sent_at: string | null
              expires_at: string | null
              folio: string
              id: string
              metadata: NonNullable<Json>
              paid_at: string | null
              payment_provider: string | null
              payment_provider_intent_id: string | null
              source_case_id: string | null
              source_kind: string
              source_proposal_id: string | null
              status: string
              subtotal_amount: number
              tax_amount: number
              total_amount: number
              travel_plan_id: string | null
              traveler_email: string | null
              traveler_locale: string | null
              traveler_name: string | null
              traveler_phone: string | null
              updated_at: string
              user_id: string | null
            }
            SetofOptions: {
              from: "*"
              to: "concierge_orders"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              _actor: string
              _intent_id: string
              _order_id: string
              _provider: string
            }
            Returns: {
              cancelled_at: string | null
              cancelled_reason: string | null
              commission_amount: number
              created_at: string
              created_by: string | null
              currency: string
              destination_name: string | null
              discount_amount: number
              editorial_summary: string | null
              editorial_title: string | null
              email_booking_cancelled_at: string | null
              email_booking_created_at: string | null
              email_booking_paid_at: string | null
              email_booking_refunded_at: string | null
              email_post_sent_at: string | null
              email_t14_sent_at: string | null
              email_t3_sent_at: string | null
              email_welcome_sent_at: string | null
              expires_at: string | null
              folio: string
              id: string
              metadata: NonNullable<Json>
              paid_at: string | null
              payment_provider: string | null
              payment_provider_intent_id: string | null
              source_case_id: string | null
              source_kind: string
              source_proposal_id: string | null
              status: string
              subtotal_amount: number
              tax_amount: number
              total_amount: number
              travel_plan_id: string | null
              traveler_email: string | null
              traveler_locale: string | null
              traveler_name: string | null
              traveler_phone: string | null
              updated_at: string
              user_id: string | null
            }
            SetofOptions: {
              from: "*"
              to: "concierge_orders"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      concierge_plan_apply_schedule: {
        Args: { _case_id: string; _entries: Json }
        Returns: number
      }
      concierge_proposal_accept: {
        Args: { _proposal_id: string }
        Returns: Json
      }
      concierge_proposal_apply_schedule_to_plan: {
        Args: { _proposal_id: string }
        Returns: number
      }
      concierge_proposal_create: {
        Args: {
          _case_id: string
          _items: Json
          _summary?: string
          _supersedes_proposal_id?: string
          _terms?: string
          _valid_until?: string
        }
        Returns: string
      }
      concierge_proposal_expire_due: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      concierge_proposal_get: { Args: { _proposal_id: string }; Returns: Json }
      concierge_proposal_reject: {
        Args: { _proposal_id: string; _reason?: string }
        Returns: undefined
      }
      concierge_proposal_send: {
        Args: { _proposal_id: string }
        Returns: undefined
      }
      concierge_proposal_supersede: {
        Args: {
          _new_items: Json
          _proposal_id: string
          _summary?: string
          _terms?: string
          _valid_until?: string
        }
        Returns: string
      }
      concierge_proposal_view: {
        Args: { _proposal_id: string }
        Returns: undefined
      }
      concierge_proposal_withdraw: {
        Args: { _proposal_id: string; _reason?: string }
        Returns: undefined
      }
      concierge_quote_expire_due: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      concierge_quote_request: {
        Args: {
          _business_id: string
          _request_id: string
          _valid_for_hours?: number
        }
        Returns: string
      }
      concierge_quote_submit: {
        Args: {
          _currency?: string
          _notes?: string
          _payload?: Json
          _quote_id: string
          _terms?: string
          _total_amount_cents: number
        }
        Returns: undefined
      }
      concierge_quote_withdraw: {
        Args: { _quote_id: string; _reason?: string }
        Returns: undefined
      }
      concierge_quotes_list_for_business: {
        Args: { _business_id: string; _limit?: number; _scope?: string }
        Returns: Json[]
      }
      concierge_review_transfer_proof: {
        Args: {
          _accept: boolean
          _note?: string
          _order_id: string
          _proof_id: string
        }
        Returns: Json
      }
      concierge_submit_transfer_proof: {
        Args: {
          _actor: string
          _mime: string
          _name: string
          _order_id: string
          _path: string
        }
        Returns: string
      }
      concierge_traveler_interests: {
        Args: { _case_id: string }
        Returns: Json
      }
      concierge_workload_for_lead: {
        Args: Record<PropertyKey, never>
        Returns: Json[]
      }
      create_business_claim_snapshot: {
        Args: { _business_id: string; _claim_id?: string; _reason: string }
        Returns: string
      }
      create_business_product: {
        Args: {
          _business_id: string
          _capacity?: number
          _description?: string
          _duration_minutes?: number
          _name: string
          _price_amount?: number
          _price_currency?: string
          _product_type: Database["public"]["Enums"]["product_type"]
          _slug: string
          _tagline?: string
        }
        Returns: string
      }
      create_business_product_faq: {
        Args: {
          _answer: string
          _position?: number
          _product_id: string
          _publish?: boolean
          _question: string
        }
        Returns: string
      }
      create_business_promotion: {
        Args: {
          _business_id: string
          _description?: string
          _discount_percent?: number
          _ends_at?: string
          _product_id?: string
          _slug: string
          _starts_at?: string
          _terms?: string
          _title: string
        }
        Returns: string
      }
      create_owned_business:
        | {
            Args: {
              _description?: string
              _destination_id: string
              _display_name: string
              _primary_category_id?: string
              _tagline?: string
            }
            Returns: string
          }
        | {
            Args: {
              _address_line1?: string
              _address_line2?: string
              _description?: string
              _destination_id: string
              _display_name: string
              _email?: string
              _phone?: string
              _postal_code?: string
              _primary_category_id?: string
              _tagline?: string
              _verification_document_url?: string
              _website?: string
              _whatsapp?: string
            }
            Returns: string
          }
      crm_capture_prospect: {
        Args: {
          _consent_text: string
          _destination_slug: string
          _first_name: string
          _language: string
          _phone_e164: string
          _reason: string
          _session_key: string
          _trip_brief: Json
          _trip_items: Json
        }
        Returns: {
          is_new: boolean
          prospect_id: string
          reopened: boolean
        }[]
      }
      crm_claim_prospect_invite: {
        Args: { _token_hash: string; _user_id: string }
        Returns: {
          invite_id: string
          product_id: string
          prospect_id: string
          purpose: string
          status: string
        }[]
      }
      crm_finalize_prospect_conversion: {
        Args: {
          _case_id: string
          _prospect_id: string
          _summary: string
          _travel_plan_id: string
          _user_id: string
        }
        Returns: undefined
      }
      crm_is_prospect_staff: { Args: { _user_id: string }; Returns: boolean }
      crm_presale_cancel: {
        Args: { _actor: string; _invite_id: string; _reason: string }
        Returns: boolean
      }
      crm_presale_expire_due: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      crm_presale_extend: {
        Args: { _actor: string; _hours: number; _invite_id: string }
        Returns: string
      }
      crm_prospect_lifecycle_tick: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      crm_reconcile_paid_order: {
        Args: { _order_id: string }
        Returns: undefined
      }
      crm_safe_date: { Args: { _v: string }; Returns: string }
      crm_whatsapp_acquire_reply_lock: {
        Args: { _seconds: number; _session_id: string }
        Returns: boolean
      }
      crm_whatsapp_claim_inbox: {
        Args: { _id: string; _lease_seconds: number; _limit: number }
        Returns: {
          attempts: number
          delivery_key: string
          event: string
          id: string
          lease_until: string | null
          line_id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          received_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "crm_whatsapp_inbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      crm_whatsapp_notify_staff: {
        Args: {
          _alt: string
          _event_id: string
          _event_type: string
          _url: string
        }
        Returns: undefined
      }
      crm_whatsapp_touch_prospect: {
        Args: { _first_name: string; _language: string; _phone_e164: string }
        Returns: {
          is_new: boolean
          prospect_id: string
          reopened: boolean
        }[]
      }
      cron_hooks_bootstrap_secret: { Args: { _value: string }; Returns: Json }
      cron_hooks_get_secret: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      cron_hooks_invoke: {
        Args: { _include_legacy_apikey?: boolean; _path: string }
        Returns: number
      }
      cron_hooks_invoke_long: {
        Args: { _path: string; _timeout_ms?: number }
        Returns: number
      }
      dearmor: { Args: { "": string }; Returns: string }
      delete_business_product_faq: {
        Args: { _faq_id: string }
        Returns: undefined
      }
      eb_acquire_edit_lock: {
        Args: { _composition_id: string; _force?: boolean }
        Returns: Json
      }
      eb_archive_composition: { Args: { _id: string }; Returns: undefined }
      eb_cache_invalidate: {
        Args: { _page_id: string; _reason?: string }
        Returns: number
      }
      eb_cancel_scheduled_publish: {
        Args: { _id: string; _notes?: string }
        Returns: undefined
      }
      eb_comment_create: {
        Args: { _block_id: string; _body: string; _composition_id: string }
        Returns: string
      }
      eb_comment_reopen: { Args: { _comment_id: string }; Returns: undefined }
      eb_comment_resolve: { Args: { _comment_id: string }; Returns: undefined }
      eb_create_composition: {
        Args: {
          _description?: string
          _page_type?: string
          _slug: string
          _title: string
        }
        Returns: string
      }
      eb_create_revision: {
        Args: { _id: string; _notes?: string }
        Returns: string
      }
      eb_delete_composition: { Args: { _id: string }; Returns: undefined }
      eb_deprecate_block: {
        Args: { _reason?: string; _type: string }
        Returns: undefined
      }
      eb_duplicate_composition: {
        Args: { _id: string; _new_slug: string; _new_title?: string }
        Returns: string
      }
      eb_get_published_by_slug: {
        Args: { _slug: string; _variant_key?: string }
        Returns: {
          description: string
          id: string
          page_type: string
          published_at: string
          revision_id: string
          revision_number: number
          slug: string
          snapshot: Json
          title: string
          variant_key: string
        }[]
      }
      eb_get_published_home: {
        Args: { _variant_key?: string }
        Returns: {
          description: string
          id: string
          page_type: string
          published_at: string
          revision_id: string
          revision_number: number
          slug: string
          snapshot: Json
          title: string
          variant_key: string
        }[]
      }
      eb_heartbeat_edit_lock: {
        Args: { _composition_id: string }
        Returns: Json
      }
      eb_i4_snapshot_hash: { Args: { _snapshot: Json }; Returns: string }
      eb_i4_token_digest: { Args: { _token: string }; Returns: string }
      eb_issue_composition_preview: {
        Args: {
          _composition_id: string
          _token_digest: string
          _ttl_minutes: number
        }
        Returns: Json
      }
      eb_list_block_library: {
        Args: Record<PropertyKey, never>
        Returns: {
          capabilities: Json
          category: Database["public"]["Enums"]["block_category"]
          constraints: Json
          current_version: string
          data_sources: Json
          description: string
          display_name: string
          i18n: Json
          id: string
          is_deprecated: boolean
          responsive: Json
          type: string
          updated_at: string
        }[]
      }
      eb_lock_is_active: { Args: { lock: Json }; Returns: boolean }
      eb_mark_composition_as_template: {
        Args: {
          _id: string
          _is_template: boolean
          _template_of_kind?: Database["public"]["Enums"]["eb_page_kind"]
        }
        Returns: undefined
      }
      eb_process_scheduled_publishes: {
        Args: Record<PropertyKey, never>
        Returns: {
          composition_id: string
          revision_id: string
        }[]
      }
      eb_publish_composition: {
        Args: { _id: string; _notes?: string }
        Returns: string
      }
      eb_r2_authz: {
        Args: { _id: string; _need_delete?: boolean }
        Returns: undefined
      }
      eb_register_block: {
        Args: {
          _capabilities?: Json
          _category: Database["public"]["Enums"]["block_category"]
          _constraints?: Json
          _data_sources?: Json
          _description: string
          _display_name: string
          _i18n?: Json
          _responsive?: Json
          _schema: Json
          _type: string
          _version: string
        }
        Returns: string
      }
      eb_release_edit_lock: { Args: { _composition_id: string }; Returns: Json }
      eb_rename_composition: {
        Args: { _id: string; _new_title: string }
        Returns: undefined
      }
      eb_resolve_composition_preview: {
        Args: { _token: string }
        Returns: Json
      }
      eb_resolve_public_route: {
        Args: { _path: string }
        Returns: {
          composition_id: string
          http_status: number
          is_redirect: boolean
          resolved_kind: string
          target_path: string
        }[]
      }
      eb_restore_revision:
        | { Args: { _id: string; _revision_id: string }; Returns: undefined }
        | {
            Args: { _expected_hash: string; _id: string; _revision_id: string }
            Returns: Json
          }
      eb_revoke_composition_preview: {
        Args: { _reason?: string; _token_digest: string }
        Returns: Json
      }
      eb_save_composition_draft:
        | { Args: { _id: string; _tree: Json }; Returns: undefined }
        | {
            Args: { _expected_hash: string; _id: string; _tree: Json }
            Returns: Json
          }
      eb_schedule_publish_composition: {
        Args: { _id: string; _notes?: string; _when: string }
        Returns: undefined
      }
      eb_set_composition_seo_metadata: {
        Args: {
          _canonical_override?: string
          _description?: string
          _id: string
          _kind?: Database["public"]["Enums"]["eb_page_kind"]
          _robots_directive?: string
          _title?: string
        }
        Returns: undefined
      }
      eb_set_workflow_state: {
        Args: { _composition_id: string; _next_state: string; _notes?: string }
        Returns: Json
      }
      eb_unarchive_composition: { Args: { _id: string }; Returns: undefined }
      eb_unpublish_composition: {
        Args: { _id: string; _notes?: string }
        Returns: undefined
      }
      eb_update_composition_slug: {
        Args: { _id: string; _new_slug: string }
        Returns: undefined
      }
      efp_can_read_row: {
        Args: { _entity_id: string; _entity_type: string; _user_id: string }
        Returns: boolean
      }
      epm_can_request: {
        Args: { _entity_id: string; _entity_kind: string }
        Returns: boolean
      }
      epm_eligible_cover: {
        Args: { _entity_id: string; _entity_kind: string }
        Returns: string
      }
      epm_owning_business: {
        Args: { _entity_id: string; _entity_kind: string }
        Returns: string
      }
      expire_stale_coupons: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      expire_visibility_grants: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      faq_parent_is_public: {
        Args: { _id: string; _kind: Database["public"]["Enums"]["entity_kind"] }
        Returns: boolean
      }
      find_similar_businesses: {
        Args: { _exclude_id?: string; _limit?: number; _name: string }
        Returns: {
          destination_name: string
          display_name: string
          id: string
          score: number
          slug: string
        }[]
      }
      founder_dashboard_kpis: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      gen_random_uuid: { Args: Record<PropertyKey, never>; Returns: string }
      gen_salt: { Args: { "": string }; Returns: string }
      get_available_modes: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["profile_mode"][]
      }
      get_booking_email_payload: {
        Args: { _kind: string; _order_id: string }
        Returns: {
          cancelled_reason: string
          currency: string
          departure_starts_at: string
          departure_timezone: string
          destination_name: string
          folio: string
          items: Json
          order_id: string
          paid_at: string
          refunded_amount: number
          seats: number
          status: string
          total_amount: number
          traveler_email: string
          traveler_locale: string
          traveler_name: string
        }[]
      }
      get_business_active_plan: {
        Args: { _business_id: string }
        Returns: {
          badge_variant: string
          base_price_mxn: number
          color_token: string
          cycle: string
          expires_at: string
          grant_id: string
          is_default: boolean
          levers: Json
          limits: Json
          plan_id: string
          plan_name: string
          plan_slug: string
          starts_at: string
        }[]
      }
      get_business_presence_report: {
        Args: { _business_id: string; _window_days?: number }
        Returns: {
          countries: Json
          series: Json
          top_sources: Json
          total_alux: number
          total_impressions: number
          total_map: number
          total_phone: number
          total_share: number
          total_web: number
          total_whatsapp: number
        }[]
      }
      get_coupons_needing_review_reminder: {
        Args: { hours_max: number; hours_min: number; reminder_number: number }
        Returns: {
          business_id: string
          business_name: string
          business_slug: string
          coupon_code: string
          coupon_id: string
          discount_percent: number
          promotion_title: string
          recipient_email: string
          redeemed_at: string
          traveler_first_name: string
          user_id: string
        }[]
      }
      get_entity_presentation_mode: {
        Args: { _entity_id: string; _entity_kind: string }
        Returns: {
          approved_mode: string
          cover_eligible: boolean
          cover_media_asset_id: string
          effective_mode: string
          fallback_reason: string
          requested_mode: string
          review_state: string
          source: string
        }[]
      }
      get_orders_needing_trip_email: {
        Args: { _kind: string }
        Returns: {
          days_to_trip: number
          destination_name: string
          end_date: string
          folio: string
          order_id: string
          party_size: number
          start_date: string
          traveler_email: string
          traveler_locale: string
          traveler_name: string
          user_id: string
        }[]
      }
      get_proposals_needing_payment_reminder: {
        Args: { _kind: string }
        Returns: {
          accepted_at: string
          case_id: string
          case_summary: string
          currency: string
          end_date: string
          party_size: number
          proposal_id: string
          start_date: string
          total_amount_cents: number
          traveler_email: string
          traveler_name: string
          traveler_phone: string
          traveler_user_id: string
          valid_until: string
          whatsapp_consent: boolean
        }[]
      }
      get_public_traveler_profile: { Args: { _handle: string }; Returns: Json }
      get_review_stats: {
        Args: { _subject_id: string; _subject_kind: string }
        Returns: Json
      }
      get_visibility_notification_recipient: {
        Args: { _business_id: string }
        Returns: {
          business_name: string
          business_slug: string
          recipient_email: string
          recipient_name: string
        }[]
      }
      has_any_permission: {
        Args: { _keys: string[]; _user_id: string }
        Returns: boolean
      }
      has_business_access: {
        Args: {
          _business_id: string
          _min_role?: Database["public"]["Enums"]["business_user_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_permission: {
        Args: { _permission_key: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_zone_scope: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _scope_id: string
          _scope_type: string
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_concierge: { Args: { _user_id: string }; Returns: boolean }
      is_concierge_assigned: {
        Args: { _request_id: string; _user_id: string }
        Returns: boolean
      }
      is_editor_or_admin: { Args: { _user_id: string }; Returns: boolean }
      is_reserved_traveler_handle: {
        Args: { _handle: string }
        Returns: boolean
      }
      list_business_monthly_report_rows: {
        Args: { _from: string; _to: string }
        Returns: {
          alux_mentions: number
          business_id: string
          business_name: string
          business_slug: string
          contacts: number
          map_opens: number
          quote_requests: number
          quotes_sent: number
          recipient_email: string
          recipient_name: string
          views: number
          whatsapp: string
        }[]
      }
      list_my_rejected_business_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_id: string
          business_name: string
          decided_at: string
          kind: string
          notes: string
        }[]
      }
      list_pending_business_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_id: string
          business_name: string
          created_at: string
          destination_id: string
          kind: string
          notes: string
          ref_id: string
          requester_email: string
          requester_id: string
          requester_name: string
        }[]
      }
      list_visibility_grants_expiring: {
        Args: { _reminder: number }
        Returns: {
          business_id: string
          business_name: string
          business_slug: string
          expires_at: string
          grant_id: string
          plan_name: string
          recipient_email: string
          recipient_name: string
        }[]
      }
      list_visibility_grants_recently_expired: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_id: string
          business_name: string
          business_slug: string
          expires_at: string
          grant_id: string
          plan_name: string
          recipient_email: string
          recipient_name: string
        }[]
      }
      log_business_presence_audit: {
        Args: { _action: string; _business_id: string; _notes?: string }
        Returns: undefined
      }
      masr_consume_nonce: {
        Args: { _nonce: string; _ttl?: string; _used_by?: string }
        Returns: boolean
      }
      masu_bootstrap_secret: { Args: { _value: string }; Returns: string }
      masu_claim_renewal_batch: {
        Args: { _batch_size?: number; _lock_ttl?: string; _worker_id: string }
        Returns: {
          asset_id: string
          attempt_count: number
          bucket: string
          path: string
          state: string
          variant_id: string
          variant_key: string
        }[]
      }
      masu_get_renew_secret: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      masu_purge_stale: { Args: { _variant_key: string }; Returns: number }
      masu_record_failure: {
        Args: { _error: string; _variant_key: string; _worker_id: string }
        Returns: undefined
      }
      masu_renew_secret_fingerprint: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      masu_trigger_renewal: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      masu_upsert_monotonic: {
        Args: {
          _asset_id: string
          _bucket: string
          _expires_at: string
          _issued_at: string
          _path: string
          _refresh_after: string
          _servable_until: string
          _signed_url: string
          _variant_id: string
          _variant_key: string
          _worker_id: string
        }
        Returns: {
          applied: boolean
          existing_issued_at: string
        }[]
      }
      match_alux_knowledge: {
        Args: {
          match_count?: number
          match_threshold?: number
          query_embedding: string
        }
        Returns: {
          body: string
          category: Database["public"]["Enums"]["alux_knowledge_category"]
          id: string
          priority: number
          similarity: number
          slug: string
          source_url: string
          summary: string
          tags: string[]
          title: string
        }[]
      }
      match_alux_knowledge_i18n: {
        Args: {
          match_count?: number
          match_threshold?: number
          query_embedding: string
          target_locale?: string
        }
        Returns: {
          body: string
          category: Database["public"]["Enums"]["alux_knowledge_category"]
          entry_id: string
          id: string
          is_fallback: boolean
          locale: string
          similarity: number
          slug: string
          source_url: string
          summary: string
          tags: string[]
          title: string
        }[]
      }
      mcp_log_invocation: {
        Args: {
          p_client_id: string
          p_contract_version: string
          p_duration_ms: number
          p_error_code: string
          p_input_hash: string
          p_locale: string
          p_result_count: number
          p_success: boolean
          p_tool_name: string
          p_user_id: string
        }
        Returns: string
      }
      mcp_rate_hit: {
        Args: {
          p_limit: number
          p_scope_key: string
          p_tool_name: string
          p_window_seconds: number
        }
        Returns: {
          allowed: boolean
          current_count: number
          retry_after_seconds: number
        }[]
      }
      menu_section_is_extra: { Args: { _section: string }; Returns: boolean }
      online_sale_mode_for: {
        Args: { _type: Database["public"]["Enums"]["product_type"] }
        Returns: string
      }
      online_sales_commission_bps: { Args: { _mode: string }; Returns: number }
      order_cancel: { Args: { p_order_id: string }; Returns: undefined }
      order_confirm: {
        Args: { p_client_request_id?: string; p_notes?: string }
        Returns: string
      }
      order_mark_paid: {
        Args: {
          p_event_id: string
          p_intent_id: string
          p_order_id: string
          p_provider: string
        }
        Returns: {
          cancelled_at: string | null
          client_request_id: string | null
          confirmed_at: string | null
          created_at: string
          currency: string
          id: string
          notes: string | null
          paid_at: string | null
          payment_intent_id: string | null
          payment_provider: string | null
          payment_status: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal_amount: number
          total_amount: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      order_mark_payment_failed: {
        Args: {
          p_event_id: string
          p_intent_id: string
          p_order_id: string
          p_provider: string
          p_reason: string
        }
        Returns: {
          cancelled_at: string | null
          client_request_id: string | null
          confirmed_at: string | null
          created_at: string
          currency: string
          id: string
          notes: string | null
          paid_at: string | null
          payment_intent_id: string | null
          payment_provider: string | null
          payment_status: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal_amount: number
          total_amount: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pgp_armor_headers: {
        Args: { "": string }
        Returns: Record<string, unknown>[]
      }
      place_duplicate_warnings: {
        Args: { _name: string }
        Returns: {
          destination_id: string
          place_id: string
          place_name: string
          slug: string
        }[]
      }
      preview_business_invitation: { Args: { _token: string }; Returns: Json }
      product_direct_sale_request_cancel: {
        Args: { _note?: string; _request_id: string }
        Returns: undefined
      }
      product_direct_sale_request_decide: {
        Args: {
          _approve: boolean
          _commission_bps?: number
          _note?: string
          _request_id: string
        }
        Returns: undefined
      }
      product_direct_sale_request_submit: {
        Args: { _note?: string; _product_id: string }
        Returns: string
      }
      product_direct_sale_revoke: {
        Args: { _note?: string; _product_id: string }
        Returns: undefined
      }
      publish_business: {
        Args: { _approve: boolean; _business_id: string; _notes?: string }
        Returns: undefined
      }
      publish_business_product: { Args: { _product_id: string }; Returns: Json }
      purge_demo_seed: {
        Args: { _batch: string }
        Returns: {
          deleted: number
          entity: string
        }[]
      }
      raise_system_alert: {
        Args: {
          p_kind: string
          p_message: string
          p_payload: Json
          p_severity: Database["public"]["Enums"]["system_alert_severity"]
        }
        Returns: string
      }
      record_business_view_event: {
        Args: {
          _business_id: string
          _country_code?: string
          _entity_id?: string
          _entity_kind?: string
          _event_type: string
          _grant_id?: string
          _placement?: string
          _rail?: string
          _referer?: string
          _session_hash?: string
          _source?: string
          _surface?: string
        }
        Returns: string
      }
      record_search_metric: {
        Args: {
          p_category_slug: string
          p_destination_slug: string
          p_duration_ms: number
          p_q: string
          p_result_count: number
          p_user_id: string
        }
        Returns: undefined
      }
      register_business_media: {
        Args: {
          _alt_text?: string
          _bucket: string
          _business_id: string
          _caption?: string
          _height?: number
          _mime: string
          _path: string
          _role: string
          _size_bytes: number
          _sort_order?: number
          _width?: number
        }
        Returns: Json
      }
      reject_business_ownership_transfer: {
        Args: { _notes?: string; _transfer_id: string }
        Returns: undefined
      }
      related_get_collection: {
        Args: {
          p_context?: Json
          p_entity_id: string
          p_entity_type: Database["public"]["Enums"]["related_entity_kind"]
          p_limit?: number
          p_surface: string
        }
        Returns: Json
      }
      related_recommend_v1: {
        Args: {
          p_context?: Json
          p_entity_id: string
          p_entity_type: Database["public"]["Enums"]["related_entity_kind"]
          p_limit?: number
          p_surface: string
        }
        Returns: Json
      }
      remove_business_media: {
        Args: { _business_media_id: string }
        Returns: undefined
      }
      reorder_business_product_faqs: {
        Args: { _ordered_ids: string[]; _product_id: string }
        Returns: undefined
      }
      request_business_ownership_transfer: {
        Args: { _business_id: string; _notes?: string; _to_user_id: string }
        Returns: string
      }
      request_business_review: {
        Args: { _business_id: string; _notes?: string }
        Returns: undefined
      }
      request_product_review: {
        Args: { _notes?: string; _product_id: string }
        Returns: undefined
      }
      request_promotion_review: {
        Args: { _notes?: string; _promotion_id: string }
        Returns: undefined
      }
      resolve_business_claim_state: {
        Args: { _business_id: string }
        Returns: string
      }
      resolve_tourism_attribute_family: {
        Args: { _category_slug: string }
        Returns: string
      }
      restaurant_assign_table: {
        Args: { _id: string; _table_id: string }
        Returns: undefined
      }
      restaurant_book:
        | {
            Args: {
              _business_id: string
              _email?: string
              _hold?: string
              _name: string
              _note?: string
              _occasion?: string
              _party: number
              _phone: string
              _source?: string
              _starts_at: string
            }
            Returns: Json
          }
        | {
            Args: {
              _business_id: string
              _email: string
              _hold: string
              _name: string
              _note: string
              _occasion: string
              _party: number
              _phone: string
              _source: string
              _starts_at: string
              _zone: string
            }
            Returns: Json
          }
      restaurant_book_table: {
        Args: {
          _business_id: string
          _email: string
          _hold: string
          _name: string
          _note: string
          _occasion: string
          _party: number
          _phone: string
          _source: string
          _starts_at: string
          _table_id: string
        }
        Returns: Json
      }
      restaurant_booking_policies_save: {
        Args: { _business_id: string; _min_party: number; _policies: string }
        Returns: undefined
      }
      restaurant_booking_settings_save: {
        Args: { _business_id: string; _settings: Json }
        Returns: undefined
      }
      restaurant_cashier_board: { Args: { _token: string }; Returns: Json }
      restaurant_cashier_login: {
        Args: { _pin: string; _slug: string }
        Returns: Json
      }
      restaurant_cashier_pin_status: {
        Args: { _business_id: string }
        Returns: Json
      }
      restaurant_cashier_seat: {
        Args: { _party: number; _table_id: string; _token: string }
        Returns: string
      }
      restaurant_cashier_set: {
        Args: {
          _action: string
          _reservation_id: string
          _table_id?: string
          _token: string
        }
        Returns: undefined
      }
      restaurant_cashier_set_pin: {
        Args: { _business_id: string; _pin: string }
        Returns: undefined
      }
      restaurant_claim_contact_notice: {
        Args: {
          _audience: string
          _event_id: string
          _payload: Json
          _user_id: string
        }
        Returns: boolean
      }
      restaurant_day_closed: {
        Args: { _business_id: string; _date: string }
        Returns: boolean
      }
      restaurant_floor_plan_save: {
        Args: { _business_id: string; _plan: Json }
        Returns: undefined
      }
      restaurant_guest_note_save: {
        Args: {
          _business_id: string
          _note: string
          _phone_key: string
          _tags: string[]
        }
        Returns: undefined
      }
      restaurant_hold_slot:
        | {
            Args: {
              _business_id: string
              _party: number
              _replace?: string
              _starts_at: string
            }
            Returns: Json
          }
        | {
            Args: {
              _business_id: string
              _party: number
              _replace: string
              _starts_at: string
              _zone: string
            }
            Returns: Json
          }
      restaurant_hold_table: {
        Args: {
          _business_id: string
          _party: number
          _replace: string
          _starts_at: string
          _table_id: string
        }
        Returns: Json
      }
      restaurant_manage_cancel: { Args: { _token: string }; Returns: undefined }
      restaurant_manage_get: { Args: { _token: string }; Returns: Json }
      restaurant_manage_modify: {
        Args: { _party: number; _starts_at: string; _token: string }
        Returns: Json
      }
      restaurant_no_availability_reason: {
        Args: { _business_id: string; _date: string; _party: number }
        Returns: string
      }
      restaurant_public_booking_config: {
        Args: { _business_id: string }
        Returns: Json
      }
      restaurant_public_slots:
        | {
            Args: { _business_id: string; _date: string; _party: number }
            Returns: {
              available: boolean
              slot_time: string
              starts_at: string
            }[]
          }
        | {
            Args: {
              _business_id: string
              _date: string
              _party: number
              _zone: string
            }
            Returns: {
              available: boolean
              slot_time: string
              starts_at: string
              zones: string[]
            }[]
          }
      restaurant_public_tables: {
        Args: {
          _business_id: string
          _hold?: string
          _party: number
          _starts_at: string
        }
        Returns: Json
      }
      restaurant_release_hold: { Args: { _token: string }; Returns: undefined }
      restaurant_reservation_update: {
        Args: {
          _id: string
          _party?: number
          _starts_at?: string
          _status?: string
        }
        Returns: undefined
      }
      restaurant_set_day_closed: {
        Args: { _business_id: string; _closed: boolean; _date: string }
        Returns: undefined
      }
      restaurant_staff_create: {
        Args: {
          _business_id: string
          _name: string
          _note?: string
          _party: number
          _phone?: string
          _source?: string
          _starts_at: string
        }
        Returns: string
      }
      restaurant_waitlist_add: {
        Args: {
          _business_id: string
          _name: string
          _note: string
          _party: number
          _phone: string
          _quoted: number
        }
        Returns: string
      }
      restaurant_waitlist_set: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      review_entity_presentation_mode: {
        Args: {
          _decision: string
          _entity_id: string
          _entity_kind: string
          _reason?: string
        }
        Returns: {
          approved_mode: string
          cover_media_asset_id: string | null
          created_at: string
          entity_id: string
          entity_kind: string
          id: string
          reason: string | null
          requested_at: string | null
          requested_by: string | null
          requested_mode: string
          review_state: string
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "entity_presentation_modes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      revoke_zone_scope: { Args: { _scope_id: string }; Returns: boolean }
      search_marketplace: {
        Args: {
          p_category_slug?: string
          p_destination_slug?: string
          p_limit?: number
          p_offset?: number
          p_price_max?: number
          p_price_min?: number
          p_q?: string
        }
        Returns: {
          business_id: string
          business_name: string
          business_slug: string
          category_slug: string
          destination_slug: string
          price_amount: number
          price_currency: string
          product_id: string
          product_name: string
          product_slug: string
          product_tagline: string
          product_type: string
          total_count: number
        }[]
      }
      set_active_mode: {
        Args: { _mode: Database["public"]["Enums"]["profile_mode"] }
        Returns: Database["public"]["Enums"]["profile_mode"]
      }
      set_business_response: {
        Args: { _response: string; _review_id: string }
        Returns: {
          business_response: string
          business_response_at: string
          id: string
        }[]
      }
      set_entity_presentation_mode: {
        Args: {
          _entity_id: string
          _entity_kind: string
          _mode: string
          _reason?: string
        }
        Returns: {
          approved_mode: string
          cover_media_asset_id: string | null
          created_at: string
          entity_id: string
          entity_kind: string
          id: string
          reason: string | null
          requested_at: string | null
          requested_by: string | null
          requested_mode: string
          review_state: string
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "entity_presentation_modes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_business_for_review: {
        Args: { _business_id: string }
        Returns: undefined
      }
      taxi_admin_complete_driver_invitation: {
        Args: { _driver_id: string; _invitation_id: string; _user_id: string }
        Returns: undefined
      }
      taxi_admin_create_driver_invitation: {
        Args: { _invited_email?: string; _invited_name?: string }
        Returns: {
          applicant_notes: string | null
          created_at: string
          created_by: string | null
          driver_id: string | null
          email: string | null
          english: boolean
          full_name: string | null
          id: string
          insurance_reference: string | null
          invited_email: string | null
          invited_name: string | null
          languages: string[]
          license_number: string | null
          phone: string | null
          plates: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          token: string
          union_name: string | null
          vehicle_class: string
          vehicle_color: string | null
          vehicle_description: string | null
          vehicle_number: string | null
          vehicle_year: number | null
        }
        SetofOptions: {
          from: "*"
          to: "taxi_driver_invitations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      taxi_admin_reject_driver_invitation: {
        Args: { _invitation_id: string }
        Returns: undefined
      }
      taxi_admin_save_fleet: { Args: { _fleet: Json }; Returns: undefined }
      taxi_admin_save_settings: {
        Args: {
          _base_fare_cents: number
          _enabled: boolean
          _minimum_fare_cents: number
          _night_surcharge_bps: number
          _per_km_cents: number
          _per_minute_cents: number
        }
        Returns: undefined
      }
      taxi_admin_set_driver_approval: {
        Args: { _approved: boolean; _driver_id: string }
        Returns: undefined
      }
      taxi_admin_set_driver_vehicle_class: {
        Args: { _driver_id: string; _vehicle_class: string }
        Returns: undefined
      }
      taxi_admin_set_pickup_zones: {
        Args: { _radius_km: number; _slugs: string[] }
        Returns: undefined
      }
      taxi_admin_upsert_driver: {
        Args: {
          _approved: boolean
          _display_name: string
          _email: string
          _english: boolean
          _insurance_reference: string
          _languages: string[]
          _license_number: string
          _phone: string
          _plates: string
          _user_id: string
          _vehicle_description: string
        }
        Returns: {
          approved: boolean
          created_at: string
          created_by: string | null
          display_name: string
          email: string
          english: boolean
          id: string
          insurance_reference: string | null
          is_available: boolean
          languages: string[]
          last_location_lat: number | null
          last_location_lng: number | null
          license_number: string | null
          location_updated_at: string | null
          phone: string | null
          plates: string
          union_name: string | null
          updated_at: string
          user_id: string
          vehicle_class: string
          vehicle_color: string | null
          vehicle_description: string
          vehicle_number: string | null
          vehicle_year: number | null
        }
        SetofOptions: {
          from: "*"
          to: "taxi_drivers"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      taxi_cancel_ride: {
        Args: { _reason?: string; _ride_id: string }
        Returns: {
          accepted_at: string | null
          arrived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cash_paid: boolean
          completed_at: string | null
          created_at: string
          currency: string
          destination_label: string
          destination_lat: number
          destination_lng: number
          distance_km: number
          driver_id: string | null
          driver_rating: number | null
          estimated_minutes: number
          fare_amount: number
          fare_breakdown: Json | null
          folio: string
          hours: number | null
          id: string
          notes: string | null
          origin_label: string
          origin_lat: number
          origin_lng: number
          passengers: number
          payment_method: string
          requested_for: string
          share_token: string | null
          started_at: string | null
          status: string
          stops: NonNullable<Json>
          traveler_comment: string | null
          traveler_id: string
          traveler_name: string
          traveler_phone: string
          traveler_rating: number | null
          trip_mode: string
          updated_at: string
          vehicle_class: string
          wait_charge_cents: number
        }
        SetofOptions: {
          from: "*"
          to: "taxi_rides"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      taxi_class_info: { Args: { _class: string }; Returns: Json }
      taxi_driver_accept_ride: {
        Args: { _ride_id: string }
        Returns: {
          accepted_at: string | null
          arrived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cash_paid: boolean
          completed_at: string | null
          created_at: string
          currency: string
          destination_label: string
          destination_lat: number
          destination_lng: number
          distance_km: number
          driver_id: string | null
          driver_rating: number | null
          estimated_minutes: number
          fare_amount: number
          fare_breakdown: Json | null
          folio: string
          hours: number | null
          id: string
          notes: string | null
          origin_label: string
          origin_lat: number
          origin_lng: number
          passengers: number
          payment_method: string
          requested_for: string
          share_token: string | null
          started_at: string | null
          status: string
          stops: NonNullable<Json>
          traveler_comment: string | null
          traveler_id: string
          traveler_name: string
          traveler_phone: string
          traveler_rating: number | null
          trip_mode: string
          updated_at: string
          vehicle_class: string
          wait_charge_cents: number
        }
        SetofOptions: {
          from: "*"
          to: "taxi_rides"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      taxi_driver_invitation_public: { Args: { _token: string }; Returns: Json }
      taxi_driver_open_rides: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      taxi_driver_set_available: {
        Args: { _available: boolean }
        Returns: undefined
      }
      taxi_driver_set_ride_status: {
        Args: { _ride_id: string; _status: string }
        Returns: {
          accepted_at: string | null
          arrived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cash_paid: boolean
          completed_at: string | null
          created_at: string
          currency: string
          destination_label: string
          destination_lat: number
          destination_lng: number
          distance_km: number
          driver_id: string | null
          driver_rating: number | null
          estimated_minutes: number
          fare_amount: number
          fare_breakdown: Json | null
          folio: string
          hours: number | null
          id: string
          notes: string | null
          origin_label: string
          origin_lat: number
          origin_lng: number
          passengers: number
          payment_method: string
          requested_for: string
          share_token: string | null
          started_at: string | null
          status: string
          stops: NonNullable<Json>
          traveler_comment: string | null
          traveler_id: string
          traveler_name: string
          traveler_phone: string
          traveler_rating: number | null
          trip_mode: string
          updated_at: string
          vehicle_class: string
          wait_charge_cents: number
        }
        SetofOptions: {
          from: "*"
          to: "taxi_rides"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      taxi_driver_update_location: {
        Args: { _lat: number; _lng: number }
        Returns: undefined
      }
      taxi_fleet: { Args: Record<PropertyKey, never>; Returns: Json }
      taxi_km: {
        Args: { _a_lat: number; _a_lng: number; _b_lat: number; _b_lng: number }
        Returns: number
      }
      taxi_pickup_allowed: {
        Args: { _lat: number; _lng: number }
        Returns: boolean
      }
      taxi_pickup_zones: { Args: Record<PropertyKey, never>; Returns: Json }
      taxi_public_config: { Args: Record<PropertyKey, never>; Returns: Json }
      taxi_quote: {
        Args: {
          _destination_lat: number
          _destination_lng: number
          _hours?: number
          _origin_lat: number
          _origin_lng: number
          _requested_for?: string
          _road_km?: number
          _stops?: Json
          _trip_mode?: string
          _vehicle_class?: string
        }
        Returns: Json
      }
      taxi_rate_ride: {
        Args: { _comment?: string; _rating: number; _ride_id: string }
        Returns: undefined
      }
      taxi_request_ride: {
        Args: {
          _destination_label: string
          _destination_lat: number
          _destination_lng: number
          _hours?: number
          _notes?: string
          _origin_label: string
          _origin_lat: number
          _origin_lng: number
          _passengers: number
          _payment_method?: string
          _requested_for: string
          _road_km?: number
          _stops?: Json
          _traveler_name: string
          _traveler_phone: string
          _trip_mode?: string
          _vehicle_class?: string
        }
        Returns: {
          accepted_at: string | null
          arrived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cash_paid: boolean
          completed_at: string | null
          created_at: string
          currency: string
          destination_label: string
          destination_lat: number
          destination_lng: number
          distance_km: number
          driver_id: string | null
          driver_rating: number | null
          estimated_minutes: number
          fare_amount: number
          fare_breakdown: Json | null
          folio: string
          hours: number | null
          id: string
          notes: string | null
          origin_label: string
          origin_lat: number
          origin_lng: number
          passengers: number
          payment_method: string
          requested_for: string
          share_token: string | null
          started_at: string | null
          status: string
          stops: NonNullable<Json>
          traveler_comment: string | null
          traveler_id: string
          traveler_name: string
          traveler_phone: string
          traveler_rating: number | null
          trip_mode: string
          updated_at: string
          vehicle_class: string
          wait_charge_cents: number
        }
        SetofOptions: {
          from: "*"
          to: "taxi_rides"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      taxi_ride_tracking: { Args: { _ride_id: string }; Returns: Json }
      taxi_share_ride: { Args: { _ride_id: string }; Returns: string }
      taxi_shared_ride: { Args: { _token: string }; Returns: Json }
      taxi_submit_driver_invitation: {
        Args: {
          _applicant_notes?: string
          _email: string
          _english: boolean
          _full_name: string
          _insurance_reference: string
          _languages: string[]
          _license_number: string
          _phone: string
          _plates: string
          _token: string
          _union_name: string
          _vehicle_class?: string
          _vehicle_color: string
          _vehicle_description: string
          _vehicle_number: string
          _vehicle_year: number
        }
        Returns: undefined
      }
      transition_content_status: {
        Args: {
          _entity_id: string
          _entity_kind: Database["public"]["Enums"]["entity_kind"]
          _notes?: string
          _to_status: Database["public"]["Enums"]["content_status"]
        }
        Returns: undefined
      }
      travel_plan_build_snapshot: { Args: { _plan_id: string }; Returns: Json }
      travel_plan_ensure_active: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      travel_plan_get_shared: { Args: { _token: string }; Returns: Json }
      travel_plan_import_favorites: {
        Args: { _plan_id: string }
        Returns: number
      }
      travel_plan_is_concierge_reader: {
        Args: { _plan_id: string; _user_id: string }
        Returns: boolean
      }
      traveler_alux_context_for_user: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      unaccent_immutable_fallback: { Args: { _value: string }; Returns: string }
      unc_activity_admin: {
        Args: { _limit?: number }
        Returns: {
          kind: string
          occurred_at: string
          ref: Json
          severity: string
          title: string
        }[]
      }
      unc_activity_business: {
        Args: { _business_id: string; _limit?: number }
        Returns: {
          kind: string
          occurred_at: string
          ref: Json
          severity: string
          title: string
        }[]
      }
      unc_activity_feed_for_alux: {
        Args: {
          _business_id?: string
          _limit?: number
          _scope: string
          _since?: string
        }
        Returns: {
          category: string
          event_id: string
          event_type: string
          occurred_at: string
          payload: Json
          read_state: string
          severity: string
          subject_id: string
          subject_type: string
          summary: string
        }[]
      }
      unc_activity_group_by_subject: {
        Args: {
          _business_id?: string
          _limit?: number
          _scope: string
          _since?: string
        }
        Returns: {
          event_count: number
          last_occurred_at: string
          last_severity: string
          last_summary: string
          subject_id: string
          subject_type: string
        }[]
      }
      unc_activity_summary_by_period: {
        Args: {
          _bucket?: string
          _business_id?: string
          _scope: string
          _since?: string
        }
        Returns: {
          bucket_start: string
          category: string
          event_count: number
          severity: string
        }[]
      }
      unc_activity_traveler: {
        Args: { _limit?: number }
        Returns: {
          kind: string
          occurred_at: string
          ref: Json
          severity: string
          title: string
        }[]
      }
      unc_count_my_unread: { Args: Record<PropertyKey, never>; Returns: number }
      unc_list_my_deliveries: {
        Args: { _limit?: number; _only_unread?: boolean }
        Returns: {
          attempt_count: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload_ref: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notification_deliveries"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      unc_list_my_preferences: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          consent_at: string
          enabled: boolean
          locked: boolean
        }[]
      }
      unc_mark_delivery_read: {
        Args: { _delivery_id: string }
        Returns: {
          attempt_count: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload_ref: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_deliveries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unc_publish_email: {
        Args: {
          _audience: string
          _category: Database["public"]["Enums"]["notification_category"]
          _event_id: string
          _event_type: string
          _payload_ref?: Json
          _recipient_user_id: string
          _sender_identity?: string
          _template_key: string
        }
        Returns: {
          attempt_count: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload_ref: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_deliveries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unc_publish_in_app: {
        Args: {
          _audience: string
          _category: Database["public"]["Enums"]["notification_category"]
          _event_id: string
          _event_type: string
          _payload_ref?: Json
          _recipient_user_id: string
        }
        Returns: {
          attempt_count: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload_ref: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_deliveries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unc_publish_push: {
        Args: {
          _audience: string
          _category: Database["public"]["Enums"]["notification_category"]
          _event_id: string
          _event_type: string
          _payload_ref?: Json
          _recipient_user_id: string
          _template_key: string
        }
        Returns: {
          attempt_count: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload_ref: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_deliveries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unc_publish_webhook: {
        Args: {
          _audience: string
          _category: Database["public"]["Enums"]["notification_category"]
          _endpoint_id: string
          _event_id: string
          _event_type: string
          _payload_ref?: Json
          _template_key: string
        }
        Returns: {
          attempt_count: number
          audience: string
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload_ref: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_deliveries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unc_set_my_preference: {
        Args: {
          _category: Database["public"]["Enums"]["notification_category"]
          _channel: Database["public"]["Enums"]["notification_channel"]
          _consent?: boolean
          _enabled: boolean
        }
        Returns: {
          category: Database["public"]["Enums"]["notification_category"]
          channel: Database["public"]["Enums"]["notification_channel"]
          consent_at: string | null
          created_at: string
          enabled: boolean
          id: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_preferences"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unc_webhook_secret_set: {
        Args: { _endpoint_id: string; _secret: string }
        Returns: undefined
      }
      unpublish_business_product: {
        Args: { _product_id: string }
        Returns: undefined
      }
      update_business_media_meta: {
        Args: {
          _alt_text?: string
          _business_media_id: string
          _caption?: string
          _sort_order?: number
        }
        Returns: undefined
      }
      update_business_product: {
        Args: {
          _capacity?: number
          _clear_price?: boolean
          _description?: string
          _duration_minutes?: number
          _name?: string
          _price_amount?: number
          _price_currency?: string
          _product_id: string
          _tagline?: string
        }
        Returns: undefined
      }
      update_business_product_faq: {
        Args: {
          _answer?: string
          _faq_id: string
          _publish?: boolean
          _question?: string
        }
        Returns: undefined
      }
      update_business_promotion: {
        Args: {
          _clear_dates?: boolean
          _clear_discount?: boolean
          _description?: string
          _discount_percent?: number
          _ends_at?: string
          _promotion_id: string
          _starts_at?: string
          _terms?: string
          _title?: string
        }
        Returns: undefined
      }
      update_product_direct_sale_settings: {
        Args: {
          _cancellation_policy?: string
          _commission_bps?: number
          _currency?: string
          _enabled: boolean
          _max_quantity?: number
          _min_lead_hours?: number
          _price_amount?: number
          _product_id: string
          _terms?: string
        }
        Returns: undefined
      }
      user_zone_scopes_for: {
        Args: { _user_id: string }
        Returns: {
          created_at: string
          granted_by: string
          id: string
          notes: string
          role: Database["public"]["Enums"]["app_role"]
          scope_id: string
          scope_type: string
        }[]
      }
      visitor_intel_append_decision_event: {
        Args: { _event: Json; _expected_from_state: string }
        Returns: string
      }
      visitor_intel_count_events: {
        Args: { _kind?: string; _since?: string }
        Returns: number
      }
      visitor_intel_create_simulation_run: {
        Args: {
          _scale: string
          _scenario_id: string
          _scenario_payload: Json
          _scenario_version: string
          _seed: string
          _triggered_by: string
        }
        Returns: string
      }
      visitor_intel_finish_simulation_run: {
        Args: {
          _error_message?: string
          _rows_inserted?: Json
          _run_id: string
          _status: string
        }
        Returns: undefined
      }
      visitor_intel_ingest_event: { Args: { p_row: Json }; Returns: boolean }
      visitor_intel_insert_simulation_events: {
        Args: { _rows: Json; _run_id: string }
        Returns: number
      }
      visitor_intel_list_simulation_runs: {
        Args: { _limit?: number }
        Returns: {
          completed_at: string
          error_message: string
          rows_inserted: Json
          run_id: string
          scale: string
          scenario_id: string
          scenario_version: string
          seed: string
          started_at: string
          status: string
          triggered_by: string
          wiped_at: string
        }[]
      }
      visitor_intel_read_events: {
        Args: {
          _kind?: string
          _limit?: number
          _mode?: string
          _offset?: number
          _route_prefix?: string
          _simulation_run_id?: string
          _since?: string
          _subject_id?: string
          _subject_prefix?: string
        }
        Returns: {
          event_id: string
          ingested_at: string
          is_simulation: boolean
          kind: string
          locale: string
          occurred_at: string
          payload: Json
          route: string
          simulation_run_id: string
          subject_id: string
          surface: string
        }[]
      }
      visitor_intel_wipe_simulation_run: {
        Args: { _run_id: string }
        Returns: number
      }
      withdraw_business_review: {
        Args: { _business_id: string; _notes?: string }
        Returns: undefined
      }
      withdraw_product_review: {
        Args: { _notes?: string; _product_id: string }
        Returns: undefined
      }
      withdraw_promotion_review: {
        Args: { _notes?: string; _promotion_id: string }
        Returns: undefined
      }
    }
    Enums: {
      alux_knowledge_category:
        | "cultura"
        | "historia"
        | "gastronomia"
        | "clima"
        | "transporte"
        | "seguridad"
        | "costumbres"
        | "faq"
        | "experiencias"
        | "hospedaje"
        | "eventos"
        | "pueblos_magicos"
        | "otros"
        | "destinos"
      alux_knowledge_status: "draft" | "published" | "archived"
      app_role:
        | "traveler"
        | "business_owner"
        | "concierge"
        | "editor"
        | "admin"
        | "super_admin"
        | "concierge_lead"
      block_category: "static" | "smart"
      block_version_status: "active" | "deprecated" | "retired"
      business_user_role: "owner" | "manager" | "editor" | "viewer"
      content_status:
        | "draft"
        | "in_review"
        | "approved"
        | "published"
        | "archived"
      eb_page_kind:
        | "landing"
        | "institutional"
        | "campaign"
        | "site_section"
        | "destination"
        | "business"
        | "product"
        | "event"
        | "wedding"
        | "promo"
        | "microsite"
        | "ai_generated"
        | "home"
        | "marketplace"
        | "experience"
        | "hotel"
        | "restaurant"
        | "route"
        | "alux"
        | "trip_builder"
        | "custom"
        | "region"
        | "place"
      entity_kind:
        | "country"
        | "state"
        | "tourism_region"
        | "destination"
        | "destination_zone"
        | "point_of_interest"
        | "business_category"
        | "business"
        | "product"
        | "media_asset"
        | "article"
        | "page"
        | "event"
        | "route"
        | "faq"
        | "banner"
        | "promotion"
        | "review"
        | "block"
        | "composition"
        | "revision"
      favorite_entity_kind:
        | "business"
        | "product"
        | "promotion"
        | "place"
        | "event"
        | "route"
      hero_palette: "territorio" | "selva" | "cenote" | "atardecer"
      invitation_status: "pending" | "accepted" | "revoked" | "expired"
      locale_code: "es" | "en" | "fr" | "de" | "it" | "pt"
      media_kind: "image" | "video" | "document" | "audio"
      media_review_state:
        | "unreviewed"
        | "ai_suggested"
        | "approved"
        | "needs_revision"
      media_text_source: "none" | "ai_pending" | "ai" | "human"
      membership_status: "active" | "suspended" | "removed" | "pending"
      notification_category:
        | "transactional"
        | "operational"
        | "security"
        | "marketing"
      notification_channel: "in_app" | "email" | "push" | "webhook"
      notification_delivery_status:
        | "pending"
        | "sent"
        | "failed"
        | "skipped"
        | "dead_letter"
      order_event_type:
        | "created"
        | "item_added"
        | "item_removed"
        | "item_qty_updated"
        | "confirmed"
        | "cancelled"
        | "fulfilled"
        | "note_added"
        | "payment_initiated"
        | "payment_succeeded"
        | "payment_failed"
        | "payment_refunded"
      order_status: "cart" | "pending" | "confirmed" | "cancelled" | "fulfilled"
      ownership_transfer_status:
        | "pending"
        | "accepted"
        | "rejected"
        | "cancelled"
        | "expired"
      product_conversion_mode:
        | "informacion"
        | "arma_tu_viaje"
        | "solicitar_cotizacion"
        | "reservar_en_linea"
        | "whatsapp"
        | "telefono"
        | "sitio_externo"
      product_type:
        | "experiencia"
        | "hotel"
        | "restaurante"
        | "evento"
        | "tour"
        | "transporte"
        | "servicio"
        | "artesanal"
      product_visibility_level: "standard" | "destacado" | "premium"
      profile_mode: "traveler" | "business" | "concierge" | "staff"
      related_entity_kind: "business" | "product" | "destination" | "event"
      related_override_mode: "pin" | "hide"
      system_alert_severity: "info" | "warning" | "critical"
      system_alert_status: "open" | "acknowledged" | "resolved"
      travel_item_kind:
        | "destination"
        | "business"
        | "product"
        | "event"
        | "note"
        | "route"
        | "place"
      travel_plan_source: "web" | "import" | "concierge" | "alux"
      travel_plan_status:
        | "draft"
        | "active"
        | "shared_with_concierge"
        | "archived"
      traveler_coupon_channel: "qr" | "code"
      traveler_coupon_status: "active" | "redeemed" | "expired" | "revoked"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      alux_knowledge_category: [
        "cultura",
        "historia",
        "gastronomia",
        "clima",
        "transporte",
        "seguridad",
        "costumbres",
        "faq",
        "experiencias",
        "hospedaje",
        "eventos",
        "pueblos_magicos",
        "otros",
        "destinos",
      ],
      alux_knowledge_status: ["draft", "published", "archived"],
      app_role: [
        "traveler",
        "business_owner",
        "concierge",
        "editor",
        "admin",
        "super_admin",
        "concierge_lead",
      ],
      block_category: ["static", "smart"],
      block_version_status: ["active", "deprecated", "retired"],
      business_user_role: ["owner", "manager", "editor", "viewer"],
      content_status: [
        "draft",
        "in_review",
        "approved",
        "published",
        "archived",
      ],
      eb_page_kind: [
        "landing",
        "institutional",
        "campaign",
        "site_section",
        "destination",
        "business",
        "product",
        "event",
        "wedding",
        "promo",
        "microsite",
        "ai_generated",
        "home",
        "marketplace",
        "experience",
        "hotel",
        "restaurant",
        "route",
        "alux",
        "trip_builder",
        "custom",
        "region",
        "place",
      ],
      entity_kind: [
        "country",
        "state",
        "tourism_region",
        "destination",
        "destination_zone",
        "point_of_interest",
        "business_category",
        "business",
        "product",
        "media_asset",
        "article",
        "page",
        "event",
        "route",
        "faq",
        "banner",
        "promotion",
        "review",
        "block",
        "composition",
        "revision",
      ],
      favorite_entity_kind: [
        "business",
        "product",
        "promotion",
        "place",
        "event",
        "route",
      ],
      hero_palette: ["territorio", "selva", "cenote", "atardecer"],
      invitation_status: ["pending", "accepted", "revoked", "expired"],
      locale_code: ["es", "en", "fr", "de", "it", "pt"],
      media_kind: ["image", "video", "document", "audio"],
      media_review_state: [
        "unreviewed",
        "ai_suggested",
        "approved",
        "needs_revision",
      ],
      media_text_source: ["none", "ai_pending", "ai", "human"],
      membership_status: ["active", "suspended", "removed", "pending"],
      notification_category: [
        "transactional",
        "operational",
        "security",
        "marketing",
      ],
      notification_channel: ["in_app", "email", "push", "webhook"],
      notification_delivery_status: [
        "pending",
        "sent",
        "failed",
        "skipped",
        "dead_letter",
      ],
      order_event_type: [
        "created",
        "item_added",
        "item_removed",
        "item_qty_updated",
        "confirmed",
        "cancelled",
        "fulfilled",
        "note_added",
        "payment_initiated",
        "payment_succeeded",
        "payment_failed",
        "payment_refunded",
      ],
      order_status: ["cart", "pending", "confirmed", "cancelled", "fulfilled"],
      ownership_transfer_status: [
        "pending",
        "accepted",
        "rejected",
        "cancelled",
        "expired",
      ],
      product_conversion_mode: [
        "informacion",
        "arma_tu_viaje",
        "solicitar_cotizacion",
        "reservar_en_linea",
        "whatsapp",
        "telefono",
        "sitio_externo",
      ],
      product_type: [
        "experiencia",
        "hotel",
        "restaurante",
        "evento",
        "tour",
        "transporte",
        "servicio",
        "artesanal",
      ],
      product_visibility_level: ["standard", "destacado", "premium"],
      profile_mode: ["traveler", "business", "concierge", "staff"],
      related_entity_kind: ["business", "product", "destination", "event"],
      related_override_mode: ["pin", "hide"],
      system_alert_severity: ["info", "warning", "critical"],
      system_alert_status: ["open", "acknowledged", "resolved"],
      travel_item_kind: [
        "destination",
        "business",
        "product",
        "event",
        "note",
        "route",
        "place",
      ],
      travel_plan_source: ["web", "import", "concierge", "alux"],
      travel_plan_status: [
        "draft",
        "active",
        "shared_with_concierge",
        "archived",
      ],
      traveler_coupon_channel: ["qr", "code"],
      traveler_coupon_status: ["active", "redeemed", "expired", "revoked"],
    },
  },
} as const
