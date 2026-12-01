# Histórico: o que o front precisa da API externa

> Proposta para avaliar com a equipe. Hoje a tela **Histórico** (`/historico`) e o bloco **Últimas atualizações** do Início usam dados de exemplo, porque o `api-contract.md` não tem rota de histórico. Todo o resto do portal já usa as rotas do contrato.

## 1. O que a tela mostra hoje

| Coluna | Exemplo | De onde viria |
|---|---|---|
| Data e hora | `16/09/2026 08:42` | Momento do evento, ISO 8601 em UTC |
| Evento | "Documento enviado", "Documento reprovado"… | Tipo do evento (lista na seção 3) |
| Item | "Certidão Negativa de Débitos Federais" | Nome do documento, do workflow ou da obra |
| Por | "Você" ou "Marina Alves, da JotaNunes" | Quem fez: a empresa ou um avaliador da JotaNunes |

Filtros da tela:
- **Tipo**, com contador em cada aba: Tudo, Envios, Decisões, Exigências.
- **Período**: últimos 30 dias, 90 dias ou 12 meses.

O Início mostra só os **4 eventos mais recentes**, com link para o histórico completo.

## 2. Rota proposta

### `GET /api/v1/history` 🔒

A empresa vem do token, como nas outras rotas. Os eventos vêm do mais recente ao mais antigo.

| Query | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `from` | datetime | não | Só eventos a partir desta data. O front manda hoje − 30, 90 ou 365 dias |
| `to` | datetime | não | Só eventos até esta data. Padrão: agora |
| `category` | `submission` \| `decision` \| `requirement` | não | Filtra pelo tipo da aba. Sem o parâmetro, devolve todos |
| `constructionId` | GUID | não | Só eventos de uma obra (útil no futuro, no detalhe da obra) |
| `limit` | number | não | Máximo de itens. O Início usa `limit=4` |
| `cursor` | string | não | Paginação: o `nextCursor` da resposta anterior |

Resposta `200`:
```json
{
  "items": [
    {
      "eventId": "e1000000-0000-0000-0000-000000000001",
      "occurredAt": "2026-09-16T11:42:00Z",
      "type": "DocumentRejected",
      "category": "decision",
      "documentDefinitionName": "ASO",
      "workflowName": "Serviço padrão",
      "constructionName": "Residencial Jardim das Flores",
      "enterpriseWorkflowId": "a8000000-0000-0000-0000-000000000001",
      "documentSubmissionId": "c1d2e3f4-0000-0000-0000-000000000002",
      "actor": { "kind": "jotanunes", "name": "Marina Alves" },
      "rejectionReason": "Data de emissão pouco legível."
    }
  ],
  "counts": { "submission": 12, "decision": 9, "requirement": 3 },
  "nextCursor": null
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `eventId` | GUID | Id do evento |
| `occurredAt` | datetime | Quando aconteceu (UTC) |
| `type` | string | Tipo do evento (seção 3) |
| `category` | string | Aba em que o evento entra |
| `documentDefinitionName` | string \| null | Documento envolvido (envios e decisões) |
| `workflowName` / `constructionName` | string \| null | Lista e obra do vínculo |
| `enterpriseWorkflowId` | GUID \| null | Permite abrir a lista a partir do evento |
| `documentSubmissionId` | GUID \| null | Permite consultar `/status` a partir do evento |
| `actor.kind` | `enterprise` \| `jotanunes` \| `system` | `enterprise` aparece como "Você"; `system` é a validação automática |
| `actor.name` | string \| null | Nome do avaliador. `null` quando é a empresa ou o sistema |
| `rejectionReason` | string \| null | Só em `DocumentRejected` |
| `counts` | objeto | Total de cada categoria **no período pedido, ignorando `category`**, para os contadores das abas |
| `nextCursor` | string \| null | `null` = não há mais páginas |

Erros: só os gerais (401, 429, 500). Um `from` maior que `to` → `400 VALIDATION_ERROR`.

## 3. Tipos de evento

| `type` | `category` | Texto no front | Quando é gravado (sugestão) |
|---|---|---|---|
| `DocumentSubmitted` | `submission` | Documento enviado | `POST /submissions` (versão nova em status 1) |
| `DocumentReplaced` | `submission` | Documento substituído | `POST /submissions/{id}/replace` |
| `DocumentApproved` | `decision` | Documento aprovado | Avaliador grava status 2 (api-interna) |
| `DocumentRejected` | `decision` | Documento reprovado | Avaliador grava status 3 (api-interna) |
| `DecisionReverted` | `decision` | Decisão revista | api-interna reverte 2 ou 3 para 5 |
| `DocumentExpired` | `decision` | Documento venceu | Quando passa de `expiresAt` (calculado ou gravado por job) |
| `WorkflowAssigned` | `requirement` | Nova lista de exigências | Vínculo empresa + obra + workflow criado ou trocado de versão |
| `ConstructionJoined` | `requirement` | Obra vinculada | Empresa entra na obra (o `joinedAt` de `/constructions`) |

O front deixa de usar "Remessa enviada", porque a função de funcionários saiu do portal.

## 4. Pontos para a equipe decidir

1. **De onde sai o histórico.** Dá para montar parte dele com o que já existe: as versões de `tb_document_submission_version` (envios, substituições e mudanças de status), o `joinedAt` das obras e o `startDt` dos vínculos. Ou dá para criar uma tabela de eventos gravada a cada ação. A tabela é mais simples de paginar e guarda quem fez cada coisa.
2. **Quem decidiu.** Hoje nenhuma rota da externa devolve o nome do avaliador. Ele pode ser mostrado à empresa, ou só "JotaNunes"?
3. **Validação automática.** Os eventos do worker (status 1 → 5) entram no histórico como `system`, ou só as decisões humanas?
4. **Vencimento.** "Documento venceu" vira evento, ou fica só como situação na lista?
5. **Motivo da reprovação humana.** O contrato diz que o `/status` ainda não traz o motivo da análise humana. O histórico deveria trazer esse motivo.
6. **Janela máxima.** O front pede no máximo 12 meses. O backend limita o período, ou pagina tudo?
7. **Fuso.** As datas vêm em UTC e o front mostra no horário local do navegador. Confirmar se é isso mesmo.

## 5. Também sem rota (fora do histórico)

Não é histórico, mas também ainda usa dados de exemplo: **Dados da empresa** (`/dados-da-empresa`) e o nome e CNPJ no rodapé do menu. O contrato não tem rota para ler o cadastro da empresa nem para salvar o contato.
