# Roadmap
- [x] Padronizar códigos por categoria: 17 referências corrigidas para PEC-0001–PEC-0017; códigos originais das notas preservados e vínculos explícitos mantidos; seis categorias, estabilidade e troca de categoria validadas com teste transacional revertido; oito testes aprovados e cadastro/estoque conferidos na sessão do usuário.
- [x] Integrar CRLV manual MA/TO via InfoSimples, sem Gov.br: proprietário e RENAVAM cadastrais, confirmação de cobrança e download do PDF original já carregado; serviço MA obtém ROB4I08 e ROA9H77 (ambos CRLVs MA) por R$ 0,26 cada, downloads repetidos sem nova consulta; desktop/celular e bloqueio sem consentimento conferidos; 12 testes aprovados.
- [ ] Conferir download real pelo serviço CRLV do Tocantins: integrado, mas a InfoSimples retornou API temporariamente pausada (R$ 0,00); depende da retomada pelo fornecedor, com acesso direto ao Detran disponível na janela.
- [x] Estoque: tabelas e entrada automática por itens marcados na despesa; botão Estoque por peça; tela Frota → Estoque com entrada (com/sem conta a pagar), saída/aplicação com placa e KM; KM sugerido pelo último abastecimento em manutenções.
- [x] ROB4I08: resposta completa quita débitos ausentes e parcial/falha preserva; cinco débitos pagos corrigidos e somente a multa nova de R$ 260,32 permanece aberta. 34 testes aprovados, função publicada e tela autenticada conferida sem nova consulta paga.
- [x] Melhorar consultas manuais MA/TO: cadastro validado, falhas por fonte no histórico/PDF, resultados parciais aproveitados e débitos anteriores preservados sem repetição automática; SEFAZ-MA confirmada no retorno existente. 48 testes aprovados, função publicada, resultados simulados conferidos na tela autenticada e histórico/PDF real MA conferidos sem consultas pagas; estabilidade dos órgãos não é garantida.
- [x] Remover consulta automática da frota: desativar configurações e pedidos pendentes, excluir agendamento e função, remover botão/janela e preservar consultas manuais e histórico.
- [x] Reconhecer CPF/CNPJ do proprietário em vínculos antigos e atuais, priorizando o cadastro da filial selecionada; ROA9H77 preencheu automaticamente o CNPJ da filial Tocantins e habilitou Consultar na tela autenticada, sem nova cobrança; 12 testes aprovados e função publicada.
- [x] Integrar Tocantins com débitos por ano, multas sem repetição e histórico/PDF existentes; testes e janela autenticada conferidos. CNPJ da ROA9H77 existe no cadastro e agora é reconhecido; retorno real de débitos não foi consultado nesta conferência para evitar nova cobrança.
- [x] Excluir folha individual com prévia e estorno atômico dos pagamentos do colaborador selecionado, preservando os demais e liberando o acerto para edição; seis testes aprovados e folha temporária paga excluída pela tela com baixa removida e saldo conferido, sem alterar folhas reais.
- [x] Parcelas de descontos, vales e adiantamentos preservam a data original sem alterar competência; fontes vinculadas recuperadas e testes aprovados. Parcelas antigas sem origem não exibem o mês da parcela como data do débito.
- [x] Corrigir a segunda parcela duplicada de agosto da Cristhiana: removida somente a cópia não utilizada, preservada uma parcela de R$ 200 ligada ao vale de R$ 400 da folha de julho, data original 19/07/2026 e competência agosto conferidas no banco; fechamento de julho preservado. Conferência pela tela bloqueada por erro de carregamento das configurações na sessão disponível.
- [x] Plano de contas por motivo na linha do grid do Portal do Motorista: salvamento/releitura e remoção conferidos, aplicação aos novos reembolsos publicada e 12 testes aprovados; configuração do teste restaurada.
- [x] Gerenciar motivos de reembolso na aba Portal do Motorista: adicionar, editar e remover por empresa; dois testes aprovados e salvamento/releitura/seleção/remoção conferidos no portal autenticado; motivo temporário removido.
- [x] Portal: “Placa:” e logo exclusiva do cadastro global; logo existente da Sime cadastrada, troca de CPF e login real com placa conferidos no computador e celular; dois testes aprovados.
- [x] Busca do CT-e principal no saldo de frete: liberada para o talão de Serviço (número interno, placa ou cliente), com selo Produção/Serviço nos resultados, auto-exclusão do CT-e em edição e número/talão do principal restaurados na reabertura; conferido na tela com rascunho temporário removido.
- [x] Ampliar descontos com Crédito do Trabalhador e outros parcelados: seleção simples, gravação atômica e parcelas futuras por quinzena/mês; inclusão/releitura mensal e parcela 2/3 na próxima quinzena conferidas pela tela, registros temporários removidos e 16 testes aprovados.
- [x] Corrigir erro ao pagar a folha de Antonio Jefferson: validação comparava enum de comissão com status inexistente; cinco testes aprovados e pagamento pela tela em folha temporária confirmado com saída única, registros removidos. Folha original preservada em aberto sem pagamentos.
- [x] Incluir chave Pix cadastral no resumo da folha para colaboradores com pagamento em aberto; cinco testes aprovados e download real de novembro conferido com quatro chaves, cinco fechamentos e totais preservados, sem cortes.
- [x] Alinhar Configurações RH e acertos: períodos e prazos compartilhados, 1–15 até dia 20 e 16–fim até dia 5; edição e releitura reais do prazo conferidas e restauradas ao padrão, filtro das duas quinzenas conferido. Limite preservado quando há vínculos existentes; 13 testes aprovados.
- [x] Parcelar vales ao adicionar: prévia por quinzena, criação atômica, primeira parcela no acerto atual e demais disponíveis nas próximas quinzenas; remover preserva o plano e disponibiliza a primeira parcela sem liberar o total original. Oito testes aprovados; validação real indisponível porque a sessão retornou zero motoristas RH.
- [x] Descontos do motorista: cálculo automático, seleção individual INSS/IRRF e inclusão direta sem Lançar; 10 testes aprovados. Inclusão real não conferida: sessão disponível retorna zero motoristas RH.
- [x] Motoristas: apenas cálculo/geração de descontos de folha e inclusão na movimentação, sem entrada manual nem seletor mensal; 12 testes aprovados. Conferência real da inclusão indisponível: sessão retornou zero motoristas RH.
- [x] Adicionar Resumo da folha na toolbar: consolida todos os fechamentos do mês independentemente da seleção, com totais e download direto sob processamento; dois testes aprovados e PDF real do Geziel conferido.
- [x] RH Motoristas: comissões abrem diretamente com Adicionar à movimentação; filtro converte horário UTC para data local e permanece após recargas. CT-e 8806 (15/10 23:59, salvo 16/10 02:59 UTC) excluído da segunda quinzena; seis testes aprovados no fuso brasileiro; adição de R$ 197,10 e remoção conferidas na tela, lançamento temporário limpo.
- [x] CT-e: automação só no sentido placa -> motorista (Produção e Serviço). Digitar a placa preenche motorista, conjunto, RNTRC e proprietário; escolher outro motorista não altera a placa. Conferido na tela: FKC-0A50 puxou Eduardo e seguiu FKC-0A50 após trocar para Wilton; SXY-0B53 puxou Wilton e seguiu SXY-0B53 após trocar para Eduardo.

