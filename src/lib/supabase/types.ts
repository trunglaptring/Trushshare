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
      admin_accounts: {
        Row: {
          created_at: string
          granted_note: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_note: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_note?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_actions: {
        Row: {
          action_type: string
          admin_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          reason: string
          target_id: string
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          admin_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason: string
          target_id: string
          target_table: string
        }
        Update: {
          action_type?: string
          admin_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason?: string
          target_id?: string
          target_table?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_actions_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "admin_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      applications: {
        Row: {
          agreed_pay_rate_amount: number | null
          agreed_pay_rate_currency: string | null
          agreed_pay_unit: Database["public"]["Enums"]["pay_unit"] | null
          agreed_schedule_summary: string | null
          availability_note: string | null
          cover_note: string | null
          created_at: string
          decided_at: string | null
          id: string
          job_id: string
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          agreed_pay_rate_amount?: number | null
          agreed_pay_rate_currency?: string | null
          agreed_pay_unit?: Database["public"]["Enums"]["pay_unit"] | null
          agreed_schedule_summary?: string | null
          availability_note?: string | null
          cover_note?: string | null
          created_at?: string
          decided_at?: string | null
          id?: string
          job_id: string
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          worker_id: string
        }
        Update: {
          agreed_pay_rate_amount?: number | null
          agreed_pay_rate_currency?: string | null
          agreed_pay_unit?: Database["public"]["Enums"]["pay_unit"] | null
          agreed_schedule_summary?: string | null
          availability_note?: string | null
          cover_note?: string | null
          created_at?: string
          decided_at?: string | null
          id?: string
          job_id?: string
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      businesses: {
        Row: {
          brand_name: string
          business_type: string
          created_at: string
          headquarters_address: string
          id: string
          legal_name: string
          owner_id: string
          registration_number: string | null
          short_description: string | null
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_name: string
          business_type: string
          created_at?: string
          headquarters_address: string
          id?: string
          legal_name: string
          owner_id: string
          registration_number?: string | null
          short_description?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          brand_name?: string
          business_type?: string
          created_at?: string
          headquarters_address?: string
          id?: string
          legal_name?: string
          owner_id?: string
          registration_number?: string | null
          short_description?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "businesses_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "admin_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      channels: {
        Row: {
          business_id: string
          city: string
          created_at: string
          description: string | null
          district: string
          id: string
          is_active: boolean
          name: string
          slug: string
          store_address: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          city: string
          created_at?: string
          description?: string | null
          district: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          store_address: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          city?: string
          created_at?: string
          description?: string | null
          district?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          store_address?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "channels_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channels_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "public_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      dispute_evidence: {
        Row: {
          created_at: string
          description: string | null
          dispute_id: string
          file_size_bytes: number
          id: string
          mime_type: string
          storage_object_path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          dispute_id: string
          file_size_bytes: number
          id?: string
          mime_type: string
          storage_object_path: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          description?: string | null
          dispute_id?: string
          file_size_bytes?: number
          id?: string
          mime_type?: string
          storage_object_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispute_evidence_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_evidence_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      disputes: {
        Row: {
          category: Database["public"]["Enums"]["dispute_category"]
          created_at: string
          id: string
          reported_party_id: string
          reporter_id: string
          resolution_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["dispute_status"]
          summary: string
          transaction_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["dispute_category"]
          created_at?: string
          id?: string
          reported_party_id: string
          reporter_id: string
          resolution_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          summary: string
          transaction_id: string
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["dispute_category"]
          created_at?: string
          id?: string
          reported_party_id?: string
          reporter_id?: string
          resolution_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          summary?: string
          transaction_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_reported_party_id_fkey"
            columns: ["reported_party_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "admin_accounts"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "disputes_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "work_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          author_id: string
          author_role: Database["public"]["Enums"]["participant_role"]
          comment: string
          communication_clear: boolean
          created_at: string
          id: string
          recipient_id: string
          transaction_id: string
          work_completed_as_agreed: boolean
          would_work_again: boolean
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_role: Database["public"]["Enums"]["participant_role"]
          comment: string
          communication_clear: boolean
          created_at?: string
          id?: string
          recipient_id: string
          transaction_id: string
          work_completed_as_agreed: boolean
          would_work_again: boolean
        }
        Update: {
          author_id?: string
          author_role?: Database["public"]["Enums"]["participant_role"]
          comment?: string
          communication_clear?: boolean
          created_at?: string
          id?: string
          recipient_id?: string
          transaction_id?: string
          work_completed_as_agreed?: boolean
          would_work_again?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "feedbacks_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "work_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          channel_id: string
          created_at: string
          description: string
          employment_type: Database["public"]["Enums"]["employment_type"]
          id: string
          pay_rate_amount: number
          pay_rate_currency: string
          pay_unit: Database["public"]["Enums"]["pay_unit"]
          published_at: string | null
          requirements: string[]
          role_type: string
          schedule_summary: string
          slots_available: number
          status: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at: string
          work_location: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          description: string
          employment_type: Database["public"]["Enums"]["employment_type"]
          id?: string
          pay_rate_amount: number
          pay_rate_currency?: string
          pay_unit: Database["public"]["Enums"]["pay_unit"]
          published_at?: string | null
          requirements?: string[]
          role_type: string
          schedule_summary: string
          slots_available?: number
          status?: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at?: string
          work_location: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          description?: string
          employment_type?: Database["public"]["Enums"]["employment_type"]
          id?: string
          pay_rate_amount?: number
          pay_rate_currency?: string
          pay_unit?: Database["public"]["Enums"]["pay_unit"]
          published_at?: string | null
          requirements?: string[]
          role_type?: string
          schedule_summary?: string
          slots_available?: number
          status?: Database["public"]["Enums"]["job_status"]
          title?: string
          updated_at?: string
          work_location?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          full_name: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_private_contacts: {
        Row: {
          contact_email: string | null
          created_at: string
          phone: string | null
          phone_verified_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          created_at?: string
          phone?: string | null
          phone_verified_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          contact_email?: string | null
          created_at?: string
          phone?: string | null
          phone_verified_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_private_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_requests: {
        Row: {
          business_id: string | null
          created_at: string
          document_storage_path: string | null
          id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["verification_status"]
          target_type: Database["public"]["Enums"]["verification_target_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          created_at?: string
          document_storage_path?: string | null
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          target_type: Database["public"]["Enums"]["verification_target_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string | null
          created_at?: string
          document_storage_path?: string | null
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          target_type?: Database["public"]["Enums"]["verification_target_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "public_businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "admin_accounts"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "verification_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_entries: {
        Row: {
          amount: number
          created_at: string
          id: string
          job_id: string | null
          kind: string
          order_code: string | null
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          job_id?: string | null
          kind: string
          order_code?: string | null
          owner_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          job_id?: string | null
          kind?: string
          order_code?: string | null
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_entries_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_entries_order_code_fkey"
            columns: ["order_code"]
            isOneToOne: true
            referencedRelation: "wallet_orders"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "wallet_entries_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_orders: {
        Row: {
          amount: number
          code: string
          created_at: string
          owner_id: string
          sepay_id: number | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          code?: string
          created_at?: string
          owner_id?: string
          sepay_id?: number | null
        }
        Update: {
          amount?: number
          code?: string
          created_at?: string
          owner_id?: string
          sepay_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wallet_orders_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      work_transactions: {
        Row: {
          agreed_job_title: string
          agreed_pay_rate_amount: number
          agreed_pay_rate_currency: string
          agreed_pay_unit: Database["public"]["Enums"]["pay_unit"]
          agreed_schedule_summary: string
          agreed_terms_snapshot: NonNullable<Json>
          agreed_work_location: string
          application_id: string
          business_id: string
          cancel_reason: string | null
          cancelled_at: string | null
          channel_id: string
          completed_at: string | null
          created_at: string
          employer_cancel_requested_at: string | null
          employer_completed_confirmed_at: string | null
          employer_id: string
          id: string
          job_id: string
          started_at: string
          status: Database["public"]["Enums"]["transaction_status"]
          updated_at: string
          worker_cancel_requested_at: string | null
          worker_completed_confirmed_at: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          agreed_job_title: string
          agreed_pay_rate_amount: number
          agreed_pay_rate_currency: string
          agreed_pay_unit: Database["public"]["Enums"]["pay_unit"]
          agreed_schedule_summary: string
          agreed_terms_snapshot: NonNullable<Json>
          agreed_work_location: string
          application_id: string
          business_id: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          channel_id: string
          completed_at?: string | null
          created_at?: string
          employer_cancel_requested_at?: string | null
          employer_completed_confirmed_at?: string | null
          employer_id: string
          id?: string
          job_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["transaction_status"]
          updated_at?: string
          worker_cancel_requested_at?: string | null
          worker_completed_confirmed_at?: string | null
          worker_id: string
        }
        Update: {
          agreed_job_title?: string
          agreed_pay_rate_amount?: number
          agreed_pay_rate_currency?: string
          agreed_pay_unit?: Database["public"]["Enums"]["pay_unit"]
          agreed_schedule_summary?: string
          agreed_terms_snapshot?: NonNullable<Json>
          agreed_work_location?: string
          application_id?: string
          business_id?: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          channel_id?: string
          completed_at?: string | null
          created_at?: string
          employer_cancel_requested_at?: string | null
          employer_completed_confirmed_at?: string | null
          employer_id?: string
          id?: string
          job_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["transaction_status"]
          updated_at?: string
          worker_cancel_requested_at?: string | null
          worker_completed_confirmed_at?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_transactions_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_transactions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_transactions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "public_businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_transactions_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_transactions_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_transactions_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_transactions_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      worker_experiences: {
        Row: {
          created_at: string
          id: string
          period: string
          role_title: string
          store_name: string
          summary: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          period: string
          role_title: string
          store_name: string
          summary: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          created_at?: string
          id?: string
          period?: string
          role_title?: string
          store_name?: string
          summary?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_experiences_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_profiles: {
        Row: {
          availability_summary: string | null
          bio: string | null
          created_at: string
          headline: string | null
          is_student: boolean
          location_summary: string | null
          skills: string[]
          updated_at: string
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          availability_summary?: string | null
          bio?: string | null
          created_at?: string
          headline?: string | null
          is_student?: boolean
          location_summary?: string | null
          skills?: string[]
          updated_at?: string
          user_id: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          availability_summary?: string | null
          bio?: string | null
          created_at?: string
          headline?: string | null
          is_student?: boolean
          location_summary?: string | null
          skills?: string[]
          updated_at?: string
          user_id?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "worker_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_profiles_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "admin_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      public_businesses: {
        Row: {
          brand_name: string | null
          business_type: string | null
          created_at: string | null
          id: string | null
          short_description: string | null
          verification_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          brand_name?: string | null
          business_type?: string | null
          created_at?: string | null
          id?: string | null
          short_description?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          verified_at?: string | null
        }
        Update: {
          brand_name?: string | null
          business_type?: string | null
          created_at?: string | null
          id?: string | null
          short_description?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          verified_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      buy_promotion: {
        Args: {
          p_job: string
          p_kind: string
          p_price: number
          p_request: string
        }
        Returns: string
      }
      can_read_dispute_evidence: {
        Args: { p_object_name: string; p_user_id?: string }
        Returns: boolean
      }
      can_read_verification_document: {
        Args: { p_object_name: string; p_user_id?: string }
        Returns: boolean
      }
      can_upload_dispute_evidence: {
        Args: { p_object_name: string; p_user_id?: string }
        Returns: boolean
      }
      can_upload_verification_document: {
        Args: { p_object_name: string; p_user_id?: string }
        Returns: boolean
      }
      current_promotions: {
        Args: Record<PropertyKey, never>
        Returns: {
          expires: string
          job_id: string
          kind: string
          started: string
        }[]
      }
      get_application_job_context: {
        Args: { p_job_id: string }
        Returns: {
          job_title: string
          owner_id: string
          pay_rate_amount: number
          pay_rate_currency: string
          pay_unit: Database["public"]["Enums"]["pay_unit"]
          schedule_summary: string
          work_location: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_application_job_owner: {
        Args: { p_application_id: string; p_user_id?: string }
        Returns: boolean
      }
      is_business_owner: {
        Args: { p_business_id: string; p_user_id?: string }
        Returns: boolean
      }
      is_business_verified: {
        Args: { p_business_id: string }
        Returns: boolean
      }
      is_channel_listed: { Args: { p_channel_id: string }; Returns: boolean }
      is_job_open_for_application: {
        Args: { p_job_id: string }
        Returns: boolean
      }
      is_job_owner: {
        Args: { p_job_id: string; p_user_id?: string }
        Returns: boolean
      }
      is_privileged_db_session: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      public_reviews: {
        Args: { p_kind: string; p_offset?: number; p_target: string }
        Returns: {
          as_agreed: boolean
          clear_communication: boolean
          posted_on: string
          review_id: string
          review_text: string
          work_again: boolean
        }[]
      }
      settle_sepay: {
        Args: { p_amount: number; p_code: string; p_event: number }
        Returns: boolean
      }
      try_parse_uuid: { Args: { p_value: string }; Returns: string }
      wallet_balance: { Args: Record<PropertyKey, never>; Returns: number }
    }
    Enums: {
      application_status:
        | "pending"
        | "shortlisted"
        | "accepted"
        | "rejected"
        | "withdrawn"
      dispute_category:
        | "payment"
        | "schedule_mismatch"
        | "safety_conduct"
        | "terms_breach"
        | "other"
      dispute_status:
        | "submitted"
        | "under_review"
        | "resolved_no_action"
        | "resolved_mutual"
        | "resolved_action_taken"
        | "dismissed"
      employment_type: "part_time" | "shift" | "seasonal"
      job_status: "draft" | "open" | "paused" | "closed"
      participant_role: "worker" | "employer"
      pay_unit: "hourly" | "shift" | "daily" | "monthly"
      transaction_status: "active" | "completed" | "cancelled" | "disputed"
      verification_status: "pending" | "verified" | "rejected"
      verification_target_type:
        | "worker_identity"
        | "contact_phone"
        | "business_registration"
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
      application_status: [
        "pending",
        "shortlisted",
        "accepted",
        "rejected",
        "withdrawn",
      ],
      dispute_category: [
        "payment",
        "schedule_mismatch",
        "safety_conduct",
        "terms_breach",
        "other",
      ],
      dispute_status: [
        "submitted",
        "under_review",
        "resolved_no_action",
        "resolved_mutual",
        "resolved_action_taken",
        "dismissed",
      ],
      employment_type: ["part_time", "shift", "seasonal"],
      job_status: ["draft", "open", "paused", "closed"],
      participant_role: ["worker", "employer"],
      pay_unit: ["hourly", "shift", "daily", "monthly"],
      transaction_status: ["active", "completed", "cancelled", "disputed"],
      verification_status: ["pending", "verified", "rejected"],
      verification_target_type: [
        "worker_identity",
        "contact_phone",
        "business_registration",
      ],
    },
  },
} as const
