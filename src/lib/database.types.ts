
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "public": {
          Tables: {
            "collective_goals": {
                  Row: {
                    "active": boolean,"daily_cap": number,"id": string,"target": number,"title_ar": string,"unit_ar": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"daily_cap": number,"id": string,"target": number,"title_ar": string,"unit_ar": string
                  }
                  Update: {
                    "active"?: boolean,"daily_cap"?: number,"id"?: string,"target"?: number,"title_ar"?: string,"unit_ar"?: string
                  }
                  Relationships: [

                  ]
                },"daily_messages": {
                  Row: {
                    "approved": boolean,"body": string,"day_index": number,"source": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"body": string,"day_index": number,"source"?: string | null
                  }
                  Update: {
                    "approved"?: boolean,"body"?: string,"day_index"?: number,"source"?: string | null
                  }
                  Relationships: [

                  ]
                },"day_logs": {
                  Row: {
                    "day": string,"hard_day": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"hard_day"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "day"?: string,"hard_day"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "day_logs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"goal_contributions": {
                  Row: {
                    "amount": number,"day": string,"goal_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"day": string,"goal_id": string,"user_id": string
                  }
                  Update: {
                    "amount"?: number,"day"?: string,"goal_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goal_contributions_goal_id_fkey"
      columns: ["goal_id"]
isOneToOne: false
      referencedRelation: "collective_goals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_contributions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"groups": {
                  Row: {
                    "created_at": string,"gender": Database["public"]['Enums']["gender"],"id": string,"mentor_id": string | null,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"gender": Database["public"]['Enums']["gender"],"id"?: string,"mentor_id"?: string | null,"name": string
                  }
                  Update: {
                    "created_at"?: string,"gender"?: Database["public"]['Enums']["gender"],"id"?: string,"mentor_id"?: string | null,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "groups_mentor_id_fkey"
      columns: ["mentor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"habit_levels": {
                  Row: {
                    "habit_id": string,"label_ar": string,"level": number
                  }
                  ComputedFields: never
                  Insert: {
                    "habit_id": string,"label_ar": string,"level": number
                  }
                  Update: {
                    "habit_id"?: string,"label_ar"?: string,"level"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "habit_levels_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    }
                  ]
                },"habit_logs": {
                  Row: {
                    "day": string,"habit_id": string,"level_done": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"habit_id": string,"level_done": number,"user_id": string
                  }
                  Update: {
                    "day"?: string,"habit_id"?: string,"level_done"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "habit_logs_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "habit_logs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"habits": {
                  Row: {
                    "approved": boolean,"id": string,"is_private": boolean,"name_ar": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"id": string,"is_private"?: boolean,"name_ar": string,"sort"?: number
                  }
                  Update: {
                    "approved"?: boolean,"id"?: string,"is_private"?: boolean,"name_ar"?: string,"sort"?: number
                  }
                  Relationships: [

                  ]
                },"journal_entries": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"kind": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"kind"?: string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"khatma_plans": {
                  Row: {
                    "current_page": number,"pages_per_day": number,"target_date": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "current_page"?: number,"pages_per_day": number,"target_date": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "current_page"?: number,"pages_per_day"?: number,"target_date"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "khatma_plans_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"last_ten_nights": {
                  Row: {
                    "checked": boolean,"night": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checked"?: boolean,"night": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "checked"?: boolean,"night"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "last_ten_nights_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"prayer_logs": {
                  Row: {
                    "day": string,"prayer": Database["public"]['Enums']["prayer"],"status": Database["public"]['Enums']["prayer_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"prayer": Database["public"]['Enums']["prayer"],"status": Database["public"]['Enums']["prayer_status"],"user_id": string
                  }
                  Update: {
                    "day"?: string,"prayer"?: Database["public"]['Enums']["prayer"],"status"?: Database["public"]['Enums']["prayer_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "prayer_logs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"gender": Database["public"]['Enums']["gender"],"group_id": string | null,"id": string,"reminder_after": Database["public"]['Enums']["prayer"],"reward_text": string | null,"role": Database["public"]['Enums']["app_role"],"timezone": string,"whatsapp": string,"whatsapp_visible_to_mentor": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"gender": Database["public"]['Enums']["gender"],"group_id"?: string | null,"id": string,"reminder_after"?: Database["public"]['Enums']["prayer"],"reward_text"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"timezone"?: string,"whatsapp": string,"whatsapp_visible_to_mentor"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"gender"?: Database["public"]['Enums']["gender"],"group_id"?: string | null,"id"?: string,"reminder_after"?: Database["public"]['Enums']["prayer"],"reward_text"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"timezone"?: string,"whatsapp"?: string,"whatsapp_visible_to_mentor"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_group_fk"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"public_texts": {
                  Row: {
                    "approved": boolean,"body_f": string | null,"body_m": string,"key": string,"source": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"body_f"?: string | null,"body_m": string,"key": string,"source"?: string | null
                  }
                  Update: {
                    "approved"?: boolean,"body_f"?: string | null,"body_m"?: string,"key"?: string,"source"?: string | null
                  }
                  Relationships: [

                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"enabled": boolean,"endpoint": string,"id": string,"last_sent_at": string | null,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"enabled"?: boolean,"endpoint": string,"id"?: string,"last_sent_at"?: string | null,"p256dh": string,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"enabled"?: boolean,"endpoint"?: string,"id"?: string,"last_sent_at"?: string | null,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"quran_read_positions": {
                  Row: {
                    "surah_number": number,"updated_at": string,"user_id": string,"verse_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "surah_number": number,"updated_at"?: string,"user_id": string,"verse_number": number
                  }
                  Update: {
                    "surah_number"?: number,"updated_at"?: string,"user_id"?: string,"verse_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quran_read_positions_surah_number_fkey"
      columns: ["surah_number"]
isOneToOne: false
      referencedRelation: "quran_surahs"
      referencedColumns: ["number"]
    },{
      foreignKeyName: "quran_read_positions_surah_number_verse_number_fkey"
      columns: ["surah_number","verse_number"]
isOneToOne: false
      referencedRelation: "quran_verses"
      referencedColumns: ["surah_number","verse_number"]
    },{
      foreignKeyName: "quran_read_positions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"quran_surahs": {
                  Row: {
                    "name_ar": string,"number": number,"verses_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "name_ar": string,"number": number,"verses_count": number
                  }
                  Update: {
                    "name_ar"?: string,"number"?: number,"verses_count"?: number
                  }
                  Relationships: [

                  ]
                },"quran_verses": {
                  Row: {
                    "approved": boolean,"surah_number": number,"text_uthmani": string,"verse_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"surah_number": number,"text_uthmani": string,"verse_number": number
                  }
                  Update: {
                    "approved"?: boolean,"surah_number"?: number,"text_uthmani"?: string,"verse_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quran_verses_surah_number_fkey"
      columns: ["surah_number"]
isOneToOne: false
      referencedRelation: "quran_surahs"
      referencedColumns: ["number"]
    }
                  ]
                },"reminder_deliveries": {
                  Row: {
                    "id": string,"kind": string,"sent_at": string,"subscription_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind": string,"sent_at"?: string,"subscription_id": string,"user_id": string
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"sent_at"?: string,"subscription_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminder_deliveries_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: false
      referencedRelation: "push_subscriptions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reminder_deliveries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_habits": {
                  Row: {
                    "active": boolean,"habit_id": string,"level": number,"started_on": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"habit_id": string,"level"?: number,"started_on"?: string,"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"habit_id"?: string,"level"?: number,"started_on"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_habits_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_habits_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"weekly_reviews": {
                  Row: {
                    "days_at_level": number,"days_kept": number,"decided_at": string,"decision": Database["public"]['Enums']["review_decision"],"habit_id": string,"user_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "days_at_level": number,"days_kept": number,"decided_at"?: string,"decision": Database["public"]['Enums']["review_decision"],"habit_id": string,"user_id": string,"week_start": string
                  }
                  Update: {
                    "days_at_level"?: number,"days_kept"?: number,"decided_at"?: string,"decision"?: Database["public"]['Enums']["review_decision"],"habit_id"?: string,"user_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "weekly_reviews_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "weekly_reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_set_member":
{ Args: { "p_group": string,"p_role": Database["public"]['Enums']["app_role"],"p_user": string }; Returns: undefined
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"fajr_ahead_share":
{ Args: { "p_day": string }; Returns: number
                           },
"goal_total":
{ Args: { "p_goal": string }; Returns: number
                           },
"group_race":
{ Args: { "p_week_start": string }; Returns: {
              "group_id": string,"group_name": string,"is_mine": boolean,"kept_share": number
            }[]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"local_today":
{ Args: { "p_user": string }; Returns: string
                           },
"mentor_group_summary":
{ Args: Record<PropertyKey, never>; Returns: {
              "active_habits": Json,"days_logged_last_14": number,"days_since_log": number,"display_name": string,"last_log_day": string,"user_id": string,"whatsapp": string
            }[]
                           },
"my_group_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           }
          }
          Enums: {
            "app_role": "participant"|"mentor"|"admin","gender": "male"|"female","prayer": "fajr"|"dhuhr"|"asr"|"maghrib"|"isha","prayer_status": "on_time"|"late"|"missed"|"jamaah"|"excused","review_decision": "up"|"stay"|"down"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "app_role": ["participant", "mentor", "admin"],"gender": ["male", "female"],"prayer": ["fajr", "dhuhr", "asr", "maghrib", "isha"],"prayer_status": ["on_time", "late", "missed", "jamaah", "excused"],"review_decision": ["up", "stay", "down"]
          }
        }
} as const