- [x] Contas a Pagar abre com "A vencer" limitado ao mês corrente (03/11 a 30/11, 24 contas conferidas na tela), sem parcelas de 2027/2028; cartão Atrasado (R$ 877.563,98) e botão Atrasadas (113 contas, de 05/03 a 02/11) seguem mostrando a pendência real fora do período; 11 testes aprovados.
- [x] Clonar CT-e só com exatamente um selecionado (Produção e Serviço): com dois ou mais o botão fica apagado; seis testes aprovados e tela conferida (1 ativo, 2 apagado, voltar a 1 ativo, 0 apagado).

- [x] Integrar reembolsos em Nova Despesa, Contas a Pagar e folha: fornecedor/classificação preservados, saldo pendente reservado, crédito separado nos recibos e fora da base tributável; UI gravou R$ 150 e prévia somou R$ 1.535,62 + R$ 150 = R$ 1.685,62; 19 testes aprovados, incluindo pagamento avulso, bloqueio de duplicidade, salário + reembolso com saída única e estorno; registros temporários removidos.

- [x] Cadastro universal por placa: categorias individuais e proprietário preservados; 43 implementos separados dos conjuntos existentes; cadastro de placa antiga e Mercosul gravado e conferido na tela.
- [x] Cadastros > Vinculações: montagem/desengate com motorista real e histórico conferidos; proteção de simultaneidade e categoria vinculada validada no banco.
- [x] Integrar vínculos aos fluxos fiscais/operacionais: projeção transacional dos campos legados, preenchimento fiscal e exclusão de implementos dos abastecimentos; 15 testes aprovados, registros temporários removidos e compilação válida.

