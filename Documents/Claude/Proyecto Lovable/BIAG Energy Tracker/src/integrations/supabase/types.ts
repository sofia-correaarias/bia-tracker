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
      costos: {
        Row: {
          arranque_parada: number
          cnd_sic: number
          consumo_propio: number
          costo_representacion: number
          created_at: string
          fecha: string
          grupo: string
          id: string
          planta_nombre: string | null
          promotor: string
          publicado: boolean
          publicado_at: string | null
          updated_at: string
        }
        Insert: {
          arranque_parada?: number
          cnd_sic?: number
          consumo_propio?: number
          costo_representacion?: number
          created_at?: string
          fecha: string
          grupo?: string
          id?: string
          planta_nombre?: string | null
          promotor?: string
          publicado?: boolean
          publicado_at?: string | null
          updated_at?: string
        }
        Update: {
          arranque_parada?: number
          cnd_sic?: number
          consumo_propio?: number
          costo_representacion?: number
          created_at?: string
          fecha?: string
          grupo?: string
          id?: string
          planta_nombre?: string | null
          promotor?: string
          publicado?: boolean
          publicado_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      generacion: {
        Row: {
          created_at: string
          fecha_operacion: string | null
          fecha_reporte: string | null
          hora: number | null
          id: string
          kwh: number | null
          kwh_generados: number
          planta_id: string
          potencia_kw: number
          synced_at: string | null
          ts: string
        }
        Insert: {
          created_at?: string
          fecha_operacion?: string | null
          fecha_reporte?: string | null
          hora?: number | null
          id?: string
          kwh?: number | null
          kwh_generados?: number
          planta_id: string
          potencia_kw?: number
          synced_at?: string | null
          ts: string
        }
        Update: {
          created_at?: string
          fecha_operacion?: string | null
          fecha_reporte?: string | null
          hora?: number | null
          id?: string
          kwh?: number | null
          kwh_generados?: number
          planta_id?: string
          potencia_kw?: number
          synced_at?: string | null
          ts?: string
        }
        Relationships: [
          {
            foreignKeyName: "generacion_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_diaria"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "generacion_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_mensual"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "generacion_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "plantas"
            referencedColumns: ["id"]
          },
        ]
      }
      liquidaciones: {
        Row: {
          aprobado_en: string | null
          aprobado_por: string | null
          cantidad_kwh: number
          concepto: string
          created_at: string
          estado: string
          fecha: string
          generacion_real_kwh: number | null
          grupo: string
          id: string
          ipp_base: number
          ipp_facturacion: number
          kwh_total: number | null
          mes_base: string
          notas: string | null
          periodo: string | null
          planta_id: string | null
          promotor: string
          promotor_id: string | null
          tarifa_base: number
          tipo: string
          updated_at: string
          valor_ipp: number | null
          valor_total: number | null
        }
        Insert: {
          aprobado_en?: string | null
          aprobado_por?: string | null
          cantidad_kwh: number
          concepto?: string
          created_at?: string
          estado?: string
          fecha: string
          generacion_real_kwh?: number | null
          grupo?: string
          id?: string
          ipp_base: number
          ipp_facturacion: number
          kwh_total?: number | null
          mes_base: string
          notas?: string | null
          periodo?: string | null
          planta_id?: string | null
          promotor?: string
          promotor_id?: string | null
          tarifa_base: number
          tipo?: string
          updated_at?: string
          valor_ipp?: number | null
          valor_total?: number | null
        }
        Update: {
          aprobado_en?: string | null
          aprobado_por?: string | null
          cantidad_kwh?: number
          concepto?: string
          created_at?: string
          estado?: string
          fecha?: string
          generacion_real_kwh?: number | null
          grupo?: string
          id?: string
          ipp_base?: number
          ipp_facturacion?: number
          kwh_total?: number | null
          mes_base?: string
          notas?: string | null
          periodo?: string | null
          planta_id?: string | null
          promotor?: string
          promotor_id?: string | null
          tarifa_base?: number
          tipo?: string
          updated_at?: string
          valor_ipp?: number | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "liquidaciones_aprobado_por_fkey"
            columns: ["aprobado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liquidaciones_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_diaria"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "liquidaciones_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_mensual"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "liquidaciones_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "plantas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liquidaciones_promotor_id_fkey"
            columns: ["promotor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notificaciones: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          leida: boolean
          mensaje: string
          planta_id: string | null
          prioridad: string
          tipo: string
          titulo: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          leida?: boolean
          mensaje: string
          planta_id?: string | null
          prioridad?: string
          tipo: string
          titulo: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          leida?: boolean
          mensaje?: string
          planta_id?: string | null
          prioridad?: string
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_diaria"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "notificaciones_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_mensual"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "notificaciones_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "plantas"
            referencedColumns: ["id"]
          },
        ]
      }
      planta_carpetas: {
        Row: {
          created_at: string
          created_by: string | null
          es_default: boolean
          id: string
          nombre: string
          parent_id: string | null
          planta_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          es_default?: boolean
          id?: string
          nombre: string
          parent_id?: string | null
          planta_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          es_default?: boolean
          id?: string
          nombre?: string
          parent_id?: string | null
          planta_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "planta_carpetas_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "planta_carpetas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planta_carpetas_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_diaria"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "planta_carpetas_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "generacion_mensual"
            referencedColumns: ["planta_id"]
          },
          {
            foreignKeyName: "planta_carpetas_planta_id_fkey"
            columns: ["planta_id"]
            isOneToOne: false
            referencedRelation: "plantas"
            referencedColumns: ["id"]
          },
        ]
      }
      plantas: {
        Row: {
          capacidad_kw: number
          cgm: string | null
          codigo_sic: string | null
          created_at: string
          departamento: string | null
          estado: string
          fecha_conexion: string | null
          id: string
          latitud: number | null
          longitud: number | null
          municipio: string | null
          nombre: string
          nombre_sheet: string | null
          potencia_instalada_kw: number | null
          promotor: string
          promotor_id: string | null
          provincia: string | null
          tecnologia: string | null
          tipo: string
          ubicacion: string | null
          updated_at: string
        }
        Insert: {
          capacidad_kw?: number
          cgm?: string | null
          codigo_sic?: string | null
          created_at?: string
          departamento?: string | null
          estado?: string
          fecha_conexion?: string | null
          id?: string
          latitud?: number | null
          longitud?: number | null
          municipio?: string | null
          nombre: string
          nombre_sheet?: string | null
          potencia_instalada_kw?: number | null
          promotor: string
          promotor_id?: string | null
          provincia?: string | null
          tecnologia?: string | null
          tipo?: string
          ubicacion?: string | null
          updated_at?: string
        }
        Update: {
          capacidad_kw?: number
          cgm?: string | null
          codigo_sic?: string | null
          created_at?: string
          departamento?: string | null
          estado?: string
          fecha_conexion?: string | null
          id?: string
          latitud?: number | null
          longitud?: number | null
          municipio?: string | null
          nombre?: string
          nombre_sheet?: string | null
          potencia_instalada_kw?: number | null
          promotor?: string
          promotor_id?: string | null
          provincia?: string | null
          tecnologia?: string | null
          tipo?: string
          ubicacion?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantas_promotor_id_fkey"
            columns: ["promotor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          is_active: boolean
          organization_name: string | null
          role: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          is_active?: boolean
          organization_name?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          is_active?: boolean
          organization_name?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sync_log: {
        Row: {
          completado_en: string | null
          estado: string | null
          filas_insertadas: number | null
          filas_procesadas: number | null
          id: string
          iniciado_en: string | null
          mensaje_error: string | null
        }
        Insert: {
          completado_en?: string | null
          estado?: string | null
          filas_insertadas?: number | null
          filas_procesadas?: number | null
          id?: string
          iniciado_en?: string | null
          mensaje_error?: string | null
        }
        Update: {
          completado_en?: string | null
          estado?: string | null
          filas_insertadas?: number | null
          filas_procesadas?: number | null
          id?: string
          iniciado_en?: string | null
          mensaje_error?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      generacion_diaria: {
        Row: {
          departamento: string | null
          fecha_operacion: string | null
          horas_generando: number | null
          kwh_dia: number | null
          kwh_pico_hora: number | null
          planta: string | null
          planta_id: string | null
          promotor_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plantas_promotor_id_fkey"
            columns: ["promotor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      generacion_mensual: {
        Row: {
          kwh_mes: number | null
          mes: string | null
          planta: string | null
          planta_id: string | null
          promedio_3_meses_kwh: number | null
          promotor_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plantas_promotor_id_fkey"
            columns: ["promotor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      get_user_org: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active: { Args: { _user_id: string }; Returns: boolean }
      notify_preliquidacion: {
        Args: { _fecha: string; _promotor: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "promotor"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "promotor"],
    },
  },
} as const
