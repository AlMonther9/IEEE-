export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      about_milestones: {
        Row: {
          attendees_label: string | null;
          category: string;
          created_at: string;
          description: string;
          id: string;
          image_url: string | null;
          is_active: boolean;
          sort_order: number;
          tags: string[];
          teams_label: string | null;
          title: string;
          updated_at: string;
          year_label: string;
        };
        Insert: {
          attendees_label?: string | null;
          category?: string;
          created_at?: string;
          description: string;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          tags?: string[];
          teams_label?: string | null;
          title: string;
          updated_at?: string;
          year_label: string;
        };
        Update: {
          attendees_label?: string | null;
          category?: string;
          created_at?: string;
          description?: string;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          tags?: string[];
          teams_label?: string | null;
          title?: string;
          updated_at?: string;
          year_label?: string;
        };
        Relationships: [];
      };
      about_page_content: {
        Row: {
          action_tracks: Json;
          architecture_subtitle: string;
          architecture_title: string;
          cta_background_url: string | null;
          cta_button_href: string;
          cta_button_label: string;
          cta_description: string;
          cta_title_line1: string;
          cta_title_line2: string;
          hero_badge: string;
          hero_description: string;
          hero_title_highlight: string;
          hero_title_prefix: string;
          hero_title_suffix: string;
          id: string;
          impact_stats: Json;
          mission_description: string;
          mission_title: string;
          spotlight_description: string;
          spotlight_image_url: string | null;
          spotlight_title: string;
          spotlight_video_duration: string;
          spotlight_video_label: string;
          spotlight_video_url: string | null;
          story_departments: string[];
          story_description: string;
          story_eyebrow: string;
          story_title: string;
          updated_at: string;
          updated_by: string | null;
          vision_description: string;
          vision_title: string;
        };
        Insert: {
          action_tracks?: Json;
          architecture_subtitle?: string;
          architecture_title?: string;
          cta_background_url?: string | null;
          cta_button_href?: string;
          cta_button_label?: string;
          cta_description?: string;
          cta_title_line1?: string;
          cta_title_line2?: string;
          hero_badge?: string;
          hero_description?: string;
          hero_title_highlight?: string;
          hero_title_prefix?: string;
          hero_title_suffix?: string;
          id?: string;
          impact_stats?: Json;
          mission_description?: string;
          mission_title?: string;
          spotlight_description?: string;
          spotlight_image_url?: string | null;
          spotlight_title?: string;
          spotlight_video_duration?: string;
          spotlight_video_label?: string;
          spotlight_video_url?: string | null;
          story_departments?: string[];
          story_description?: string;
          story_eyebrow?: string;
          story_title?: string;
          updated_at?: string;
          updated_by?: string | null;
          vision_description?: string;
          vision_title?: string;
        };
        Update: {
          action_tracks?: Json;
          architecture_subtitle?: string;
          architecture_title?: string;
          cta_background_url?: string | null;
          cta_button_href?: string;
          cta_button_label?: string;
          cta_description?: string;
          cta_title_line1?: string;
          cta_title_line2?: string;
          hero_badge?: string;
          hero_description?: string;
          hero_title_highlight?: string;
          hero_title_prefix?: string;
          hero_title_suffix?: string;
          id?: string;
          impact_stats?: Json;
          mission_description?: string;
          mission_title?: string;
          spotlight_description?: string;
          spotlight_image_url?: string | null;
          spotlight_title?: string;
          spotlight_video_duration?: string;
          spotlight_video_label?: string;
          spotlight_video_url?: string | null;
          story_departments?: string[];
          story_description?: string;
          story_eyebrow?: string;
          story_title?: string;
          updated_at?: string;
          updated_by?: string | null;
          vision_description?: string;
          vision_title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "about_page_content_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      announcement_recipients: {
        Row: {
          announcement_id: string;
          member_id: string;
        };
        Insert: {
          announcement_id: string;
          member_id: string;
        };
        Update: {
          announcement_id?: string;
          member_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_recipients_announcement";
            columns: ["announcement_id"];
            isOneToOne: false;
            referencedRelation: "internal_announcements";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_recipients_member";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
        ];
      };
      board_leaders: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          full_name: string;
          id: string;
          is_active: boolean;
          linkedin_url: string | null;
          role_title: string;
          slot_key: string | null;
          sort_order: number;
          tier: string;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          full_name: string;
          id?: string;
          is_active?: boolean;
          linkedin_url?: string | null;
          role_title: string;
          slot_key?: string | null;
          sort_order?: number;
          tier?: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          linkedin_url?: string | null;
          role_title?: string;
          slot_key?: string | null;
          sort_order?: number;
          tier?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      certificates: {
        Row: {
          event_id: string;
          file_url: string;
          id: string;
          issued_at: string | null;
          uploaded_by: string | null;
          user_id: string;
        };
        Insert: {
          event_id: string;
          file_url: string;
          id?: string;
          issued_at?: string | null;
          uploaded_by?: string | null;
          user_id: string;
        };
        Update: {
          event_id?: string;
          file_url?: string;
          id?: string;
          issued_at?: string | null;
          uploaded_by?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "certificates_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "certificates_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      committees: {
        Row: {
          accepting_members: boolean;
          achievements: string[];
          activities_experience: string[];
          career_growth: string | null;
          created_at: string;
          description: string | null;
          full_name: string | null;
          head_avatar_url: string | null;
          head_linkedin_url: string | null;
          head_member_id: string | null;
          head_name: string | null;
          icon_url: string | null;
          id: string;
          member_count: number;
          name: string;
          sort_order: number;
          stat_label: string | null;
          stat_value: string | null;
          tasks: string[];
          vice_avatar_url: string | null;
          vice_heads: Json;
          vice_linkedin_url: string | null;
          vice_name: string | null;
          what_we_do: string[];
          what_you_learn: string[];
          who_can_join: string | null;
        };
        Insert: {
          accepting_members?: boolean;
          achievements?: string[];
          activities_experience?: string[];
          career_growth?: string | null;
          created_at?: string;
          description?: string | null;
          full_name?: string | null;
          head_avatar_url?: string | null;
          head_linkedin_url?: string | null;
          head_member_id?: string | null;
          head_name?: string | null;
          icon_url?: string | null;
          id?: string;
          member_count?: number;
          name: string;
          sort_order?: number;
          stat_label?: string | null;
          stat_value?: string | null;
          tasks?: string[];
          vice_avatar_url?: string | null;
          vice_heads?: Json;
          vice_linkedin_url?: string | null;
          vice_name?: string | null;
          what_we_do?: string[];
          what_you_learn?: string[];
          who_can_join?: string | null;
        };
        Update: {
          accepting_members?: boolean;
          achievements?: string[];
          activities_experience?: string[];
          career_growth?: string | null;
          created_at?: string;
          description?: string | null;
          full_name?: string | null;
          head_avatar_url?: string | null;
          head_linkedin_url?: string | null;
          head_member_id?: string | null;
          head_name?: string | null;
          icon_url?: string | null;
          id?: string;
          member_count?: number;
          name?: string;
          sort_order?: number;
          stat_label?: string | null;
          stat_value?: string | null;
          tasks?: string[];
          vice_avatar_url?: string | null;
          vice_heads?: Json;
          vice_linkedin_url?: string | null;
          vice_name?: string | null;
          what_we_do?: string[];
          what_you_learn?: string[];
          who_can_join?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_committees_head_member";
            columns: ["head_member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
        ];
      };
      email_logs: {
        Row: {
          created_at: string;
          error_message: string | null;
          id: string;
          provider_message_id: string | null;
          recipient_email: string;
          sent_at: string | null;
          sent_by: string | null;
          status: string;
          subject: string | null;
          template_id: string | null;
        };
        Insert: {
          created_at?: string;
          error_message?: string | null;
          id?: string;
          provider_message_id?: string | null;
          recipient_email: string;
          sent_at?: string | null;
          sent_by?: string | null;
          status?: string;
          subject?: string | null;
          template_id?: string | null;
        };
        Update: {
          created_at?: string;
          error_message?: string | null;
          id?: string;
          provider_message_id?: string | null;
          recipient_email?: string;
          sent_at?: string | null;
          sent_by?: string | null;
          status?: string;
          subject?: string | null;
          template_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "email_logs_sent_by_fkey";
            columns: ["sent_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "email_logs_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "email_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      email_subscribers: {
        Row: {
          email: string;
          id: string;
          is_subscribed: boolean;
          subscribed_at: string;
          unsubscribed_at: string | null;
          user_id: string | null;
        };
        Insert: {
          email: string;
          id?: string;
          is_subscribed?: boolean;
          subscribed_at?: string;
          unsubscribed_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          email?: string;
          id?: string;
          is_subscribed?: boolean;
          subscribed_at?: string;
          unsubscribed_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "email_subscribers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      email_templates: {
        Row: {
          created_at: string;
          html_body: string;
          id: string;
          is_active: boolean;
          subject: string;
          template_key: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          html_body: string;
          id?: string;
          is_active?: boolean;
          subject: string;
          template_key: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          html_body?: string;
          id?: string;
          is_active?: boolean;
          subject?: string;
          template_key?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      event_attendance: {
        Row: {
          attended: boolean;
          checked_in_at: string | null;
          checked_in_by: string | null;
          registration_id: string;
        };
        Insert: {
          attended?: boolean;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          registration_id: string;
        };
        Update: {
          attended?: boolean;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          registration_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_attendance_checked_in_by_fkey";
            columns: ["checked_in_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_attendance_registration_id_fkey";
            columns: ["registration_id"];
            isOneToOne: true;
            referencedRelation: "event_registrations";
            referencedColumns: ["id"];
          },
        ];
      };
      event_meeting_links: {
        Row: {
          event_id: string;
          meeting_notes: string | null;
          meeting_platform: string | null;
          meeting_url: string;
          updated_at: string;
        };
        Insert: {
          event_id: string;
          meeting_notes?: string | null;
          meeting_platform?: string | null;
          meeting_url: string;
          updated_at?: string;
        };
        Update: {
          event_id?: string;
          meeting_notes?: string | null;
          meeting_platform?: string | null;
          meeting_url?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_meeting_links_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: true;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      event_registrations: {
        Row: {
          certificate_name: string | null;
          event_id: string;
          id: string;
          national_id: string | null;
          phone: string | null;
          registered_at: string;
          status: string;
          user_id: string;
        };
        Insert: {
          certificate_name?: string | null;
          event_id: string;
          id?: string;
          national_id?: string | null;
          phone?: string | null;
          registered_at?: string;
          status?: string;
          user_id: string;
        };
        Update: {
          certificate_name?: string | null;
          event_id?: string;
          id?: string;
          national_id?: string | null;
          phone?: string | null;
          registered_at?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "event_admin_stats";
            referencedColumns: ["event_id"];
          },
          {
            foreignKeyName: "event_registrations_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_registrations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      event_schedules: {
        Row: {
          created_at: string;
          details: string | null;
          event_id: string;
          id: string;
          sort_order: number;
          time_label: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          details?: string | null;
          event_id: string;
          id?: string;
          sort_order?: number;
          time_label: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          event_id?: string;
          id?: string;
          sort_order?: number;
          time_label?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_schedules_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "event_admin_stats";
            referencedColumns: ["event_id"];
          },
          {
            foreignKeyName: "event_schedules_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      event_speakers: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
          event_id: string;
          id: string;
          linkedin_url: string | null;
          name: string;
          role: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          event_id: string;
          id?: string;
          linkedin_url?: string | null;
          name: string;
          role: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          event_id?: string;
          id?: string;
          linkedin_url?: string | null;
          name?: string;
          role?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_speakers_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "event_admin_stats";
            referencedColumns: ["event_id"];
          },
          {
            foreignKeyName: "event_speakers_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      gallery_items: {
        Row: {
          aspect_ratio: string | null;
          caption: string | null;
          category: string;
          created_at: string;
          created_by: string | null;
          event_id: string | null;
          id: string;
          is_published: boolean;
          media_type: string;
          media_url: string;
          sort_order: number;
          thumbnail_url: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          aspect_ratio?: string | null;
          caption?: string | null;
          category?: string;
          created_at?: string;
          created_by?: string | null;
          event_id?: string | null;
          id?: string;
          is_published?: boolean;
          media_type?: string;
          media_url: string;
          sort_order?: number;
          thumbnail_url?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          aspect_ratio?: string | null;
          caption?: string | null;
          category?: string;
          created_at?: string;
          created_by?: string | null;
          event_id?: string | null;
          id?: string;
          is_published?: boolean;
          media_type?: string;
          media_url?: string;
          sort_order?: number;
          thumbnail_url?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gallery_items_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gallery_items_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          capacity: number | null;
          category: string;
          committee_id: string | null;
          cover_image_url: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          ends_at: string | null;
          id: string;
          is_online: boolean;
          location: string | null;
          location_map_url: string | null;
          registration_deadline: string | null;
          slug: string;
          starts_at: string;
          status: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          capacity?: number | null;
          category?: string;
          committee_id?: string | null;
          cover_image_url?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          is_online?: boolean;
          location?: string | null;
          location_map_url?: string | null;
          registration_deadline?: string | null;
          slug: string;
          starts_at: string;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          capacity?: number | null;
          category?: string;
          committee_id?: string | null;
          cover_image_url?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          is_online?: boolean;
          location?: string | null;
          location_map_url?: string | null;
          registration_deadline?: string | null;
          slug?: string;
          starts_at?: string;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "events_committee_id_fkey";
            columns: ["committee_id"];
            isOneToOne: false;
            referencedRelation: "committees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      internal_announcements: {
        Row: {
          audience: Database["public"]["Enums"]["announcement_audience"];
          body: string;
          committee_id: string | null;
          created_at: string;
          created_by: string;
          id: string;
          published_at: string | null;
          title: string;
        };
        Insert: {
          audience: Database["public"]["Enums"]["announcement_audience"];
          body: string;
          committee_id?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          published_at?: string | null;
          title: string;
        };
        Update: {
          audience?: Database["public"]["Enums"]["announcement_audience"];
          body?: string;
          committee_id?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          published_at?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_announcements_committee";
            columns: ["committee_id"];
            isOneToOne: false;
            referencedRelation: "committees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_announcements_creator";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      members: {
        Row: {
          committee_id: string | null;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          join_date: string | null;
          phone: string | null;
          profile_link: string | null;
          role_title: string | null;
          status: Database["public"]["Enums"]["member_status"];
          updated_at: string;
        };
        Insert: {
          committee_id?: string | null;
          created_at?: string;
          email: string;
          full_name: string;
          id?: string;
          join_date?: string | null;
          phone?: string | null;
          profile_link?: string | null;
          role_title?: string | null;
          status?: Database["public"]["Enums"]["member_status"];
          updated_at?: string;
        };
        Update: {
          committee_id?: string | null;
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          join_date?: string | null;
          phone?: string | null;
          profile_link?: string | null;
          role_title?: string | null;
          status?: Database["public"]["Enums"]["member_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_members_committee";
            columns: ["committee_id"];
            isOneToOne: false;
            referencedRelation: "committees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_members_profile";
            columns: ["profile_link"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      membership_applications: {
        Row: {
          committee_id: string;
          created_at: string;
          cv_url: string | null;
          id: string;
          interview_at: string | null;
          interview_link: string | null;
          interview_note: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["application_status"];
          updated_at: string;
          user_id: string;
        };
        Insert: {
          committee_id: string;
          created_at?: string;
          cv_url?: string | null;
          id?: string;
          interview_at?: string | null;
          interview_link?: string | null;
          interview_note?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          committee_id?: string;
          created_at?: string;
          cv_url?: string | null;
          id?: string;
          interview_at?: string | null;
          interview_link?: string | null;
          interview_note?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_applications_committee";
            columns: ["committee_id"];
            isOneToOne: false;
            referencedRelation: "committees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_applications_reviewer";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_applications_user";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "membership_applications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "membership_applications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      news_posts: {
        Row: {
          author_id: string;
          content: string;
          cover_image_url: string | null;
          created_at: string;
          id: string;
          published_at: string | null;
          status: Database["public"]["Enums"]["news_status"];
          title: string;
          updated_at: string;
        };
        Insert: {
          author_id?: string;
          content: string;
          cover_image_url?: string | null;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          status?: Database["public"]["Enums"]["news_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          content?: string;
          cover_image_url?: string | null;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          status?: Database["public"]["Enums"]["news_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_news_author";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_recipients: {
        Row: {
          notification_id: string;
          read_at: string | null;
          user_id: string;
        };
        Insert: {
          notification_id: string;
          read_at?: string | null;
          user_id: string;
        };
        Update: {
          notification_id?: string;
          read_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_recipients_notification_id_fkey";
            columns: ["notification_id"];
            isOneToOne: false;
            referencedRelation: "notifications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notification_recipients_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          target_url: string | null;
          title: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          target_url?: string | null;
          title: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          target_url?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      partners: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          logo_url: string;
          name: string;
          sort_order: number;
          website_url: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          logo_url: string;
          name: string;
          sort_order?: number;
          website_url?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          logo_url?: string;
          name?: string;
          sort_order?: number;
          website_url?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          committee_id: string | null;
          created_at: string;
          cv_url: string | null;
          email: string;
          faculty: string | null;
          full_name: string;
          id: string;
          member_since: string | null;
          phone: string | null;
          position_title: string | null;
          role: Database["public"]["Enums"]["app_role"];
          university: string | null;
          university_id: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          committee_id?: string | null;
          created_at?: string;
          cv_url?: string | null;
          email: string;
          faculty?: string | null;
          full_name: string;
          id: string;
          member_since?: string | null;
          phone?: string | null;
          position_title?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          university?: string | null;
          university_id?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          committee_id?: string | null;
          created_at?: string;
          cv_url?: string | null;
          email?: string;
          faculty?: string | null;
          full_name?: string;
          id?: string;
          member_since?: string | null;
          phone?: string | null;
          position_title?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          university?: string | null;
          university_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_profiles_committee";
            columns: ["committee_id"];
            isOneToOne: false;
            referencedRelation: "committees";
            referencedColumns: ["id"];
          },
        ];
      };
      sponsor_applications: {
        Row: {
          brand_guidelines_path: string | null;
          company_description: string;
          company_name: string;
          contact_email: string;
          contact_phone: string;
          created_at: string;
          expected_benefits: string;
          headquarters_address: string;
          id: string;
          logo_path: string;
          reviewed_by: string | null;
          sponsorship_offer: string;
          staff_notes: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          brand_guidelines_path?: string | null;
          company_description: string;
          company_name: string;
          contact_email: string;
          contact_phone: string;
          created_at?: string;
          expected_benefits: string;
          headquarters_address: string;
          id?: string;
          logo_path: string;
          reviewed_by?: string | null;
          sponsorship_offer: string;
          staff_notes?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          brand_guidelines_path?: string | null;
          company_description?: string;
          company_name?: string;
          contact_email?: string;
          contact_phone?: string;
          created_at?: string;
          expected_benefits?: string;
          headquarters_address?: string;
          id?: string;
          logo_path?: string;
          reviewed_by?: string | null;
          sponsorship_offer?: string;
          staff_notes?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sponsor_applications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sponsors: {
        Row: {
          banner_url: string | null;
          created_at: string;
          id: string;
          is_active: boolean;
          logo_url: string;
          name: string;
          sort_order: number;
          tier: Database["public"]["Enums"]["sponsor_tier"];
          website_url: string | null;
        };
        Insert: {
          banner_url?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          logo_url: string;
          name: string;
          sort_order?: number;
          tier: Database["public"]["Enums"]["sponsor_tier"];
          website_url?: string | null;
        };
        Update: {
          banner_url?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          logo_url?: string;
          name?: string;
          sort_order?: number;
          tier?: Database["public"]["Enums"]["sponsor_tier"];
          website_url?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      event_admin_stats: {
        Row: {
          attended: number | null;
          certificates_uploaded: number | null;
          event_id: string | null;
          total_registrations: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      get_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_member: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_committee_id: { Args: Record<PropertyKey, never>; Returns: string };
      my_member_id: { Args: Record<PropertyKey, never>; Returns: string };
      owns_registration: { Args: { p_reg: string }; Returns: boolean };
      push_notification: {
        Args: {
          p_body: string;
          p_target_url?: string;
          p_title: string;
          p_user_ids: string[];
        };
        Returns: number;
      };
      send_notification: {
        Args: {
          p_audience: string;
          p_body: string;
          p_committee_id?: string;
          p_event_id?: string;
          p_target_url?: string;
          p_title: string;
          p_user_ids?: string[];
        };
        Returns: number;
      };
      set_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"];
          p_user_id: string;
        };
        Returns: undefined;
      };
      upsert_member_from_profile: {
        Args: { p_committee: string; p_user: string };
        Returns: undefined;
      };
    };
    Enums: {
      announcement_audience: "all" | "committee" | "selected_members";
      app_role: "user" | "member" | "hr" | "admin" | "super_admin";
      application_status:
        | "pending_interview"
        | "interviewed"
        | "active_member"
        | "rejected";
      member_status: "pending_interview" | "interviewed" | "active" | "rejected";
      news_status: "draft" | "published" | "archived";
      sponsor_tier: "platinum" | "gold" | "silver";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      announcement_audience: ["all", "committee", "selected_members"],
      app_role: ["user", "member", "hr", "admin", "super_admin"],
      application_status: [
        "pending_interview",
        "interviewed",
        "active_member",
        "rejected",
      ],
      member_status: ["pending_interview", "interviewed", "active", "rejected"],
      news_status: ["draft", "published", "archived"],
      sponsor_tier: ["platinum", "gold", "silver"],
    },
  },
} as const;

// ---------------------------------------------------------------------------
// Ergonomic Domain Aliases & CHECK-Constrained Unions
// ---------------------------------------------------------------------------

export type AppRole = Enums<"app_role">;
export type ApplicationStatus = Enums<"application_status">;
export type MemberStatus = Enums<"member_status">;
export type AnnouncementAudience = Enums<"announcement_audience">;
export type NewsStatus = Enums<"news_status">;
export type SponsorTier = Enums<"sponsor_tier">;

/** CHECK-constrained values on `events.category`. */
export type EventCategory = "event" | "workshop" | "competition";

/** CHECK-constrained values on `events.status`. */
export type EventStatus = "draft" | "published" | "cancelled" | "completed";

/** CHECK-constrained values on `event_registrations.status`. */
export type RegistrationStatus = "registered" | "cancelled" | "waitlisted";

/** CHECK-constrained values on `email_logs.status`. */
export type EmailLogStatus = "queued" | "sent" | "failed";

/** CHECK-constrained values on `sponsor_applications.status`. */
export type SponsorApplicationStatus =
  | "new"
  | "in_review"
  | "accepted"
  | "rejected";

/** Allowed values for `send_notification(p_audience => ...)`. */
export type NotificationAudience =
  | "individual"
  | "all_members"
  | "all_users"
  | "committee"
  | "event_registrants";

/** CHECK-constrained values on `board_leaders.tier`. */
export type BoardLeaderTier = "chairman" | "executive";

/** Canonical role slots on `board_leaders.slot_key`. */
export type BoardSlotKey =
  | "chairman"
  | "vice_technical"
  | "vice_non_technical"
  | "web_master"
  | "secretary"
  | "treasurer";

/** CHECK-constrained values on `about_milestones.category`. */
export type AboutMilestoneCategory = "milestone" | "robotics" | "plus" | "event";

// Row aliases
export type AboutMilestone = Tables<"about_milestones">;
export type AboutPageContent = Tables<"about_page_content">;
export type BoardLeader = Tables<"board_leaders">;
export type Profile = Tables<"profiles">;
export type Committee = Tables<"committees">;
export type Member = Tables<"members">;
export type MembershipApplication = Tables<"membership_applications">;
export type EventRow = Tables<"events">;
export type EventMeetingLink = Tables<"event_meeting_links">;
export type EventSchedule = Tables<"event_schedules">;
export type EventSpeaker = Tables<"event_speakers">;
export type EventRegistration = Tables<"event_registrations">;
export type EventAttendance = Tables<"event_attendance">;
export type EventAdminStats = Tables<"event_admin_stats">;
export type Certificate = Tables<"certificates">;
export type NewsPost = Tables<"news_posts">;
export type Sponsor = Tables<"sponsors">;
export type SponsorApplication = Tables<"sponsor_applications">;
export type Partner = Tables<"partners">;
export type InternalAnnouncement = Tables<"internal_announcements">;
export type AnnouncementRecipient = Tables<"announcement_recipients">;
export type NotificationRow = Tables<"notifications">;
export type NotificationRecipient = Tables<"notification_recipients">;
export type EmailSubscriber = Tables<"email_subscribers">;
export type EmailTemplate = Tables<"email_templates">;
export type EmailLog = Tables<"email_logs">;

/** Return shape of the `get_dashboard_stats()` RPC function. */
export interface DashboardStats {
  total_members: number;
  active_events: number;
  certificates_issued: number;
  applications_total: number;
  applications_open: number;
}

/** Storage bucket identifiers configured in Supabase Storage. */
export type StorageBucket =
  | "avatars"
  | "cvs"
  | "certificates"
  | "site-media"
  | "sponsor-applications";