- [x] Revisar acessos Moderador/Operador: corrigidos carregamentos, numeração fiscal, recebimentos, agrupamentos e funções fiscais; novo operador conferido em Pessoas, Veículos, Financeiro, CT-e, MDF-e e Conciliação; testes reais de gravação/edição/agrupamento/exclusão aprovados. Consultor, regras de páginas e configurações preservados; nenhuma emissão real executada.

- [x] Corrigir Tomador Outros no talão de Serviço: campos abertos e cadastro + conferidos na tela autenticada; dados preservados ao alternar opções, snapshots incluídos na gravação sem alterar registros de teste.

- [x] Remover Documento das duas abas e Forma pagamento da aba Pagas na planilha de Contas a Pagar do fechamento; ZIP de outubro baixado e cabeçalhos conferidos (14 colunas em atraso, 15 em pagas).



- [x] Corrigir arquivo de contas do fechamento: atrasadas por vencimento na competência e pagas por pagamento na competência; 17 testes aprovados e ZIP de outubro conferido com 24 atrasadas e 130 pagamentos, todas as datas na competência.

- [x] Ajustar fechamento contábil: seleção de planos de contas, agências Matriz/Filial - UF, tipo CT-e e Excel de contratos PJ/PF; oito testes aprovados e ZIP real conferido com 80 abertas, 119 pagas, exclusão de plano e contratos em abas separadas.

- [x] Corrigir imagens ausentes nos PDFs HTML compartilhados; três downloads pelo fluxo comum conferidos com marcas e cinco testes aprovados; CT-e/MDF-e preservados.
- [ ] Conferir downloads de contas e faturas existentes: sessão de conferência não retornou contas, impedindo validar documentos reais.
- [x] Trocar o seletor de competência de Fechamento Contábil pelo MonthPicker de clique; painel com 12 meses, troca de ano e seleção conferidos na tela.

- [x] Renomear Faturas a Receber e mostrar saldo/recebimento parcial no grid; fatura 615 e total dos saldos R$ 17.283,61 conferidos na tela, quatro testes aprovados.
- [x] Colocar Valor e Saldo a Receber como duas colunas no fim do grid de Faturas a Receber, sem cortes; títulos completos conferidos na tela com 23 faturas.
- [x] Eliminar títulos cortados nos grids de Contas a Pagar, Contas Pagas e Cheques e permitir rolagem quando o grid é mais largo que a tela; medido em 10 telas.

- [x] Simplificar Nova Despesa em peças, serviço, peças e serviço e despesa geral; soma validada nos três cenários e serviço gravado/conferido na lista, teste removido.

