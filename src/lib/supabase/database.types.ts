// Database types for the `public` schema.
// Hand-written to match supabase/migrations in the exact format of
// `supabase gen types typescript`. Regenerate after schema changes with:
//   npm run db:types
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      login_attempts: {
        Row: {
          attempted_at: string;
          id: number;
          key: string;
        };
        Insert: {
          attempted_at?: string;
          id?: never;
          key: string;
        };
        Update: {
          attempted_at?: string;
          id?: never;
          key?: string;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          created_at: string;
          id: string;
          product_id: string;
          sort_order: number;
          storage_path: string | null;
          url: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          product_id: string;
          sort_order?: number;
          storage_path?: string | null;
          url: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          product_id?: string;
          sort_order?: number;
          storage_path?: string | null;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          availability: Database["public"]["Enums"]["product_availability"];
          category_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          is_featured: boolean;
          is_published: boolean;
          name: string;
          price: number;
          short_description: string | null;
          sku: string | null;
          slug: string;
          updated_at: string;
        };
        Insert: {
          availability?: Database["public"]["Enums"]["product_availability"];
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_featured?: boolean;
          is_published?: boolean;
          name: string;
          price: number;
          short_description?: string | null;
          sku?: string | null;
          slug?: string;
          updated_at?: string;
        };
        Update: {
          availability?: Database["public"]["Enums"]["product_availability"];
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_featured?: boolean;
          is_published?: boolean;
          name?: string;
          price?: number;
          short_description?: string | null;
          sku?: string | null;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: {
          about_text: string | null;
          address: string | null;
          business_name: string;
          email: string | null;
          id: boolean;
          logo_url: string | null;
          map_embed_url: string | null;
          phone: string | null;
          seo_description: string | null;
          seo_title: string | null;
          share_image_url: string | null;
          show_address: boolean;
          show_email: boolean;
          show_map: boolean;
          show_phone: boolean;
          tagline: string | null;
          updated_at: string;
          welcome_message: string | null;
        };
        Insert: {
          about_text?: string | null;
          address?: string | null;
          business_name?: string;
          email?: string | null;
          id?: boolean;
          logo_url?: string | null;
          map_embed_url?: string | null;
          phone?: string | null;
          seo_description?: string | null;
          seo_title?: string | null;
          share_image_url?: string | null;
          show_address?: boolean;
          show_email?: boolean;
          show_map?: boolean;
          show_phone?: boolean;
          tagline?: string | null;
          updated_at?: string;
          welcome_message?: string | null;
        };
        Update: {
          about_text?: string | null;
          address?: string | null;
          business_name?: string;
          email?: string | null;
          id?: boolean;
          logo_url?: string | null;
          map_embed_url?: string | null;
          phone?: string | null;
          seo_description?: string | null;
          seo_title?: string | null;
          share_image_url?: string | null;
          show_address?: boolean;
          show_email?: boolean;
          show_map?: boolean;
          show_phone?: boolean;
          tagline?: string | null;
          updated_at?: string;
          welcome_message?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_reorder_categories: {
        Args: { p_ids: string[] };
        Returns: undefined;
      };
      admin_save_product: {
        Args: { p_id: string | null; p_images: Json; p_product: Json };
        Returns: Json;
      };
      clear_failed_logins: {
        Args: { p_key: string };
        Returns: undefined;
      };
      clean_text: {
        Args: { single_line?: boolean; value: string };
        Returns: string;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      login_attempts_remaining: {
        Args: { p_key: string };
        Returns: number;
      };
      record_failed_login: {
        Args: { p_key: string };
        Returns: undefined;
      };
      slugify: {
        Args: { value: string };
        Returns: string;
      };
      unique_slug: {
        Args: { base: string; self_id: string; tbl: unknown };
        Returns: string;
      };
    };
    Enums: {
      product_availability: "in_stock" | "out_of_stock" | "not_specified";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

export const Constants = {
  public: {
    Enums: {
      product_availability: ["in_stock", "out_of_stock", "not_specified"],
    },
  },
} as const;
