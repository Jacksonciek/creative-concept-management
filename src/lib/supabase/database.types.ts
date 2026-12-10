// HAND-WRITTEN to mirror supabase/migrations until the local stack runs.
// Replace with the generated file: `pnpm db:types` (requires `pnpm db:start`, i.e. Docker).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type I18nText = { id: string; en?: string; "zh-CN"?: string };

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type EventRow = {
  id: string;
  slug: string;
  title_i18n: I18nText;
  summary_i18n: I18nText | null;
  description_i18n: I18nText | null;
  event_type_id: string | null;
  city_id: string | null;
  venue_name: string | null;
  venue_address: string | null;
  venue_lat: number | null;
  venue_lng: number | null;
  map_url: string | null;
  start_date: string;
  end_date: string;
  is_published: boolean;
  is_featured: boolean;
  registration_open: boolean;
  model_path: string | null;
  cover_media_id: string | null;
  client_name: string | null;
  visitors_count: number | null;
  exhibitors_count: number | null;
  booth_count: number | null;
  created_at: string;
  updated_at: string;
};

export type MediaRow = {
  id: string;
  event_id: string;
  kind: "image" | "video";
  original_path: string;
  processed_path: string | null;
  thumbnail_path: string | null;
  variants: { width: number; path: string }[];
  status: "pending" | "processing" | "ready" | "failed";
  error: string | null;
  attempts: number;
  locked_at: string | null;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  caption_i18n: I18nText | null;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type LookupRow = { id: string; slug: string; name_i18n: I18nText; sort_order: number };

export type RegistrationRow = {
  id: string;
  intent: "visitor" | "exhibitor" | "client";
  event_id: string | null;
  booth_code: string | null;
  exhibitor_id: string | null;
  full_name: string;
  whatsapp: string;
  email: string | null;
  company: string | null;
  city: string | null;
  category: string | null;
  event_type_interest: string | null;
  approximate_date: string | null;
  message: string | null;
  status: "new" | "contacted" | "approved" | "rejected" | "closed";
  internal_notes: string | null;
  locale: "id" | "en" | "zh-CN";
  consent_at: string;
  consent_version: string;
  created_at: string;
};

export type EventPhase = "upcoming" | "ongoing" | "past";

export type Database = {
  public: {
    Tables: {
      profiles: Table<{ id: string; full_name: string | null; created_at: string }, "id">;
      cities: Table<Omit<LookupRow, "sort_order">, "slug" | "name_i18n">;
      event_types: Table<LookupRow, "slug" | "name_i18n">;
      scopes: Table<LookupRow, "slug" | "name_i18n">;
      events: Table<EventRow, "slug" | "title_i18n" | "start_date" | "end_date">;
      event_scopes: Table<{ event_id: string; scope_id: string }, "event_id" | "scope_id">;
      media: Table<MediaRow, "event_id" | "kind" | "original_path">;
      exhibitors: Table<
        {
          id: string;
          brand_name: string;
          logo_path: string | null;
          category: string | null;
          website_url: string | null;
          is_logo_approved: boolean;
          created_at: string;
        },
        "brand_name"
      >;
      booths: Table<
        {
          id: string;
          event_id: string;
          code: string;
          label: string | null;
          area_sqm: number | null;
          status: "available" | "reserved" | "sold";
          exhibitor_id: string | null;
        },
        "event_id" | "code"
      >;
      registrations: Table<
        RegistrationRow,
        "intent" | "full_name" | "whatsapp" | "locale" | "consent_at" | "consent_version"
      >;
      site_settings: Table<
        { key: string; value: Json; is_public: boolean; updated_at: string },
        "key" | "value"
      >;
    };
    Views: {
      events_public: { Row: EventRow & { phase: EventPhase }; Relationships: [] };
      booths_public: {
        Row: {
          id: string;
          event_id: string;
          code: string;
          label: string | null;
          area_sqm: number | null;
          status: "available" | "reserved" | "sold";
          brand_name: string | null;
          brand_logo_path: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      is_staff: { Args: Record<string, never>; Returns: boolean };
      claim_next_media: { Args: Record<string, never>; Returns: MediaRow[] };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