- [x] Aplicar margens de 2 cm no contrato e na fatura, compactar textos secundários; PDFs conferidos: individuais em uma página, lote 9/8 em duas, sem sobreposição e com marcas.

- [x] Igualar o cabeçalho do contrato de frete ao da fatura; contratos 9/8 conferidos, uma página por contrato e margens de 2,5 cm preservadas.

- [x] Criar componente visual único para buscas e filtros.
- [x] Remover todos os campos de busca e filtros das GlobalToolbar.
- [x] Aplicar o card padronizado em páginas financeiras, transporte, cadastros, RH e relatórios.
- [x] Preservar ações informativas e operacionais nas toolbars.
- [x] Validar compilação e páginas representativas no desktop.
- [x] Tornar todos os cards “Filtrar” recolhíveis e fechados por padrão.
- [x] Incluir páginas com filtros residuais no padrão global.
- [x] Reduzir o espaço entre o cabeçalho e o primeiro conteúdo das páginas.
- [x] Validar compilação e apresentação expandida/recolhida.
- [x] Espaçamento único: 8px do cabeçalho, 12px entre blocos em todas as páginas
- [x] Ocultar SuperAdmin da gestão de usuários das empresas.
- [x] Padronizar primeira linha dos filtros: período à esquerda e "Todas as Empresas" à direita.
- [x] Compactar a disposição dos filtros do Fluxo de Caixa.
- [x] Alterar o nome da plataforma para Agiliza ERP em todas as áreas e metadados.
- [x] Selecionar e aplicar a nova logo do Agiliza ERP e seu favicon, identificando a FSM Softwares.
- [x] Atualizar a marca para Agiliza TMS, um produto FSM Systems.
- [x] Criar novos modelos de logo para a FSM Systems e apresentar para escolha antes de aplicar na tela inicial. (Escolhido: verde esmeralda + cinza, S destacado.)
- [x] Combinar verde esmeralda com cinza na logomarca FSM Systems e reaplicar na tela inicial.
- [x] Reordenar o menu lateral: Dashboard, Financeiro, Bancos, Transporte, Frota, Notas Fiscais, Recursos Humanos, Cadastros, Configurações.
- [x] Exibir nome e sobrenome completos na coluna Usuário das listagens de CT-e e MDF-e.
- [x] Nome de usuário muito longo: cortar com "…" e mostrar o completo no hover, como nas colunas Cliente/Descrição.
- [x] Corrigir rolagem duplicada das janelas e validar formulários no desktop e celular.
- [x] Corrigir quitação após editar o total para igualar os pagamentos existentes.
- [x] Localizar os dois pagamentos de R$ 1.518,90 e R$ 337,00 e corrigir sua visibilidade/estorno.
- [x] Validar a conta e o histórico nas telas financeiras com sessão autenticada.
- [x] Corrigir CPF dos condutores no DAMDFE individual e em lote, incluindo manifestos existentes.
- [x] Padronizar nitidez e tamanho das marcas Agiliza TMS by fsm nas impressões HTML e fiscais; preservar cheques sem marcas.
- [x] Validar DAMDFE 8165, lote 8165/8163, DACTE e rodapé HTML; 10 testes aprovados.
- [x] Nas impressões de CT-e e MDF-e, manter somente a marca Agiliza TMS (sem fsm | sistemas).
- [x] Remover o "by" que ficava sozinho no rodapé do DACTE e do DAMDFE; validar com teste.
- [x] Corrigir largura, protocolo e legibilidade do contrato de frete na visualização e na impressão A4.
- [x] Conferir contratos 9 e 8 na janela e no PDF: sem transbordamento, individual em uma página e lote em duas, rodapés por contrato; seis testes aprovados.
- [x] Manter a marca junto das assinaturas, sem reduzir letras ou logos; PDF do contrato 9 em uma página e lote 9/8 em duas, com marcas em ambas; build OK.
- [x] Aplicar margens padrão de 2,5 cm na impressão do contrato de frete e da fatura.
- [x] Validar contrato individual, lote (9/8) e fatura: uma página cada, assinaturas e marca no rodapé, nada cortado.
- [x] Contabilidade > Fechamento Contábil: pacote ZIP da competência (contas a pagar abertas/pagas, CT-es por agência e CST, XMLs, NF-es destinatário).
- [x] Corrigir sobreposição de atrasadas e abertas em Bancos > Relatórios, descontar juros do principal de parcelas, paginar leituras e aplicar período imediatamente; seis testes aprovados e consulta real confirmou quatro parciais vencidas.
- [x] Na seleção de contas do fechamento contábil, listar somente contas de despesa (receitas fora); conferido na tela: 104 opções, nenhuma receita.
- [x] Comparar Bancos e Contas a Pagar com sessão do Filipe: outubro, atrasadas R$ 538.803,08 (27 registros) e a vencer R$ 264.548,95 coincidem nas duas telas; principal desconta juros, inclui descontos e estornos assinados; parcelas sem vínculo alocadas na mesma ordem do banco; cards somam saldos filtrados.
- [x] Auditar DRE por competência: leituras paginadas/autenticadas, fallback de emissão, baixa de cartão sem duplicação e ajustes de liquidação; outubro conferido com receitas R$ 161.097,94, despesas R$ 215.971,42 (incluindo R$ 96,96 em juros) e resultado -R$ 54.873,48; 32 testes aprovados, inclusive pagamentos/estornos reais temporários removidos; nenhuma inconsistência de principal no banco.
- [x] Remover início/término e status do conjunto em Vinculações: uma única vinculação viva por veículo atualizada no lugar, coluna de histórico desativada no banco, grid com 5 colunas conferido na tela e teste de integração aprovando troca de conjunto, bloqueio de placa em outro conjunto e recusa de registro ultrapassado.

