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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      history_items: {
        Row: {
          completed_at: string | null
          created_at: string
          ended_at: string | null
          id: string
          pattern_id: string | null
          started_at: string
          status: Database["public"]["Enums"]["history_status"]
          tutorial_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          pattern_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["history_status"]
          tutorial_id?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          pattern_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["history_status"]
          tutorial_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "history_items_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_author_display"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "history_items_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_review_summaries"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "history_items_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "patterns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "history_items_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial_author_display"
            referencedColumns: ["tutorial_id"]
          },
          {
            foreignKeyName: "history_items_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial_review_summaries"
            referencedColumns: ["tutorial_id"]
          },
          {
            foreignKeyName: "history_items_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "history_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "history_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_item_media: {
        Row: {
          created_at: string
          display_order: number
          id: string
          inventory_item_id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          inventory_item_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          inventory_item_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_item_media_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_item_vendors: {
        Row: {
          created_at: string
          inventory_item_id: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          inventory_item_id: string
          vendor_id: string
        }
        Update: {
          created_at?: string
          inventory_item_id?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_item_vendors_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_item_vendors_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          brand: string | null
          color: string | null
          created_at: string
          id: string
          item_type: string | null
          name: string
          notes: string | null
          quantity: number | null
          size: string | null
          sku: string | null
          unit: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          color?: string | null
          created_at?: string
          id?: string
          item_type?: string | null
          name: string
          notes?: string | null
          quantity?: number | null
          size?: string | null
          sku?: string | null
          unit?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          brand?: string | null
          color?: string | null
          created_at?: string
          id?: string
          item_type?: string | null
          name?: string
          notes?: string | null
          quantity?: number | null
          size?: string | null
          sku?: string | null
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patterns: {
        Row: {
          archive_reason: string | null
          archived_at: string | null
          author_abandoned_at: string | null
          created_at: string
          created_by: string
          description: string | null
          difficulty: number | null
          id: string
          name: string
          preview_media_path: string | null
          project_subtype_id: string | null
          project_type_id: string
          publication_status: Database["public"]["Enums"]["publication_status"]
          remixed_from_pattern_id: string | null
          updated_at: string
          visibility: Database["public"]["Enums"]["content_visibility"]
        }
        ComputedFields: never
        Insert: {
          archive_reason?: string | null
          archived_at?: string | null
          author_abandoned_at?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          difficulty?: number | null
          id?: string
          name: string
          preview_media_path?: string | null
          project_subtype_id?: string | null
          project_type_id: string
          publication_status?: Database["public"]["Enums"]["publication_status"]
          remixed_from_pattern_id?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Update: {
          archive_reason?: string | null
          archived_at?: string | null
          author_abandoned_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          difficulty?: number | null
          id?: string
          name?: string
          preview_media_path?: string | null
          project_subtype_id?: string | null
          project_type_id?: string
          publication_status?: Database["public"]["Enums"]["publication_status"]
          remixed_from_pattern_id?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "patterns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patterns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patterns_project_subtype_project_type_key"
            columns: ["project_subtype_id", "project_type_id"]
            isOneToOne: false
            referencedRelation: "project_subtypes"
            referencedColumns: ["id", "project_type_id"]
          },
          {
            foreignKeyName: "patterns_project_type_id_fkey"
            columns: ["project_type_id"]
            isOneToOne: false
            referencedRelation: "project_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patterns_remixed_from_pattern_id_fkey"
            columns: ["remixed_from_pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_author_display"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "patterns_remixed_from_pattern_id_fkey"
            columns: ["remixed_from_pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_review_summaries"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "patterns_remixed_from_pattern_id_fkey"
            columns: ["remixed_from_pattern_id"]
            isOneToOne: false
            referencedRelation: "patterns"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          id: string
          is_anonymized: boolean
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          id: string
          is_anonymized?: boolean
          updated_at?: string
          username: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          id?: string
          is_anonymized?: boolean
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      project_subtypes: {
        Row: {
          created_at: string
          id: string
          name: string
          project_type_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          project_type_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          project_type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_subtypes_project_type_id_fkey"
            columns: ["project_type_id"]
            isOneToOne: false
            referencedRelation: "project_types"
            referencedColumns: ["id"]
          },
        ]
      }
      project_types: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          created_at: string
          id: string
          image_path: string | null
          pattern_id: string | null
          rating: number
          review_text: string | null
          tutorial_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_path?: string | null
          pattern_id?: string | null
          rating: number
          review_text?: string | null
          tutorial_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string | null
          pattern_id?: string | null
          rating?: number
          review_text?: string | null
          tutorial_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_author_display"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "reviews_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_review_summaries"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "reviews_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "patterns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial_author_display"
            referencedColumns: ["tutorial_id"]
          },
          {
            foreignKeyName: "reviews_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial_review_summaries"
            referencedColumns: ["tutorial_id"]
          },
          {
            foreignKeyName: "reviews_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tutorials: {
        Row: {
          archive_reason: string | null
          archived_at: string | null
          author_abandoned_at: string | null
          created_at: string
          created_by: string
          description: string | null
          difficulty: number | null
          id: string
          name: string
          preview_media_path: string | null
          project_subtype_id: string | null
          project_type_id: string
          publication_status: Database["public"]["Enums"]["publication_status"]
          updated_at: string
          visibility: Database["public"]["Enums"]["content_visibility"]
        }
        ComputedFields: never
        Insert: {
          archive_reason?: string | null
          archived_at?: string | null
          author_abandoned_at?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          difficulty?: number | null
          id?: string
          name: string
          preview_media_path?: string | null
          project_subtype_id?: string | null
          project_type_id: string
          publication_status?: Database["public"]["Enums"]["publication_status"]
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Update: {
          archive_reason?: string | null
          archived_at?: string | null
          author_abandoned_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          difficulty?: number | null
          id?: string
          name?: string
          preview_media_path?: string | null
          project_subtype_id?: string | null
          project_type_id?: string
          publication_status?: Database["public"]["Enums"]["publication_status"]
          updated_at?: string
          visibility?: Database["public"]["Enums"]["content_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "tutorials_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutorials_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutorials_project_subtype_project_type_key"
            columns: ["project_subtype_id", "project_type_id"]
            isOneToOne: false
            referencedRelation: "project_subtypes"
            referencedColumns: ["id", "project_type_id"]
          },
          {
            foreignKeyName: "tutorials_project_type_id_fkey"
            columns: ["project_type_id"]
            isOneToOne: false
            referencedRelation: "project_types"
            referencedColumns: ["id"]
          },
        ]
      }
      user_patterns: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          pattern_id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          pattern_id: string
          percent_progress?: number
          saved_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          pattern_id?: string
          percent_progress?: number
          saved_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_patterns_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_author_display"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "user_patterns_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "pattern_review_summaries"
            referencedColumns: ["pattern_id"]
          },
          {
            foreignKeyName: "user_patterns_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "patterns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_patterns_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_patterns_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_stats: {
        Row: {
          daily_streak: number
          last_activity_date: string | null
          longest_streak: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          daily_streak?: number
          last_activity_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_streak?: number
          last_activity_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_tutorials: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          percent_progress?: number
          saved_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          percent_progress?: number
          saved_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          tutorial_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tutorials_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial_author_display"
            referencedColumns: ["tutorial_id"]
          },
          {
            foreignKeyName: "user_tutorials_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial_review_summaries"
            referencedColumns: ["tutorial_id"]
          },
          {
            foreignKeyName: "user_tutorials_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_tutorials_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_tutorials_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      pattern_author_display: {
        Row: {
          avatar_path: string | null
          creator_id: string | null
          is_anonymous: boolean | null
          pattern_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      pattern_review_summaries: {
        Row: {
          average_rating: number | null
          pattern_id: string | null
          review_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar_path: string | null
          id: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: never
          id?: string | null
          username?: never
        }
        Update: {
          avatar_path?: never
          id?: string | null
          username?: never
        }
        Relationships: []
      }
      tutorial_author_display: {
        Row: {
          avatar_path: string | null
          creator_id: string | null
          is_anonymous: boolean | null
          tutorial_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      tutorial_review_summaries: {
        Row: {
          average_rating: number | null
          review_count: number | null
          tutorial_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _lock_eligible_pattern: {
        Args: { target_pattern_id: string }
        Returns: undefined
      }
      _lock_eligible_tutorial: {
        Args: { target_tutorial_id: string }
        Returns: undefined
      }
      complete_pattern: {
        Args: { pattern_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          pattern_id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_patterns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      complete_profile_setup: {
        Args: { username: string }
        Returns: {
          avatar_path: string | null
          created_at: string
          id: string
          is_anonymized: boolean
          updated_at: string
          username: string
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_tutorial: {
        Args: { tutorial_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_tutorials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_user_statistics: { Args: Record<PropertyKey, never>; Returns: Json }
      is_eligible_remix_source: {
        Args: { source_pattern_id: string }
        Returns: boolean
      }
      record_daily_activity: {
        Args: { user_timezone: string }
        Returns: undefined
      }
      remove_pattern_from_progress: {
        Args: { pattern_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          pattern_id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_patterns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      remove_pattern_from_saved: {
        Args: { pattern_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          pattern_id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_patterns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      remove_tutorial_from_progress: {
        Args: { tutorial_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_tutorials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      remove_tutorial_from_saved: {
        Args: { tutorial_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_tutorials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      restart_pattern: {
        Args: { pattern_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          pattern_id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_patterns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      restart_tutorial: {
        Args: { tutorial_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_tutorials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      save_pattern: {
        Args: { pattern_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          pattern_id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_patterns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      save_tutorial: {
        Args: { tutorial_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_tutorials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      start_pattern: {
        Args: { pattern_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          pattern_id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_patterns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      start_tutorial: {
        Args: { tutorial_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          percent_progress: number
          saved_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["project_status"]
          tutorial_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_tutorials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      content_visibility: "PUBLIC" | "PRIVATE"
      history_status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED"
      project_status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED"
      publication_status: "DRAFT" | "PUBLISHED"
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
      content_visibility: ["PUBLIC", "PRIVATE"],
      history_status: ["IN_PROGRESS", "COMPLETED", "ABANDONED"],
      project_status: ["NOT_STARTED", "IN_PROGRESS", "COMPLETED"],
      publication_status: ["DRAFT", "PUBLISHED"],
    },
  },
} as const
