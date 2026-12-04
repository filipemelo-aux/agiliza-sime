# Contas bancárias e cobrança por boleto

## Situação atual (verificado)
- A configuração de boleto (tabela de cobrança) existe por empresa/tenant e tem 1 registro: o Sicoob da Sime. Ela foi criada por código (migração), sem nenhuma tela para editar — nem do usuário, nem do SuperAdmin.
- O gerador de remessa e o PDF do boleto só conhecem o layout Sicoob (CNAB 240).
- Já existe uma tabela de contas bancárias, mas está vazia e sem tela de cadastro; só é lida no pagamento de cheques.

## Estratégia recomendada: divisão de responsabilidades
| Área | Quem | Por quê |
|---|---|---|
| Cadastro de contas bancárias (banco, agência, conta, empresa/filial, apelido, ativa) | Usuário admin do cliente | Dado do dia a dia da empresa; muda com frequência |
| Configuração de cobrança da conta (carteira, código do beneficiário, juros, multa, protesto, baixa) | Usuário admin do cliente | São condições comerciais combinadas com o banco |
| Layouts de remessa disponíveis (Sicoob 240, Santander 240/400…) | Código, liberado pelo SuperAdmin | Layout errado gera arquivo rejeitado; precisa homologação |
| Último nosso número / última remessa (ajuste inicial) | SuperAdmin | Erro aqui duplica ou pula números junto ao banco |

## Etapas
1. Tela **Bancos → Contas Bancárias**: listar, criar, editar e desativar contas por empresa/filial.
2. Na conta, aba **Cobrança/Boleto** (opcional): escolher layout dentre os liberados e preencher parâmetros; números sequenciais aparecem só para leitura.
3. Ligar a configuração de cobrança à conta bancária e migrar o Sicoob atual para uma conta cadastrada (sem alterar nosso número 2451 / remessa 691).
4. No SuperAdmin: liberar layouts por cliente e ajustar sequenciais iniciais com confirmação.
5. Implementar o layout Santander (remessa + PDF do boleto + código de barras) como módulo separado do Sicoob.
6. Em Remessas de Boletos e na fatura, escolher a conta de cobrança (padrão por empresa).
7. Homologação: gerar remessa teste e validar no Santander antes de usar em produção.

## Pendências com você
- Layout do Santander: CNAB 240 ou 400? (está no manual/contrato enviado pelo gerente)
- Dados da conta: agência, conta, código do beneficiário/convênio, carteira, juros/multa/protesto.
- Quem pode criar contas: apenas administradores ou também operadores?

## Detalhes técnicos
- `contas_bancarias` recebe tenant_id/RLS restritiva; `cobranca_configs` ganha `conta_bancaria_id` e `layout` (enum: sicoob_240, santander_240/400).
- `reservar_remessa_cnab` permanece a única forma de reservar números; edição de `ultimo_nosso_numero`/`ultimo_nsa` bloqueada para não-SuperAdmin por trigger.
- `remessaService.ts` passa a despachar por `layout` para `cnab240Sicoob.ts` ou novo `cnabSantander.ts`; `boletoPdf.ts` recebe cálculo de campo livre/DV por banco (033).
- Testes: arquivo Santander byte a byte contra exemplo do manual; Sicoob atual continua idêntico.