- [x] Liberação da clonagem de CT-e: botão Clonar disponível com 1 ou mais selecionados (Produção ou Serviço), copiando o último clicado; seletor informa o documento de origem e a caixinha seleciona ao clicar em qualquer ponto da célula; cinco testes aprovados e telas de CT-e e Contas a Pagar conferidas.
- [x] Acertos em edição zerados: reserva de reembolso (reembolso_folha_item_id) não era liberada ao excluir item da folha ("Editar acerto"); criado trigger release_payroll_reimbursements_on_item_delete (migração 0027) e acertos de Antonio Carlos e Jailan regenerados com os valores originais.
- [x] Impressão do acerto: removida a linha repetitiva de créditos/débitos e saldo após os débitos, restando só a somatoria geral; PDF real do Antonio Jefferson baixado e conferido.
- [ ] Tela de configuração de cobrança/boleto por empresa (novos clientes do SaaS)
- [x] Impressão do boleto (linha digitável e código de barras): `boletoPdf.ts` desenha o código de barras ITF e a linha digitável, anexado ao download e ao e-mail da fatura.
- [x] Boleto em PDF junto do download e do e-mail da fatura (só quando há nosso número registrado).
- [x] Relação dos selecionados de Documentos e Multas impressa em A4 retrato: empacotamento manual por página com alturas medidas, cabeçalho repetido, numeração de páginas e bloco de totais; fluxo real da tela conferido no computador (33 veículos em 3 páginas, chassi e cabeçalho sem corte, página 2 sem linha órfã) e no celular (6 veículos em 1 página, janela com as seis opções), 4 testes aprovados.
- [x] Relação impressa de Documentos e Multas volta para A4 paisagem (a largura comporta todas as colunas): alturas medidas no navegador, texto medido por canvas para prever quebras de linha e paginação sem cortar veículo; 8 testes aprovados e PDF real de 35 placas conferido no computador e no celular (4 páginas, sem linha cortada, sem texto fora da coluna, número da página acima da marca).
- [x] Diálogo do CRLV: UF/RENAVAM/CPF-CNPJ em uma linha alinhada, rodapé com botões distribuídos e aviso do documento salvo dizendo que será feita nova consulta, sujeita à disponibilidade dos sistemas (sem citar cobrança); larguras conferidas na tela (177/175 px) e 12 testes aprovados.
- [x] Vales e adiantamentos somente quitados no acerto e na geração da folha: consulta, cálculo, inclusão direta e parcelamento protegidos; caso Geziel de 27/10 (R$ 60) coberto em testes, bloqueio de despesa em aberto e aceite de vale pago validados no banco sem alterar registros.

