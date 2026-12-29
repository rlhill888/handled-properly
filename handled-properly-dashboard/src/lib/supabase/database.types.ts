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
      admins: {
        Row: {
          auth_user_id: string
          id: string
        }
        Insert: {
          auth_user_id: string
          id?: string
        }
        Update: {
          auth_user_id?: string
          id?: string
        }
        Relationships: []
      }
      assignment_assignees: {
        Row: {
          assigned_at: string
          assigned_via: Database["public"]["Enums"]["assigned_via"]
          assignment_id: string
          event_staff_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_via?: Database["public"]["Enums"]["assigned_via"]
          assignment_id: string
          event_staff_id: string
        }
        Update: {
          assigned_at?: string
          assigned_via?: Database["public"]["Enums"]["assigned_via"]
          assignment_id?: string
          event_staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_assignees_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_assignees_event_staff_id_fkey"
            columns: ["event_staff_id"]
            isOneToOne: false
            referencedRelation: "event_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_comments: {
        Row: {
          assignment_id: string
          author_admin_id: string | null
          author_event_staff_id: string | null
          body: string
          created_at: string
          id: string
        }
        Insert: {
          assignment_id: string
          author_admin_id?: string | null
          author_event_staff_id?: string | null
          body: string
          created_at?: string
          id?: string
        }
        Update: {
          assignment_id?: string
          author_admin_id?: string | null
          author_event_staff_id?: string | null
          body?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_comments_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_comments_author_admin_id_fkey"
            columns: ["author_admin_id"]
            isOneToOne: false
            referencedRelation: "admins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_comments_author_event_staff_id_fkey"
            columns: ["author_event_staff_id"]
            isOneToOne: false
            referencedRelation: "event_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_dependencies: {
        Row: {
          assignment_id: string
          created_at: string
          depends_on_assignment_id: string
        }
        Insert: {
          assignment_id: string
          created_at?: string
          depends_on_assignment_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          depends_on_assignment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_dependencies_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_dependencies_depends_on_assignment_id_fkey"
            columns: ["depends_on_assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          created_at: string
          description: string | null
          due_date: string | null
          event_id: string
          id: string
          parent_assignment_id: string | null
          pickup_setting: Database["public"]["Enums"]["pickup_setting"]
          status: Database["public"]["Enums"]["assignment_status"]
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          event_id: string
          id?: string
          parent_assignment_id?: string | null
          pickup_setting?: Database["public"]["Enums"]["pickup_setting"]
          status?: Database["public"]["Enums"]["assignment_status"]
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          event_id?: string
          id?: string
          parent_assignment_id?: string | null
          pickup_setting?: Database["public"]["Enums"]["pickup_setting"]
          status?: Database["public"]["Enums"]["assignment_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_parent_assignment_id_fkey"
            columns: ["parent_assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
        }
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
      client_applications: {
        Row: {
          ai_summary: string | null
          budget: string | null
          company_name: string | null
          contact_id: string | null
          email: string
          event_date: string | null
          guest_count: number | null
          id: string
          location: string | null
          message: string
          name: string
          phone: string | null
          status: Database["public"]["Enums"]["client_application_status"]
          submitted_at: string
        }
        Insert: {
          ai_summary?: string | null
          budget?: string | null
          company_name?: string | null
          contact_id?: string | null
          email: string
          event_date?: string | null
          guest_count?: number | null
          id?: string
          location?: string | null
          message: string
          name: string
          phone?: string | null
          status?: Database["public"]["Enums"]["client_application_status"]
          submitted_at?: string
        }
        Update: {
          ai_summary?: string | null
          budget?: string | null
          company_name?: string | null
          contact_id?: string | null
          email?: string
          event_date?: string | null
          guest_count?: number | null
          id?: string
          location?: string | null
          message?: string
          name?: string
          phone?: string | null
          status?: Database["public"]["Enums"]["client_application_status"]
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_applications_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          auth_user_id: string | null
          company_name: string | null
          contact_id: string
          created_at: string
          id: string
          invite_status: Database["public"]["Enums"]["client_invite_status"]
          invited_at: string
          notes: string | null
        }
        Insert: {
          auth_user_id?: string | null
          company_name?: string | null
          contact_id: string
          created_at?: string
          id?: string
          invite_status?: Database["public"]["Enums"]["client_invite_status"]
          invited_at?: string
          notes?: string | null
        }
        Update: {
          auth_user_id?: string | null
          company_name?: string | null
          contact_id?: string
          created_at?: string
          id?: string
          invite_status?: Database["public"]["Enums"]["client_invite_status"]
          invited_at?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_categories: {
        Row: {
          category_id: string
          contact_id: string
        }
        Insert: {
          category_id: string
          contact_id: string
        }
        Update: {
          category_id?: string
          contact_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_categories_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          name: string
          name_starts_with_letter: boolean | null
          phone: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          name: string
          name_starts_with_letter?: boolean | null
          phone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          name?: string
          name_starts_with_letter?: boolean | null
          phone?: string | null
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          event_staff_id: string
        }
        Insert: {
          conversation_id: string
          event_staff_id: string
        }
        Update: {
          conversation_id?: string
          event_staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_event_staff_id_fkey"
            columns: ["event_staff_id"]
            isOneToOne: false
            referencedRelation: "event_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by_admin_id: string | null
          created_by_event_staff_id: string | null
          event_id: string
          id: string
        }
        Insert: {
          created_at?: string
          created_by_admin_id?: string | null
          created_by_event_staff_id?: string | null
          event_id: string
          id?: string
        }
        Update: {
          created_at?: string
          created_by_admin_id?: string | null
          created_by_event_staff_id?: string | null
          event_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_admin_id_fkey"
            columns: ["created_by_admin_id"]
            isOneToOne: false
            referencedRelation: "admins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_created_by_event_staff_id_fkey"
            columns: ["created_by_event_staff_id"]
            isOneToOne: false
            referencedRelation: "event_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      documentation: {
        Row: {
          created_at: string
          description: string | null
          event_id: string
          file_path: string
          id: string
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          event_id: string
          file_path: string
          id?: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          event_id?: string
          file_path?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentation_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      email_recipients: {
        Row: {
          contact_id: string
          email_send_id: string
        }
        Insert: {
          contact_id: string
          email_send_id: string
        }
        Update: {
          contact_id?: string
          email_send_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_recipients_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_recipients_email_send_id_fkey"
            columns: ["email_send_id"]
            isOneToOne: false
            referencedRelation: "email_sends"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_forms: {
        Row: {
          email_send_id: string
          form_id: string
        }
        Insert: {
          email_send_id: string
          form_id: string
        }
        Update: {
          email_send_id?: string
          form_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_send_forms_email_send_id_fkey"
            columns: ["email_send_id"]
            isOneToOne: false
            referencedRelation: "email_sends"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_send_forms_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id"]
          },
        ]
      }
      email_sends: {
        Row: {
          body_html: string
          id: string
          sent_at: string
          subject: string
        }
        Insert: {
          body_html: string
          id?: string
          sent_at?: string
          subject: string
        }
        Update: {
          body_html?: string
          id?: string
          sent_at?: string
          subject?: string
        }
        Relationships: []
      }
      event_attendance: {
        Row: {
          contact_id: string
          created_at: string
          event_id: string
          id: string
          source: Database["public"]["Enums"]["attendance_source"]
        }
        Insert: {
          contact_id: string
          created_at?: string
          event_id: string
          id?: string
          source?: Database["public"]["Enums"]["attendance_source"]
        }
        Update: {
          contact_id?: string
          created_at?: string
          event_id?: string
          id?: string
          source?: Database["public"]["Enums"]["attendance_source"]
        }
        Relationships: [
          {
            foreignKeyName: "event_attendance_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendance_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_staff: {
        Row: {
          auth_user_id: string | null
          contact_id: string
          id: string
          invite_status: Database["public"]["Enums"]["staff_invite_status"]
          invited_at: string
          notes: string | null
        }
        Insert: {
          auth_user_id?: string | null
          contact_id: string
          id?: string
          invite_status?: Database["public"]["Enums"]["staff_invite_status"]
          invited_at?: string
          notes?: string | null
        }
        Update: {
          auth_user_id?: string | null
          contact_id?: string
          id?: string
          invite_status?: Database["public"]["Enums"]["staff_invite_status"]
          invited_at?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_staff_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      event_task_assignments: {
        Row: {
          assignment_id: string
          created_at: string
          event_task_id: string
        }
        Insert: {
          assignment_id: string
          created_at?: string
          event_task_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          event_task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_task_assignments_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_task_assignments_event_task_id_fkey"
            columns: ["event_task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      event_task_updates: {
        Row: {
          author_admin_id: string
          body: string
          created_at: string
          event_task_id: string
          id: string
        }
        Insert: {
          author_admin_id: string
          body: string
          created_at?: string
          event_task_id: string
          id?: string
        }
        Update: {
          author_admin_id?: string
          body?: string
          created_at?: string
          event_task_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_task_updates_author_admin_id_fkey"
            columns: ["author_admin_id"]
            isOneToOne: false
            referencedRelation: "admins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_task_updates_event_task_id_fkey"
            columns: ["event_task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      event_tasks: {
        Row: {
          created_at: string
          description: string | null
          event_id: string
          id: string
          status: Database["public"]["Enums"]["event_task_status"]
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          event_id: string
          id?: string
          status?: Database["public"]["Enums"]["event_task_status"]
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          event_id?: string
          id?: string
          status?: Database["public"]["Enums"]["event_task_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_vendors: {
        Row: {
          added_at: string
          contact_id: string
          event_id: string
        }
        Insert: {
          added_at?: string
          contact_id: string
          event_id: string
        }
        Update: {
          added_at?: string
          contact_id?: string
          event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_vendors_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_vendors_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          client_id: string
          completed_at: string | null
          created_at: string
          ends_at: string | null
          header_image_path: string | null
          id: string
          location: string | null
          name: string
          staff_can_start_conversations: boolean
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
          vendor_needs_due_date: string | null
        }
        Insert: {
          client_id: string
          completed_at?: string | null
          created_at?: string
          ends_at?: string | null
          header_image_path?: string | null
          id?: string
          location?: string | null
          name: string
          staff_can_start_conversations?: boolean
          starts_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          vendor_needs_due_date?: string | null
        }
        Update: {
          client_id?: string
          completed_at?: string | null
          created_at?: string
          ends_at?: string | null
          header_image_path?: string | null
          id?: string
          location?: string | null
          name?: string
          staff_can_start_conversations?: boolean
          starts_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          vendor_needs_due_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      form_fields: {
        Row: {
          description: string | null
          field_type: Database["public"]["Enums"]["form_field_type"]
          form_id: string
          id: string
          label: string
          position: number
          required: boolean
          styling: Json
        }
        Insert: {
          description?: string | null
          field_type: Database["public"]["Enums"]["form_field_type"]
          form_id: string
          id?: string
          label: string
          position: number
          required?: boolean
          styling?: Json
        }
        Update: {
          description?: string | null
          field_type?: Database["public"]["Enums"]["form_field_type"]
          form_id?: string
          id?: string
          label?: string
          position?: number
          required?: boolean
          styling?: Json
        }
        Relationships: [
          {
            foreignKeyName: "form_fields_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id"]
          },
        ]
      }
      forms: {
        Row: {
          created_at: string
          id: string
          name: string
          staff_visible: boolean
          target_id: string | null
          target_type: Database["public"]["Enums"]["form_target_type"] | null
          theme: Json
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          staff_visible?: boolean
          target_id?: string | null
          target_type?: Database["public"]["Enums"]["form_target_type"] | null
          theme?: Json
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          staff_visible?: boolean
          target_id?: string | null
          target_type?: Database["public"]["Enums"]["form_target_type"] | null
          theme?: Json
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_admin_id: string | null
          sender_event_staff_id: string | null
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_admin_id?: string | null
          sender_event_staff_id?: string | null
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_admin_id?: string | null
          sender_event_staff_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_admin_id_fkey"
            columns: ["sender_admin_id"]
            isOneToOne: false
            referencedRelation: "admins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_event_staff_id_fkey"
            columns: ["sender_event_staff_id"]
            isOneToOne: false
            referencedRelation: "event_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      request_comments: {
        Row: {
          author_admin_id: string | null
          author_client_id: string | null
          body: string
          created_at: string
          id: string
          request_id: string
        }
        Insert: {
          author_admin_id?: string | null
          author_client_id?: string | null
          body: string
          created_at?: string
          id?: string
          request_id: string
        }
        Update: {
          author_admin_id?: string | null
          author_client_id?: string | null
          body?: string
          created_at?: string
          id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_comments_author_admin_id_fkey"
            columns: ["author_admin_id"]
            isOneToOne: false
            referencedRelation: "admins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_comments_author_client_id_fkey"
            columns: ["author_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_comments_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      request_dependencies: {
        Row: {
          created_at: string
          event_task_id: string
          request_id: string
        }
        Insert: {
          created_at?: string
          event_task_id: string
          request_id: string
        }
        Update: {
          created_at?: string
          event_task_id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_dependencies_event_task_id_fkey"
            columns: ["event_task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_dependencies_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          checked_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          event_id: string
          file_path: string | null
          fulfilled_at: string | null
          fulfillment_setting: Database["public"]["Enums"]["fulfillment_setting"]
          id: string
          request_type: Database["public"]["Enums"]["request_type"]
          response_text: string | null
          title: string
        }
        Insert: {
          checked_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          event_id: string
          file_path?: string | null
          fulfilled_at?: string | null
          fulfillment_setting?: Database["public"]["Enums"]["fulfillment_setting"]
          id?: string
          request_type?: Database["public"]["Enums"]["request_type"]
          response_text?: string | null
          title: string
        }
        Update: {
          checked_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          event_id?: string
          file_path?: string | null
          fulfilled_at?: string | null
          fulfillment_setting?: Database["public"]["Enums"]["fulfillment_setting"]
          id?: string
          request_type?: Database["public"]["Enums"]["request_type"]
          response_text?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      roster_entries: {
        Row: {
          added_at: string
          event_id: string
          event_staff_id: string
          title: string | null
        }
        Insert: {
          added_at?: string
          event_id: string
          event_staff_id: string
          title?: string | null
        }
        Update: {
          added_at?: string
          event_id?: string
          event_staff_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "roster_entries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roster_entries_event_staff_id_fkey"
            columns: ["event_staff_id"]
            isOneToOne: false
            referencedRelation: "event_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_categories: {
        Row: {
          created_at: string
          description: string
          id: string
          image_path: string | null
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          category_id: string | null
          created_at: string
          description: string
          details: string
          id: string
          image_path: string | null
          is_sold_out: boolean
          is_visible: boolean
          name: string
          price_cents: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string
          details?: string
          id?: string
          image_path?: string | null
          is_sold_out?: boolean
          is_visible?: boolean
          name: string
          price_cents: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string
          details?: string
          id?: string
          image_path?: string | null
          is_sold_out?: boolean
          is_visible?: boolean
          name?: string
          price_cents?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "shop_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      site_about_content: {
        Row: {
          about_body: string
          background_color: string | null
          background_image_path: string | null
          headshot_path: string | null
          id: number
          profile_fade_intensity: number
          updated_at: string
        }
        Insert: {
          about_body?: string
          background_color?: string | null
          background_image_path?: string | null
          headshot_path?: string | null
          id?: number
          profile_fade_intensity?: number
          updated_at?: string
        }
        Update: {
          about_body?: string
          background_color?: string | null
          background_image_path?: string | null
          headshot_path?: string | null
          id?: number
          profile_fade_intensity?: number
          updated_at?: string
        }
        Relationships: []
      }
      site_about_page: {
        Row: {
          cta_button_text: string
          cta_heading: string
          headline: string
          hero_image_path: string | null
          hero_intro: string
          hero_tagline: string
          id: number
          mission_body: string
          mission_image_path: string | null
          story_body: string
          story_image_path: string | null
          updated_at: string
          values_image_path: string | null
          vision_body: string
          vision_image_path: string | null
          what_we_do_body: string
          what_we_do_image_path: string | null
          who_we_are_body: string
          who_we_are_image_path: string | null
        }
        Insert: {
          cta_button_text?: string
          cta_heading?: string
          headline?: string
          hero_image_path?: string | null
          hero_intro?: string
          hero_tagline?: string
          id?: number
          mission_body?: string
          mission_image_path?: string | null
          story_body?: string
          story_image_path?: string | null
          updated_at?: string
          values_image_path?: string | null
          vision_body?: string
          vision_image_path?: string | null
          what_we_do_body?: string
          what_we_do_image_path?: string | null
          who_we_are_body?: string
          who_we_are_image_path?: string | null
        }
        Update: {
          cta_button_text?: string
          cta_heading?: string
          headline?: string
          hero_image_path?: string | null
          hero_intro?: string
          hero_tagline?: string
          id?: number
          mission_body?: string
          mission_image_path?: string | null
          story_body?: string
          story_image_path?: string | null
          updated_at?: string
          values_image_path?: string | null
          vision_body?: string
          vision_image_path?: string | null
          what_we_do_body?: string
          what_we_do_image_path?: string | null
          who_we_are_body?: string
          who_we_are_image_path?: string | null
        }
        Relationships: []
      }
      site_about_values: {
        Row: {
          created_at: string
          description: string
          id: string
          sort_order: number
          title: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          sort_order?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      site_blog_posts: {
        Row: {
          blocks: Json
          category: string | null
          cover_image_path: string | null
          created_at: string
          draft_data: Json | null
          event_date: string | null
          excerpt: string | null
          id: string
          is_featured: boolean
          is_published: boolean
          published_at: string | null
          published_data: Json | null
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          blocks?: Json
          category?: string | null
          cover_image_path?: string | null
          created_at?: string
          draft_data?: Json | null
          event_date?: string | null
          excerpt?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          published_at?: string | null
          published_data?: Json | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          blocks?: Json
          category?: string | null
          cover_image_path?: string | null
          created_at?: string
          draft_data?: Json | null
          event_date?: string | null
          excerpt?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          published_at?: string | null
          published_data?: Json | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_featured_items: {
        Row: {
          created_at: string
          description: string
          id: string
          image_path: string | null
          link_url: string | null
          sort_order: number
          title: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          link_url?: string | null
          sort_order?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          link_url?: string | null
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      site_pages: {
        Row: {
          created_at: string
          draft_data: Json
          id: string
          kind: string
          published_at: string | null
          published_data: Json | null
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          draft_data: Json
          id?: string
          kind?: string
          published_at?: string | null
          published_data?: Json | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          draft_data?: Json
          id?: string
          kind?: string
          published_at?: string | null
          published_data?: Json | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_social_links: {
        Row: {
          created_at: string
          icon_path: string
          id: string
          sort_order: number
          url: string
        }
        Insert: {
          created_at?: string
          icon_path: string
          id?: string
          sort_order?: number
          url: string
        }
        Update: {
          created_at?: string
          icon_path?: string
          id?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      site_trusted_partners: {
        Row: {
          created_at: string
          id: string
          logo_path: string | null
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_path?: string | null
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_path?: string | null
          name?: string
        }
        Relationships: []
      }
      submission_answers: {
        Row: {
          file_ref: string | null
          form_field_id: string
          id: string
          submission_id: string
          value: string | null
        }
        Insert: {
          file_ref?: string | null
          form_field_id: string
          id?: string
          submission_id: string
          value?: string | null
        }
        Update: {
          file_ref?: string | null
          form_field_id?: string
          id?: string
          submission_id?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "submission_answers_form_field_id_fkey"
            columns: ["form_field_id"]
            isOneToOne: false
            referencedRelation: "form_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submission_answers_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          contact_id: string | null
          form_id: string
          id: string
          submitted_at: string
        }
        Insert: {
          contact_id?: string | null
          form_id: string
          id?: string
          submitted_at?: string
        }
        Update: {
          contact_id?: string | null
          form_id?: string
          id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_event_details: {
        Row: {
          access_expires_after_event: boolean
          admin_notes: string | null
          arrival_location: string | null
          arrival_time: string | null
          contact_id: string
          created_at: string
          event_id: string
          id: string
          location_photo_path: string | null
          parking_instructions: string | null
          setup_location: string | null
          setup_time: string | null
          updated_at: string
        }
        Insert: {
          access_expires_after_event?: boolean
          admin_notes?: string | null
          arrival_location?: string | null
          arrival_time?: string | null
          contact_id: string
          created_at?: string
          event_id: string
          id?: string
          location_photo_path?: string | null
          parking_instructions?: string | null
          setup_location?: string | null
          setup_time?: string | null
          updated_at?: string
        }
        Update: {
          access_expires_after_event?: boolean
          admin_notes?: string | null
          arrival_location?: string | null
          arrival_time?: string | null
          contact_id?: string
          created_at?: string
          event_id?: string
          id?: string
          location_photo_path?: string | null
          parking_instructions?: string | null
          setup_location?: string | null
          setup_time?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_event_details_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_event_details_event_id_contact_id_fkey"
            columns: ["event_id", "contact_id"]
            isOneToOne: true
            referencedRelation: "event_vendors"
            referencedColumns: ["event_id", "contact_id"]
          },
          {
            foreignKeyName: "vendor_event_details_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_need_assignments: {
        Row: {
          assignment_id: string
          created_at: string
          vendor_need_id: string
        }
        Insert: {
          assignment_id: string
          created_at?: string
          vendor_need_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          vendor_need_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_need_assignments_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_need_assignments_vendor_need_id_fkey"
            columns: ["vendor_need_id"]
            isOneToOne: false
            referencedRelation: "vendor_needs"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_needs: {
        Row: {
          contact_id: string
          created_at: string
          event_id: string
          id: string
          item: string
        }
        Insert: {
          contact_id: string
          created_at?: string
          event_id: string
          id?: string
          item: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          event_id?: string
          id?: string
          item?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_needs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_needs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          auth_user_id: string | null
          contact_id: string
          created_at: string
          id: string
          invite_status: Database["public"]["Enums"]["vendor_invite_status"]
          invited_at: string
        }
        Insert: {
          auth_user_id?: string | null
          contact_id: string
          created_at?: string
          id?: string
          invite_status?: Database["public"]["Enums"]["vendor_invite_status"]
          invited_at?: string
        }
        Update: {
          auth_user_id?: string | null
          contact_id?: string
          created_at?: string
          id?: string
          invite_status?: Database["public"]["Enums"]["vendor_invite_status"]
          invited_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendors_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_own_client_account: { Args: never; Returns: undefined }
      activate_own_staff_account: { Args: never; Returns: undefined }
      activate_own_vendor_account: { Args: never; Returns: undefined }
      can_staff_view_form: {
        Args: { target_form_id: string }
        Returns: boolean
      }
      create_conversation: {
        Args: { participant_event_staff_ids: string[]; target_event_id: string }
        Returns: string
      }
      current_client_id: { Args: never; Returns: string }
      current_event_staff_id: { Args: never; Returns: string }
      current_vendor_id: { Args: never; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      is_client_for_event: {
        Args: { target_event_id: string }
        Returns: boolean
      }
      is_conversation_participant: {
        Args: { target_conversation_id: string }
        Returns: boolean
      }
      is_on_roster: { Args: { target_event_id: string }; Returns: boolean }
      is_on_roster_for_assignment: {
        Args: { target_assignment_id: string }
        Returns: boolean
      }
      is_vendor_for_event: {
        Args: { target_event_id: string }
        Returns: boolean
      }
      pickup_assignment: {
        Args: { target_assignment_id: string }
        Returns: undefined
      }
      set_assignment_status: {
        Args: {
          new_status: Database["public"]["Enums"]["assignment_status"]
          target_assignment_id: string
        }
        Returns: undefined
      }
      set_event_task_status: {
        Args: {
          new_status: Database["public"]["Enums"]["event_task_status"]
          target_event_task_id: string
        }
        Returns: undefined
      }
      shares_roster_with: { Args: { other_staff_id: string }; Returns: boolean }
    }
    Enums: {
      assigned_via: "admin" | "pickup"
      assignment_status: "not_started" | "in_progress" | "blocked" | "done"
      attendance_source: "manual" | "form_submission"
      client_application_status: "pending" | "converted" | "declined"
      client_invite_status: "invited" | "active" | "revoked"
      event_status: "active" | "completed"
      event_task_status: "not_started" | "in_progress" | "blocked" | "done"
      form_field_type:
        | "text"
        | "email"
        | "tel"
        | "number"
        | "date"
        | "textarea"
        | "select"
        | "file"
      form_target_type: "event" | "assignment" | "email_send"
      fulfillment_setting: "auto" | "manual_review"
      pickup_setting: "admin_only" | "open_pickup"
      request_type: "file" | "text" | "checkbox"
      staff_invite_status: "invited" | "active" | "revoked"
      vendor_invite_status: "invited" | "active" | "revoked"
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
      assigned_via: ["admin", "pickup"],
      assignment_status: ["not_started", "in_progress", "blocked", "done"],
      attendance_source: ["manual", "form_submission"],
      client_application_status: ["pending", "converted", "declined"],
      client_invite_status: ["invited", "active", "revoked"],
      event_status: ["active", "completed"],
      event_task_status: ["not_started", "in_progress", "blocked", "done"],
      form_field_type: [
        "text",
        "email",
        "tel",
        "number",
        "date",
        "textarea",
        "select",
        "file",
      ],
      form_target_type: ["event", "assignment", "email_send"],
      fulfillment_setting: ["auto", "manual_review"],
      pickup_setting: ["admin_only", "open_pickup"],
      request_type: ["file", "text", "checkbox"],
      staff_invite_status: ["invited", "active", "revoked"],
      vendor_invite_status: ["invited", "active", "revoked"],
    },
  },
} as const
