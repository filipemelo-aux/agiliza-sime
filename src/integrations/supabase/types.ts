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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      accounts_payable: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          created_by: string
          creditor_id: string | null
          creditor_name: string | null
          data_lancamento: string
          description: string
          due_date: string | null
          id: string
          notes: string | null
          paid_amount: number | null
          paid_at: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category_id?: string | null
          created_at?: string
          created_by: string
          creditor_id?: string | null
          creditor_name?: string | null
          data_lancamento?: string
          description: string
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_amount?: number | null
          paid_at?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          created_by?: string
          creditor_id?: string | null
          creditor_name?: string | null
          data_lancamento?: string
          description?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_amount?: number | null
          paid_at?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_payable_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_payable_creditor_id_fkey"
            columns: ["creditor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_payable_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      acerto_movimentos: {
        Row: {
          colaborador_id: string
          created_at: string
          id: string
          natureza: string
          origem_id: string
          origem_tipo: string
          parcelas_total: number | null
          periodo_inicio: string
          tenant_id: string
          valor_desconto: number | null
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          created_at?: string
          id?: string
          natureza: string
          origem_id: string
          origem_tipo: string
          parcelas_total?: number | null
          periodo_inicio: string
          tenant_id?: string
          valor_desconto?: number | null
        }
        Update: {
          colaborador_id?: string
          created_at?: string
          id?: string
          natureza?: string
          origem_id?: string
          origem_tipo?: string
          parcelas_total?: number | null
          periodo_inicio?: string
          tenant_id?: string
          valor_desconto?: number | null
        }
        Relationships: []
      }
      bank_reconciliation_item_links: {
        Row: {
          created_at: string
          id: string
          movimentacao_id: string
          reconciliation_item_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          movimentacao_id: string
          reconciliation_item_id: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          movimentacao_id?: string
          reconciliation_item_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_reconciliation_item_links_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_reconciliation_item_links_reconciliation_item_id_fkey"
            columns: ["reconciliation_item_id"]
            isOneToOne: false
            referencedRelation: "bank_reconciliation_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_reconciliation_item_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_reconciliation_items: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          details: Json | null
          fitid: string | null
          id: string
          matched_movimentacao_id: string | null
          reconciliation_id: string
          status: string
          tenant_id: string
          tipo: string
          transaction_date: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          details?: Json | null
          fitid?: string | null
          id?: string
          matched_movimentacao_id?: string | null
          reconciliation_id: string
          status?: string
          tenant_id?: string
          tipo: string
          transaction_date: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          details?: Json | null
          fitid?: string | null
          id?: string
          matched_movimentacao_id?: string | null
          reconciliation_id?: string
          status?: string
          tenant_id?: string
          tipo?: string
          transaction_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_reconciliation_items_matched_movimentacao_id_fkey"
            columns: ["matched_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_reconciliation_items_reconciliation_id_fkey"
            columns: ["reconciliation_id"]
            isOneToOne: false
            referencedRelation: "bank_reconciliations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_reconciliation_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_reconciliations: {
        Row: {
          account_id: string | null
          bank_name: string | null
          created_at: string
          created_by: string
          file_name: string
          id: string
          period_end: string | null
          period_start: string | null
          reconciled_items: number
          tenant_id: string
          total_items: number
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          bank_name?: string | null
          created_at?: string
          created_by: string
          file_name: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          reconciled_items?: number
          tenant_id?: string
          total_items?: number
        }
        Update: {
          account_id?: string | null
          bank_name?: string | null
          created_at?: string
          created_by?: string
          file_name?: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          reconciled_items?: number
          tenant_id?: string
          total_items?: number
        }
        Relationships: [
          {
            foreignKeyName: "bank_reconciliations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      boleto_titulos: {
        Row: {
          config_id: string
          conta_receber_id: string
          created_at: string
          id: string
          nosso_numero: number
          nosso_numero_dv: number
          primeira_remessa_nsa: number
          tenant_id: string
          ultima_remessa_nsa: number
        }
        ComputedFields: never
        Insert: {
          config_id: string
          conta_receber_id: string
          created_at?: string
          id?: string
          nosso_numero: number
          nosso_numero_dv: number
          primeira_remessa_nsa: number
          tenant_id?: string
          ultima_remessa_nsa: number
        }
        Update: {
          config_id?: string
          conta_receber_id?: string
          created_at?: string
          id?: string
          nosso_numero?: number
          nosso_numero_dv?: number
          primeira_remessa_nsa?: number
          tenant_id?: string
          ultima_remessa_nsa?: number
        }
        Relationships: [
          {
            foreignKeyName: "boleto_titulos_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "cobranca_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boleto_titulos_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: true
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boleto_titulos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cargas: {
        Row: {
          ativo: boolean
          chaves_nfe_ref: string[] | null
          cod_buonny: string | null
          cod_opentech: string | null
          created_at: string
          created_by: string
          destinatario_cnpj: string | null
          destinatario_nome: string | null
          id: string
          municipio_destino_nome: string | null
          municipio_origem_nome: string | null
          ncm: string | null
          observacoes: string | null
          peso_bruto: number
          produto_predominante: string
          remetente_cnpj: string | null
          remetente_nome: string | null
          sinonimos: string | null
          tenant_id: string
          tipo: string | null
          tolerancia_quebra: number | null
          uf_destino: string | null
          uf_origem: string | null
          unidade: string
          updated_at: string
          valor_carga: number
          valor_carga_averb: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          chaves_nfe_ref?: string[] | null
          cod_buonny?: string | null
          cod_opentech?: string | null
          created_at?: string
          created_by: string
          destinatario_cnpj?: string | null
          destinatario_nome?: string | null
          id?: string
          municipio_destino_nome?: string | null
          municipio_origem_nome?: string | null
          ncm?: string | null
          observacoes?: string | null
          peso_bruto?: number
          produto_predominante: string
          remetente_cnpj?: string | null
          remetente_nome?: string | null
          sinonimos?: string | null
          tenant_id?: string
          tipo?: string | null
          tolerancia_quebra?: number | null
          uf_destino?: string | null
          uf_origem?: string | null
          unidade?: string
          updated_at?: string
          valor_carga?: number
          valor_carga_averb?: number | null
        }
        Update: {
          ativo?: boolean
          chaves_nfe_ref?: string[] | null
          cod_buonny?: string | null
          cod_opentech?: string | null
          created_at?: string
          created_by?: string
          destinatario_cnpj?: string | null
          destinatario_nome?: string | null
          id?: string
          municipio_destino_nome?: string | null
          municipio_origem_nome?: string | null
          ncm?: string | null
          observacoes?: string | null
          peso_bruto?: number
          produto_predominante?: string
          remetente_cnpj?: string | null
          remetente_nome?: string | null
          sinonimos?: string | null
          tenant_id?: string
          tipo?: string | null
          tolerancia_quebra?: number | null
          uf_destino?: string | null
          uf_origem?: string | null
          unidade?: string
          updated_at?: string
          valor_carga?: number
          valor_carga_averb?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cargas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_of_accounts: {
        Row: {
          ativo: boolean
          centro_custo_default: string | null
          codigo: string
          conta_pai_id: string | null
          created_at: string
          empresa_id: string
          id: string
          nivel: number
          nome: string
          tenant_id: string
          tipo: string
          tipo_operacional: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          centro_custo_default?: string | null
          codigo: string
          conta_pai_id?: string | null
          created_at?: string
          empresa_id: string
          id?: string
          nivel?: number
          nome: string
          tenant_id?: string
          tipo: string
          tipo_operacional?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          centro_custo_default?: string | null
          codigo?: string
          conta_pai_id?: string | null
          created_at?: string
          empresa_id?: string
          id?: string
          nivel?: number
          nome?: string
          tenant_id?: string
          tipo?: string
          tipo_operacional?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chart_of_accounts_conta_pai_id_fkey"
            columns: ["conta_pai_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chart_of_accounts_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chart_of_accounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      check_layouts: {
        Row: {
          altura_folha_mm: number
          ativo: boolean
          banco_nome: string
          bom_para_x: number
          bom_para_y: number
          canhoto_bom_para_x: number
          canhoto_bom_para_y: number
          canhoto_data_x: number
          canhoto_data_y: number
          canhoto_favorecido_x: number
          canhoto_favorecido_y: number
          canhoto_favorecido2_x: number
          canhoto_favorecido2_y: number
          canhoto_referente_x: number
          canhoto_referente_y: number
          canhoto_valor_x: number
          canhoto_valor_y: number
          cidade_x: number
          cidade_y: number
          created_at: string
          cruzamento_altura_mm: number
          cruzamento_espaco_mm: number
          cruzamento_x: number
          cruzamento_y: number
          data_ano_x: number
          data_ano_y: number
          data_dia_x: number
          data_dia_y: number
          data_mes_x: number
          data_mes_y: number
          data_x: number
          data_y: number
          id: string
          largura_folha_mm: number
          nominal_x: number
          nominal_y: number
          tenant_id: string
          updated_at: string
          valor_extenso1_x: number
          valor_extenso1_y: number
          valor_extenso2_x: number
          valor_extenso2_y: number
          valor_numerico_x: number
          valor_numerico_y: number
        }
        ComputedFields: never
        Insert: {
          altura_folha_mm?: number
          ativo?: boolean
          banco_nome: string
          bom_para_x?: number
          bom_para_y?: number
          canhoto_bom_para_x?: number
          canhoto_bom_para_y?: number
          canhoto_data_x?: number
          canhoto_data_y?: number
          canhoto_favorecido_x?: number
          canhoto_favorecido_y?: number
          canhoto_favorecido2_x?: number
          canhoto_favorecido2_y?: number
          canhoto_referente_x?: number
          canhoto_referente_y?: number
          canhoto_valor_x?: number
          canhoto_valor_y?: number
          cidade_x?: number
          cidade_y?: number
          created_at?: string
          cruzamento_altura_mm?: number
          cruzamento_espaco_mm?: number
          cruzamento_x?: number
          cruzamento_y?: number
          data_ano_x?: number
          data_ano_y?: number
          data_dia_x?: number
          data_dia_y?: number
          data_mes_x?: number
          data_mes_y?: number
          data_x?: number
          data_y?: number
          id?: string
          largura_folha_mm?: number
          nominal_x?: number
          nominal_y?: number
          tenant_id?: string
          updated_at?: string
          valor_extenso1_x?: number
          valor_extenso1_y?: number
          valor_extenso2_x?: number
          valor_extenso2_y?: number
          valor_numerico_x?: number
          valor_numerico_y?: number
        }
        Update: {
          altura_folha_mm?: number
          ativo?: boolean
          banco_nome?: string
          bom_para_x?: number
          bom_para_y?: number
          canhoto_bom_para_x?: number
          canhoto_bom_para_y?: number
          canhoto_data_x?: number
          canhoto_data_y?: number
          canhoto_favorecido_x?: number
          canhoto_favorecido_y?: number
          canhoto_favorecido2_x?: number
          canhoto_favorecido2_y?: number
          canhoto_referente_x?: number
          canhoto_referente_y?: number
          canhoto_valor_x?: number
          canhoto_valor_y?: number
          cidade_x?: number
          cidade_y?: number
          created_at?: string
          cruzamento_altura_mm?: number
          cruzamento_espaco_mm?: number
          cruzamento_x?: number
          cruzamento_y?: number
          data_ano_x?: number
          data_ano_y?: number
          data_dia_x?: number
          data_dia_y?: number
          data_mes_x?: number
          data_mes_y?: number
          data_x?: number
          data_y?: number
          id?: string
          largura_folha_mm?: number
          nominal_x?: number
          nominal_y?: number
          tenant_id?: string
          updated_at?: string
          valor_extenso1_x?: number
          valor_extenso1_y?: number
          valor_extenso2_x?: number
          valor_extenso2_y?: number
          valor_numerico_x?: number
          valor_numerico_y?: number
        }
        Relationships: [
          {
            foreignKeyName: "check_layouts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cheque_expense_links: {
        Row: {
          cheque_id: string
          created_at: string
          expense_id: string
          id: string
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          cheque_id: string
          created_at?: string
          expense_id: string
          id?: string
          tenant_id?: string
          valor?: number
        }
        Update: {
          cheque_id?: string
          created_at?: string
          expense_id?: string
          id?: string
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "cheque_expense_links_cheque_id_fkey"
            columns: ["cheque_id"]
            isOneToOne: false
            referencedRelation: "cheques"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheque_expense_links_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheque_expense_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cheques: {
        Row: {
          banco_nome: string | null
          cidade: string | null
          conta_bancaria_id: string | null
          created_at: string
          created_by: string | null
          cruzado: boolean
          data_emissao: string
          data_pagamento: string | null
          data_vencimento: string | null
          empresa_id: string | null
          expense_id: string | null
          favorecido_id: string | null
          favorecido_nome: string
          freight_contract_id: string | null
          historico: string | null
          id: string
          imprimir_canhoto: boolean | null
          layout_id: string | null
          movimentacao_id: string | null
          numero_cheque: string | null
          observacoes: string | null
          plano_contas_id: string | null
          predatado: boolean
          status: string
          tenant_id: string
          updated_at: string
          valor: number
          vinculo_tipo: string
        }
        ComputedFields: never
        Insert: {
          banco_nome?: string | null
          cidade?: string | null
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          cruzado?: boolean
          data_emissao?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          empresa_id?: string | null
          expense_id?: string | null
          favorecido_id?: string | null
          favorecido_nome?: string
          freight_contract_id?: string | null
          historico?: string | null
          id?: string
          imprimir_canhoto?: boolean | null
          layout_id?: string | null
          movimentacao_id?: string | null
          numero_cheque?: string | null
          observacoes?: string | null
          plano_contas_id?: string | null
          predatado?: boolean
          status?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
          vinculo_tipo?: string
        }
        Update: {
          banco_nome?: string | null
          cidade?: string | null
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          cruzado?: boolean
          data_emissao?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          empresa_id?: string | null
          expense_id?: string | null
          favorecido_id?: string | null
          favorecido_nome?: string
          freight_contract_id?: string | null
          historico?: string | null
          id?: string
          imprimir_canhoto?: boolean | null
          layout_id?: string | null
          movimentacao_id?: string | null
          numero_cheque?: string | null
          observacoes?: string | null
          plano_contas_id?: string | null
          predatado?: boolean
          status?: string
          tenant_id?: string
          updated_at?: string
          valor?: number
          vinculo_tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "cheques_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_favorecido_id_fkey"
            columns: ["favorecido_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_freight_contract_id_fkey"
            columns: ["freight_contract_id"]
            isOneToOne: false
            referencedRelation: "freight_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_layout_id_fkey"
            columns: ["layout_id"]
            isOneToOne: false
            referencedRelation: "check_layouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_plano_contas_id_fkey"
            columns: ["plano_contas_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheques_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cobranca_configs: {
        Row: {
          aceite: string
          agencia: string
          agencia_dv: string
          ativo: boolean
          baixa_codigo: string
          baixa_dias: number | null
          banco_codigo: string
          banco_nome: string
          beneficiario_cnpj: string
          beneficiario_nome: string
          carteira: string
          codigo_beneficiario: string
          codigo_transmissao: string | null
          conta: string
          conta_bancaria_id: string | null
          conta_dv: string
          created_at: string
          empresa_id: string | null
          especie_titulo: string
          id: string
          juros_codigo: string
          juros_percentual: number
          layout: string
          modalidade: string
          multa_codigo: string
          multa_percentual: number
          nome: string
          protesto_codigo: string
          protesto_dias: number
          tenant_id: string
          ultimo_nosso_numero: number
          ultimo_nsa: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aceite?: string
          agencia: string
          agencia_dv?: string
          ativo?: boolean
          baixa_codigo?: string
          baixa_dias?: number | null
          banco_codigo?: string
          banco_nome?: string
          beneficiario_cnpj: string
          beneficiario_nome: string
          carteira?: string
          codigo_beneficiario: string
          codigo_transmissao?: string | null
          conta: string
          conta_bancaria_id?: string | null
          conta_dv?: string
          created_at?: string
          empresa_id?: string | null
          especie_titulo?: string
          id?: string
          juros_codigo?: string
          juros_percentual?: number
          layout?: string
          modalidade?: string
          multa_codigo?: string
          multa_percentual?: number
          nome?: string
          protesto_codigo?: string
          protesto_dias?: number
          tenant_id?: string
          ultimo_nosso_numero?: number
          ultimo_nsa?: number
          updated_at?: string
        }
        Update: {
          aceite?: string
          agencia?: string
          agencia_dv?: string
          ativo?: boolean
          baixa_codigo?: string
          baixa_dias?: number | null
          banco_codigo?: string
          banco_nome?: string
          beneficiario_cnpj?: string
          beneficiario_nome?: string
          carteira?: string
          codigo_beneficiario?: string
          codigo_transmissao?: string | null
          conta?: string
          conta_bancaria_id?: string | null
          conta_dv?: string
          created_at?: string
          empresa_id?: string | null
          especie_titulo?: string
          id?: string
          juros_codigo?: string
          juros_percentual?: number
          layout?: string
          modalidade?: string
          multa_codigo?: string
          multa_percentual?: number
          nome?: string
          protesto_codigo?: string
          protesto_dias?: number
          tenant_id?: string
          ultimo_nosso_numero?: number
          ultimo_nsa?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cobranca_configs_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranca_configs_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranca_configs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes: {
        Row: {
          colaborador_id: string
          created_at: string
          created_by: string
          data_referencia: string
          folha_pagamento_id: string | null
          id: string
          observacoes: string | null
          origem: Database["public"]["Enums"]["comissao_origem"]
          percentual: number | null
          referencia_id: string
          status: Database["public"]["Enums"]["comissao_status"]
          tenant_id: string
          tipo: Database["public"]["Enums"]["comissao_tipo"]
          updated_at: string
          valor_base: number
          valor_calculado: number
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          created_at?: string
          created_by: string
          data_referencia: string
          folha_pagamento_id?: string | null
          id?: string
          observacoes?: string | null
          origem: Database["public"]["Enums"]["comissao_origem"]
          percentual?: number | null
          referencia_id: string
          status?: Database["public"]["Enums"]["comissao_status"]
          tenant_id?: string
          tipo: Database["public"]["Enums"]["comissao_tipo"]
          updated_at?: string
          valor_base?: number
          valor_calculado?: number
        }
        Update: {
          colaborador_id?: string
          created_at?: string
          created_by?: string
          data_referencia?: string
          folha_pagamento_id?: string | null
          id?: string
          observacoes?: string | null
          origem?: Database["public"]["Enums"]["comissao_origem"]
          percentual?: number | null
          referencia_id?: string
          status?: Database["public"]["Enums"]["comissao_status"]
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["comissao_tipo"]
          updated_at?: string
          valor_base?: number
          valor_calculado?: number
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_bancarias: {
        Row: {
          agencia: string | null
          agencia_dv: string | null
          ativo: boolean
          banco: string | null
          banco_codigo: string | null
          conta: string | null
          conta_dv: string | null
          created_at: string
          empresa_id: string
          id: string
          nome: string
          saldo_inicial: number
          tenant_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          agencia_dv?: string | null
          ativo?: boolean
          banco?: string | null
          banco_codigo?: string | null
          conta?: string | null
          conta_dv?: string | null
          created_at?: string
          empresa_id: string
          id?: string
          nome: string
          saldo_inicial?: number
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          agencia?: string | null
          agencia_dv?: string | null
          ativo?: boolean
          banco?: string | null
          banco_codigo?: string | null
          conta?: string | null
          conta_dv?: string | null
          created_at?: string
          empresa_id?: string
          id?: string
          nome?: string
          saldo_inicial?: number
          tenant_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_bancarias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_bancarias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_receber: {
        Row: {
          cliente_id: string
          created_at: string
          data_lancamento: string
          data_recebimento: string | null
          data_vencimento: string
          empresa_id: string | null
          fatura_id: string
          forma_recebimento: string | null
          id: string
          status: Database["public"]["Enums"]["conta_receber_status"]
          tenant_id: string
          valor: number
          valor_recebido: number | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          data_lancamento?: string
          data_recebimento?: string | null
          data_vencimento: string
          empresa_id?: string | null
          fatura_id: string
          forma_recebimento?: string | null
          id?: string
          status?: Database["public"]["Enums"]["conta_receber_status"]
          tenant_id?: string
          valor?: number
          valor_recebido?: number | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          data_lancamento?: string
          data_recebimento?: string | null
          data_vencimento?: string
          empresa_id?: string | null
          fatura_id?: string
          forma_recebimento?: string | null
          id?: string
          status?: Database["public"]["Enums"]["conta_receber_status"]
          tenant_id?: string
          valor?: number
          valor_recebido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_fatura_id_fkey"
            columns: ["fatura_id"]
            isOneToOne: false
            referencedRelation: "faturas_recebimento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contingency_events: {
        Row: {
          created_at: string
          created_by: string | null
          detected_error: string | null
          documents_pending: number | null
          documents_resent: number | null
          establishment_id: string
          event_type: string
          id: string
          new_mode: string
          previous_mode: string
          reason: string | null
          resolved_at: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          detected_error?: string | null
          documents_pending?: number | null
          documents_resent?: number | null
          establishment_id: string
          event_type: string
          id?: string
          new_mode: string
          previous_mode?: string
          reason?: string | null
          resolved_at?: string | null
          tenant_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          detected_error?: string | null
          documents_pending?: number | null
          documents_resent?: number | null
          establishment_id?: string
          event_type?: string
          id?: string
          new_mode?: string
          previous_mode?: string
          reason?: string | null
          resolved_at?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contingency_events_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contingency_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_card_invoice_items: {
        Row: {
          amount: number
          centro_custo: string | null
          chave_nfe: string | null
          created_at: string
          description: string
          documento_fiscal_numero: string | null
          documento_fiscal_tipo: string | null
          empresa_id: string | null
          favorecido_id: string | null
          favorecido_nome: string | null
          fitid: string | null
          fornecedor_cnpj: string | null
          id: string
          ignored: boolean
          invoice_id: string
          itens_nota: Json | null
          observacoes: string | null
          origem_expense_id: string | null
          origem_installment_id: string | null
          origem_payment_id: string | null
          origem_tipo: string | null
          parcela_atual: number | null
          parcela_total: number | null
          parcelas_expandidas: boolean
          plano_contas_id: string | null
          posted_date: string
          tenant_id: string
          updated_at: string
          veiculo_id: string | null
          xml_original: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          centro_custo?: string | null
          chave_nfe?: string | null
          created_at?: string
          description: string
          documento_fiscal_numero?: string | null
          documento_fiscal_tipo?: string | null
          empresa_id?: string | null
          favorecido_id?: string | null
          favorecido_nome?: string | null
          fitid?: string | null
          fornecedor_cnpj?: string | null
          id?: string
          ignored?: boolean
          invoice_id: string
          itens_nota?: Json | null
          observacoes?: string | null
          origem_expense_id?: string | null
          origem_installment_id?: string | null
          origem_payment_id?: string | null
          origem_tipo?: string | null
          parcela_atual?: number | null
          parcela_total?: number | null
          parcelas_expandidas?: boolean
          plano_contas_id?: string | null
          posted_date: string
          tenant_id?: string
          updated_at?: string
          veiculo_id?: string | null
          xml_original?: string | null
        }
        Update: {
          amount?: number
          centro_custo?: string | null
          chave_nfe?: string | null
          created_at?: string
          description?: string
          documento_fiscal_numero?: string | null
          documento_fiscal_tipo?: string | null
          empresa_id?: string | null
          favorecido_id?: string | null
          favorecido_nome?: string | null
          fitid?: string | null
          fornecedor_cnpj?: string | null
          id?: string
          ignored?: boolean
          invoice_id?: string
          itens_nota?: Json | null
          observacoes?: string | null
          origem_expense_id?: string | null
          origem_installment_id?: string | null
          origem_payment_id?: string | null
          origem_tipo?: string | null
          parcela_atual?: number | null
          parcela_total?: number | null
          parcelas_expandidas?: boolean
          plano_contas_id?: string | null
          posted_date?: string
          tenant_id?: string
          updated_at?: string
          veiculo_id?: string | null
          xml_original?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_card_invoice_items_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoice_items_favorecido_id_fkey"
            columns: ["favorecido_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "credit_card_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoice_items_origem_expense_id_fkey"
            columns: ["origem_expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoice_items_plano_contas_id_fkey"
            columns: ["plano_contas_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoice_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoice_items_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_card_invoices: {
        Row: {
          bank_person_id: string | null
          card_name: string
          closing_date: string | null
          created_at: string
          created_by: string
          deleted_at: string | null
          due_date: string
          empresa_id: string | null
          expense_id: string | null
          id: string
          observacoes: string | null
          ofx_account_id: string | null
          ofx_bank_name: string | null
          ofx_file_name: string | null
          reference_label: string | null
          status: string
          tenant_id: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bank_person_id?: string | null
          card_name: string
          closing_date?: string | null
          created_at?: string
          created_by: string
          deleted_at?: string | null
          due_date: string
          empresa_id?: string | null
          expense_id?: string | null
          id?: string
          observacoes?: string | null
          ofx_account_id?: string | null
          ofx_bank_name?: string | null
          ofx_file_name?: string | null
          reference_label?: string | null
          status?: string
          tenant_id?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          bank_person_id?: string | null
          card_name?: string
          closing_date?: string | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          due_date?: string
          empresa_id?: string | null
          expense_id?: string | null
          id?: string
          observacoes?: string | null
          ofx_account_id?: string | null
          ofx_bank_name?: string | null
          ofx_file_name?: string | null
          reference_label?: string | null
          status?: string
          tenant_id?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_card_invoices_bank_person_id_fkey"
            columns: ["bank_person_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoices_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoices_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_card_invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ctes: {
        Row: {
          aliquota_icms: number
          apolice_numero: string | null
          averbacao_numero: string | null
          base_calculo_icms: number
          cbs_aliquota: number | null
          cbs_valor: number | null
          cfop: string
          chave_acesso: string | null
          chave_cte_subcontratacao: string | null
          chaves_nfe_ref: string[] | null
          componentes_frete: Json | null
          composicao_frete: Json | null
          contratado_documento: string | null
          contratado_id: string | null
          contratado_nome: string | null
          created_at: string
          created_by: string
          cst_icms: string
          cte_origem_id: string | null
          data_autorizacao: string | null
          data_carregamento: string | null
          data_emissao: string | null
          desconto: Json | null
          destinatario_cnpj: string | null
          destinatario_endereco: string | null
          destinatario_ie: string | null
          destinatario_municipio_ibge: string | null
          destinatario_nome: string
          destinatario_uf: string | null
          establishment_id: string
          exige_contrato_frete: boolean
          expedidor_cnpj: string | null
          expedidor_endereco: string | null
          expedidor_ie: string | null
          expedidor_municipio_ibge: string | null
          expedidor_nome: string | null
          expedidor_uf: string | null
          frete_minimo: Json | null
          gerar_previsao: boolean
          ibs_cbs_base_calculo: number | null
          ibs_cbs_class_trib: string | null
          ibs_cbs_cst: string | null
          ibs_mun_aliquota: number | null
          ibs_mun_valor: number | null
          ibs_uf_aliquota: number | null
          ibs_uf_valor: number | null
          id: string
          importado_xml: boolean
          ind_ie_toma: number | null
          info_quantidade: Json | null
          is_saldo_frete: boolean
          lotacao: boolean
          modal: string | null
          motivo_rejeicao: string | null
          motorista_id: string | null
          motorista_nome: string | null
          municipio_destino_ibge: string | null
          municipio_destino_nome: string | null
          municipio_envio_ibge: string | null
          municipio_envio_nome: string | null
          municipio_origem_ibge: string | null
          municipio_origem_nome: string | null
          natureza_operacao: string
          nfe_detalhes: NonNullable<Json>
          numero: number | null
          numero_eixos: number | null
          numero_interno: number | null
          observacoes: string | null
          outros_documentos: NonNullable<Json>
          pedido_numero: string | null
          percentual_reducao_bc: number
          peso_bruto: number | null
          placa_veiculo: string | null
          previsao_chegada: string | null
          previsao_saida: string | null
          produto_predominante: string | null
          protocolo_autorizacao: string | null
          reboque1_placa: string | null
          reboque2_placa: string | null
          recebedor_cnpj: string | null
          recebedor_endereco: string | null
          recebedor_ie: string | null
          recebedor_municipio_ibge: string | null
          recebedor_nome: string | null
          recebedor_uf: string | null
          remetente_cnpj: string | null
          remetente_endereco: string | null
          remetente_ie: string | null
          remetente_municipio_ibge: string | null
          remetente_nome: string
          remetente_uf: string | null
          retira: number | null
          rntrc: string | null
          seguradora_cnpj: string | null
          seguradora_nome: string | null
          seguro_responsavel: number | null
          serie: number
          status: string
          tenant_id: string
          tipo_carga: string | null
          tipo_talao: string
          tomador_cnpj: string | null
          tomador_endereco: string | null
          tomador_id: string | null
          tomador_ie: string | null
          tomador_municipio_ibge: string | null
          tomador_nome: string | null
          tomador_tipo: number | null
          tomador_uf: string | null
          tp_cte: number | null
          tp_serv: number | null
          uf_destino: string | null
          uf_envio: string | null
          uf_origem: string | null
          updated_at: string
          valor_carga: number
          valor_carga_averb: number | null
          valor_frete: number
          valor_icms: number
          valor_pedagio: number
          valor_receber: number | null
          valor_tonelada: number | null
          valor_total_tributos: number | null
          veiculo_id: string | null
          xml_autorizado: string | null
          xml_enviado: string | null
          fn_resolve_profile_for_cte_previsao: string | null
        }
        ComputedFields: "fn_resolve_profile_for_cte_previsao"
        Insert: {
          aliquota_icms?: number
          apolice_numero?: string | null
          averbacao_numero?: string | null
          base_calculo_icms?: number
          cbs_aliquota?: number | null
          cbs_valor?: number | null
          cfop?: string
          chave_acesso?: string | null
          chave_cte_subcontratacao?: string | null
          chaves_nfe_ref?: string[] | null
          componentes_frete?: Json | null
          composicao_frete?: Json | null
          contratado_documento?: string | null
          contratado_id?: string | null
          contratado_nome?: string | null
          created_at?: string
          created_by: string
          cst_icms?: string
          cte_origem_id?: string | null
          data_autorizacao?: string | null
          data_carregamento?: string | null
          data_emissao?: string | null
          desconto?: Json | null
          destinatario_cnpj?: string | null
          destinatario_endereco?: string | null
          destinatario_ie?: string | null
          destinatario_municipio_ibge?: string | null
          destinatario_nome: string
          destinatario_uf?: string | null
          establishment_id: string
          exige_contrato_frete?: boolean
          expedidor_cnpj?: string | null
          expedidor_endereco?: string | null
          expedidor_ie?: string | null
          expedidor_municipio_ibge?: string | null
          expedidor_nome?: string | null
          expedidor_uf?: string | null
          frete_minimo?: Json | null
          gerar_previsao?: boolean
          ibs_cbs_base_calculo?: number | null
          ibs_cbs_class_trib?: string | null
          ibs_cbs_cst?: string | null
          ibs_mun_aliquota?: number | null
          ibs_mun_valor?: number | null
          ibs_uf_aliquota?: number | null
          ibs_uf_valor?: number | null
          id?: string
          importado_xml?: boolean
          ind_ie_toma?: number | null
          info_quantidade?: Json | null
          is_saldo_frete?: boolean
          lotacao?: boolean
          modal?: string | null
          motivo_rejeicao?: string | null
          motorista_id?: string | null
          motorista_nome?: string | null
          municipio_destino_ibge?: string | null
          municipio_destino_nome?: string | null
          municipio_envio_ibge?: string | null
          municipio_envio_nome?: string | null
          municipio_origem_ibge?: string | null
          municipio_origem_nome?: string | null
          natureza_operacao?: string
          nfe_detalhes?: NonNullable<Json>
          numero?: number | null
          numero_eixos?: number | null
          numero_interno?: number | null
          observacoes?: string | null
          outros_documentos?: NonNullable<Json>
          pedido_numero?: string | null
          percentual_reducao_bc?: number
          peso_bruto?: number | null
          placa_veiculo?: string | null
          previsao_chegada?: string | null
          previsao_saida?: string | null
          produto_predominante?: string | null
          protocolo_autorizacao?: string | null
          reboque1_placa?: string | null
          reboque2_placa?: string | null
          recebedor_cnpj?: string | null
          recebedor_endereco?: string | null
          recebedor_ie?: string | null
          recebedor_municipio_ibge?: string | null
          recebedor_nome?: string | null
          recebedor_uf?: string | null
          remetente_cnpj?: string | null
          remetente_endereco?: string | null
          remetente_ie?: string | null
          remetente_municipio_ibge?: string | null
          remetente_nome: string
          remetente_uf?: string | null
          retira?: number | null
          rntrc?: string | null
          seguradora_cnpj?: string | null
          seguradora_nome?: string | null
          seguro_responsavel?: number | null
          serie?: number
          status?: string
          tenant_id?: string
          tipo_carga?: string | null
          tipo_talao?: string
          tomador_cnpj?: string | null
          tomador_endereco?: string | null
          tomador_id?: string | null
          tomador_ie?: string | null
          tomador_municipio_ibge?: string | null
          tomador_nome?: string | null
          tomador_tipo?: number | null
          tomador_uf?: string | null
          tp_cte?: number | null
          tp_serv?: number | null
          uf_destino?: string | null
          uf_envio?: string | null
          uf_origem?: string | null
          updated_at?: string
          valor_carga?: number
          valor_carga_averb?: number | null
          valor_frete?: number
          valor_icms?: number
          valor_pedagio?: number
          valor_receber?: number | null
          valor_tonelada?: number | null
          valor_total_tributos?: number | null
          veiculo_id?: string | null
          xml_autorizado?: string | null
          xml_enviado?: string | null
        }
        Update: {
          aliquota_icms?: number
          apolice_numero?: string | null
          averbacao_numero?: string | null
          base_calculo_icms?: number
          cbs_aliquota?: number | null
          cbs_valor?: number | null
          cfop?: string
          chave_acesso?: string | null
          chave_cte_subcontratacao?: string | null
          chaves_nfe_ref?: string[] | null
          componentes_frete?: Json | null
          composicao_frete?: Json | null
          contratado_documento?: string | null
          contratado_id?: string | null
          contratado_nome?: string | null
          created_at?: string
          created_by?: string
          cst_icms?: string
          cte_origem_id?: string | null
          data_autorizacao?: string | null
          data_carregamento?: string | null
          data_emissao?: string | null
          desconto?: Json | null
          destinatario_cnpj?: string | null
          destinatario_endereco?: string | null
          destinatario_ie?: string | null
          destinatario_municipio_ibge?: string | null
          destinatario_nome?: string
          destinatario_uf?: string | null
          establishment_id?: string
          exige_contrato_frete?: boolean
          expedidor_cnpj?: string | null
          expedidor_endereco?: string | null
          expedidor_ie?: string | null
          expedidor_municipio_ibge?: string | null
          expedidor_nome?: string | null
          expedidor_uf?: string | null
          frete_minimo?: Json | null
          gerar_previsao?: boolean
          ibs_cbs_base_calculo?: number | null
          ibs_cbs_class_trib?: string | null
          ibs_cbs_cst?: string | null
          ibs_mun_aliquota?: number | null
          ibs_mun_valor?: number | null
          ibs_uf_aliquota?: number | null
          ibs_uf_valor?: number | null
          id?: string
          importado_xml?: boolean
          ind_ie_toma?: number | null
          info_quantidade?: Json | null
          is_saldo_frete?: boolean
          lotacao?: boolean
          modal?: string | null
          motivo_rejeicao?: string | null
          motorista_id?: string | null
          motorista_nome?: string | null
          municipio_destino_ibge?: string | null
          municipio_destino_nome?: string | null
          municipio_envio_ibge?: string | null
          municipio_envio_nome?: string | null
          municipio_origem_ibge?: string | null
          municipio_origem_nome?: string | null
          natureza_operacao?: string
          nfe_detalhes?: NonNullable<Json>
          numero?: number | null
          numero_eixos?: number | null
          numero_interno?: number | null
          observacoes?: string | null
          outros_documentos?: NonNullable<Json>
          pedido_numero?: string | null
          percentual_reducao_bc?: number
          peso_bruto?: number | null
          placa_veiculo?: string | null
          previsao_chegada?: string | null
          previsao_saida?: string | null
          produto_predominante?: string | null
          protocolo_autorizacao?: string | null
          reboque1_placa?: string | null
          reboque2_placa?: string | null
          recebedor_cnpj?: string | null
          recebedor_endereco?: string | null
          recebedor_ie?: string | null
          recebedor_municipio_ibge?: string | null
          recebedor_nome?: string | null
          recebedor_uf?: string | null
          remetente_cnpj?: string | null
          remetente_endereco?: string | null
          remetente_ie?: string | null
          remetente_municipio_ibge?: string | null
          remetente_nome?: string
          remetente_uf?: string | null
          retira?: number | null
          rntrc?: string | null
          seguradora_cnpj?: string | null
          seguradora_nome?: string | null
          seguro_responsavel?: number | null
          serie?: number
          status?: string
          tenant_id?: string
          tipo_carga?: string | null
          tipo_talao?: string
          tomador_cnpj?: string | null
          tomador_endereco?: string | null
          tomador_id?: string | null
          tomador_ie?: string | null
          tomador_municipio_ibge?: string | null
          tomador_nome?: string | null
          tomador_tipo?: number | null
          tomador_uf?: string | null
          tp_cte?: number | null
          tp_serv?: number | null
          uf_destino?: string | null
          uf_envio?: string | null
          uf_origem?: string | null
          updated_at?: string
          valor_carga?: number
          valor_carga_averb?: number | null
          valor_frete?: number
          valor_icms?: number
          valor_pedagio?: number
          valor_receber?: number | null
          valor_tonelada?: number | null
          valor_total_tributos?: number | null
          veiculo_id?: string | null
          xml_autorizado?: string | null
          xml_enviado?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ctes_contratado_id_fkey"
            columns: ["contratado_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ctes_cte_origem_id_fkey"
            columns: ["cte_origem_id"]
            isOneToOne: false
            referencedRelation: "ctes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ctes_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ctes_motorista_id_fkey"
            columns: ["motorista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ctes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ctes_tomador_id_fkey"
            columns: ["tomador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ctes_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      descontos_folha: {
        Row: {
          adiantamento_origem_id: string | null
          colaborador_id: string
          created_at: string
          created_by: string
          data_original: string | null
          data_referencia: string
          descricao: string | null
          folha_pagamento_id: string | null
          id: string
          parcela_numero: number | null
          parcelas_total: number | null
          plano_desconto_id: string | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["desconto_folha_tipo"]
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          adiantamento_origem_id?: string | null
          colaborador_id: string
          created_at?: string
          created_by: string
          data_original?: string | null
          data_referencia: string
          descricao?: string | null
          folha_pagamento_id?: string | null
          id?: string
          parcela_numero?: number | null
          parcelas_total?: number | null
          plano_desconto_id?: string | null
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["desconto_folha_tipo"]
          updated_at?: string
          valor?: number
        }
        Update: {
          adiantamento_origem_id?: string | null
          colaborador_id?: string
          created_at?: string
          created_by?: string
          data_original?: string | null
          data_referencia?: string
          descricao?: string | null
          folha_pagamento_id?: string | null
          id?: string
          parcela_numero?: number | null
          parcelas_total?: number | null
          plano_desconto_id?: string | null
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["desconto_folha_tipo"]
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "descontos_folha_adiantamento_origem_id_fkey"
            columns: ["adiantamento_origem_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descontos_folha_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descontos_folha_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      despesa_rateio_veiculos: {
        Row: {
          card_item_id: string | null
          created_at: string
          created_by: string | null
          expense_id: string | null
          id: string
          observacao: string | null
          percentual: number | null
          tenant_id: string
          updated_at: string
          valor_rateado: number
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          card_item_id?: string | null
          created_at?: string
          created_by?: string | null
          expense_id?: string | null
          id?: string
          observacao?: string | null
          percentual?: number | null
          tenant_id?: string
          updated_at?: string
          valor_rateado?: number
          veiculo_id: string
        }
        Update: {
          card_item_id?: string | null
          created_at?: string
          created_by?: string | null
          expense_id?: string | null
          id?: string
          observacao?: string | null
          percentual?: number | null
          tenant_id?: string
          updated_at?: string
          valor_rateado?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "despesa_rateio_veiculos_card_item_id_fkey"
            columns: ["card_item_id"]
            isOneToOne: false
            referencedRelation: "credit_card_invoice_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "despesa_rateio_veiculos_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "despesa_rateio_veiculos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "despesa_rateio_veiculos_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_documents: {
        Row: {
          cnh_category: string | null
          cnh_expiry: string | null
          cnh_number: string | null
          cpf: string | null
          created_at: string
          id: string
          tenant_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cnh_category?: string | null
          cnh_expiry?: string | null
          cnh_number?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          tenant_id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cnh_category?: string | null
          cnh_expiry?: string | null
          cnh_number?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_portal_access: {
        Row: {
          ativo: boolean
          auth_user_id: string
          cpf: string
          created_at: string
          id: string
          profile_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          auth_user_id: string
          cpf: string
          created_at?: string
          id?: string
          profile_id: string
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          auth_user_id?: string
          cpf?: string
          created_at?: string
          id?: string
          profile_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_portal_access_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_portal_access_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_portal_settings: {
        Row: {
          reimbursement_accounts: NonNullable<Json>
          reimbursement_reasons: NonNullable<Json>
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          reimbursement_accounts?: NonNullable<Json>
          reimbursement_reasons?: NonNullable<Json>
          tenant_id: string
          updated_at?: string
        }
        Update: {
          reimbursement_accounts?: NonNullable<Json>
          reimbursement_reasons?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_portal_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_services: {
        Row: {
          assigned_by: string | null
          created_at: string
          id: string
          service_type: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          service_type: string
          tenant_id?: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          service_type?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_services_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      establishment_certificates: {
        Row: {
          certificate_id: string
          created_at: string
          establishment_id: string
          id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          certificate_id: string
          created_at?: string
          establishment_id: string
          id?: string
          tenant_id?: string
        }
        Update: {
          certificate_id?: string
          created_at?: string
          establishment_id?: string
          id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "establishment_certificates_certificate_id_fkey"
            columns: ["certificate_id"]
            isOneToOne: false
            referencedRelation: "fiscal_certificates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "establishment_certificates_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "establishment_certificates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      establishment_secrets: {
        Row: {
          created_at: string
          establishment_id: string
          focus_nfe_token_homologation: string | null
          focus_nfe_token_production: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          establishment_id: string
          focus_nfe_token_homologation?: string | null
          focus_nfe_token_production?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          establishment_id?: string
          focus_nfe_token_homologation?: string | null
          focus_nfe_token_production?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "establishment_secrets_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: true
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "establishment_secrets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_group_items: {
        Row: {
          created_at: string
          grupo_expense_id: string
          id: string
          original_expense_id: string
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grupo_expense_id: string
          id?: string
          original_expense_id: string
          tenant_id?: string
          valor?: number
        }
        Update: {
          created_at?: string
          grupo_expense_id?: string
          id?: string
          original_expense_id?: string
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "expense_group_items_grupo_expense_id_fkey"
            columns: ["grupo_expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_group_items_original_expense_id_fkey"
            columns: ["original_expense_id"]
            isOneToOne: true
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_group_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_installments: {
        Row: {
          boleto_url: string | null
          created_at: string
          data_vencimento: string
          expense_id: string
          id: string
          numero_parcela: number
          status: string
          tenant_id: string
          total_parcelas: number | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          boleto_url?: string | null
          created_at?: string
          data_vencimento: string
          expense_id: string
          id?: string
          numero_parcela?: number
          status?: string
          tenant_id?: string
          total_parcelas?: number | null
          valor?: number
        }
        Update: {
          boleto_url?: string | null
          created_at?: string
          data_vencimento?: string
          expense_id?: string
          id?: string
          numero_parcela?: number
          status?: string
          tenant_id?: string
          total_parcelas?: number | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "expense_installments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_items: {
        Row: {
          cfop: string | null
          codigo: string | null
          created_at: string
          descricao: string
          destinado_estoque: boolean
          expense_id: string
          id: string
          ncm: string | null
          quantidade: number
          stock_item_id: string | null
          tenant_id: string
          unidade: string | null
          valor_total: number
          valor_unitario: number
          veiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          descricao: string
          destinado_estoque?: boolean
          expense_id: string
          id?: string
          ncm?: string | null
          quantidade?: number
          stock_item_id?: string | null
          tenant_id?: string
          unidade?: string | null
          valor_total?: number
          valor_unitario?: number
          veiculo_id?: string | null
        }
        Update: {
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          descricao?: string
          destinado_estoque?: boolean
          expense_id?: string
          id?: string
          ncm?: string | null
          quantidade?: number
          stock_item_id?: string | null
          tenant_id?: string
          unidade?: string | null
          valor_total?: number
          valor_unitario?: number
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expense_items_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_items_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: false
            referencedRelation: "stock_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_items_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_maintenance_items: {
        Row: {
          created_at: string
          descricao: string
          expense_id: string
          id: string
          quantidade: number
          tenant_id: string
          tipo: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          expense_id: string
          id?: string
          quantidade?: number
          tenant_id?: string
          tipo?: string
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          created_at?: string
          descricao?: string
          expense_id?: string
          id?: string
          quantidade?: number
          tenant_id?: string
          tipo?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "expense_maintenance_items_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_maintenance_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_payments: {
        Row: {
          conta_bancaria_id: string | null
          created_at: string
          created_by: string
          data_pagamento: string
          desconto: number
          expense_id: string
          forma_pagamento: string
          id: string
          installment_id: string | null
          juros: number
          lote_id: string | null
          observacoes: string | null
          reembolso_folha_item_id: string | null
          skip_cashflow: boolean
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          conta_bancaria_id?: string | null
          created_at?: string
          created_by: string
          data_pagamento?: string
          desconto?: number
          expense_id: string
          forma_pagamento?: string
          id?: string
          installment_id?: string | null
          juros?: number
          lote_id?: string | null
          observacoes?: string | null
          reembolso_folha_item_id?: string | null
          skip_cashflow?: boolean
          tenant_id?: string
          valor?: number
        }
        Update: {
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string
          data_pagamento?: string
          desconto?: number
          expense_id?: string
          forma_pagamento?: string
          id?: string
          installment_id?: string | null
          juros?: number
          lote_id?: string | null
          observacoes?: string | null
          reembolso_folha_item_id?: string | null
          skip_cashflow?: boolean
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "expense_payments_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "expense_installments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_reembolso_folha_item_id_fkey"
            columns: ["reembolso_folha_item_id"]
            isOneToOne: false
            referencedRelation: "folhas_pagamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          afeta_caixa: boolean
          categoria_financeira_id: string | null
          centro_custo: Database["public"]["Enums"]["cost_center"]
          chave_nfe: string | null
          comprovante_url: string | null
          conta_financeira_id: string | null
          contrato_id: string | null
          created_at: string
          created_by: string
          data_competencia: string | null
          data_emissao: string
          data_pagamento: string | null
          data_vencimento: string | null
          deleted_at: string | null
          descricao: string
          documento_fiscal_importado: boolean
          documento_fiscal_numero: string | null
          empresa_id: string
          favorecido_id: string | null
          favorecido_nome: string | null
          forma_pagamento: string | null
          fornecedor_cnpj: string | null
          fornecedor_mecanica: string | null
          id: string
          is_reembolso: boolean
          km_atual: number | null
          litros: number | null
          motorista_id: string | null
          numero_cheque: string | null
          numero_multa: string | null
          observacoes: string | null
          origem: Database["public"]["Enums"]["expense_origin"]
          plano_contas_id: string | null
          portal_anexo_path: string | null
          portal_revisado_em: string | null
          portal_status: string | null
          proxima_manutencao_km: number | null
          reembolso_colaborador_id: string | null
          reembolso_colaborador_nome: string | null
          reembolso_folha_item_id: string | null
          sefaz_status: string | null
          status: Database["public"]["Enums"]["expense_status"]
          tempo_parado: string | null
          tenant_id: string
          tipo_despesa: Database["public"]["Enums"]["expense_type"]
          tipo_manutencao: string | null
          unidade_id: string | null
          updated_at: string
          valor_pago: number
          valor_total: number
          veiculo_id: string | null
          veiculo_placa: string | null
          xml_original: string | null
        }
        ComputedFields: never
        Insert: {
          afeta_caixa?: boolean
          categoria_financeira_id?: string | null
          centro_custo?: Database["public"]["Enums"]["cost_center"]
          chave_nfe?: string | null
          comprovante_url?: string | null
          conta_financeira_id?: string | null
          contrato_id?: string | null
          created_at?: string
          created_by: string
          data_competencia?: string | null
          data_emissao?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          deleted_at?: string | null
          descricao: string
          documento_fiscal_importado?: boolean
          documento_fiscal_numero?: string | null
          empresa_id: string
          favorecido_id?: string | null
          favorecido_nome?: string | null
          forma_pagamento?: string | null
          fornecedor_cnpj?: string | null
          fornecedor_mecanica?: string | null
          id?: string
          is_reembolso?: boolean
          km_atual?: number | null
          litros?: number | null
          motorista_id?: string | null
          numero_cheque?: string | null
          numero_multa?: string | null
          observacoes?: string | null
          origem?: Database["public"]["Enums"]["expense_origin"]
          plano_contas_id?: string | null
          portal_anexo_path?: string | null
          portal_revisado_em?: string | null
          portal_status?: string | null
          proxima_manutencao_km?: number | null
          reembolso_colaborador_id?: string | null
          reembolso_colaborador_nome?: string | null
          reembolso_folha_item_id?: string | null
          sefaz_status?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          tempo_parado?: string | null
          tenant_id?: string
          tipo_despesa?: Database["public"]["Enums"]["expense_type"]
          tipo_manutencao?: string | null
          unidade_id?: string | null
          updated_at?: string
          valor_pago?: number
          valor_total?: number
          veiculo_id?: string | null
          veiculo_placa?: string | null
          xml_original?: string | null
        }
        Update: {
          afeta_caixa?: boolean
          categoria_financeira_id?: string | null
          centro_custo?: Database["public"]["Enums"]["cost_center"]
          chave_nfe?: string | null
          comprovante_url?: string | null
          conta_financeira_id?: string | null
          contrato_id?: string | null
          created_at?: string
          created_by?: string
          data_competencia?: string | null
          data_emissao?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          deleted_at?: string | null
          descricao?: string
          documento_fiscal_importado?: boolean
          documento_fiscal_numero?: string | null
          empresa_id?: string
          favorecido_id?: string | null
          favorecido_nome?: string | null
          forma_pagamento?: string | null
          fornecedor_cnpj?: string | null
          fornecedor_mecanica?: string | null
          id?: string
          is_reembolso?: boolean
          km_atual?: number | null
          litros?: number | null
          motorista_id?: string | null
          numero_cheque?: string | null
          numero_multa?: string | null
          observacoes?: string | null
          origem?: Database["public"]["Enums"]["expense_origin"]
          plano_contas_id?: string | null
          portal_anexo_path?: string | null
          portal_revisado_em?: string | null
          portal_status?: string | null
          proxima_manutencao_km?: number | null
          reembolso_colaborador_id?: string | null
          reembolso_colaborador_nome?: string | null
          reembolso_folha_item_id?: string | null
          sefaz_status?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          tempo_parado?: string | null
          tenant_id?: string
          tipo_despesa?: Database["public"]["Enums"]["expense_type"]
          tipo_manutencao?: string | null
          unidade_id?: string | null
          updated_at?: string
          valor_pago?: number
          valor_total?: number
          veiculo_id?: string | null
          veiculo_placa?: string | null
          xml_original?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_categoria_financeira_id_fkey"
            columns: ["categoria_financeira_id"]
            isOneToOne: false
            referencedRelation: "financial_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "harvest_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_favorecido_id_fkey"
            columns: ["favorecido_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_motorista_id_fkey"
            columns: ["motorista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_plano_contas_id_fkey"
            columns: ["plano_contas_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_reembolso_colaborador_id_fkey"
            columns: ["reembolso_colaborador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_reembolso_folha_item_id_fkey"
            columns: ["reembolso_folha_item_id"]
            isOneToOne: false
            referencedRelation: "folhas_pagamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      fatura_previsoes: {
        Row: {
          created_at: string
          fatura_id: string
          id: string
          previsao_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fatura_id: string
          id?: string
          previsao_id: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          fatura_id?: string
          id?: string
          previsao_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fatura_previsoes_fatura_id_fkey"
            columns: ["fatura_id"]
            isOneToOne: false
            referencedRelation: "faturas_recebimento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fatura_previsoes_previsao_id_fkey"
            columns: ["previsao_id"]
            isOneToOne: true
            referencedRelation: "previsoes_recebimento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fatura_previsoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      faturas_recebimento: {
        Row: {
          cliente_id: string
          created_at: string
          data_emissao: string
          data_vencimento_base: string | null
          empresa_id: string | null
          forma_pagamento: string | null
          id: string
          intervalo_dias: number
          num_parcelas: number
          numero: number
          observacoes: string | null
          parcelas_custom: Json | null
          status: Database["public"]["Enums"]["fatura_status"]
          tenant_id: string
          valor_acrescimo: number
          valor_desconto: number
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          data_emissao?: string
          data_vencimento_base?: string | null
          empresa_id?: string | null
          forma_pagamento?: string | null
          id?: string
          intervalo_dias?: number
          num_parcelas?: number
          numero?: number
          observacoes?: string | null
          parcelas_custom?: Json | null
          status?: Database["public"]["Enums"]["fatura_status"]
          tenant_id?: string
          valor_acrescimo?: number
          valor_desconto?: number
          valor_total?: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          data_emissao?: string
          data_vencimento_base?: string | null
          empresa_id?: string | null
          forma_pagamento?: string | null
          id?: string
          intervalo_dias?: number
          num_parcelas?: number
          numero?: number
          observacoes?: string | null
          parcelas_custom?: Json | null
          status?: Database["public"]["Enums"]["fatura_status"]
          tenant_id?: string
          valor_acrescimo?: number
          valor_desconto?: number
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "faturas_recebimento_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faturas_recebimento_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faturas_recebimento_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_categories: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          plano_contas_id: string | null
          tenant_id: string
          tipo_operacional: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          plano_contas_id?: string | null
          tenant_id?: string
          tipo_operacional?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          plano_contas_id?: string | null
          tenant_id?: string
          tipo_operacional?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_categories_plano_contas_id_fkey"
            columns: ["plano_contas_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_certificates: {
        Row: {
          ativo: boolean
          caminho_storage: string
          cnpj: string | null
          created_at: string
          focus_sync_message: string | null
          focus_sync_status: string | null
          focus_synced_at: string | null
          id: string
          nome: string
          senha_criptografada: string
          tenant_id: string
          titular: string | null
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          caminho_storage: string
          cnpj?: string | null
          created_at?: string
          focus_sync_message?: string | null
          focus_sync_status?: string | null
          focus_synced_at?: string | null
          id?: string
          nome: string
          senha_criptografada: string
          tenant_id?: string
          titular?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          ativo?: boolean
          caminho_storage?: string
          cnpj?: string | null
          created_at?: string
          focus_sync_message?: string | null
          focus_sync_status?: string | null
          focus_synced_at?: string | null
          id?: string
          nome?: string
          senha_criptografada?: string
          tenant_id?: string
          titular?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_certificates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_establishments: {
        Row: {
          active: boolean | null
          ambiente: string | null
          apolice_numero: string | null
          cnpj: string
          codigo_municipio_ibge: string | null
          contingency_activated_at: string | null
          contingency_justification: string | null
          contingency_mode: string | null
          contingency_protocol: string | null
          created_at: string | null
          descricao: string | null
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_logradouro: string | null
          endereco_municipio: string | null
          endereco_numero: string | null
          endereco_uf: string | null
          fiscal_settings_id: string | null
          id: string
          inscricao_estadual: string | null
          nome_fantasia: string | null
          profile_id: string | null
          razao_social: string
          rntrc: string | null
          seguradora_cnpj: string | null
          seguradora_nome: string | null
          serie_cte: number | null
          serie_mdfe: number | null
          tenant_id: string
          type: Database["public"]["Enums"]["establishment_type"]
          ultimo_numero_contrato_frete: number
          ultimo_numero_cte: number | null
          ultimo_numero_cte_servico: number
          ultimo_numero_mdfe: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          ambiente?: string | null
          apolice_numero?: string | null
          cnpj: string
          codigo_municipio_ibge?: string | null
          contingency_activated_at?: string | null
          contingency_justification?: string | null
          contingency_mode?: string | null
          contingency_protocol?: string | null
          created_at?: string | null
          descricao?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_logradouro?: string | null
          endereco_municipio?: string | null
          endereco_numero?: string | null
          endereco_uf?: string | null
          fiscal_settings_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          nome_fantasia?: string | null
          profile_id?: string | null
          razao_social: string
          rntrc?: string | null
          seguradora_cnpj?: string | null
          seguradora_nome?: string | null
          serie_cte?: number | null
          serie_mdfe?: number | null
          tenant_id?: string
          type?: Database["public"]["Enums"]["establishment_type"]
          ultimo_numero_contrato_frete?: number
          ultimo_numero_cte?: number | null
          ultimo_numero_cte_servico?: number
          ultimo_numero_mdfe?: number | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          ambiente?: string | null
          apolice_numero?: string | null
          cnpj?: string
          codigo_municipio_ibge?: string | null
          contingency_activated_at?: string | null
          contingency_justification?: string | null
          contingency_mode?: string | null
          contingency_protocol?: string | null
          created_at?: string | null
          descricao?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_logradouro?: string | null
          endereco_municipio?: string | null
          endereco_numero?: string | null
          endereco_uf?: string | null
          fiscal_settings_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          nome_fantasia?: string | null
          profile_id?: string | null
          razao_social?: string
          rntrc?: string | null
          seguradora_cnpj?: string | null
          seguradora_nome?: string | null
          serie_cte?: number | null
          serie_mdfe?: number | null
          tenant_id?: string
          type?: Database["public"]["Enums"]["establishment_type"]
          ultimo_numero_contrato_frete?: number
          ultimo_numero_cte?: number | null
          ultimo_numero_cte_servico?: number
          ultimo_numero_mdfe?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_establishments_fiscal_settings_id_fkey"
            columns: ["fiscal_settings_id"]
            isOneToOne: false
            referencedRelation: "fiscal_settings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_establishments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_establishments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_logs: {
        Row: {
          action: string
          ambiente: string | null
          attempt: number | null
          cnpj_emissor: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          establishment_id: string | null
          id: string
          queue_job_id: string | null
          response_time_ms: number | null
          sefaz_code: string | null
          sefaz_message: string | null
          sefaz_url: string | null
          tenant_id: string
          uf: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          ambiente?: string | null
          attempt?: number | null
          cnpj_emissor?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          establishment_id?: string | null
          id?: string
          queue_job_id?: string | null
          response_time_ms?: number | null
          sefaz_code?: string | null
          sefaz_message?: string | null
          sefaz_url?: string | null
          tenant_id?: string
          uf?: string | null
          user_id: string
        }
        Update: {
          action?: string
          ambiente?: string | null
          attempt?: number | null
          cnpj_emissor?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          establishment_id?: string | null
          id?: string
          queue_job_id?: string | null
          response_time_ms?: number | null
          sefaz_code?: string | null
          sefaz_message?: string | null
          sefaz_url?: string | null
          tenant_id?: string
          uf?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_logs_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_queue: {
        Row: {
          attempts: number
          completed_at: string | null
          contingency_mode: string | null
          created_at: string
          created_by: string
          entity_id: string
          error_message: string | null
          establishment_id: string | null
          id: string
          job_type: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_retry_at: string | null
          original_job_id: string | null
          payload: NonNullable<Json>
          requires_resend: boolean | null
          result: Json | null
          started_at: string | null
          status: string
          tenant_id: string
          timeout_seconds: number
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          contingency_mode?: string | null
          created_at?: string
          created_by: string
          entity_id: string
          error_message?: string | null
          establishment_id?: string | null
          id?: string
          job_type: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          original_job_id?: string | null
          payload?: NonNullable<Json>
          requires_resend?: boolean | null
          result?: Json | null
          started_at?: string | null
          status?: string
          tenant_id?: string
          timeout_seconds?: number
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          contingency_mode?: string | null
          created_at?: string
          created_by?: string
          entity_id?: string
          error_message?: string | null
          establishment_id?: string | null
          id?: string
          job_type?: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          original_job_id?: string | null
          payload?: NonNullable<Json>
          requires_resend?: boolean | null
          result?: Json | null
          started_at?: string | null
          status?: string
          tenant_id?: string
          timeout_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_queue_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_queue_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_settings: {
        Row: {
          ambiente: string
          certificado_a1_path: string | null
          cnpj: string
          codigo_municipio_ibge: string | null
          created_at: string
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_logradouro: string | null
          endereco_municipio: string | null
          endereco_numero: string | null
          endereco_uf: string | null
          id: string
          inscricao_estadual: string
          nome_fantasia: string | null
          razao_social: string
          regime_tributario: string
          senha_certificado_encrypted: string | null
          serie_cte: number
          serie_mdfe: number
          tenant_id: string
          uf_emissao: string
          ultimo_numero_cte: number
          ultimo_numero_mdfe: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          certificado_a1_path?: string | null
          cnpj: string
          codigo_municipio_ibge?: string | null
          created_at?: string
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_logradouro?: string | null
          endereco_municipio?: string | null
          endereco_numero?: string | null
          endereco_uf?: string | null
          id?: string
          inscricao_estadual: string
          nome_fantasia?: string | null
          razao_social: string
          regime_tributario?: string
          senha_certificado_encrypted?: string | null
          serie_cte?: number
          serie_mdfe?: number
          tenant_id?: string
          uf_emissao?: string
          ultimo_numero_cte?: number
          ultimo_numero_mdfe?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          ambiente?: string
          certificado_a1_path?: string | null
          cnpj?: string
          codigo_municipio_ibge?: string | null
          created_at?: string
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_logradouro?: string | null
          endereco_municipio?: string | null
          endereco_numero?: string | null
          endereco_uf?: string | null
          id?: string
          inscricao_estadual?: string
          nome_fantasia?: string | null
          razao_social?: string
          regime_tributario?: string
          senha_certificado_encrypted?: string | null
          serie_cte?: number
          serie_mdfe?: number
          tenant_id?: string
          uf_emissao?: string
          ultimo_numero_cte?: number
          ultimo_numero_mdfe?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fleet_debt_auto_config: {
        Row: {
          acting_user_id: string | null
          enabled: boolean
          last_run_date: string | null
          last_run_summary: Json | null
          manual_run_date: string | null
          tenant_id: string
          ufs: string[]
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          acting_user_id?: string | null
          enabled?: boolean
          last_run_date?: string | null
          last_run_summary?: Json | null
          manual_run_date?: string | null
          tenant_id?: string
          ufs?: string[]
          updated_at?: string
          weekday?: number
        }
        Update: {
          acting_user_id?: string | null
          enabled?: boolean
          last_run_date?: string | null
          last_run_summary?: Json | null
          manual_run_date?: string | null
          tenant_id?: string
          ufs?: string[]
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "fleet_debt_auto_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      folhas_pagamento: {
        Row: {
          confirmada_em: string | null
          confirmada_por: string | null
          created_at: string
          created_by: string
          data_emissao: string
          data_fim: string | null
          data_inicio: string | null
          data_vencimento: string
          empresa_id: string
          id: string
          mes_referencia: string
          observacoes: string | null
          status: Database["public"]["Enums"]["folha_status"]
          tenant_id: string
          tipo_periodo: string
          total_adiantamentos: number
          total_base: number
          total_comissoes: number
          total_descontos: number
          total_liquido: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmada_em?: string | null
          confirmada_por?: string | null
          created_at?: string
          created_by: string
          data_emissao: string
          data_fim?: string | null
          data_inicio?: string | null
          data_vencimento: string
          empresa_id: string
          id?: string
          mes_referencia: string
          observacoes?: string | null
          status?: Database["public"]["Enums"]["folha_status"]
          tenant_id?: string
          tipo_periodo?: string
          total_adiantamentos?: number
          total_base?: number
          total_comissoes?: number
          total_descontos?: number
          total_liquido?: number
          updated_at?: string
        }
        Update: {
          confirmada_em?: string | null
          confirmada_por?: string | null
          created_at?: string
          created_by?: string
          data_emissao?: string
          data_fim?: string | null
          data_inicio?: string | null
          data_vencimento?: string
          empresa_id?: string
          id?: string
          mes_referencia?: string
          observacoes?: string | null
          status?: Database["public"]["Enums"]["folha_status"]
          tenant_id?: string
          tipo_periodo?: string
          total_adiantamentos?: number
          total_base?: number
          total_comissoes?: number
          total_descontos?: number
          total_liquido?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "folhas_pagamento_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      folhas_pagamento_itens: {
        Row: {
          adiantamento_expense_ids: string[]
          adiantamentos: number
          colaborador_id: string
          colaborador_nome: string
          comissao_ids: string[]
          comissoes: number
          created_at: string
          desconto_ids: string[]
          descontos: number
          expense_id: string | null
          folha_id: string
          id: string
          liquido: number
          reembolso_expense_ids: string[]
          reembolsos: number
          salario_base: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adiantamento_expense_ids?: string[]
          adiantamentos?: number
          colaborador_id: string
          colaborador_nome: string
          comissao_ids?: string[]
          comissoes?: number
          created_at?: string
          desconto_ids?: string[]
          descontos?: number
          expense_id?: string | null
          folha_id: string
          id?: string
          liquido?: number
          reembolso_expense_ids?: string[]
          reembolsos?: number
          salario_base?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          adiantamento_expense_ids?: string[]
          adiantamentos?: number
          colaborador_id?: string
          colaborador_nome?: string
          comissao_ids?: string[]
          comissoes?: number
          created_at?: string
          desconto_ids?: string[]
          descontos?: number
          expense_id?: string | null
          folha_id?: string
          id?: string
          liquido?: number
          reembolso_expense_ids?: string[]
          reembolsos?: number
          salario_base?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "folhas_pagamento_itens_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folhas_pagamento_itens_folha_id_fkey"
            columns: ["folha_id"]
            isOneToOne: false
            referencedRelation: "folhas_pagamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folhas_pagamento_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      freight_applications: {
        Row: {
          applied_at: string
          cte_number: string | null
          discharge_proof_sent_at: string | null
          discharge_proof_status: string | null
          discharge_proof_url: string | null
          freight_id: string
          id: string
          loading_order_sent_at: string | null
          loading_order_url: string | null
          loading_proof_sent_at: string | null
          loading_proof_url: string | null
          payment_completed_at: string | null
          payment_receipt_url: string | null
          payment_status: string | null
          status: string
          tenant_id: string
          user_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          cte_number?: string | null
          discharge_proof_sent_at?: string | null
          discharge_proof_status?: string | null
          discharge_proof_url?: string | null
          freight_id: string
          id?: string
          loading_order_sent_at?: string | null
          loading_order_url?: string | null
          loading_proof_sent_at?: string | null
          loading_proof_url?: string | null
          payment_completed_at?: string | null
          payment_receipt_url?: string | null
          payment_status?: string | null
          status?: string
          tenant_id?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          applied_at?: string
          cte_number?: string | null
          discharge_proof_sent_at?: string | null
          discharge_proof_status?: string | null
          discharge_proof_url?: string | null
          freight_id?: string
          id?: string
          loading_order_sent_at?: string | null
          loading_order_url?: string | null
          loading_proof_sent_at?: string | null
          loading_proof_url?: string | null
          payment_completed_at?: string | null
          payment_receipt_url?: string | null
          payment_status?: string | null
          status?: string
          tenant_id?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "freight_applications_freight_id_fkey"
            columns: ["freight_id"]
            isOneToOne: false
            referencedRelation: "freights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_applications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_applications_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      freight_contracts: {
        Row: {
          contratado_documento: string | null
          contratado_id: string | null
          contratado_nome: string
          contratado_tipo: string
          created_at: string
          created_by: string | null
          cte_id: string
          data_contrato: string
          data_vencimento_saldo: string | null
          establishment_id: string | null
          expense_id: string | null
          forma_pagamento: string | null
          id: string
          motorista_cpf: string | null
          motorista_id: string | null
          motorista_nome: string | null
          municipio_destino: string | null
          municipio_origem: string | null
          natureza_carga: string | null
          numero: number
          numero_cheque: string | null
          observacoes: string | null
          peso_kg: number
          placa_veiculo: string | null
          saldo_expense_id: string | null
          saldo_forma_pagamento: string
          tenant_id: string
          tipo_pagamento: string
          uf_destino: string | null
          uf_origem: string | null
          updated_at: string
          valor_adiantamento: number
          valor_saldo: number
          valor_tonelada: number
          valor_total: number
          vehicle_id: string | null
          veiculo_modelo: string | null
        }
        ComputedFields: never
        Insert: {
          contratado_documento?: string | null
          contratado_id?: string | null
          contratado_nome: string
          contratado_tipo?: string
          created_at?: string
          created_by?: string | null
          cte_id: string
          data_contrato?: string
          data_vencimento_saldo?: string | null
          establishment_id?: string | null
          expense_id?: string | null
          forma_pagamento?: string | null
          id?: string
          motorista_cpf?: string | null
          motorista_id?: string | null
          motorista_nome?: string | null
          municipio_destino?: string | null
          municipio_origem?: string | null
          natureza_carga?: string | null
          numero: number
          numero_cheque?: string | null
          observacoes?: string | null
          peso_kg?: number
          placa_veiculo?: string | null
          saldo_expense_id?: string | null
          saldo_forma_pagamento?: string
          tenant_id?: string
          tipo_pagamento?: string
          uf_destino?: string | null
          uf_origem?: string | null
          updated_at?: string
          valor_adiantamento?: number
          valor_saldo?: number
          valor_tonelada?: number
          valor_total?: number
          vehicle_id?: string | null
          veiculo_modelo?: string | null
        }
        Update: {
          contratado_documento?: string | null
          contratado_id?: string | null
          contratado_nome?: string
          contratado_tipo?: string
          created_at?: string
          created_by?: string | null
          cte_id?: string
          data_contrato?: string
          data_vencimento_saldo?: string | null
          establishment_id?: string | null
          expense_id?: string | null
          forma_pagamento?: string | null
          id?: string
          motorista_cpf?: string | null
          motorista_id?: string | null
          motorista_nome?: string | null
          municipio_destino?: string | null
          municipio_origem?: string | null
          natureza_carga?: string | null
          numero?: number
          numero_cheque?: string | null
          observacoes?: string | null
          peso_kg?: number
          placa_veiculo?: string | null
          saldo_expense_id?: string | null
          saldo_forma_pagamento?: string
          tenant_id?: string
          tipo_pagamento?: string
          uf_destino?: string | null
          uf_origem?: string | null
          updated_at?: string
          valor_adiantamento?: number
          valor_saldo?: number
          valor_tonelada?: number
          valor_total?: number
          vehicle_id?: string | null
          veiculo_modelo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "freight_contracts_contratado_id_fkey"
            columns: ["contratado_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_contracts_cte_id_fkey"
            columns: ["cte_id"]
            isOneToOne: true
            referencedRelation: "ctes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_contracts_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_contracts_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_contracts_motorista_id_fkey"
            columns: ["motorista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_contracts_saldo_expense_id_fkey"
            columns: ["saldo_expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_contracts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "freight_contracts_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      freights: {
        Row: {
          cargo_type: string
          company_name: string
          created_at: string
          delivery_date: string | null
          description: string | null
          destination_city: string
          destination_state: string
          distance_km: number | null
          id: string
          origin_city: string
          origin_state: string
          pickup_date: string
          required_vehicle_type:
            | Database["public"]["Enums"]["vehicle_type"]
            | null
          status: Database["public"]["Enums"]["freight_status"]
          tenant_id: string
          updated_at: string
          value_brl: number
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          cargo_type: string
          company_name: string
          created_at?: string
          delivery_date?: string | null
          description?: string | null
          destination_city: string
          destination_state: string
          distance_km?: number | null
          id?: string
          origin_city: string
          origin_state: string
          pickup_date: string
          required_vehicle_type?:
            | Database["public"]["Enums"]["vehicle_type"]
            | null
          status?: Database["public"]["Enums"]["freight_status"]
          tenant_id?: string
          updated_at?: string
          value_brl: number
          weight_kg: number
        }
        Update: {
          cargo_type?: string
          company_name?: string
          created_at?: string
          delivery_date?: string | null
          description?: string | null
          destination_city?: string
          destination_state?: string
          distance_km?: number | null
          id?: string
          origin_city?: string
          origin_state?: string
          pickup_date?: string
          required_vehicle_type?:
            | Database["public"]["Enums"]["vehicle_type"]
            | null
          status?: Database["public"]["Enums"]["freight_status"]
          tenant_id?: string
          updated_at?: string
          value_brl?: number
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "freights_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_orders: {
        Row: {
          created_at: string
          created_by: string
          email_sent_at: string | null
          email_sent_to: string | null
          establishment_id: string
          fill_mode: string
          fuel_type: string
          id: string
          liters: number | null
          notes: string | null
          order_number: number
          requester_name: string
          requester_user_id: string
          status: string
          supplier_id: string | null
          supplier_name: string
          tenant_id: string
          updated_at: string
          vehicle_id: string | null
          vehicle_plate: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          email_sent_at?: string | null
          email_sent_to?: string | null
          establishment_id: string
          fill_mode?: string
          fuel_type: string
          id?: string
          liters?: number | null
          notes?: string | null
          order_number?: number
          requester_name: string
          requester_user_id: string
          status?: string
          supplier_id?: string | null
          supplier_name: string
          tenant_id?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_plate: string
        }
        Update: {
          created_at?: string
          created_by?: string
          email_sent_at?: string | null
          email_sent_to?: string | null
          establishment_id?: string
          fill_mode?: string
          fuel_type?: string
          id?: string
          liters?: number | null
          notes?: string | null
          order_number?: number
          requester_name?: string
          requester_user_id?: string
          status?: string
          supplier_id?: string | null
          supplier_name?: string
          tenant_id?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_plate?: string
        }
        Relationships: [
          {
            foreignKeyName: "fuel_orders_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_orders_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      fuelings: {
        Row: {
          arla_litros: number | null
          arla_valor_litro: number | null
          arla_valor_total: number | null
          created_at: string
          created_by: string
          data_abastecimento: string
          deleted_at: string | null
          empresa_id: string
          expense_id: string | null
          forma_pagamento: string
          fornecedor_id: string | null
          id: string
          km_atual: number | null
          motorista_id: string | null
          observacoes: string | null
          oleo_litros: number | null
          oleo_valor_litro: number | null
          oleo_valor_total: number | null
          posto_combustivel: string | null
          quantidade_litros: number
          status_faturamento: string
          tenant_id: string
          tipo_combustivel: string
          updated_at: string
          valor_por_litro: number
          valor_total: number
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          arla_litros?: number | null
          arla_valor_litro?: number | null
          arla_valor_total?: number | null
          created_at?: string
          created_by: string
          data_abastecimento?: string
          deleted_at?: string | null
          empresa_id: string
          expense_id?: string | null
          forma_pagamento?: string
          fornecedor_id?: string | null
          id?: string
          km_atual?: number | null
          motorista_id?: string | null
          observacoes?: string | null
          oleo_litros?: number | null
          oleo_valor_litro?: number | null
          oleo_valor_total?: number | null
          posto_combustivel?: string | null
          quantidade_litros?: number
          status_faturamento?: string
          tenant_id?: string
          tipo_combustivel?: string
          updated_at?: string
          valor_por_litro?: number
          valor_total?: number
          veiculo_id: string
        }
        Update: {
          arla_litros?: number | null
          arla_valor_litro?: number | null
          arla_valor_total?: number | null
          created_at?: string
          created_by?: string
          data_abastecimento?: string
          deleted_at?: string | null
          empresa_id?: string
          expense_id?: string | null
          forma_pagamento?: string
          fornecedor_id?: string | null
          id?: string
          km_atual?: number | null
          motorista_id?: string | null
          observacoes?: string | null
          oleo_litros?: number | null
          oleo_valor_litro?: number | null
          oleo_valor_total?: number | null
          posto_combustivel?: string | null
          quantidade_litros?: number
          status_faturamento?: string
          tenant_id?: string
          tipo_combustivel?: string
          updated_at?: string
          valor_por_litro?: number
          valor_total?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fuelings_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuelings_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuelings_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuelings_motorista_id_fkey"
            columns: ["motorista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuelings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuelings_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      harvest_assignments: {
        Row: {
          company_daily_value: number | null
          company_discounts: Json | null
          created_at: string
          daily_value: number | null
          discounts: Json | null
          end_date: string | null
          harvest_job_id: string
          id: string
          start_date: string
          status: string
          tenant_id: string
          user_id: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_daily_value?: number | null
          company_discounts?: Json | null
          created_at?: string
          daily_value?: number | null
          discounts?: Json | null
          end_date?: string | null
          harvest_job_id: string
          id?: string
          start_date?: string
          status?: string
          tenant_id?: string
          user_id: string
          vehicle_id?: string | null
        }
        Update: {
          company_daily_value?: number | null
          company_discounts?: Json | null
          created_at?: string
          daily_value?: number | null
          discounts?: Json | null
          end_date?: string | null
          harvest_job_id?: string
          id?: string
          start_date?: string
          status?: string
          tenant_id?: string
          user_id?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "harvest_assignments_harvest_job_id_fkey"
            columns: ["harvest_job_id"]
            isOneToOne: false
            referencedRelation: "harvest_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "harvest_assignments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "harvest_assignments_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      harvest_jobs: {
        Row: {
          client_id: string | null
          created_at: string
          created_by: string | null
          farm_name: string
          harvest_period_end: string | null
          harvest_period_start: string
          id: string
          location: string
          monthly_value: number
          notes: string | null
          payment_closing_day: number
          payment_value: number
          status: string
          tenant_id: string
          total_third_party_vehicles: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          farm_name: string
          harvest_period_end?: string | null
          harvest_period_start: string
          id?: string
          location: string
          monthly_value?: number
          notes?: string | null
          payment_closing_day?: number
          payment_value?: number
          status?: string
          tenant_id?: string
          total_third_party_vehicles?: number
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          farm_name?: string
          harvest_period_end?: string | null
          harvest_period_start?: string
          id?: string
          location?: string
          monthly_value?: number
          notes?: string | null
          payment_closing_day?: number
          payment_value?: number
          status?: string
          tenant_id?: string
          total_third_party_vehicles?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "harvest_jobs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "harvest_jobs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      harvest_payments: {
        Row: {
          created_at: string
          created_by: string
          filter_context: string
          harvest_job_id: string
          id: string
          notes: string | null
          period_end: string
          period_start: string
          tenant_id: string
          total_amount: number
          total_expected: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          filter_context?: string
          harvest_job_id: string
          id?: string
          notes?: string | null
          period_end: string
          period_start: string
          tenant_id?: string
          total_amount?: number
          total_expected?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          filter_context?: string
          harvest_job_id?: string
          id?: string
          notes?: string | null
          period_end?: string
          period_start?: string
          tenant_id?: string
          total_amount?: number
          total_expected?: number
        }
        Relationships: [
          {
            foreignKeyName: "harvest_payments_harvest_job_id_fkey"
            columns: ["harvest_job_id"]
            isOneToOne: false
            referencedRelation: "harvest_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "harvest_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenances: {
        Row: {
          created_at: string
          created_by: string
          custo_total: number
          data_manutencao: string
          data_proxima_manutencao: string | null
          descricao: string
          expense_id: string | null
          fornecedor: string | null
          id: string
          nfse_expense_id: string | null
          odometro: number
          proxima_manutencao_km: number | null
          status: string
          tenant_id: string
          tipo_manutencao: string
          updated_at: string
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          custo_total?: number
          data_manutencao?: string
          data_proxima_manutencao?: string | null
          descricao?: string
          expense_id?: string | null
          fornecedor?: string | null
          id?: string
          nfse_expense_id?: string | null
          odometro?: number
          proxima_manutencao_km?: number | null
          status?: string
          tenant_id?: string
          tipo_manutencao?: string
          updated_at?: string
          veiculo_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          custo_total?: number
          data_manutencao?: string
          data_proxima_manutencao?: string | null
          descricao?: string
          expense_id?: string | null
          fornecedor?: string | null
          id?: string
          nfse_expense_id?: string | null
          odometro?: number
          proxima_manutencao_km?: number | null
          status?: string
          tenant_id?: string
          tipo_manutencao?: string
          updated_at?: string
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenances_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenances_nfse_expense_id_fkey"
            columns: ["nfse_expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenances_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenances_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      mdfe: {
        Row: {
          apolice_numero: string | null
          averbacao_numero: string | null
          cep_carregamento: string | null
          cep_descarregamento: string | null
          chave_acesso: string | null
          chaves_cte_terceiros: string[] | null
          ciot_documento: string | null
          ciot_numero: string | null
          condutores_extras: Json | null
          conferente: string | null
          contratado_documento: string | null
          contratado_id: string | null
          contratado_nome: string | null
          coord_carregamento: string | null
          coord_descarregamento: string | null
          created_at: string
          created_by: string
          cte_ids: string[] | null
          data_autorizacao: string | null
          data_emissao: string | null
          data_encerramento: string | null
          data_saida: string | null
          establishment_id: string
          id: string
          km_inicial: number | null
          lista_ctes: string[] | null
          motivo_rejeicao: string | null
          motorista_cpf: string | null
          motorista_id: string | null
          motorista_nome: string | null
          municipio_carregamento_ibge: string | null
          municipio_carregamento_nome: string | null
          municipio_descarregamento_ibge: string | null
          municipio_descarregamento_nome: string | null
          ncm: string | null
          numero: number | null
          observacoes: string | null
          pagamento_manual: Json | null
          peso_total: number | null
          placa_veiculo: string
          produto_predominante: string | null
          protocolo_autorizacao: string | null
          protocolo_encerramento: string | null
          quantidade_total: number | null
          reboque1_placa: string | null
          reboque2_placa: string | null
          rntrc: string | null
          seguradora_cnpj: string | null
          seguradora_nome: string | null
          serie: number
          status: string
          tenant_id: string
          tipo_carga: string | null
          tipo_manifesto: string
          uf_carregamento: string | null
          uf_descarregamento: string | null
          ufs_percurso: string[] | null
          updated_at: string
          vale_pedagio: Json | null
          valor_total: number | null
          veiculo_id: string | null
          xml_autorizado: string | null
          xml_enviado: string | null
        }
        ComputedFields: never
        Insert: {
          apolice_numero?: string | null
          averbacao_numero?: string | null
          cep_carregamento?: string | null
          cep_descarregamento?: string | null
          chave_acesso?: string | null
          chaves_cte_terceiros?: string[] | null
          ciot_documento?: string | null
          ciot_numero?: string | null
          condutores_extras?: Json | null
          conferente?: string | null
          contratado_documento?: string | null
          contratado_id?: string | null
          contratado_nome?: string | null
          coord_carregamento?: string | null
          coord_descarregamento?: string | null
          created_at?: string
          created_by: string
          cte_ids?: string[] | null
          data_autorizacao?: string | null
          data_emissao?: string | null
          data_encerramento?: string | null
          data_saida?: string | null
          establishment_id: string
          id?: string
          km_inicial?: number | null
          lista_ctes?: string[] | null
          motivo_rejeicao?: string | null
          motorista_cpf?: string | null
          motorista_id?: string | null
          motorista_nome?: string | null
          municipio_carregamento_ibge?: string | null
          municipio_carregamento_nome?: string | null
          municipio_descarregamento_ibge?: string | null
          municipio_descarregamento_nome?: string | null
          ncm?: string | null
          numero?: number | null
          observacoes?: string | null
          pagamento_manual?: Json | null
          peso_total?: number | null
          placa_veiculo: string
          produto_predominante?: string | null
          protocolo_autorizacao?: string | null
          protocolo_encerramento?: string | null
          quantidade_total?: number | null
          reboque1_placa?: string | null
          reboque2_placa?: string | null
          rntrc?: string | null
          seguradora_cnpj?: string | null
          seguradora_nome?: string | null
          serie?: number
          status?: string
          tenant_id?: string
          tipo_carga?: string | null
          tipo_manifesto?: string
          uf_carregamento?: string | null
          uf_descarregamento?: string | null
          ufs_percurso?: string[] | null
          updated_at?: string
          vale_pedagio?: Json | null
          valor_total?: number | null
          veiculo_id?: string | null
          xml_autorizado?: string | null
          xml_enviado?: string | null
        }
        Update: {
          apolice_numero?: string | null
          averbacao_numero?: string | null
          cep_carregamento?: string | null
          cep_descarregamento?: string | null
          chave_acesso?: string | null
          chaves_cte_terceiros?: string[] | null
          ciot_documento?: string | null
          ciot_numero?: string | null
          condutores_extras?: Json | null
          conferente?: string | null
          contratado_documento?: string | null
          contratado_id?: string | null
          contratado_nome?: string | null
          coord_carregamento?: string | null
          coord_descarregamento?: string | null
          created_at?: string
          created_by?: string
          cte_ids?: string[] | null
          data_autorizacao?: string | null
          data_emissao?: string | null
          data_encerramento?: string | null
          data_saida?: string | null
          establishment_id?: string
          id?: string
          km_inicial?: number | null
          lista_ctes?: string[] | null
          motivo_rejeicao?: string | null
          motorista_cpf?: string | null
          motorista_id?: string | null
          motorista_nome?: string | null
          municipio_carregamento_ibge?: string | null
          municipio_carregamento_nome?: string | null
          municipio_descarregamento_ibge?: string | null
          municipio_descarregamento_nome?: string | null
          ncm?: string | null
          numero?: number | null
          observacoes?: string | null
          pagamento_manual?: Json | null
          peso_total?: number | null
          placa_veiculo?: string
          produto_predominante?: string | null
          protocolo_autorizacao?: string | null
          protocolo_encerramento?: string | null
          quantidade_total?: number | null
          reboque1_placa?: string | null
          reboque2_placa?: string | null
          rntrc?: string | null
          seguradora_cnpj?: string | null
          seguradora_nome?: string | null
          serie?: number
          status?: string
          tenant_id?: string
          tipo_carga?: string | null
          tipo_manifesto?: string
          uf_carregamento?: string | null
          uf_descarregamento?: string | null
          ufs_percurso?: string[] | null
          updated_at?: string
          vale_pedagio?: Json | null
          valor_total?: number | null
          veiculo_id?: string | null
          xml_autorizado?: string | null
          xml_enviado?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mdfe_contratado_id_fkey"
            columns: ["contratado_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mdfe_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mdfe_motorista_id_fkey"
            columns: ["motorista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mdfe_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mdfe_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes_bancarias: {
        Row: {
          conta_bancaria_id: string | null
          created_at: string
          data_movimentacao: string
          descricao: string | null
          empresa_id: string | null
          id: string
          lote_id: string | null
          origem: string
          origem_id: string
          plano_contas_id: string | null
          tenant_id: string
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          conta_bancaria_id?: string | null
          created_at?: string
          data_movimentacao: string
          descricao?: string | null
          empresa_id?: string | null
          id?: string
          lote_id?: string | null
          origem: string
          origem_id: string
          plano_contas_id?: string | null
          tenant_id?: string
          tipo: string
          valor: number
        }
        Update: {
          conta_bancaria_id?: string | null
          created_at?: string
          data_movimentacao?: string
          descricao?: string | null
          empresa_id?: string | null
          id?: string
          lote_id?: string | null
          origem?: string
          origem_id?: string
          plano_contas_id?: string | null
          tenant_id?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_bancarias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_bancarias_plano_contas_id_fkey"
            columns: ["plano_contas_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_bancarias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nfes_recebidas: {
        Row: {
          ator: string
          chave: string
          created_at: string
          cte_id: string | null
          data_emissao: string | null
          destinatario_cnpj: string | null
          emitente_cnpj: string | null
          emitente_nome: string | null
          establishment_id: string | null
          expense_id: string | null
          id: string
          numero: string | null
          serie: string | null
          situacao: string | null
          tenant_id: string
          transportadora_cnpj: string | null
          updated_at: string
          valor: number | null
          versao: number | null
          xml: string | null
        }
        ComputedFields: never
        Insert: {
          ator?: string
          chave: string
          created_at?: string
          cte_id?: string | null
          data_emissao?: string | null
          destinatario_cnpj?: string | null
          emitente_cnpj?: string | null
          emitente_nome?: string | null
          establishment_id?: string | null
          expense_id?: string | null
          id?: string
          numero?: string | null
          serie?: string | null
          situacao?: string | null
          tenant_id?: string
          transportadora_cnpj?: string | null
          updated_at?: string
          valor?: number | null
          versao?: number | null
          xml?: string | null
        }
        Update: {
          ator?: string
          chave?: string
          created_at?: string
          cte_id?: string | null
          data_emissao?: string | null
          destinatario_cnpj?: string | null
          emitente_cnpj?: string | null
          emitente_nome?: string | null
          establishment_id?: string | null
          expense_id?: string | null
          id?: string
          numero?: string | null
          serie?: string | null
          situacao?: string | null
          tenant_id?: string
          transportadora_cnpj?: string | null
          updated_at?: string
          valor?: number | null
          versao?: number | null
          xml?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nfes_recebidas_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          message: string
          read: boolean
          tenant_id: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          message: string
          read?: boolean
          tenant_id?: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          message?: string
          read?: boolean
          tenant_id?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      page_access_rules: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          message: string | null
          mode: string
          page_url: string
          tenant_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          message?: string | null
          mode: string
          page_url: string
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          message?: string | null
          mode?: string
          page_url?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_access_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_receipts: {
        Row: {
          created_at: string
          created_by: string
          description: string
          file_name: string
          file_url: string
          harvest_job_id: string | null
          harvest_payment_id: string | null
          id: string
          person_id: string | null
          person_name: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description: string
          file_name: string
          file_url: string
          harvest_job_id?: string | null
          harvest_payment_id?: string | null
          id?: string
          person_id?: string | null
          person_name: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          file_name?: string
          file_url?: string
          harvest_job_id?: string | null
          harvest_payment_id?: string | null
          id?: string
          person_id?: string | null
          person_name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_receipts_harvest_job_id_fkey"
            columns: ["harvest_job_id"]
            isOneToOne: false
            referencedRelation: "harvest_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_receipts_harvest_payment_id_fkey"
            columns: ["harvest_payment_id"]
            isOneToOne: false
            referencedRelation: "harvest_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_receipts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_receipts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      previsoes_recebimento: {
        Row: {
          cliente_id: string
          created_at: string
          data_prevista: string
          empresa_id: string | null
          id: string
          metadata: Json | null
          origem_id: string
          origem_tipo: Database["public"]["Enums"]["previsao_origem_tipo"]
          status: Database["public"]["Enums"]["previsao_status"]
          tenant_id: string
          valor: number
          veiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          data_prevista: string
          empresa_id?: string | null
          id?: string
          metadata?: Json | null
          origem_id: string
          origem_tipo: Database["public"]["Enums"]["previsao_origem_tipo"]
          status?: Database["public"]["Enums"]["previsao_status"]
          tenant_id?: string
          valor?: number
          veiculo_id?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          data_prevista?: string
          empresa_id?: string | null
          id?: string
          metadata?: Json | null
          origem_id?: string
          origem_tipo?: Database["public"]["Enums"]["previsao_origem_tipo"]
          status?: Database["public"]["Enums"]["previsao_status"]
          tenant_id?: string
          valor?: number
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "previsoes_recebimento_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "previsoes_recebimento_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "previsoes_recebimento_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "previsoes_recebimento_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_ibge: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          avatar_url: string | null
          bank_account: string | null
          bank_account_type: string | null
          bank_agency: string | null
          bank_name: string | null
          cargo: string | null
          categories_extra: string[]
          category: string
          cnpj: string | null
          created_at: string
          data_admissao: string | null
          departamento: string | null
          email: string | null
          full_name: string
          id: string
          inscricao_estadual: string | null
          is_colaborador_rh: boolean
          is_employee: boolean
          is_owner: boolean
          nome_fantasia: string | null
          notes: string | null
          person_type: string | null
          phone: string | null
          pix_key: string | null
          pix_key_type: string | null
          razao_social: string | null
          salario: number | null
          signature_data: string | null
          tenant_id: string
          tipo_colaborador_rh:
            | Database["public"]["Enums"]["tipo_colaborador_rh"]
            | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_ibge?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          avatar_url?: string | null
          bank_account?: string | null
          bank_account_type?: string | null
          bank_agency?: string | null
          bank_name?: string | null
          cargo?: string | null
          categories_extra?: string[]
          category?: string
          cnpj?: string | null
          created_at?: string
          data_admissao?: string | null
          departamento?: string | null
          email?: string | null
          full_name: string
          id?: string
          inscricao_estadual?: string | null
          is_colaborador_rh?: boolean
          is_employee?: boolean
          is_owner?: boolean
          nome_fantasia?: string | null
          notes?: string | null
          person_type?: string | null
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          razao_social?: string | null
          salario?: number | null
          signature_data?: string | null
          tenant_id?: string
          tipo_colaborador_rh?:
            | Database["public"]["Enums"]["tipo_colaborador_rh"]
            | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_ibge?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          avatar_url?: string | null
          bank_account?: string | null
          bank_account_type?: string | null
          bank_agency?: string | null
          bank_name?: string | null
          cargo?: string | null
          categories_extra?: string[]
          category?: string
          cnpj?: string | null
          created_at?: string
          data_admissao?: string | null
          departamento?: string | null
          email?: string | null
          full_name?: string
          id?: string
          inscricao_estadual?: string | null
          is_colaborador_rh?: boolean
          is_employee?: boolean
          is_owner?: boolean
          nome_fantasia?: string | null
          notes?: string | null
          person_type?: string | null
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          razao_social?: string | null
          salario?: number | null
          signature_data?: string | null
          tenant_id?: string
          tipo_colaborador_rh?:
            | Database["public"]["Enums"]["tipo_colaborador_rh"]
            | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      quotations: {
        Row: {
          adiantamento_percentual: number | null
          alimentacao_por_conta: string | null
          carga_id: string | null
          client_id: string | null
          combustivel_por_conta: string | null
          condicoes_pagamento: string | null
          created_at: string
          created_by: string
          destino_cidade: string | null
          destino_uf: string | null
          establishment_id: string | null
          forma_pagamento_frete: string | null
          id: string
          numero: number
          observacoes: string | null
          origem_cidade: string | null
          origem_uf: string | null
          peso_kg: number | null
          prazo_pagamento: string | null
          prazo_pagamento_referencia: string | null
          previsao_inicio: string | null
          previsao_termino: string | null
          produto: string | null
          quantidade_caminhoes: number | null
          status: string
          tenant_id: string
          tipo_valor_frete: string
          type: string
          updated_at: string
          validade_dias: number | null
          valor_alimentacao_dia: number | null
          valor_frete: number | null
          valor_mensal_por_caminhao: number | null
          valores_veiculos: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          adiantamento_percentual?: number | null
          alimentacao_por_conta?: string | null
          carga_id?: string | null
          client_id?: string | null
          combustivel_por_conta?: string | null
          condicoes_pagamento?: string | null
          created_at?: string
          created_by: string
          destino_cidade?: string | null
          destino_uf?: string | null
          establishment_id?: string | null
          forma_pagamento_frete?: string | null
          id?: string
          numero?: number
          observacoes?: string | null
          origem_cidade?: string | null
          origem_uf?: string | null
          peso_kg?: number | null
          prazo_pagamento?: string | null
          prazo_pagamento_referencia?: string | null
          previsao_inicio?: string | null
          previsao_termino?: string | null
          produto?: string | null
          quantidade_caminhoes?: number | null
          status?: string
          tenant_id?: string
          tipo_valor_frete?: string
          type: string
          updated_at?: string
          validade_dias?: number | null
          valor_alimentacao_dia?: number | null
          valor_frete?: number | null
          valor_mensal_por_caminhao?: number | null
          valores_veiculos?: NonNullable<Json>
        }
        Update: {
          adiantamento_percentual?: number | null
          alimentacao_por_conta?: string | null
          carga_id?: string | null
          client_id?: string | null
          combustivel_por_conta?: string | null
          condicoes_pagamento?: string | null
          created_at?: string
          created_by?: string
          destino_cidade?: string | null
          destino_uf?: string | null
          establishment_id?: string | null
          forma_pagamento_frete?: string | null
          id?: string
          numero?: number
          observacoes?: string | null
          origem_cidade?: string | null
          origem_uf?: string | null
          peso_kg?: number | null
          prazo_pagamento?: string | null
          prazo_pagamento_referencia?: string | null
          previsao_inicio?: string | null
          previsao_termino?: string | null
          produto?: string | null
          quantidade_caminhoes?: number | null
          status?: string
          tenant_id?: string
          tipo_valor_frete?: string
          type?: string
          updated_at?: string
          validade_dias?: number | null
          valor_alimentacao_dia?: number | null
          valor_frete?: number | null
          valor_mensal_por_caminhao?: number | null
          valores_veiculos?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "quotations_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "fiscal_establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_entries: {
        Row: {
          created_at: string
          id: string
          key: string
          request_count: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          request_count?: number
          window_start?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          request_count?: number
          window_start?: string
        }
        Relationships: []
      }
      receivable_payments: {
        Row: {
          conta_bancaria_id: string | null
          conta_receber_id: string
          created_at: string
          created_by: string
          data_recebimento: string
          forma_recebimento: string
          id: string
          observacoes: string | null
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          conta_bancaria_id?: string | null
          conta_receber_id: string
          created_at?: string
          created_by: string
          data_recebimento?: string
          forma_recebimento: string
          id?: string
          observacoes?: string | null
          tenant_id?: string
          valor: number
        }
        Update: {
          conta_bancaria_id?: string | null
          conta_receber_id?: string
          created_at?: string
          created_by?: string
          data_recebimento?: string
          forma_recebimento?: string
          id?: string
          observacoes?: string | null
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "receivable_payments_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_payments_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      remessas_cnab: {
        Row: {
          config_id: string
          conteudo: string
          created_at: string
          created_by: string | null
          fatura_ids: string[]
          fatura_numeros: number[]
          id: string
          nome_arquivo: string
          nsa: number
          qtd_titulos: number
          tenant_id: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          config_id: string
          conteudo: string
          created_at?: string
          created_by?: string | null
          fatura_ids?: string[]
          fatura_numeros?: number[]
          id?: string
          nome_arquivo: string
          nsa: number
          qtd_titulos?: number
          tenant_id?: string
          valor_total?: number
        }
        Update: {
          config_id?: string
          conteudo?: string
          created_at?: string
          created_by?: string | null
          fatura_ids?: string[]
          fatura_numeros?: number[]
          id?: string
          nome_arquivo?: string
          nsa?: number
          qtd_titulos?: number
          tenant_id?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "remessas_cnab_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "cobranca_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_cnab_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rh_config: {
        Row: {
          description: string | null
          key: string
          tenant_id: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          tenant_id?: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          tenant_id?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "rh_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_log: {
        Row: {
          created_at: string
          details: Json | null
          event_type: string
          function_name: string
          id: string
          source_ip: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: string
          function_name: string
          id?: string
          source_ip?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: string
          function_name?: string
          id?: string
          source_ip?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      smtp_settings: {
        Row: {
          created_at: string
          created_by: string
          from_email: string
          from_name: string
          host: string
          id: string
          password_encrypted: string
          port: number
          tenant_id: string
          updated_at: string
          use_tls: boolean
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          from_email?: string
          from_name?: string
          host?: string
          id?: string
          password_encrypted?: string
          port?: number
          tenant_id?: string
          updated_at?: string
          use_tls?: boolean
          username?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          from_email?: string
          from_name?: string
          host?: string
          id?: string
          password_encrypted?: string
          port?: number
          tenant_id?: string
          updated_at?: string
          use_tls?: boolean
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "smtp_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_items: {
        Row: {
          apelidos: string[]
          ativo: boolean
          categoria: string
          chave: string
          codigo: string | null
          created_at: string
          descricao: string
          estoque_minimo: number
          id: string
          tenant_id: string
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apelidos?: string[]
          ativo?: boolean
          categoria?: string
          chave: string
          codigo?: string | null
          created_at?: string
          descricao: string
          estoque_minimo?: number
          id?: string
          tenant_id?: string
          unidade?: string
          updated_at?: string
        }
        Update: {
          apelidos?: string[]
          ativo?: boolean
          categoria?: string
          chave?: string
          codigo?: string | null
          created_at?: string
          descricao?: string
          estoque_minimo?: number
          id?: string
          tenant_id?: string
          unidade?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          expense_id: string | null
          expense_item_id: string | null
          fornecedor_id: string | null
          id: string
          km: number | null
          observacoes: string | null
          quantidade: number
          stock_item_id: string
          tenant_id: string
          tipo: string
          valor_unitario: number
          veiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data?: string
          expense_id?: string | null
          expense_item_id?: string | null
          fornecedor_id?: string | null
          id?: string
          km?: number | null
          observacoes?: string | null
          quantidade: number
          stock_item_id: string
          tenant_id?: string
          tipo: string
          valor_unitario?: number
          veiculo_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          expense_id?: string | null
          expense_item_id?: string | null
          fornecedor_id?: string | null
          id?: string
          km?: number | null
          observacoes?: string | null
          quantidade?: number
          stock_item_id?: string
          tenant_id?: string
          tipo?: string
          valor_unitario?: number
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_expense_item_id_fkey"
            columns: ["expense_item_id"]
            isOneToOne: false
            referencedRelation: "expense_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: false
            referencedRelation: "stock_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      superadmin_support_context: {
        Row: {
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "superadmin_support_context_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_certificates: {
        Row: {
          cnpj_titular: string | null
          created_at: string
          file_name: string | null
          id: string
          is_active: boolean
          storage_path: string
          tenant_id: string
          titular: string | null
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          cnpj_titular?: string | null
          created_at?: string
          file_name?: string | null
          id?: string
          is_active?: boolean
          storage_path: string
          tenant_id: string
          titular?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          cnpj_titular?: string | null
          created_at?: string
          file_name?: string | null
          id?: string
          is_active?: boolean
          storage_path?: string
          tenant_id?: string
          titular?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_certificates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_members: {
        Row: {
          created_at: string
          id: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_secrets: {
        Row: {
          certificate_password: string | null
          focus_nfe_token_homologation: string | null
          focus_nfe_token_master: string | null
          focus_nfe_token_production: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          certificate_password?: string | null
          focus_nfe_token_homologation?: string | null
          focus_nfe_token_master?: string | null
          focus_nfe_token_production?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          certificate_password?: string | null
          focus_nfe_token_homologation?: string | null
          focus_nfe_token_master?: string | null
          focus_nfe_token_production?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_secrets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          bairro: string | null
          cep: string | null
          cnpj: string
          codigo_municipio: string | null
          complemento: string | null
          created_at: string
          descricao: string | null
          disabled_modules: string[]
          email: string | null
          focus_environment: string
          id: string
          ie: string | null
          layouts_boleto: string[]
          logo_url: string | null
          logradouro: string | null
          municipio: string | null
          nfe_last_auto_sync_at: string | null
          nfe_sync_enabled: boolean
          nfe_sync_interval_hours: number
          nfe_sync_start_hour: number
          nome_fantasia: string | null
          numero: string | null
          razao_social: string
          rntrc: string | null
          sem_seguradora: boolean
          status: string
          telefone: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bairro?: string | null
          cep?: string | null
          cnpj: string
          codigo_municipio?: string | null
          complemento?: string | null
          created_at?: string
          descricao?: string | null
          disabled_modules?: string[]
          email?: string | null
          focus_environment?: string
          id?: string
          ie?: string | null
          layouts_boleto?: string[]
          logo_url?: string | null
          logradouro?: string | null
          municipio?: string | null
          nfe_last_auto_sync_at?: string | null
          nfe_sync_enabled?: boolean
          nfe_sync_interval_hours?: number
          nfe_sync_start_hour?: number
          nome_fantasia?: string | null
          numero?: string | null
          razao_social: string
          rntrc?: string | null
          sem_seguradora?: boolean
          status?: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          bairro?: string | null
          cep?: string | null
          cnpj?: string
          codigo_municipio?: string | null
          complemento?: string | null
          created_at?: string
          descricao?: string | null
          disabled_modules?: string[]
          email?: string | null
          focus_environment?: string
          id?: string
          ie?: string | null
          layouts_boleto?: string[]
          logo_url?: string | null
          logradouro?: string | null
          municipio?: string | null
          nfe_last_auto_sync_at?: string | null
          nfe_sync_enabled?: boolean
          nfe_sync_interval_hours?: number
          nfe_sync_start_hour?: number
          nome_fantasia?: string | null
          numero?: string | null
          razao_social?: string
          rntrc?: string | null
          sem_seguradora?: boolean
          status?: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      trailers: {
        Row: {
          capacity_kg: number
          created_at: string
          id: string
          plate: string
          renavam: string
          tenant_id: string
          trailer_type: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          capacity_kg: number
          created_at?: string
          id?: string
          plate: string
          renavam: string
          tenant_id?: string
          trailer_type: string
          vehicle_id: string
        }
        Update: {
          capacity_kg?: number
          created_at?: string
          id?: string
          plate?: string
          renavam?: string
          tenant_id?: string
          trailer_type?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trailers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trailers_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_insurers: {
        Row: {
          active: boolean
          apolice_numero: string | null
          cnpj: string | null
          created_at: string
          id: string
          is_default: boolean
          nome: string
          observacoes: string | null
          profile_id: string | null
          responsavel: string
          tenant_id: string
          updated_at: string
          vigencia_fim: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          apolice_numero?: string | null
          cnpj?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          nome: string
          observacoes?: string | null
          profile_id?: string | null
          responsavel?: string
          tenant_id?: string
          updated_at?: string
          vigencia_fim?: string | null
        }
        Update: {
          active?: boolean
          apolice_numero?: string | null
          cnpj?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          nome?: string
          observacoes?: string | null
          profile_id?: string | null
          responsavel?: string
          tenant_id?: string
          updated_at?: string
          vigencia_fim?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transport_insurers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_insurers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      vehicle_assignments: {
        Row: {
          created_by: string | null
          driver_profile_id: string | null
          ended_at: string | null
          id: string
          implement_ids: string[]
          notes: string | null
          started_at: string
          tenant_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_by?: string | null
          driver_profile_id?: string | null
          ended_at?: string | null
          id?: string
          implement_ids?: string[]
          notes?: string | null
          started_at?: string
          tenant_id?: string
          vehicle_id: string
        }
        Update: {
          created_by?: string | null
          driver_profile_id?: string | null
          ended_at?: string | null
          id?: string
          implement_ids?: string[]
          notes?: string | null
          started_at?: string
          tenant_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_assignments_driver_profile_id_fkey"
            columns: ["driver_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_assignments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_assignments_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_crlv_files: {
        Row: {
          ano_licenciamento: string | null
          filename: string
          id: string
          obtained_at: string
          obtained_by: string | null
          size_bytes: number | null
          storage_path: string
          tenant_id: string
          uf: string | null
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          ano_licenciamento?: string | null
          filename: string
          id?: string
          obtained_at?: string
          obtained_by?: string | null
          size_bytes?: number | null
          storage_path: string
          tenant_id?: string
          uf?: string | null
          vehicle_id: string
        }
        Update: {
          ano_licenciamento?: string | null
          filename?: string
          id?: string
          obtained_at?: string
          obtained_by?: string | null
          size_bytes?: number | null
          storage_path?: string
          tenant_id?: string
          uf?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_crlv_files_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: true
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_debt_consultas: {
        Row: {
          created_at: string
          created_by: string | null
          endpoint: string | null
          id: string
          importacao: Json | null
          price: string | null
          response: NonNullable<Json>
          tenant_id: string | null
          uf: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          endpoint?: string | null
          id?: string
          importacao?: Json | null
          price?: string | null
          response?: NonNullable<Json>
          tenant_id?: string | null
          uf: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          endpoint?: string | null
          id?: string
          importacao?: Json | null
          price?: string | null
          response?: NonNullable<Json>
          tenant_id?: string | null
          uf?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_debt_consultas_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          alienado: boolean
          antt_number: string | null
          brand: string
          capacity_kg: number | null
          cargo_type: string | null
          chassis: string | null
          created_at: string
          driver_id: string | null
          fipe_ano_id: string | null
          fipe_atualizado_em: string | null
          fipe_codigo: string | null
          fipe_descricao: string | null
          fipe_marca_id: string | null
          fipe_modelo_id: string | null
          fipe_referencia: string | null
          fipe_valor: number | null
          fleet_type: string
          id: string
          instituicao_financeira: string | null
          instituicao_financeira_id: string | null
          intervalo_revisao_km: number | null
          is_active: boolean | null
          model: string
          observacoes_alienacao: string | null
          owner_id: string | null
          plate: string
          proxima_revisao_km: number | null
          registration_pending: boolean
          renavam: string
          tare_kg: number | null
          tenant_id: string
          tipo_alienacao: Database["public"]["Enums"]["tipo_alienacao"] | null
          trailer_plate_1: string | null
          trailer_plate_2: string | null
          trailer_plate_3: string | null
          trailer_renavam_1: string | null
          trailer_renavam_2: string | null
          trailer_renavam_3: string | null
          unit_category: string | null
          updated_at: string
          user_id: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          year: number
        }
        ComputedFields: never
        Insert: {
          alienado?: boolean
          antt_number?: string | null
          brand: string
          capacity_kg?: number | null
          cargo_type?: string | null
          chassis?: string | null
          created_at?: string
          driver_id?: string | null
          fipe_ano_id?: string | null
          fipe_atualizado_em?: string | null
          fipe_codigo?: string | null
          fipe_descricao?: string | null
          fipe_marca_id?: string | null
          fipe_modelo_id?: string | null
          fipe_referencia?: string | null
          fipe_valor?: number | null
          fleet_type?: string
          id?: string
          instituicao_financeira?: string | null
          instituicao_financeira_id?: string | null
          intervalo_revisao_km?: number | null
          is_active?: boolean | null
          model: string
          observacoes_alienacao?: string | null
          owner_id?: string | null
          plate: string
          proxima_revisao_km?: number | null
          registration_pending?: boolean
          renavam: string
          tare_kg?: number | null
          tenant_id?: string
          tipo_alienacao?: Database["public"]["Enums"]["tipo_alienacao"] | null
          trailer_plate_1?: string | null
          trailer_plate_2?: string | null
          trailer_plate_3?: string | null
          trailer_renavam_1?: string | null
          trailer_renavam_2?: string | null
          trailer_renavam_3?: string | null
          unit_category?: string | null
          updated_at?: string
          user_id: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          year: number
        }
        Update: {
          alienado?: boolean
          antt_number?: string | null
          brand?: string
          capacity_kg?: number | null
          cargo_type?: string | null
          chassis?: string | null
          created_at?: string
          driver_id?: string | null
          fipe_ano_id?: string | null
          fipe_atualizado_em?: string | null
          fipe_codigo?: string | null
          fipe_descricao?: string | null
          fipe_marca_id?: string | null
          fipe_modelo_id?: string | null
          fipe_referencia?: string | null
          fipe_valor?: number | null
          fleet_type?: string
          id?: string
          instituicao_financeira?: string | null
          instituicao_financeira_id?: string | null
          intervalo_revisao_km?: number | null
          is_active?: boolean | null
          model?: string
          observacoes_alienacao?: string | null
          owner_id?: string | null
          plate?: string
          proxima_revisao_km?: number | null
          registration_pending?: boolean
          renavam?: string
          tare_kg?: number | null
          tenant_id?: string
          tipo_alienacao?: Database["public"]["Enums"]["tipo_alienacao"] | null
          trailer_plate_1?: string | null
          trailer_plate_2?: string | null
          trailer_plate_3?: string | null
          trailer_renavam_1?: string | null
          trailer_renavam_2?: string | null
          trailer_renavam_3?: string | null
          unit_category?: string | null
          updated_at?: string
          user_id?: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_instituicao_financeira_id_fkey"
            columns: ["instituicao_financeira_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculo_alienacao_parcelas: {
        Row: {
          created_at: string
          created_by: string | null
          data_vencimento: string
          expense_id: string | null
          id: string
          numero_parcela: number
          observacoes: string | null
          status_pagamento: Database["public"]["Enums"]["status_parcela_alienacao"]
          tenant_id: string
          total_parcelas: number
          updated_at: string
          valor_parcela: number
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_vencimento: string
          expense_id?: string | null
          id?: string
          numero_parcela: number
          observacoes?: string | null
          status_pagamento?: Database["public"]["Enums"]["status_parcela_alienacao"]
          tenant_id?: string
          total_parcelas: number
          updated_at?: string
          valor_parcela?: number
          veiculo_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_vencimento?: string
          expense_id?: string | null
          id?: string
          numero_parcela?: number
          observacoes?: string | null
          status_pagamento?: Database["public"]["Enums"]["status_parcela_alienacao"]
          tenant_id?: string
          total_parcelas?: number
          updated_at?: string
          valor_parcela?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculo_alienacao_parcelas_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_alienacao_parcelas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_alienacao_parcelas_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculo_documentos: {
        Row: {
          ano_exercicio: number
          created_at: string
          created_by: string | null
          data_vencimento: string
          expense_id: string | null
          favorecido_id: string | null
          id: string
          observacoes: string | null
          status_pagamento: Database["public"]["Enums"]["status_pagamento_documento"]
          tenant_id: string
          tipo_documento: Database["public"]["Enums"]["tipo_documento_veiculo"]
          updated_at: string
          valor_total: number
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          ano_exercicio: number
          created_at?: string
          created_by?: string | null
          data_vencimento: string
          expense_id?: string | null
          favorecido_id?: string | null
          id?: string
          observacoes?: string | null
          status_pagamento?: Database["public"]["Enums"]["status_pagamento_documento"]
          tenant_id?: string
          tipo_documento: Database["public"]["Enums"]["tipo_documento_veiculo"]
          updated_at?: string
          valor_total?: number
          veiculo_id: string
        }
        Update: {
          ano_exercicio?: number
          created_at?: string
          created_by?: string | null
          data_vencimento?: string
          expense_id?: string | null
          favorecido_id?: string | null
          id?: string
          observacoes?: string | null
          status_pagamento?: Database["public"]["Enums"]["status_pagamento_documento"]
          tenant_id?: string
          tipo_documento?: Database["public"]["Enums"]["tipo_documento_veiculo"]
          updated_at?: string
          valor_total?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculo_documentos_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_documentos_favorecido_id_fkey"
            columns: ["favorecido_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_documentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_documentos_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_rate_limit: {
        Args: { _key: string; _max_requests?: number; _window_seconds?: number }
        Returns: {
          allowed: boolean
          current_count: number
          remaining: number
          reset_at: string
        }[]
      }
      claim_queue_jobs: {
        Args: { _batch_size?: number; _instance_id: string }
        Returns: {
          attempts: number
          completed_at: string | null
          contingency_mode: string | null
          created_at: string
          created_by: string
          entity_id: string
          error_message: string | null
          establishment_id: string | null
          id: string
          job_type: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_retry_at: string | null
          original_job_id: string | null
          payload: NonNullable<Json>
          requires_resend: boolean | null
          result: Json | null
          started_at: string | null
          status: string
          tenant_id: string
          timeout_seconds: number
        }[]
        SetofOptions: {
          from: "*"
          to: "fiscal_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cleanup_rate_limit_entries: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      create_freight_contract_with_payable: {
        Args: {
          _contratado_documento: string
          _contratado_id: string
          _contratado_nome: string
          _contratado_tipo: string
          _cte_id: string
          _establishment_id: string
          _motorista_cpf: string
          _motorista_id: string
          _motorista_nome: string
          _municipio_destino: string
          _municipio_origem: string
          _natureza_carga: string
          _observacoes: string
          _peso_kg: number
          _placa_veiculo: string
          _uf_destino: string
          _uf_origem: string
          _user_id: string
          _valor_tonelada: number
          _valor_total: number
          _vehicle_id: string
          _veiculo_modelo: string
        }
        Returns: string
      }
      create_freight_contract_with_payables: {
        Args: {
          _contratado_documento: string
          _contratado_id: string
          _contratado_nome: string
          _contratado_tipo: string
          _cte_id: string
          _data_vencimento_saldo: string
          _establishment_id: string
          _forma_pagamento: string
          _motorista_cpf: string
          _motorista_id: string
          _motorista_nome: string
          _municipio_destino: string
          _municipio_origem: string
          _natureza_carga: string
          _numero_cheque: string
          _observacoes: string
          _peso_kg: number
          _placa_veiculo: string
          _saldo_forma_pagamento: string
          _tipo_pagamento: string
          _uf_destino: string
          _uf_origem: string
          _user_id: string
          _valor_adiantamento: number
          _valor_tonelada: number
          _valor_total: number
          _vehicle_id: string
          _veiculo_modelo: string
        }
        Returns: string
      }
      criar_planos_desconto_acerto: {
        Args: {
          _colaborador_id: string
          _periodo_fim: string
          _periodo_inicio: string
          _planos: Json
        }
        Returns: {
          adiantamento_origem_id: string | null
          colaborador_id: string
          created_at: string
          created_by: string
          data_original: string | null
          data_referencia: string
          descricao: string | null
          folha_pagamento_id: string | null
          id: string
          parcela_numero: number | null
          parcelas_total: number | null
          plano_desconto_id: string | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["desconto_folha_tipo"]
          updated_at: string
          valor: number
        }[]
        SetofOptions: {
          from: "*"
          to: "descontos_folha"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      delete_payroll_item_with_reversal: {
        Args: {
          _execute?: boolean
          _expected_payment_ids?: string[]
          _item_id: string
        }
        Returns: Json
      }
      fn_conta_grupo_frota: { Args: { _conta: string }; Returns: string }
      fn_contract_city_from_address: {
        Args: { _addr: string }
        Returns: string
      }
      fn_empresa_unificada_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_infer_salario_competencia: {
        Args: { _data_emissao: string }
        Returns: string
      }
      fn_is_salario_account: {
        Args: { _plano_contas_id: string }
        Returns: boolean
      }
      fn_norm_natureza: { Args: { _t: string }; Returns: string }
      fn_recalculate_expense_payment_state: {
        Args: { _expense_id: string }
        Returns: undefined
      }
      fn_refresh_fleet_expense_status: {
        Args: { _original: string; _tenant: string }
        Returns: undefined
      }
      fn_resolve_profile_for_cte_previsao: {
        Args: {
          _cte: Omit<
            Database["public"]["Tables"]["ctes"]["Row"],
            Database["public"]["Tables"]["ctes"]["ComputedFields"]
          >
        }
        Returns: string
      }
      fn_stock_chave: { Args: { _desc: string }; Returns: string }
      fn_stock_match_item: {
        Args: { _codigo: string; _desc: string; _tenant: string }
        Returns: string
      }
      fn_stock_prefixo: { Args: { _cat: string }; Returns: string }
      fn_strip_accents: { Args: { _t: string }; Returns: string }
      fn_title_case: { Args: { _t: string }; Returns: string }
      fn_validar_conta_placa: {
        Args: { _conta: string; _veiculo: string }
        Returns: undefined
      }
      fn_veiculo_documento_criar_despesa: {
        Args: { _doc_id: string }
        Returns: string
      }
      fn_veiculo_documento_plano: {
        Args: { _tenant: string; _tipo: string; _vehicle: string }
        Returns: string
      }
      get_my_masked_documents: {
        Args: Record<PropertyKey, never>
        Returns: {
          cnh_category: string
          cnh_expiry: string
          cnh_masked: string
          cpf_masked: string
          has_valid_cnh: boolean
        }[]
      }
      get_rh_period_config: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      merge_duplicate_profiles: {
        Args: { _drop: string; _keep: string }
        Returns: Json
      }
      my_support_tenant: { Args: Record<PropertyKey, never>; Returns: string }
      next_cte_number:
        | { Args: Record<PropertyKey, never>; Returns: number }
        | { Args: { _establishment_id: string }; Returns: number }
      next_cte_servico_number: {
        Args: { _establishment_id: string }
        Returns: number
      }
      next_freight_contract_number: {
        Args: { _establishment_id: string }
        Returns: number
      }
      next_mdfe_number:
        | { Args: Record<PropertyKey, never>; Returns: number }
        | { Args: { _establishment_id: string }; Returns: number }
      parcelar_vale_acerto: {
        Args: {
          _colaborador_id: string
          _expense_id: string
          _mensal?: boolean
          _parcelas: number
          _periodo_inicio: string
        }
        Returns: undefined
      }
      pay_payroll_item_with_reimbursements: {
        Args: { _date: string; _item_id: string; _method: string }
        Returns: number
      }
      recalculate_fatura: { Args: { _fatura_id: string }; Returns: undefined }
      reconcile_bank_item_with_expenses: {
        Args: {
          _allocations: Json
          _reconciliation_item_id: string
          _user_id?: string
        }
        Returns: Json
      }
      remover_comissao_viagem_acerto: {
        Args: {
          _colaborador_id: string
          _comissao_id: string
          _periodo_inicio: string
        }
        Returns: undefined
      }
      remover_plano_desconto_acerto: {
        Args: {
          _colaborador_id: string
          _desconto_id: string
          _periodo_inicio: string
        }
        Returns: undefined
      }
      remover_vale_parcelado_acerto: {
        Args: {
          _colaborador_id: string
          _expense_id: string
          _periodo_inicio: string
        }
        Returns: undefined
      }
      reservar_remessa_cnab: {
        Args: { _config_id: string; _conta_receber_ids: string[] }
        Returns: Json
      }
      reset_stale_queue_locks: {
        Args: { _timeout_seconds?: number }
        Returns: number
      }
      save_credit_card_invoice_edit: {
        Args: { _invoice: Json; _invoice_id: string; _items: Json }
        Returns: undefined
      }
      save_rh_period_config: { Args: { _config: Json }; Returns: undefined }
      save_vehicle_assignment: {
        Args: {
          _driver_profile_id?: string
          _implement_ids?: string[]
          _notes?: string
          _previous_id?: string
          _vehicle_id: string
        }
        Returns: string
      }
      set_support_tenant: { Args: { _tenant_id: string }; Returns: undefined }
      sync_card_item_rateio: {
        Args: { _invoice_id: string }
        Returns: undefined
      }
      update_freight_contract_with_payable: {
        Args: {
          _contract_id: string
          _contratado_documento: string
          _contratado_id: string
          _contratado_nome: string
          _contratado_tipo: string
          _motorista_cpf: string
          _motorista_id: string
          _motorista_nome: string
          _municipio_destino: string
          _municipio_origem: string
          _natureza_carga: string
          _observacoes: string
          _peso_kg: number
          _placa_veiculo: string
          _uf_destino: string
          _uf_origem: string
          _user_id: string
          _valor_tonelada: number
          _valor_total: number
          _vehicle_id: string
          _veiculo_modelo: string
        }
        Returns: string
      }
      update_freight_contract_with_payables: {
        Args: {
          _contract_id: string
          _contratado_documento: string
          _contratado_id: string
          _contratado_nome: string
          _contratado_tipo: string
          _data_vencimento_saldo: string
          _forma_pagamento: string
          _motorista_cpf: string
          _motorista_id: string
          _motorista_nome: string
          _municipio_destino: string
          _municipio_origem: string
          _natureza_carga: string
          _numero_cheque: string
          _observacoes: string
          _peso_kg: number
          _placa_veiculo: string
          _saldo_forma_pagamento: string
          _tipo_pagamento: string
          _uf_destino: string
          _uf_origem: string
          _user_id: string
          _valor_adiantamento: number
          _valor_tonelada: number
          _valor_total: number
          _vehicle_id: string
          _veiculo_modelo: string
        }
        Returns: string
      }
      user_has_documents: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role:
        | "admin"
        | "moderator"
        | "user"
        | "operador"
        | "consultor"
        | "superadmin"
      comissao_origem: "cte" | "colheita"
      comissao_status: "pendente" | "enviado_folha"
      comissao_tipo: "motorista" | "embarque"
      conta_receber_status: "aberto" | "recebido" | "atrasado"
      cost_center:
        | "frota_propria"
        | "frota_terceiros"
        | "administrativo"
        | "operacional"
      desconto_folha_tipo:
        | "adiantamento"
        | "vale"
        | "inss"
        | "irrf"
        | "faltas"
        | "multas"
        | "outros"
        | "combustivel"
        | "credito_trabalhador"
        | "avaria"
      document_status: "pending" | "approved" | "rejected" | "expired"
      establishment_type: "matriz" | "filial"
      expense_origin:
        | "manual"
        | "xml"
        | "abastecimento"
        | "manutencao"
        | "importacao"
      expense_status: "pendente" | "pago" | "atrasado" | "parcial"
      expense_type:
        | "combustivel"
        | "manutencao"
        | "pedagio"
        | "multa"
        | "administrativo"
        | "frete_terceiro"
        | "imposto"
        | "outros"
      fatura_status: "aberta" | "faturada" | "cancelada" | "paga"
      folha_status: "em_aberto" | "confirmada" | "cancelada"
      freight_status: "available" | "in_progress" | "completed" | "cancelled"
      previsao_origem_tipo: "cte" | "colheita" | "manual"
      previsao_status: "pendente" | "faturado"
      status_pagamento_documento: "A Vencer" | "Vencido" | "Pago"
      status_parcela_alienacao: "Pendente" | "Pago" | "Atrasado"
      tipo_alienacao:
        | "Financiamento"
        | "Consórcio"
        | "Contrato de Custódia"
        | "Outros"
      tipo_colaborador_rh: "clt" | "pj" | "freelancer"
      tipo_documento_veiculo: "IPVA" | "Licenciamento" | "Multa" | "Seguro"
      vehicle_type:
        | "truck"
        | "bitruck"
        | "carreta"
        | "carreta_ls"
        | "rodotrem"
        | "bitrem"
        | "treminhao"
        | "utilitario"
        | "passeio"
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
      app_role: [
        "admin",
        "moderator",
        "user",
        "operador",
        "consultor",
        "superadmin",
      ],
      comissao_origem: ["cte", "colheita"],
      comissao_status: ["pendente", "enviado_folha"],
      comissao_tipo: ["motorista", "embarque"],
      conta_receber_status: ["aberto", "recebido", "atrasado"],
      cost_center: [
        "frota_propria",
        "frota_terceiros",
        "administrativo",
        "operacional",
      ],
      desconto_folha_tipo: [
        "adiantamento",
        "vale",
        "inss",
        "irrf",
        "faltas",
        "multas",
        "outros",
        "combustivel",
        "credito_trabalhador",
        "avaria",
      ],
      document_status: ["pending", "approved", "rejected", "expired"],
      establishment_type: ["matriz", "filial"],
      expense_origin: [
        "manual",
        "xml",
        "abastecimento",
        "manutencao",
        "importacao",
      ],
      expense_status: ["pendente", "pago", "atrasado", "parcial"],
      expense_type: [
        "combustivel",
        "manutencao",
        "pedagio",
        "multa",
        "administrativo",
        "frete_terceiro",
        "imposto",
        "outros",
      ],
      fatura_status: ["aberta", "faturada", "cancelada", "paga"],
      folha_status: ["em_aberto", "confirmada", "cancelada"],
      freight_status: ["available", "in_progress", "completed", "cancelled"],
      previsao_origem_tipo: ["cte", "colheita", "manual"],
      previsao_status: ["pendente", "faturado"],
      status_pagamento_documento: ["A Vencer", "Vencido", "Pago"],
      status_parcela_alienacao: ["Pendente", "Pago", "Atrasado"],
      tipo_alienacao: [
        "Financiamento",
        "Consórcio",
        "Contrato de Custódia",
        "Outros",
      ],
      tipo_colaborador_rh: ["clt", "pj", "freelancer"],
      tipo_documento_veiculo: ["IPVA", "Licenciamento", "Multa", "Seguro"],
      vehicle_type: [
        "truck",
        "bitruck",
        "carreta",
        "carreta_ls",
        "rodotrem",
        "bitrem",
        "treminhao",
        "utilitario",
        "passeio",
      ],
    },
  },
} as const