- [x] Comissões de viagem removidas do acerto voltam às elegíveis sem o percentual anterior, com remoção atômica do vínculo/cálculo e nova escolha de percentual; histórico alinhado, colheitas e acertos gerados preservados. Cinco testes direcionados e validação real com 10% → 5% aprovados; fluxo pela janela conferido com registros temporários removidos.

## Contas bancárias e boletos
- [x] Base: contas bancárias, layout por configuração, travas de numeração
- [x] Tela Bancos → Contas Bancárias com aba Cobrança (layout escolhido pelo usuário dentre os liberados)
- [x] SuperAdmin: liberar layouts e ajustar numeração
- [x] Remessa Santander CNAB 400 (Sime)
- [ ] Santander CNAB 240 — aguarda manual do banco para implementar
- [ ] Homologar remessa teste no Santander — remessa e boleto anexados fornecem código de transmissão e carteira; falta validação pelo banco
- [x] Ativar Santander 400 da Matriz com os padrões dos arquivos anexados: remessa original reproduzida caractere por caractere, linha digitável do boleto 10582 validada e próximo nosso número definido como 500 por escolha do usuário, sem emitir título real

## Contratos de frete
- [x] Escolha do nominal do cheque entre proprietário e motorista distintos; mesma pessoa dispensa seleção; impressão e registro exercitados por testes, janela conferida com dados simulados sem emissão real, sincronização preserva o nominal escolhido.
- [x] Frete total ou adiantamento + saldo: duas contas a pagar quando houver divisão, PIX preenchido no saldo, proteção de parcelas pagas, impressão e status separados; criação, edição e exclusão reais testadas com R$ 1.000 (700/300), edição para R$ 1.200 (700/500), PDF A4 em uma página e sete testes aprovados; registros temporários removidos

- [x] Vincular quitação agrupada dos documentos da frota nos dois locais: cinco documentos da QEJ5A79 pagos e saldo zero conferidos na tela; pagamento direto, agrupado, parcial, estorno e remoção do vínculo testados com registros temporários removidos; 16 testes aprovados, sem duplicar baixa financeira.

- [x] Sugestão de KM por data em despesa/manutenção: média aritmética entre abastecimentos anterior e posterior, leitura exata no mesmo dia, origem e ausência de par explícitas; 16 testes aprovados e tela conferida com dados simulados, sem alterar registros existentes.
- [x] Reclassificar as despesas antigas para a conta equivalente da frota: 46 de 47 feitas.
- [x] Gasolina para lavar motor (RSC6E66, R$ 29,40) reclassificada para 2.1.3.05, por escolha do usuário.
- [x] Renumerar o plano de contas da frota: 2.1.1 Frota Pesada, 2.1.2 Frota Utilitários, 2.1.3 Frota Terceiros, filhas acompanhando; árvore, bloqueio de placa e contas automáticas conferidos. Depende de publicar para o sistema em uso acompanhar os números novos.
- [x] Frota Utilitários com os mesmos cinco subgrupos da Frota Pesada (2.1.2.01 a 2.1.2.05) e contas renumeradas; bloqueios e contas automáticas conferidos. Depende de publicar.
