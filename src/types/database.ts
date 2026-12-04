export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      board_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          moderation_hidden: boolean
          post_id: string
          updated_at: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          moderation_hidden?: boolean
          post_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          moderation_hidden?: boolean
          post_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "board_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "board_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "board_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      board_posts: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          images: Json
          moderation_hidden: boolean
          title: string
          updated_at: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          images?: Json
          moderation_hidden?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          images?: Json
          moderation_hidden?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "board_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      chat_members: {
        Row: {
          chat_id: string
          id: string
          joined_at: string
          last_read_message_id: string | null
          role: string
          user_id: string
        }
        Insert: {
          chat_id: string
          id?: string
          joined_at?: string
          last_read_message_id?: string | null
          role?: string
          user_id: string
        }
        Update: {
          chat_id?: string
          id?: string
          joined_at?: string
          last_read_message_id?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_members_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_members_last_read_message_same_chat_fkey"
            columns: ["chat_id", "last_read_message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["chat_id", "id"]
          },
          {
            foreignKeyName: "chat_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          chat_id: string
          content: string | null
          created_at: string
          id: string
          is_deleted: boolean
          media: Json | null
          moderation_hidden: boolean
          sender_id: string
        }
        Insert: {
          chat_id: string
          content?: string | null
          created_at?: string
          id?: string
          is_deleted?: boolean
          media?: Json | null
          moderation_hidden?: boolean
          sender_id: string
        }
        Update: {
          chat_id?: string
          content?: string | null
          created_at?: string
          id?: string
          is_deleted?: boolean
          media?: Json | null
          moderation_hidden?: boolean
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      chats: {
        Row: {
          avatar: string | null
          club_id: string | null
          created_at: string
          created_by: string
          direct_user_high: string | null
          direct_user_low: string | null
          id: string
          listing_id: string | null
          marketplace_buyer_id: string | null
          title: string | null
          type: string
          updated_at: string
        }
        Insert: {
          avatar?: string | null
          club_id?: string | null
          created_at?: string
          created_by: string
          direct_user_high?: string | null
          direct_user_low?: string | null
          id?: string
          listing_id?: string | null
          marketplace_buyer_id?: string | null
          title?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          avatar?: string | null
          club_id?: string | null
          created_at?: string
          created_by?: string
          direct_user_high?: string | null
          direct_user_low?: string | null
          id?: string
          listing_id?: string | null
          marketplace_buyer_id?: string | null
          title?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chats_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chats_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "chats_direct_user_high_fkey"
            columns: ["direct_user_high"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "chats_direct_user_low_fkey"
            columns: ["direct_user_low"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "chats_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "market_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chats_marketplace_buyer_id_fkey"
            columns: ["marketplace_buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      club_memberships: {
        Row: {
          club_id: string
          created_at: string
          id: string
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          club_id: string
          created_at?: string
          id?: string
          role?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          club_id?: string
          created_at?: string
          id?: string
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_memberships_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      clubs: {
        Row: {
          banner: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          logo: string | null
          name: string
          updated_at: string
        }
        Insert: {
          banner?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          logo?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          banner?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          logo?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clubs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      content_moderation_actions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          reason: string
          report_id: string | null
          subject_user_id: string | null
          target_id: string
          target_type: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          reason: string
          report_id?: string | null
          subject_user_id?: string | null
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          reason?: string
          report_id?: string | null
          subject_user_id?: string | null
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_moderation_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "content_moderation_actions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "content_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          author_id: string | null
          board_comment_id: string | null
          board_post_id: string | null
          chat_message_id: string | null
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          snapshot_body: string | null
          snapshot_media: Json
          snapshot_title: string | null
          status: string
          target_id: string
          target_type: string
        }
        Insert: {
          author_id?: string | null
          board_comment_id?: string | null
          board_post_id?: string | null
          chat_message_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot_body?: string | null
          snapshot_media?: Json
          snapshot_title?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          author_id?: string | null
          board_comment_id?: string | null
          board_post_id?: string | null
          chat_message_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot_body?: string | null
          snapshot_media?: Json
          snapshot_title?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "content_reports_board_comment_id_fkey"
            columns: ["board_comment_id"]
            isOneToOne: false
            referencedRelation: "board_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_board_post_id_fkey"
            columns: ["board_post_id"]
            isOneToOne: false
            referencedRelation: "board_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_chat_message_id_fkey"
            columns: ["chat_message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "content_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      event_rsvps: {
        Row: {
          created_at: string
          event_id: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_rsvps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      events: {
        Row: {
          club_id: string | null
          created_at: string
          created_by: string
          description: string
          end_time: string | null
          id: string
          location: string
          start_time: string
          title: string
          updated_at: string
        }
        Insert: {
          club_id?: string | null
          created_at?: string
          created_by: string
          description: string
          end_time?: string | null
          id?: string
          location: string
          start_time: string
          title: string
          updated_at?: string
        }
        Update: {
          club_id?: string | null
          created_at?: string
          created_by?: string
          description?: string
          end_time?: string | null
          id?: string
          location?: string
          start_time?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      listing_moderation_actions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          listing_id: string
          reason: string
          report_id: string | null
          subject_user_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          listing_id: string
          reason: string
          report_id?: string | null
          subject_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          listing_id?: string
          reason?: string
          report_id?: string | null
          subject_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_moderation_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "listing_moderation_actions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "listing_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          listing_id: string | null
          listing_title: string
          original_listing_id: string
          reason: string
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          subject_user_id: string | null
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          listing_id?: string | null
          listing_title: string
          original_listing_id: string
          reason: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          subject_user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          listing_id?: string | null
          listing_title?: string
          original_listing_id?: string
          reason?: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          subject_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "market_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "listing_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      market_listings: {
        Row: {
          category: string
          condition: string | null
          created_at: string
          description: string
          id: string
          images: Json
          moderation_hidden: boolean
          price: number
          seller_id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          condition?: string | null
          created_at?: string
          description: string
          id?: string
          images?: Json
          moderation_hidden?: boolean
          price: number
          seller_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          condition?: string | null
          created_at?: string
          description?: string
          id?: string
          images?: Json
          moderation_hidden?: boolean
          price?: number
          seller_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_listings_seller_id_public_profiles_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      moderated_chat_message_originals: {
        Row: {
          content: string | null
          media: Json | null
          message_id: string
        }
        Insert: {
          content?: string | null
          media?: Json | null
          message_id: string
        }
        Update: {
          content?: string | null
          media?: Json | null
          message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderated_chat_message_originals_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string | null
          created_at: string
          display_name: string
          updated_at: string
          user_id: string
          username: string
          terms_accepted_at: string | null
          terms_version: string | null
          wsu_verified: boolean
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          display_name: string
          updated_at?: string
          user_id: string
          username: string
          terms_accepted_at?: string | null
          terms_version?: string | null
          wsu_verified?: boolean
        }
        Update: {
          avatar?: string | null
          created_at?: string
          display_name?: string
          updated_at?: string
          user_id?: string
          username?: string
          terms_accepted_at?: string | null
          terms_version?: string | null
          wsu_verified?: boolean
        }
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar: string | null
          created_at: string
          display_name: string
          updated_at: string
          user_id: string
          username: string
          wsu_verified: boolean
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          display_name: string
          updated_at?: string
          user_id: string
          username: string
          wsu_verified?: boolean
        }
        Update: {
          avatar?: string | null
          created_at?: string
          display_name?: string
          updated_at?: string
          user_id?: string
          username?: string
          wsu_verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "public_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      reported_chat_attachments: {
        Row: { object_id: string; report_id: string }
        Insert: { object_id: string; report_id: string }
        Update: { object_id?: string; report_id?: string }
        Relationships: [
          {
            foreignKeyName: "reported_chat_attachments_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "content_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      user_restriction_actions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          reason: string
          subject_user_id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason: string
          subject_user_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string
          subject_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_restriction_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_write_restrictions: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string | null
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_write_restrictions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      restrict_user_writes: {
        Args: { target_user_id: string; decision_reason: string; until_at?: string }
        Returns: undefined
      }
      unrestrict_user_writes: {
        Args: { target_user_id: string; decision_reason: string }
        Returns: undefined
      }
      get_my_write_restriction: {
        Args: Record<PropertyKey, never>
        Returns: { expires_at: string | null }[]
      }
      get_user_write_restriction: {
        Args: { target_user_id: string }
        Returns: {
          user_id: string
          expires_at: string | null
          created_at: string
          created_by: string | null
          reason: string
        }[]
      }
      list_user_moderation_history: {
        Args: { target_user_id: string }
        Returns: {
          id: string
          subject_user_id: string
          actor_id: string | null
          action: string
          reason: string
          created_at: string
          target_type: string | null
          target_id: string | null
          report_id: string | null
          expires_at: string | null
        }[]
      }
      board_post_allows_comments: {
        Args: { parent_id: string }
        Returns: boolean
      }
      board_post_visible_or_missing: {
        Args: { parent_id: string }
        Returns: boolean
      }
      list_content_reports: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Tables"]["content_reports"]["Row"][]
        SetofOptions: {
          from: "*"
          to: "content_reports"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      list_content_moderation_actions: {
        Args: { content_id: string; content_type: string }
        Returns: Database["public"]["Tables"]["content_moderation_actions"]["Row"][]
        SetofOptions: {
          from: "*"
          to: "content_moderation_actions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      submit_content_report: {
        Args: { report_details?: string; report_reason: string; target_id: string; target_type: string }
        Returns: string
      }
      resolve_content_report: {
        Args: { decision: string; decision_reason: string; target_report_id: string }
        Returns: undefined
      }
      restore_moderated_content: {
        Args: { content_id: string; content_type: string; decision_reason: string }
        Returns: undefined
      }
      reported_chat_attachment_admin_access: {
        Args: { target_object_id: string }
        Returns: boolean
      }
      chat_moderation_media_visible: {
        Args: { object_name: string }
        Returns: boolean
      }
      list_listing_reports: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Tables"]["listing_reports"]["Row"][]
        SetofOptions: {
          from: "*"
          to: "listing_reports"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      list_listing_moderation_actions: {
        Args: { target_listing_id: string }
        Returns: Database["public"]["Tables"]["listing_moderation_actions"]["Row"][]
        SetofOptions: {
          from: "*"
          to: "listing_moderation_actions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      resolve_listing_report: {
        Args: { decision: string; decision_reason: string; target_report_id: string }
        Returns: undefined
      }
      restore_moderated_listing: {
        Args: { decision_reason: string; target_listing_id: string }
        Returns: undefined
      }
      submit_listing_report: {
        Args: { report_details?: string; report_reason: string; target_listing_id: string }
        Returns: string
      }
      chat_can_access: { Args: { target_chat_id: string }; Returns: boolean }
      chat_is_owner: { Args: { target_chat_id: string }; Returns: boolean }
      create_club_chat: {
        Args: {
          chat_avatar?: string
          chat_title?: string
          target_club_id: string
        }
        Returns: string
      }
      create_group_chat: {
        Args: {
          chat_avatar?: string
          chat_title?: string
          initial_member_ids?: string[]
        }
        Returns: string
      }
      get_or_create_direct_chat: {
        Args: { other_user_id: string }
        Returns: string
      }
      get_or_create_marketplace_chat: {
        Args: { target_listing_id: string }
        Returns: string
      }
      invite_chat_member: {
        Args: { target_chat_id: string; target_user_id: string }
        Returns: string
      }
      is_active_club_manager: {
        Args: { target_club_id: string; target_user_id?: string }
        Returns: boolean
      }
      is_active_club_member: {
        Args: { target_club_id: string; target_user_id?: string }
        Returns: boolean
      }
      approve_club_join_request: {
        Args: { target_membership_id: string }
        Returns: Database["public"]["Tables"]["club_memberships"]["Row"]
      }
      reject_club_join_request: {
        Args: { target_membership_id: string }
        Returns: undefined
      }
      remove_club_membership: {
        Args: { target_membership_id: string }
        Returns: undefined
      }
      set_club_member_role: {
        Args: { new_role: string; target_membership_id: string }
        Returns: Database["public"]["Tables"]["club_memberships"]["Row"]
      }
      set_club_member_status: {
        Args: { new_status: string; target_membership_id: string }
        Returns: Database["public"]["Tables"]["club_memberships"]["Row"]
      }
      delete_my_account: { Args: never; Returns: undefined }
      leave_club: { Args: { target_club_id: string }; Returns: undefined }
      leave_chat: { Args: { target_chat_id: string }; Returns: undefined }
      remove_chat_member: {
        Args: { target_chat_id: string; target_user_id: string }
        Returns: undefined
      }
      set_chat_member_role: {
        Args: {
          new_role: string
          target_chat_id: string
          target_user_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
