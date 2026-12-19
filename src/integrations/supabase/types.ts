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
      customers: {
        Row: {
          blocked: boolean
          last_order_at: string | null
          name: string
          no_show: boolean
          note: string
          orders_count: number
          phone: string
        }
        ComputedFields: never
        Insert: {
          blocked?: boolean
          last_order_at?: string | null
          name?: string
          no_show?: boolean
          note?: string
          orders_count?: number
          phone: string
        }
        Update: {
          blocked?: boolean
          last_order_at?: string | null
          name?: string
          no_show?: boolean
          note?: string
          orders_count?: number
          phone?: string
        }
        Relationships: []
      }
      home_items: {
        Row: {
          active: boolean
          body: string
          created_at: string
          ends_at: string | null
          id: string
          image_url: string | null
          kind: string
          sort: number
          starts_at: string | null
          title: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          sort?: number
          starts_at?: string | null
          title?: string
          unit_id?: string | null
        }
        Update: {
          active?: boolean
          body?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          sort?: number
          starts_at?: string | null
          title?: string
          unit_id?: string | null
        }
        Relationships: []
      }
      inventory_balances: {
        Row: {
          item_id: string
          minimum_quantity: number
          quantity: number
          unit_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          item_id: string
          minimum_quantity?: number
          quantity?: number
          unit_id: string
          updated_at?: string
        }
        Update: {
          item_id?: string
          minimum_quantity?: number
          quantity?: number
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_balances_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
          unit: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      inventory_movements: {
        Row: {
          created_at: string
          created_by: string | null
          delta: number
          id: string
          item_id: string
          movement_type: string
          note: string
          quantity: number
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          delta: number
          id?: string
          item_id: string
          movement_type: string
          note?: string
          quantity: number
          unit_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delta?: number
          id?: string
          item_id?: string
          movement_type?: string
          note?: string
          quantity?: number
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
        ]
      }
      location_hours: {
        Row: {
          close_time: string
          id: string
          note: string
          open_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          close_time?: string
          id: string
          note?: string
          open_time?: string
          updated_at?: string
        }
        Update: {
          close_time?: string
          id?: string
          note?: string
          open_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      order_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          order_id: string
          reference: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          order_id: string
          reference?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          order_id?: string
          reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_at: string
          id: string
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          order_id: string
          status: string
        }
        Update: {
          changed_at?: string
          id?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_landline: string | null
          customer_name: string | null
          customer_phone: string | null
          desired_date: string | null
          desired_time: string | null
          id: string
          items: NonNullable<Json>
          notes: string | null
          order_number: number
          order_origin: string
          payment: string
          pickup_location: string | null
          status: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_landline?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          desired_date?: string | null
          desired_time?: string | null
          id?: string
          items: NonNullable<Json>
          notes?: string | null
          order_number?: number
          order_origin?: string
          payment: string
          pickup_location?: string | null
          status?: string
          total: number
          user_id: string
        }
        Update: {
          created_at?: string
          customer_landline?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          desired_date?: string | null
          desired_time?: string | null
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          order_number?: number
          order_origin?: string
          payment?: string
          pickup_location?: string | null
          status?: string
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          available_until: string | null
          builder: string | null
          category: string
          created_at: string
          description: string
          flavors: Json | null
          id: string
          image_url: string | null
          items: Json | null
          lead_days: number
          name: string
          slug: string | null
          sort: number
          updated_at: string
          variants: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          available_until?: string | null
          builder?: string | null
          category: string
          created_at?: string
          description?: string
          flavors?: Json | null
          id?: string
          image_url?: string | null
          items?: Json | null
          lead_days?: number
          name: string
          slug?: string | null
          sort?: number
          updated_at?: string
          variants?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          available_until?: string | null
          builder?: string | null
          category?: string
          created_at?: string
          description?: string
          flavors?: Json | null
          id?: string
          image_url?: string | null
          items?: Json | null
          lead_days?: number
          name?: string
          slug?: string | null
          sort?: number
          updated_at?: string
          variants?: NonNullable<Json>
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          created_at: string
          full_name: string | null
          id: string
          landline: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          landline?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          landline?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      team_role_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_role: string
          old_role: string | null
          subject_user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_role: string
          old_role?: string | null
          subject_user_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_role?: string
          old_role?: string | null
          subject_user_id?: string
        }
        Relationships: []
      }
      unit_date_blocks: {
        Row: {
          blocked_date: string
          created_at: string
          id: string
          reason: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_date: string
          created_at?: string
          id?: string
          reason?: string
          unit_id: string
        }
        Update: {
          blocked_date?: string
          created_at?: string
          id?: string
          reason?: string
          unit_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_order_from_catalog: {
        Args: {
          _customer_landline: string
          _customer_name: string
          _customer_phone: string
          _desired_date: string
          _desired_time: string
          _lines: Json
          _notes: string
          _payment: string
          _pickup_location: string
        }
        Returns: Json
      }
      get_production_orders: {
        Args: { _limit?: number }
        Returns: {
          created_at: string
          customer_landline: string
          customer_name: string
          customer_phone: string
          desired_date: string
          desired_time: string
          id: string
          items: Json
          notes: string
          order_number: number
          pickup_location: string
          status: string
        }[]
      }
      get_unit_date_blocks: {
        Args: { _from: string; _to: string; _unit_id: string }
        Returns: {
          blocked_date: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_team_access: { Args: { _user_id: string }; Returns: boolean }
      phone_blocked: { Args: { _phone: string }; Returns: boolean }
      record_inventory_movement: {
        Args: {
          _item_id: string
          _movement_type: string
          _note?: string
          _quantity: number
          _unit_id: string
        }
        Returns: Json
      }
      save_inventory_item: {
        Args: {
          _is_active: boolean
          _item_id: string
          _minimum_bistro: number
          _minimum_padaria: number
          _name: string
          _unit: string
        }
        Returns: string
      }
      set_production_order_status: {
        Args: { _order_id: string; _status: string }
        Returns: Json
      }
      set_team_role: {
        Args: { _role: string; _user_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user" | "manager" | "employee"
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
      app_role: ["admin", "user", "manager", "employee"],
    },
  },
} as const
