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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_profiles: {
        Row: {
          created_at: string
          full_name: string | null
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_users: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      anywork_addresses: {
        Row: {
          address_line1: string
          address_line2: string | null
          city: string | null
          country: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          latitude: number | null
          longitude: number | null
          postal_code: string | null
          state: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_line1: string
          address_line2?: string | null
          city?: string | null
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label: string
          latitude?: number | null
          longitude?: number | null
          postal_code?: string | null
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_line1?: string
          address_line2?: string | null
          city?: string | null
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
          postal_code?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "anywork_audit_logs_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_change_requests: {
        Row: {
          amount_delta: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          description: string
          id: string
          provider_id: string
          request_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_delta?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          description: string
          id?: string
          provider_id: string
          request_id: string
          status?: string
        }
        Update: {
          amount_delta?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          description?: string
          id?: string
          provider_id?: string
          request_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_change_requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_change_requests_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_change_requests_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_change_requests_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_disputes: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string
          id: string
          opened_by: string
          reason: string
          request_id: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description: string
          id?: string
          opened_by: string
          reason: string
          request_id: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string
          id?: string
          opened_by?: string
          reason?: string
          request_id?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_disputes_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_disputes_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_disputes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_disputes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_disputes_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_email_jobs: {
        Row: {
          attempt_count: number
          created_at: string
          id: string
          idempotency_key: string | null
          job_type: string
          last_error: string | null
          provider_message_id: string | null
          quote_id: string | null
          recipient_email: string | null
          scheduled_at: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          id?: string
          idempotency_key?: string | null
          job_type: string
          last_error?: string | null
          provider_message_id?: string | null
          quote_id?: string | null
          recipient_email?: string | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          id?: string
          idempotency_key?: string | null
          job_type?: string
          last_error?: string | null
          provider_message_id?: string | null
          quote_id?: string | null
          recipient_email?: string | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_email_jobs_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "anywork_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_favorites: {
        Row: {
          created_at: string
          id: string
          provider_id: string | null
          service_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          provider_id?: string | null
          service_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          provider_id?: string | null
          service_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_favorites_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_favorites_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "anywork_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_guest_request_access: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          request_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          request_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          request_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_guest_request_access_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_guest_request_access_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_invoice_items: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          invoice_id: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          description: string
          id?: string
          invoice_id: string
          quantity?: number
          unit_price?: number
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "anywork_invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "anywork_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_invoices: {
        Row: {
          created_at: string
          customer_id: string
          discount: number
          due_at: string | null
          id: string
          invoice_number: string
          issued_at: string | null
          notes: string | null
          paid_at: string | null
          provider_id: string
          request_id: string
          status: string
          subtotal: number
          tax: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          discount?: number
          due_at?: string | null
          id?: string
          invoice_number: string
          issued_at?: string | null
          notes?: string | null
          paid_at?: string | null
          provider_id: string
          request_id: string
          status?: string
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          discount?: number
          due_at?: string | null
          id?: string
          invoice_number?: string
          issued_at?: string | null
          notes?: string | null
          paid_at?: string | null
          provider_id?: string
          request_id?: string
          status?: string
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_invoices_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_invoices_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_invoices_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_job_activities: {
        Row: {
          activity_type: string
          actor_user_id: string | null
          created_at: string
          detail: string | null
          id: string
          metadata: NonNullable<Json>
          request_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          actor_user_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          metadata?: NonNullable<Json>
          request_id: string
          title: string
        }
        Update: {
          activity_type?: string
          actor_user_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          metadata?: NonNullable<Json>
          request_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_job_activities_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_job_activities_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_job_activities_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_job_checkins: {
        Row: {
          checkin_type: string
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          note: string | null
          provider_id: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_type: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          note?: string | null
          provider_id: string
          request_id: string
        }
        Update: {
          checkin_type?: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          note?: string | null
          provider_id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_job_checkins_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_job_checkins_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_job_checkins_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_job_photos: {
        Row: {
          created_at: string
          file_name: string
          id: string
          mime_type: string
          photo_type: string
          request_id: string
          size_bytes: number
          storage_path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          mime_type: string
          photo_type: string
          request_id: string
          size_bytes?: number
          storage_path: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string
          photo_type?: string
          request_id?: string
          size_bytes?: number
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_job_photos_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_job_photos_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_job_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_job_schedules: {
        Row: {
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          id: string
          notes: string | null
          proposed_end: string | null
          proposed_start: string | null
          request_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          proposed_end?: string | null
          proposed_start?: string | null
          request_id: string
          updated_at?: string
        }
        Update: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          proposed_end?: string | null
          proposed_start?: string | null
          request_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_job_schedules_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_job_schedules_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_job_schedules_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_messages: {
        Row: {
          attachment_url: string | null
          body: string
          created_at: string
          id: string
          read_at: string | null
          receiver_id: string
          request_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          receiver_id: string
          request_id?: string | null
          sender_id: string
        }
        Update: {
          attachment_url?: string | null
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          receiver_id?: string
          request_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          message_id: string | null
          quote_id: string | null
          read_at: string | null
          request_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          message_id?: string | null
          quote_id?: string | null
          read_at?: string | null
          request_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          message_id?: string | null
          quote_id?: string | null
          read_at?: string | null
          request_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_notifications_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "anywork_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_notifications_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "anywork_quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_notifications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_notifications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          customer_id: string
          id: string
          invoice_id: string
          method: string
          paid_at: string | null
          provider_id: string
          status: string
          transaction_reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          customer_id: string
          id?: string
          invoice_id: string
          method?: string
          paid_at?: string | null
          provider_id: string
          status?: string
          transaction_reference?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          customer_id?: string
          id?: string
          invoice_id?: string
          method?: string
          paid_at?: string | null
          provider_id?: string
          status?: string
          transaction_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anywork_payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "anywork_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_payments_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_profiles: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          company_name: string | null
          country: string
          created_at: string
          display_name: string
          first_name: string
          is_active: boolean
          last_name: string
          onboarding_completed: boolean
          phone: string | null
          postal_code: string | null
          role: string
          state: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          company_name?: string | null
          country?: string
          created_at?: string
          display_name?: string
          first_name?: string
          is_active?: boolean
          last_name?: string
          onboarding_completed?: boolean
          phone?: string | null
          postal_code?: string | null
          role?: string
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          company_name?: string | null
          country?: string
          created_at?: string
          display_name?: string
          first_name?: string
          is_active?: boolean
          last_name?: string
          onboarding_completed?: boolean
          phone?: string | null
          postal_code?: string | null
          role?: string
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      anywork_provider_assignments: {
        Row: {
          assigned_at: string | null
          created_at: string
          id: string
          invited_at: string | null
          match_reasons: NonNullable<Json>
          match_score: number
          provider_id: string
          request_id: string
          responded_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          created_at?: string
          id?: string
          invited_at?: string | null
          match_reasons?: NonNullable<Json>
          match_score?: number
          provider_id: string
          request_id: string
          responded_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_at?: string | null
          created_at?: string
          id?: string
          invited_at?: string | null
          match_reasons?: NonNullable<Json>
          match_score?: number
          provider_id?: string
          request_id?: string
          responded_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_provider_assignments_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_provider_assignments_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_provider_assignments_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_provider_availability: {
        Row: {
          created_at: string
          enabled: boolean
          end_time: string
          id: string
          provider_id: string
          start_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          end_time: string
          id?: string
          provider_id: string
          start_time: string
          weekday: number
        }
        Update: {
          created_at?: string
          enabled?: boolean
          end_time?: string
          id?: string
          provider_id?: string
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "anywork_provider_availability_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_provider_reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          provider_id: string
          rating: number
          request_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          provider_id: string
          rating: number
          request_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          provider_id?: string
          rating?: number
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_provider_reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_provider_reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_provider_reviews_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_provider_reviews_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_provider_service_areas: {
        Row: {
          area_name: string
          city: string | null
          created_at: string
          enabled: boolean
          id: string
          latitude: number | null
          longitude: number | null
          provider_id: string
          radius_km: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_name: string
          city?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          latitude?: number | null
          longitude?: number | null
          provider_id: string
          radius_km?: number
          updated_at?: string
        }
        Update: {
          area_name?: string
          city?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          latitude?: number | null
          longitude?: number | null
          provider_id?: string
          radius_km?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_provider_service_areas_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_provider_services: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          lead_time_days: number
          minimum_job_value: number | null
          provider_id: string
          service_area: string | null
          service_key: string
          starting_price: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          lead_time_days?: number
          minimum_job_value?: number | null
          provider_id: string
          service_area?: string | null
          service_key: string
          starting_price?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          lead_time_days?: number
          minimum_job_value?: number | null
          provider_id?: string
          service_area?: string | null
          service_key?: string
          starting_price?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_provider_services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_provider_time_off: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          provider_id: string
          reason: string | null
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          provider_id: string
          reason?: string | null
          starts_at: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          provider_id?: string
          reason?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_provider_time_off_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_provider_verifications: {
        Row: {
          business_verified: boolean
          created_at: string
          documents_verified: boolean
          id: string
          identity_verified: boolean
          notes: string | null
          payment_verified: boolean
          provider_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_verified?: boolean
          created_at?: string
          documents_verified?: boolean
          id?: string
          identity_verified?: boolean
          notes?: string | null
          payment_verified?: boolean
          provider_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          business_verified?: boolean
          created_at?: string
          documents_verified?: boolean
          id?: string
          identity_verified?: boolean
          notes?: string | null
          payment_verified?: boolean
          provider_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_provider_verifications_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: true
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_provider_verifications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_quotes: {
        Row: {
          amount: number
          availability: string | null
          created_at: string
          email_error: string | null
          email_message_id: string | null
          email_sent_at: string | null
          id: string
          message: string
          provider_id: string
          request_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          availability?: string | null
          created_at?: string
          email_error?: string | null
          email_message_id?: string | null
          email_sent_at?: string | null
          id?: string
          message?: string
          provider_id: string
          request_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          availability?: string | null
          created_at?: string
          email_error?: string | null
          email_message_id?: string | null
          email_sent_at?: string | null
          id?: string
          message?: string
          provider_id?: string
          request_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_quotes_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_request_answers: {
        Row: {
          created_at: string
          field_id: string
          id: string
          request_id: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_id: string
          id?: string
          request_id: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          field_id?: string
          id?: string
          request_id?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "anywork_request_answers_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_request_answers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_request_answers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_request_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          detail: string | null
          event_type: string
          id: string
          metadata: NonNullable<Json>
          request_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          detail?: string | null
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          request_id: string
          title: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          detail?: string | null
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          request_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_request_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_request_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_request_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_request_photos: {
        Row: {
          created_at: string
          customer_id: string
          file_name: string
          id: string
          mime_type: string
          request_id: string
          size_bytes: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          file_name: string
          id?: string
          mime_type: string
          request_id: string
          size_bytes?: number
          storage_path: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          file_name?: string
          id?: string
          mime_type?: string
          request_id?: string
          size_bytes?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_request_photos_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_request_photos_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_request_photos_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_request_rate_limits: {
        Row: {
          bucket_key: string
          request_count: number
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          bucket_key: string
          request_count?: number
          window_started_at: string
        }
        Update: {
          bucket_key?: string
          request_count?: number
          window_started_at?: string
        }
        Relationships: []
      }
      anywork_reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          provider_id: string
          rating: number
          request_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          provider_id: string
          rating: number
          request_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          provider_id?: string
          rating?: number
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_reviews_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_dispatch_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_reviews_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "anywork_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_service_categories: {
        Row: {
          created_at: string
          description: string | null
          enabled: boolean
          icon: string | null
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          icon?: string | null
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          icon?: string | null
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      anywork_service_fields: {
        Row: {
          created_at: string
          enabled: boolean
          field_key: string
          field_type: string
          help_text: string | null
          id: string
          label: string
          options: NonNullable<Json>
          placeholder: string | null
          required: boolean
          service_id: string
          sort_order: number
          updated_at: string
          validation: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          field_key: string
          field_type: string
          help_text?: string | null
          id?: string
          label: string
          options?: NonNullable<Json>
          placeholder?: string | null
          required?: boolean
          service_id: string
          sort_order?: number
          updated_at?: string
          validation?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          enabled?: boolean
          field_key?: string
          field_type?: string
          help_text?: string | null
          id?: string
          label?: string
          options?: NonNullable<Json>
          placeholder?: string | null
          required?: boolean
          service_id?: string
          sort_order?: number
          updated_at?: string
          validation?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "anywork_service_fields_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "anywork_services"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_service_requests: {
        Row: {
          access_notes: string | null
          address_id: string | null
          assigned_at: string | null
          assigned_by: string | null
          budget: number | null
          created_at: string
          customer_id: string | null
          description: string
          id: string
          latitude: number | null
          location: string
          longitude: number | null
          preferred_date: string | null
          priority: string
          request_number: string
          requester_email: string | null
          requester_name: string | null
          requester_phone: string | null
          selected_provider_id: string | null
          service_key: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_notes?: string | null
          address_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          budget?: number | null
          created_at?: string
          customer_id?: string | null
          description?: string
          id?: string
          latitude?: number | null
          location?: string
          longitude?: number | null
          preferred_date?: string | null
          priority?: string
          request_number?: string
          requester_email?: string | null
          requester_name?: string | null
          requester_phone?: string | null
          selected_provider_id?: string | null
          service_key: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          access_notes?: string | null
          address_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          budget?: number | null
          created_at?: string
          customer_id?: string | null
          description?: string
          id?: string
          latitude?: number | null
          location?: string
          longitude?: number | null
          preferred_date?: string | null
          priority?: string
          request_number?: string
          requester_email?: string | null
          requester_name?: string | null
          requester_phone?: string | null
          selected_provider_id?: string | null
          service_key?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_service_requests_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "anywork_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anywork_service_requests_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_service_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_service_requests_selected_provider_id_fkey"
            columns: ["selected_provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anywork_service_subcategories: {
        Row: {
          category_id: string
          created_at: string
          description: string | null
          enabled: boolean
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_service_subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "anywork_service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      anywork_services: {
        Row: {
          category: string
          created_at: string
          description: string
          enabled: boolean
          icon: string
          id: string
          image_url: string | null
          items: NonNullable<Json>
          label: string
          starting_price: number | null
          starting_price_label: string | null
          subcategory: string
          tags: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description: string
          enabled?: boolean
          icon: string
          id: string
          image_url?: string | null
          items?: NonNullable<Json>
          label: string
          starting_price?: number | null
          starting_price_label?: string | null
          subcategory?: string
          tags?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          enabled?: boolean
          icon?: string
          id?: string
          image_url?: string | null
          items?: NonNullable<Json>
          label?: string
          starting_price?: number | null
          starting_price_label?: string | null
          subcategory?: string
          tags?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      anywork_support_tickets: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string
          id: string
          priority: string
          status: string
          subject: string
          ticket_number: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description: string
          id?: string
          priority?: string
          status?: string
          subject: string
          ticket_number: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string
          id?: string
          priority?: string
          status?: string
          subject?: string
          ticket_number?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anywork_support_tickets_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      app_settings: {
        Row: {
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          changed_by: string | null
          created_at: string
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_by?: string | null
          created_at?: string
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          changed_by?: string | null
          created_at?: string
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      availability_slots: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          notes: string | null
          price: number
          starts_at: string
          status: string
          subject_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          notes?: string | null
          price?: number
          starts_at: string
          status?: string
          subject_id: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          notes?: string | null
          price?: number
          starts_at?: string
          status?: string
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_slots_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_slots_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          ends_at: string
          id: string
          payment_method: string | null
          price: number
          rescheduled_at: string | null
          slot_id: string
          starts_at: string
          status: string
          student_id: string
          subject_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          ends_at: string
          id?: string
          payment_method?: string | null
          price?: number
          rescheduled_at?: string | null
          slot_id: string
          starts_at: string
          status?: string
          student_id: string
          subject_id: string
          teacher_id: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          payment_method?: string | null
          price?: number
          rescheduled_at?: string | null
          slot_id?: string
          starts_at?: string
          status?: string
          student_id?: string
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: true
            referencedRelation: "availability_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          assigned_teacher_id: string | null
          created_at: string
          email: string
          id: number
          message: string
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_teacher_id?: string | null
          created_at?: string
          email: string
          id?: number
          message: string
          name: string
          status?: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_teacher_id?: string | null
          created_at?: string
          email?: string
          id?: number
          message?: string
          name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_messages_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "contact_messages_assigned_teacher_id_fkey"
            columns: ["assigned_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
          status: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
          status?: string
          subject?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
          status?: string
          subject?: string | null
        }
        Relationships: []
      }
      content_categories: {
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
      content_revisions: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          created_by: string | null
          id: number
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          created_by?: string | null
          id?: never
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          id?: never
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: []
      }
      ebook_claims: {
        Row: {
          claimed_at: string
          ebook_id: string
          enrollment_id: string
          entitlement_number: number
          id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          ebook_id: string
          enrollment_id: string
          entitlement_number: number
          id?: string
        }
        Update: {
          claimed_at?: string
          ebook_id?: string
          enrollment_id?: string
          entitlement_number?: number
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ebook_claims_ebook_id_fkey"
            columns: ["ebook_id"]
            isOneToOne: false
            referencedRelation: "ebooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ebook_claims_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      ebook_entitlements: {
        Row: {
          claimed_at: string | null
          enrollment_id: string
          id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          enrollment_id: string
          id?: string
          status?: string
          title: string
        }
        Update: {
          claimed_at?: string | null
          enrollment_id?: string
          id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "ebook_entitlements_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      ebooks: {
        Row: {
          active: boolean
          author: string | null
          category: string | null
          cover_url: string | null
          created_at: string
          file_url: string | null
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          author?: string | null
          category?: string | null
          cover_url?: string | null
          created_at?: string
          file_url?: string | null
          id?: string
          title: string
        }
        Update: {
          active?: boolean
          author?: string | null
          category?: string | null
          cover_url?: string | null
          created_at?: string
          file_url?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      enrollment_payments: {
        Row: {
          amount: number
          created_at: string
          enrollment_id: string
          id: string
          notes: string | null
          paid_at: string | null
          reference: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          enrollment_id: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          reference?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          enrollment_id?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          reference?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          contract_type: string
          created_at: string
          created_by: string | null
          ebook_total: number
          end_date: string
          id: string
          monthly_sessions: number
          notes: string | null
          payment_amount: number
          payment_status: string
          postponements_total: number
          postponements_used: number
          start_date: string
          status: string
          student_id: string
          teacher_id: string | null
          total_sessions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contract_type?: string
          created_at?: string
          created_by?: string | null
          ebook_total?: number
          end_date: string
          id?: string
          monthly_sessions?: number
          notes?: string | null
          payment_amount?: number
          payment_status?: string
          postponements_total?: number
          postponements_used?: number
          start_date: string
          status?: string
          student_id: string
          teacher_id?: string | null
          total_sessions?: number
          updated_at?: string
        }
        Update: {
          contract_type?: string
          created_at?: string
          created_by?: string | null
          ebook_total?: number
          end_date?: string
          id?: string
          monthly_sessions?: number
          notes?: string | null
          payment_amount?: number
          payment_status?: string
          postponements_total?: number
          postponements_used?: number
          start_date?: string
          status?: string
          student_id?: string
          teacher_id?: string | null
          total_sessions?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          canonical_url: string | null
          category: string | null
          category_id: string | null
          created_at: string
          description: string
          ends_at: string | null
          excerpt: string
          featured: boolean
          id: string
          image_url: string | null
          location: string | null
          meta_description: string | null
          og_description: string | null
          og_image_url: string | null
          og_title: string | null
          published_at: string | null
          registration_url: string | null
          scheduled_at: string | null
          seo_title: string | null
          slug: string
          starts_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          created_at?: string
          description?: string
          ends_at?: string | null
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          location?: string | null
          meta_description?: string | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          registration_url?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug: string
          starts_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          created_at?: string
          description?: string
          ends_at?: string | null
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          location?: string | null
          meta_description?: string | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          registration_url?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug?: string
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "content_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          description: string | null
          enabled: boolean
          key: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          enabled?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          enabled?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      holidays: {
        Row: {
          active: boolean
          country_code: string
          holiday_date: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          country_code: string
          holiday_date: string
          id?: string
          name: string
        }
        Update: {
          active?: boolean
          country_code?: string
          holiday_date?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_articles: {
        Row: {
          author_name: string | null
          canonical_url: string | null
          category: string | null
          category_id: string | null
          content: string
          created_at: string
          excerpt: string
          featured: boolean
          id: string
          image_url: string | null
          meta_description: string | null
          og_description: string | null
          og_image_url: string | null
          og_title: string | null
          published_at: string | null
          scheduled_at: string | null
          seo_title: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          content?: string
          created_at?: string
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          meta_description?: string | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string | null
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          content?: string
          created_at?: string
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          meta_description?: string | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "content_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          related_booking_id: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          related_booking_id?: string | null
          title: string
          type?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          related_booking_id?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_related_booking_id_fkey"
            columns: ["related_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          settings: NonNullable<Json>
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          settings?: NonNullable<Json>
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          settings?: NonNullable<Json>
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      pf_debt_monthly_plans: {
        Row: {
          created_at: string
          debt_id: string
          due_date: string | null
          extra_target: number
          id: string
          minimum_due: number
          month_start: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          debt_id: string
          due_date?: string | null
          extra_target?: number
          id?: string
          minimum_due?: number
          month_start: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          debt_id?: string
          due_date?: string | null
          extra_target?: number
          id?: string
          minimum_due?: number
          month_start?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pf_debt_monthly_plans_debt_fk"
            columns: ["user_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_debts"
            referencedColumns: ["user_id", "id"]
          },
          {
            foreignKeyName: "pf_debt_monthly_plans_debt_fk"
            columns: ["user_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_vw_debt_summary"
            referencedColumns: ["user_id", "debt_id"]
          },
        ]
      }
      pf_debt_payments: {
        Row: {
          created_at: string
          debt_id: string
          debt_monthly_plan_id: string | null
          fees_paid: number
          id: string
          interest_paid: number
          notes: string | null
          payment_date: string
          principal_paid: number
          reference_number: string | null
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          debt_id: string
          debt_monthly_plan_id?: string | null
          fees_paid?: number
          id?: string
          interest_paid?: number
          notes?: string | null
          payment_date?: string
          principal_paid?: number
          reference_number?: string | null
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          debt_id?: string
          debt_monthly_plan_id?: string | null
          fees_paid?: number
          id?: string
          interest_paid?: number
          notes?: string | null
          payment_date?: string
          principal_paid?: number
          reference_number?: string | null
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pf_debt_payments_debt_fk"
            columns: ["user_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_debts"
            referencedColumns: ["user_id", "id"]
          },
          {
            foreignKeyName: "pf_debt_payments_debt_fk"
            columns: ["user_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_vw_debt_summary"
            referencedColumns: ["user_id", "debt_id"]
          },
          {
            foreignKeyName: "pf_debt_payments_plan_fk"
            columns: ["user_id", "debt_monthly_plan_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_debt_monthly_plans"
            referencedColumns: ["user_id", "id", "debt_id"]
          },
          {
            foreignKeyName: "pf_debt_payments_plan_fk"
            columns: ["user_id", "debt_monthly_plan_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_vw_debt_monthly_status"
            referencedColumns: ["user_id", "plan_id", "debt_id"]
          },
        ]
      }
      pf_debts: {
        Row: {
          annual_interest_rate: number
          created_at: string
          creditor_name: string
          currency: string
          debt_name: string
          due_day: number | null
          extra_payment_target: number
          id: string
          minimum_monthly_payment: number
          notes: string | null
          opened_on: string
          opening_balance: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          annual_interest_rate?: number
          created_at?: string
          creditor_name: string
          currency?: string
          debt_name: string
          due_day?: number | null
          extra_payment_target?: number
          id?: string
          minimum_monthly_payment?: number
          notes?: string | null
          opened_on?: string
          opening_balance: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          annual_interest_rate?: number
          created_at?: string
          creditor_name?: string
          currency?: string
          debt_name?: string
          due_day?: number | null
          extra_payment_target?: number
          id?: string
          minimum_monthly_payment?: number
          notes?: string | null
          opened_on?: string
          opening_balance?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pf_expense_categories: {
        Row: {
          category_group: string
          color: string | null
          created_at: string
          icon: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_group?: string
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category_group?: string
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pf_expense_transactions: {
        Row: {
          amount: number
          amount_php: number | null
          category_id: string | null
          created_at: string
          currency: string
          description: string | null
          exchange_rate_to_php: number
          id: string
          merchant: string | null
          receipt_path: string | null
          transaction_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_php?: never
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          exchange_rate_to_php?: number
          id?: string
          merchant?: string | null
          receipt_path?: string | null
          transaction_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          amount_php?: never
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          exchange_rate_to_php?: number
          id?: string
          merchant?: string | null
          receipt_path?: string | null
          transaction_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pf_expense_transactions_category_fk"
            columns: ["user_id", "category_id"]
            isOneToOne: false
            referencedRelation: "pf_expense_categories"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      pf_income_entries: {
        Row: {
          amount: number
          amount_php: number | null
          created_at: string
          currency: string
          description: string | null
          exchange_rate_to_php: number
          id: string
          income_source_id: string | null
          received_date: string
          reference_number: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_php?: never
          created_at?: string
          currency?: string
          description?: string | null
          exchange_rate_to_php?: number
          id?: string
          income_source_id?: string | null
          received_date?: string
          reference_number?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          amount_php?: never
          created_at?: string
          currency?: string
          description?: string | null
          exchange_rate_to_php?: number
          id?: string
          income_source_id?: string | null
          received_date?: string
          reference_number?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pf_income_entries_source_fk"
            columns: ["user_id", "income_source_id"]
            isOneToOne: false
            referencedRelation: "pf_income_sources"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      pf_income_sources: {
        Row: {
          created_at: string
          currency: string
          expected_monthly_amount: number
          id: string
          is_active: boolean
          is_recurring: boolean
          name: string
          notes: string | null
          source_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          expected_monthly_amount?: number
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          name: string
          notes?: string | null
          source_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          expected_monthly_amount?: number
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          name?: string
          notes?: string | null
          source_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pf_monthly_budgets: {
        Row: {
          category_id: string
          created_at: string
          currency: string
          id: string
          month_start: string
          notes: string | null
          planned_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          currency?: string
          id?: string
          month_start: string
          notes?: string | null
          planned_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          currency?: string
          id?: string
          month_start?: string
          notes?: string | null
          planned_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pf_monthly_budgets_category_fk"
            columns: ["user_id", "category_id"]
            isOneToOne: false
            referencedRelation: "pf_expense_categories"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      pf_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      pf_savings_contributions: {
        Row: {
          amount: number
          amount_php: number | null
          contribution_date: string
          created_at: string
          currency: string
          exchange_rate_to_php: number
          id: string
          notes: string | null
          savings_goal_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_php?: never
          contribution_date?: string
          created_at?: string
          currency?: string
          exchange_rate_to_php?: number
          id?: string
          notes?: string | null
          savings_goal_id: string
          user_id: string
        }
        Update: {
          amount?: number
          amount_php?: never
          contribution_date?: string
          created_at?: string
          currency?: string
          exchange_rate_to_php?: number
          id?: string
          notes?: string | null
          savings_goal_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pf_savings_contributions_goal_fk"
            columns: ["user_id", "savings_goal_id"]
            isOneToOne: false
            referencedRelation: "pf_savings_goals"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      pf_savings_goals: {
        Row: {
          created_at: string
          currency: string
          id: string
          name: string
          notes: string | null
          status: string
          target_amount: number
          target_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          name: string
          notes?: string | null
          status?: string
          target_amount: number
          target_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          name?: string
          notes?: string | null
          status?: string
          target_amount?: number
          target_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pf_timesheet_entries: {
        Row: {
          created_at: string
          duration_minutes: number
          earnings_native: number | null
          earnings_php: number | null
          exchange_rate_to_php: number
          hourly_rate: number
          id: string
          job_id: string | null
          notes: string | null
          rate_currency: string
          status: string
          updated_at: string
          user_id: string
          work_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_minutes?: number
          earnings_native?: never
          earnings_php?: never
          exchange_rate_to_php?: number
          hourly_rate?: number
          id?: string
          job_id?: string | null
          notes?: string | null
          rate_currency?: string
          status?: string
          updated_at?: string
          user_id: string
          work_date: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number
          earnings_native?: never
          earnings_php?: never
          exchange_rate_to_php?: number
          hourly_rate?: number
          id?: string
          job_id?: string | null
          notes?: string | null
          rate_currency?: string
          status?: string
          updated_at?: string
          user_id?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "pf_timesheet_entries_job_fk"
            columns: ["user_id", "job_id"]
            isOneToOne: false
            referencedRelation: "pf_timesheet_jobs"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      pf_timesheet_jobs: {
        Row: {
          created_at: string
          exchange_rate_to_php: number
          hourly_rate: number
          id: string
          is_active: boolean
          name: string
          notes: string | null
          rate_currency: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exchange_rate_to_php?: number
          hourly_rate?: number
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          rate_currency?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          exchange_rate_to_php?: number
          hourly_rate?: number
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          rate_currency?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pf_user_settings: {
        Row: {
          base_currency: string
          created_at: string
          date_format: string
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          base_currency?: string
          created_at?: string
          date_format?: string
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          base_currency?: string
          created_at?: string
          date_format?: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_activity_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: []
      }
      platform_analytics_events: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          event_name: string
          id: string
          metadata: NonNullable<Json>
          path: string | null
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_name: string
          id?: string
          metadata?: NonNullable<Json>
          path?: string | null
          session_id?: string | null
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_name?: string
          id?: string
          metadata?: NonNullable<Json>
          path?: string | null
          session_id?: string | null
        }
        Relationships: []
      }
      platform_configuration_versions: {
        Row: {
          config_type: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string | null
          published_at: string | null
          snapshot: NonNullable<Json>
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          config_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string | null
          published_at?: string | null
          snapshot?: NonNullable<Json>
          status?: string
          version: number
        }
        Update: {
          config_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string | null
          published_at?: string | null
          snapshot?: NonNullable<Json>
          status?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "platform_configuration_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_content_types: {
        Row: {
          created_at: string
          definition: NonNullable<Json>
          enabled: boolean
          key: string
          label: string
          plural_label: string
          route: string
          table_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          definition?: NonNullable<Json>
          enabled?: boolean
          key: string
          label: string
          plural_label: string
          route: string
          table_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          definition?: NonNullable<Json>
          enabled?: boolean
          key?: string
          label?: string
          plural_label?: string
          route?: string
          table_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_dashboard_widgets: {
        Row: {
          component: string
          config: NonNullable<Json>
          enabled: boolean
          feature_flag_key: string | null
          id: string
          permission_key: string | null
          role_key: string
          sort_order: number
          title: string
          widget_key: string
        }
        ComputedFields: never
        Insert: {
          component: string
          config?: NonNullable<Json>
          enabled?: boolean
          feature_flag_key?: string | null
          id?: string
          permission_key?: string | null
          role_key: string
          sort_order?: number
          title: string
          widget_key: string
        }
        Update: {
          component?: string
          config?: NonNullable<Json>
          enabled?: boolean
          feature_flag_key?: string | null
          id?: string
          permission_key?: string | null
          role_key?: string
          sort_order?: number
          title?: string
          widget_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_dashboard_widgets_feature_flag_key_fkey"
            columns: ["feature_flag_key"]
            isOneToOne: false
            referencedRelation: "feature_flags"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "platform_dashboard_widgets_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "platform_permissions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "platform_dashboard_widgets_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "platform_roles"
            referencedColumns: ["key"]
          },
        ]
      }
      platform_media_usage: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          field_key: string | null
          id: string
          media_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          field_key?: string | null
          id?: string
          media_path: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          field_key?: string | null
          id?: string
          media_path?: string
        }
        Relationships: []
      }
      platform_navigation: {
        Row: {
          enabled: boolean
          feature_flag_key: string | null
          icon: string | null
          id: string
          item_key: string
          label: string
          metadata: NonNullable<Json>
          path: string
          permission_key: string | null
          role_key: string
          section: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          feature_flag_key?: string | null
          icon?: string | null
          id?: string
          item_key: string
          label: string
          metadata?: NonNullable<Json>
          path: string
          permission_key?: string | null
          role_key: string
          section?: string | null
          sort_order?: number
        }
        Update: {
          enabled?: boolean
          feature_flag_key?: string | null
          icon?: string | null
          id?: string
          item_key?: string
          label?: string
          metadata?: NonNullable<Json>
          path?: string
          permission_key?: string | null
          role_key?: string
          section?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "platform_navigation_feature_flag_key_fkey"
            columns: ["feature_flag_key"]
            isOneToOne: false
            referencedRelation: "feature_flags"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "platform_navigation_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "platform_permissions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "platform_navigation_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "platform_roles"
            referencedColumns: ["key"]
          },
        ]
      }
      platform_notification_preferences: {
        Row: {
          channel: string
          enabled: boolean
          id: string
          organization_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          enabled?: boolean
          id?: string
          organization_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          channel?: string
          enabled?: boolean
          id?: string
          organization_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_notification_preferences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_notification_templates: {
        Row: {
          body: string
          channel: string
          created_at: string
          enabled: boolean
          id: string
          organization_id: string | null
          subject: string | null
          template_key: string
          updated_at: string
          variables: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          body: string
          channel: string
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id?: string | null
          subject?: string | null
          template_key: string
          updated_at?: string
          variables?: NonNullable<Json>
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id?: string | null
          subject?: string | null
          template_key?: string
          updated_at?: string
          variables?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "platform_notification_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_permissions: {
        Row: {
          created_at: string
          description: string | null
          key: string
          label: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          key: string
          label: string
        }
        Update: {
          created_at?: string
          description?: string | null
          key?: string
          label?: string
        }
        Relationships: []
      }
      platform_role_permissions: {
        Row: {
          permission_key: string
          role_key: string
        }
        ComputedFields: never
        Insert: {
          permission_key: string
          role_key: string
        }
        Update: {
          permission_key?: string
          role_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "platform_permissions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "platform_role_permissions_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "platform_roles"
            referencedColumns: ["key"]
          },
        ]
      }
      platform_roles: {
        Row: {
          created_at: string
          description: string | null
          is_system: boolean
          key: string
          label: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          is_system?: boolean
          key: string
          label: string
        }
        Update: {
          created_at?: string
          description?: string | null
          is_system?: boolean
          key?: string
          label?: string
        }
        Relationships: []
      }
      platform_search_index: {
        Row: {
          entity_id: string
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          organization_id: string | null
          search_text: string
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          entity_id: string
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          search_text: string
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          entity_id?: string
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          search_text?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_search_index_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_workflow_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          error: string | null
          id: string
          result: NonNullable<Json>
          started_at: string | null
          status: string
          trigger_payload: NonNullable<Json>
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          result?: NonNullable<Json>
          started_at?: string | null
          status?: string
          trigger_payload?: NonNullable<Json>
          workflow_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          result?: NonNullable<Json>
          started_at?: string | null
          status?: string
          trigger_payload?: NonNullable<Json>
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_workflow_runs_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "platform_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_workflows: {
        Row: {
          created_at: string
          created_by: string | null
          definition: NonNullable<Json>
          description: string | null
          enabled: boolean
          id: string
          name: string
          organization_id: string | null
          trigger_type: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          definition?: NonNullable<Json>
          description?: string | null
          enabled?: boolean
          id?: string
          name: string
          organization_id?: string | null
          trigger_type: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          definition?: NonNullable<Json>
          description?: string | null
          enabled?: boolean
          id?: string
          name?: string
          organization_id?: string | null
          trigger_type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_workflows_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      preferred_schedules: {
        Row: {
          day_of_week: number
          end_time: string
          enrollment_id: string
          id: string
          notes: string | null
          priority: number
          start_time: string
          status: string
        }
        ComputedFields: never
        Insert: {
          day_of_week: number
          end_time: string
          enrollment_id: string
          id?: string
          notes?: string | null
          priority?: number
          start_time: string
          status?: string
        }
        Update: {
          day_of_week?: number
          end_time?: string
          enrollment_id?: string
          id?: string
          notes?: string | null
          priority?: number
          start_time?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "preferred_schedules_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          email: string
          full_name: string
          id: string
          role: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      programs: {
        Row: {
          canonical_url: string | null
          category: string | null
          category_id: string | null
          created_at: string
          description: string
          excerpt: string
          featured: boolean
          id: string
          image_url: string | null
          meta_description: string | null
          objectives: string[]
          og_description: string | null
          og_image_url: string | null
          og_title: string | null
          published_at: string | null
          scheduled_at: string | null
          seo_title: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          created_at?: string
          description?: string
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          meta_description?: string | null
          objectives?: string[]
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          created_at?: string
          description?: string
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          meta_description?: string | null
          objectives?: string[]
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "programs_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "content_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      session_audit_log: {
        Row: {
          action: string
          changed_by: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          new_counts_as_session: boolean | null
          new_status: string | null
          old_counts_as_session: boolean | null
          old_status: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          changed_by?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          new_counts_as_session?: boolean | null
          new_status?: string | null
          old_counts_as_session?: boolean | null
          old_status?: string | null
          session_id: string
        }
        Update: {
          action?: string
          changed_by?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          new_counts_as_session?: boolean | null
          new_status?: string | null
          old_counts_as_session?: boolean | null
          old_status?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_audit_log_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_audit_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          attendance_marked_at: string | null
          change_notes: string | null
          counts_as_session: boolean
          created_at: string
          enrollment_id: string
          homework: string | null
          id: string
          lesson_plan: string | null
          makeup_for: string | null
          meeting_provider: string
          meeting_url: string | null
          notes: string | null
          postponement_used: boolean
          progress_notes: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          session_number: number
          status: string
          student_id: string
          teacher_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendance_marked_at?: string | null
          change_notes?: string | null
          counts_as_session?: boolean
          created_at?: string
          enrollment_id: string
          homework?: string | null
          id?: string
          lesson_plan?: string | null
          makeup_for?: string | null
          meeting_provider?: string
          meeting_url?: string | null
          notes?: string | null
          postponement_used?: boolean
          progress_notes?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          session_number: number
          status?: string
          student_id: string
          teacher_id?: string | null
          updated_at?: string
        }
        Update: {
          attendance_marked_at?: string | null
          change_notes?: string | null
          counts_as_session?: boolean
          created_at?: string
          enrollment_id?: string
          homework?: string | null
          id?: string
          lesson_plan?: string | null
          makeup_for?: string | null
          meeting_provider?: string
          meeting_url?: string | null
          notes?: string | null
          postponement_used?: boolean
          progress_notes?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          session_number?: number
          status?: string
          student_id?: string
          teacher_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_makeup_for_fkey"
            columns: ["makeup_for"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_content: {
        Row: {
          content: NonNullable<Json>
          id: string
          page: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          id?: string
          page: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          page?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      site_pages: {
        Row: {
          canonical_url: string | null
          created_at: string
          final_cta_text: string
          final_description: string
          final_image_url: string | null
          final_quote: string
          final_quote_author: string
          hero_description: string
          hero_image_url: string | null
          hero_label: string
          hero_tagline: string
          hero_title: string
          id: string
          meta_description: string | null
          newsletter_description: string
          newsletter_title: string
          og_description: string | null
          og_image_url: string | null
          og_title: string | null
          options: NonNullable<Json>
          published_at: string | null
          questions_description: string
          questions_title: string
          scheduled_at: string | null
          sections: NonNullable<Json>
          seo_title: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          created_at?: string
          final_cta_text?: string
          final_description?: string
          final_image_url?: string | null
          final_quote?: string
          final_quote_author?: string
          hero_description?: string
          hero_image_url?: string | null
          hero_label?: string
          hero_tagline?: string
          hero_title?: string
          id?: string
          meta_description?: string | null
          newsletter_description?: string
          newsletter_title?: string
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          options?: NonNullable<Json>
          published_at?: string | null
          questions_description?: string
          questions_title?: string
          scheduled_at?: string | null
          sections?: NonNullable<Json>
          seo_title?: string | null
          slug: string
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          created_at?: string
          final_cta_text?: string
          final_description?: string
          final_image_url?: string | null
          final_quote?: string
          final_quote_author?: string
          hero_description?: string
          hero_image_url?: string | null
          hero_label?: string
          hero_tagline?: string
          hero_title?: string
          id?: string
          meta_description?: string | null
          newsletter_description?: string
          newsletter_title?: string
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          options?: NonNullable<Json>
          published_at?: string | null
          questions_description?: string
          questions_title?: string
          scheduled_at?: string | null
          sections?: NonNullable<Json>
          seo_title?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          address: string | null
          contact_email: string | null
          contact_phone: string | null
          copyright_text: string | null
          default_meta_description: string | null
          default_og_image_url: string | null
          default_seo_title: string | null
          facebook_url: string | null
          favicon_url: string | null
          footer_description: string | null
          id: string
          instagram_url: string | null
          linkedin_url: string | null
          logo_url: string | null
          newsletter_description: string | null
          newsletter_title: string | null
          office_hours: string | null
          site_name: string
          tagline: string
          updated_at: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          copyright_text?: string | null
          default_meta_description?: string | null
          default_og_image_url?: string | null
          default_seo_title?: string | null
          facebook_url?: string | null
          favicon_url?: string | null
          footer_description?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          newsletter_description?: string | null
          newsletter_title?: string | null
          office_hours?: string | null
          site_name?: string
          tagline?: string
          updated_at?: string
          youtube_url?: string | null
        }
        Update: {
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          copyright_text?: string | null
          default_meta_description?: string | null
          default_og_image_url?: string | null
          default_seo_title?: string | null
          facebook_url?: string | null
          favicon_url?: string | null
          footer_description?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          newsletter_description?: string | null
          newsletter_title?: string | null
          office_hours?: string | null
          site_name?: string
          tagline?: string
          updated_at?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      site_theme: {
        Row: {
          accent_color: string
          background_color: string
          copyright_text: string
          footer_text: string
          id: number
          muted_color: string
          primary_color: string
          primary_dark: string
          site_name: string
          surface_color: string
          text_color: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          background_color?: string
          copyright_text?: string
          footer_text?: string
          id?: number
          muted_color?: string
          primary_color?: string
          primary_dark?: string
          site_name?: string
          surface_color?: string
          text_color?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          accent_color?: string
          background_color?: string
          copyright_text?: string
          footer_text?: string
          id?: number
          muted_color?: string
          primary_color?: string
          primary_dark?: string
          site_name?: string
          surface_color?: string
          text_color?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      stories: {
        Row: {
          author_name: string | null
          canonical_url: string | null
          category: string | null
          category_id: string | null
          content: string
          created_at: string
          excerpt: string
          featured: boolean
          id: string
          image_url: string | null
          meta_description: string | null
          og_description: string | null
          og_image_url: string | null
          og_title: string | null
          published_at: string | null
          scheduled_at: string | null
          seo_title: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          content?: string
          created_at?: string
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          meta_description?: string | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string | null
          canonical_url?: string | null
          category?: string | null
          category_id?: string | null
          content?: string
          created_at?: string
          excerpt?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          meta_description?: string | null
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "content_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      teacher_availability: {
        Row: {
          active: boolean
          day_of_week: number
          end_time: string
          id: string
          start_time: string
          teacher_id: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          day_of_week: number
          end_time: string
          id?: string
          start_time: string
          teacher_id: string
          timezone?: string
        }
        Update: {
          active?: boolean
          day_of_week?: number
          end_time?: string
          id?: string
          start_time?: string
          teacher_id?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_availability_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      anywork_dispatch_queue: {
        Row: {
          created_at: string | null
          customer_id: string | null
          id: string | null
          location: string | null
          preferred_date: string | null
          priority: string | null
          request_number: string | null
          selected_provider_id: string | null
          service_key: string | null
          status: string | null
          suggested_provider_count: number | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "anywork_service_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anywork_service_requests_selected_provider_id_fkey"
            columns: ["selected_provider_id"]
            isOneToOne: false
            referencedRelation: "anywork_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      pf_vw_debt_monthly_status: {
        Row: {
          amount_paid: number | null
          creditor_name: string | null
          debt_id: string | null
          debt_name: string | null
          due_date: string | null
          extra_target: number | null
          minimum_due: number | null
          minimum_remaining: number | null
          month_start: string | null
          payment_status: string | null
          plan_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "pf_debt_monthly_plans_debt_fk"
            columns: ["user_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_debts"
            referencedColumns: ["user_id", "id"]
          },
          {
            foreignKeyName: "pf_debt_monthly_plans_debt_fk"
            columns: ["user_id", "debt_id"]
            isOneToOne: false
            referencedRelation: "pf_vw_debt_summary"
            referencedColumns: ["user_id", "debt_id"]
          },
        ]
      }
      pf_vw_debt_summary: {
        Row: {
          creditor_name: string | null
          currency: string | null
          debt_id: string | null
          debt_name: string | null
          due_day: number | null
          extra_payment_target: number | null
          fees_paid: number | null
          interest_paid: number | null
          minimum_monthly_payment: number | null
          opening_balance: number | null
          principal_paid: number | null
          remaining_balance: number | null
          repayment_progress: number | null
          status: string | null
          total_paid: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      anywork_accept_quote: {
        Args: { p_quote_id: string; p_request_id: string }
        Returns: {
          amount: number
          availability: string | null
          created_at: string
          email_error: string | null
          email_message_id: string | null
          email_sent_at: string | null
          id: string
          message: string
          provider_id: string
          request_id: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "anywork_quotes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      anywork_assign_provider: {
        Args: { p_provider_id: string; p_request_id: string }
        Returns: {
          assigned_at: string | null
          created_at: string
          id: string
          invited_at: string | null
          match_reasons: NonNullable<Json>
          match_score: number
          provider_id: string
          request_id: string
          responded_at: string | null
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "anywork_provider_assignments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      anywork_confirm_schedule: {
        Args: {
          p_end?: string
          p_notes?: string
          p_request_id: string
          p_start: string
        }
        Returns: {
          access_notes: string | null
          address_id: string | null
          assigned_at: string | null
          assigned_by: string | null
          budget: number | null
          created_at: string
          customer_id: string | null
          description: string
          id: string
          latitude: number | null
          location: string
          longitude: number | null
          preferred_date: string | null
          priority: string
          request_number: string
          requester_email: string | null
          requester_name: string | null
          requester_phone: string | null
          selected_provider_id: string | null
          service_key: string
          status: string
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "anywork_service_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      anywork_create_invoice: {
        Args: {
          p_discount?: number
          p_due_at?: string
          p_items: Json
          p_request_id: string
          p_tax?: number
        }
        Returns: {
          created_at: string
          customer_id: string
          discount: number
          due_at: string | null
          id: string
          invoice_number: string
          issued_at: string | null
          notes: string | null
          paid_at: string | null
          provider_id: string
          request_id: string
          status: string
          subtotal: number
          tax: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "anywork_invoices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      anywork_generate_provider_matches: {
        Args: { p_request_id: string }
        Returns: number
      }
      anywork_match_request_providers: {
        Args: { p_request_id: string }
        Returns: {
          active_jobs: number
          company_name: string
          display_name: string
          match_score: number
          provider_id: string
          reasons: Json
        }[]
      }
      anywork_open_dispute: {
        Args: { p_description: string; p_reason: string; p_request_id: string }
        Returns: {
          assigned_to: string | null
          created_at: string
          description: string
          id: string
          opened_by: string
          reason: string
          request_id: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "anywork_disputes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      book_slot: {
        Args: { p_slot_id: string }
        Returns: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          ends_at: string
          id: string
          payment_method: string | null
          price: number
          rescheduled_at: string | null
          slot_id: string
          starts_at: string
          status: string
          student_id: string
          subject_id: string
          teacher_id: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      can_manage_content: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_manage_users: { Args: Record<PropertyKey, never>; Returns: boolean }
      cancel_booking: {
        Args: { p_booking_id: string; p_reason?: string }
        Returns: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          ends_at: string
          id: string
          payment_method: string | null
          price: number
          rescheduled_at: string | null
          slot_id: string
          starts_at: string
          status: string
          student_id: string
          subject_id: string
          teacher_id: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      claim_anywork_request_rate_limit: {
        Args: { p_email: string; p_ip: string }
        Returns: boolean
      }
      generate_enrollment_session_schedule: {
        Args: { p_enrollment_id: string }
        Returns: Json
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_content_public: {
        Args: { p_scheduled_at: string; p_status: string }
        Returns: boolean
      }
      record_session_attendance: {
        Args: {
          p_change_notes?: string
          p_homework?: string
          p_lesson_plan?: string
          p_progress_notes?: string
          p_session_id: string
          p_status: string
        }
        Returns: Json
      }
      reschedule_booking: {
        Args: { p_booking_id: string; p_new_slot_id: string }
        Returns: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          ends_at: string
          id: string
          payment_method: string | null
          price: number
          rescheduled_at: string | null
          slot_id: string
          starts_at: string
          status: string
          student_id: string
          subject_id: string
          teacher_id: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      subscribe_to_newsletter: { Args: { p_email: string }; Returns: boolean }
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
