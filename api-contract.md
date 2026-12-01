# Contrato da API externa (portal da empresa fornecedora)

Tudo o que o front precisa para integrar com a api-externa: autenticação, obras da empresa, workflows, documentos, envio de arquivos e contadores de pendências.

> **Este arquivo é a fonte da verdade para o front.** Nomes de campos, valores de status (item 5.7) e códigos de erro valem exatamente como estão aqui, porque são o que o backend grava e devolve. Se o front tiver algo diferente, substitua pelo que está neste contrato.

Os exemplos usam os dados do `seed.sql`. A empresa é a **Beta Serviços de Engenharia** (`a1000000-0000-0000-0000-000000000002`), que segue o workflow **Serviço padrão** em duas obras e, na obra 01, também os workflows **Documentação da Empresa** e **Documentação de Funcionários**.

### O que mudou (para quem já integrava)

O vínculo da empresa com um workflow passou a ser **por obra**: o mesmo workflow em duas obras são dois vínculos, com listas e envios separados. Por causa disso:

| Tipo | Rota | Mudança |
|---|---|---|
| 🆕 Nova | `GET /api/v1/constructions` | Obras em que a empresa está (item 3.1) |
| 🆕 Nova | `GET /api/v1/constructions/pending-counts` | Pendências de envio por obra: obrigatórios nunca enviados, reprovados ou vencidos (item 3.2) |
| 🆕 Nova | `GET /api/v1/workflows?constructionId=` | Workflows da empresa, um por obra, com filtro opcional de obra (item 4.1) |
| 🆕 Nova | `GET /api/v1/workflows/{enterpriseWorkflowId}/documents` | **Rota principal**: documentos de um workflow numa obra, com status próprio. Filtros `requireAtention`, `approved`, `pending` e `optional`. Enviado e aguardando validação vem como `"Em análise"` (item 4.2) |
| 📄 Documentado | Nomenclatura | O `Pending` do backend é **"Em análise"** no front, e "Pendente" é só a falta do documento (itens 4.2 e 5.7) |
| ⚠️ Quebra | `POST /api/v1/submissions` | Novo campo **obrigatório** `enterpriseWorkflowId`. O documento é gravado nesse vínculo (item 5.2) |
| ⚠️ Quebra | `POST /api/v1/submissions` | O erro `422 DOCUMENT_NOT_REQUIRED_FOR_ENTERPRISE` virou `422 DOCUMENT_NOT_REQUIRED_FOR_WORKFLOW`. Há também um `404 WORKFLOW_NOT_FOUND` novo |
| ✏️ Alterada | `GET /api/v1/submissions/pending-summary` | Agora conta **por vínculo** (o mesmo documento em duas obras conta duas vezes). Aceita `?constructionId=` e `?requireAtention=true`, que conta só o que a empresa precisa enviar (item 5.5) |
| ✏️ Alterada | `GET /api/v1/submissions/checklist` | Novo campo `documentSubmissionId` em cada item. Continua juntando todas as obras e todos os workflows. Evitar nas telas novas (item 5.6) |
| ⚠️ Quebra | `POST /api/v1/submissions` | Tipo **periódico** (mensal ou anual) exige `competency` no formato certo. Erros novos `422 COMPETENCY_REQUIRED` e `422 INVALID_COMPETENCY_FORMAT` (item 5.8) |
| ✏️ Alterada | Status dos tipos periódicos | Só conta o envio da competência exigida, que é o período anterior. Hoje isso vale no `checklist`, mas ainda não nas rotas novas (item 5.8) |
| ⚠️ Removido | `POST /api/v1/submissions` | **Funcionário saiu da aplicação:** não existem mais os campos `employeeCpf` e `employeeName`, nem os erros `EMPLOYEE_IDENTIFICATION_REQUIRED`, `INVALID_CPF_FORMAT` e `INVALID_CPF_CHECK_DIGIT`. Os metadados do envio guardam só a competência, e a substituição copia só ela (item 5.2) |
| 📄 Documentado | Status do documento | Ids e nomes gravados no banco, quem grava cada um e o fluxo (item 5.7) |

### O que o front precisa alterar agora

#### Antes: o que é a competência

A competência é **o mês (ou o ano) a que o documento se refere**. Não é a data em que ele foi enviado. Exemplo: a guia do FGTS paga em **novembro**, referente aos salários de **outubro**, tem competência `"2026-10"`, mesmo enviada em novembro.

| Tipo de documento | A competência é… | Exemplo |
|---|---|---|
| **Comum** (ASO, CTPS, RG, NF…) | opcional e livre, pode vir vazia | `""` ou `"2026-11"` |
| **Mensal** (ex.: FGTS) | **obrigatória**, formato `AAAA-MM` | `"2026-10"` |
| **Anual** | **obrigatória**, formato `AAAA` | `"2025"` |

Num tipo mensal ou anual, a empresa precisa mandar o documento **do período anterior**. Em novembro de 2026, o FGTS exigido é o de `"2026-10"`. Quando o mês vira, o documento volta a ficar pendente até chegar o do mês novo. Os detalhes estão no item 5.8.

#### Alterações, todas na tela de envio de documento

| # | O que fazer | Onde (repositório do front) | Por quê |
|---|---|---|---|
| 1 | **Pôr o campo "Competência" no formulário de envio**, que vai no `competency` do `POST /api/v1/submissions`. Sugestão: já preenchido com o mês anterior (`requiredCompetency()`, item 7) | `src/features/documentos/components/EnvioDrawer.tsx`, na chamada `enviarDocumento` (~linha 89). O `DadosEnvio.competency` de `src/shared/api/portal.ts` já existe | Sem o campo, o envio de um tipo periódico (FGTS) volta com `422 COMPETENCY_REQUIRED` |
| 2 | **Tratar os erros `COMPETENCY_REQUIRED` e `INVALID_COMPETENCY_FORMAT`**. No `COMPETENCY_REQUIRED`, mostre o campo e peça para preencher. No `INVALID_COMPETENCY_FORMAT`, mostre o `title`, que já traz o formato certo (ex.: "A competência deve estar no formato AAAA-MM.") | `src/shared/strings/pages/documentos.ts`, bloco `erros` (mensagens). O tratamento fica no `EnvioDrawer.tsx` (`mensagemDoErro` e `confirmar`) | Nenhuma rota diz hoje quais tipos são periódicos: é esse erro que avisa. Sem a mensagem, aparece a genérica |
| 3 | **Documento de mês novo é envio novo (`POST /submissions`), não substituição (`/replace`)**. A substituição serve só para corrigir reprovado ou vencido **da mesma competência** | `EnvioDrawer.tsx`, onde decide entre `substituirDocumento` e `enviarDocumento` (~linha 86) | A substituição copia a competência antiga e não deixa trocar |
| 4 | **Tirar o CPF e o nome do funcionário**. Nada quebra se ficar, porque a API ignora esses campos, mas eles não têm mais efeito | `EnvioDrawer.tsx`: campos de CPF e nome e o estado `pedeFuncionario`. `portal.ts`: `employeeCpf` e `employeeName` em `DadosEnvio`. `documentos.ts`: mensagens `EMPLOYEE_IDENTIFICATION_REQUIRED` e `INVALID_CPF_*`. `src/shared/lib`: `formatCpf` e `cpfValido`, se nada mais usar | O funcionário saiu da aplicação: a API não pede nem guarda mais CPF e nome |
| 5 | **Trocar a cópia deste contrato** que fica na raiz do front pela versão nova | `api-contract.md`, na raiz do front | A cópia do front está desatualizada |

---

## 1. Convenções gerais

| Item | Valor |
|---|---|
| Base URL (dev) | `http://localhost:5053` (ou `https://localhost:7111`) |
| Swagger (só em dev) | `/swagger` |
| Health check | `GET /health` → `200 Healthy` |
| Formato | JSON (`application/json`), exceto envio de arquivo (`multipart/form-data`) |
| Nomes de campos | `camelCase` nas respostas. No request JSON, o nome do campo não diferencia maiúsculas de minúsculas |
| IDs | GUID em string (`"a8000000-0000-0000-0000-000000000001"`), exceto `workflowId`, que é número |
| Data e hora | ISO 8601 em UTC: `"2026-11-29T14:03:00Z"` |
| Data sem hora | `"2026-11-01"` (campos `startDt` e `endDt`) |
| Autenticação | `Authorization: Bearer <accessToken>` em toda rota marcada com 🔒 |
| CORS | Só as origens de `Cors:AllowedOrigins`. O header `Retry-After` é exposto |

### 1.1 Empresa sempre pelo token

A empresa logada vem **sempre** do access token (claim `enterpriseId`). Nenhuma rota recebe `enterpriseId` no body ou na query. Um recurso de outra empresa responde **404**, como se não existisse.

### 1.2 Formato de erro (ProblemDetails)

Todo erro tem o mesmo formato. O front deve decidir pelo campo **`code`**, nunca pelo texto de `title`.

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.5",
  "title": "Código inválido ou expirado. Solicite um novo código.",
  "status": 400,
  "code": "INVALID_CODE",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

Um erro de validação de campo (400 `VALIDATION_ERROR`) traz também `errors`, com a lista de mensagens de cada campo:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "Um ou mais campos da requisição são inválidos.",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "errors": {
    "Cnpj": ["O CNPJ é obrigatório."],
    "Password": ["A senha é obrigatória."]
  },
  "traceId": "00-..."
}
```

> Em `errors`, a chave é o nome da propriedade em PascalCase (`Cnpj`, `NewPassword`, `EnterpriseWorkflowId`, `File`).

### 1.3 Erros que valem para qualquer rota

| Status | `code` | Quando | O que o front faz |
|---|---|---|---|
| 401 | `UNAUTHENTICATED` | Rota 🔒 sem token, com token inválido ou expirado, ou com refresh token no lugar do access | Tenta `POST /auth/refresh`. Se falhar, manda para o login |
| 401 | `INVALID_ACCESS_TOKEN` | Token válido, mas sem `enterpriseId` utilizável | Manda para o login |
| 429 | `TOO_MANY_REQUESTS` | Passou do rate limit (ver 1.4) | Espera os segundos do header `Retry-After` |
| 500 | `INTERNAL_ERROR` | Erro inesperado | Mostra uma mensagem genérica e registra o `traceId` |

> Um GUID malformado na URL (ex.: `/api/v1/workflows/abc/documents`) não casa com nenhuma rota e responde **404 sem corpo**.

### 1.4 Rate limit

| Policy | Rotas | Limite (padrão) | Partição |
|---|---|---|---|
| `AuthSensitive` | `login`, `refresh`, `forgot-password`, `validate-code`, `reset-password` | 10 requisições a cada 60 s | IP |
| `DocumentUpload` | `POST /submissions` e `POST /submissions/{id}/replace` | 30 requisições a cada 60 s | Empresa do token |

Quando passa do limite: `429`, com o header `Retry-After: <segundos>` e `code: "TOO_MANY_REQUESTS"`.

---

## 2. Autenticação (`/api/v1/auth`)

### 2.1 Tokens

| Token | Validade | Uso |
|---|---|---|
| `accessToken` (JWT) | **15 min** (`accessTokenExpiresAt`) | `Authorization: Bearer` em toda rota 🔒 |
| `refreshToken` (JWT) | **7 dias** | Só em `POST /auth/refresh`. Não serve como Bearer |

- O refresh devolve um **par novo**. Guarde os dois.
- O refresh token antigo continua válido até expirar, porque o servidor não guarda sessão. Para "deslogar", basta apagar os tokens no front.
- Tolerância de relógio zero: o token expira exatamente em `accessTokenExpiresAt`. Vale renovar uns 30 s antes.

### 2.2 Regras de senha

Valem para a troca de senha do primeiro acesso e para a redefinição. Senha fora da regra → `422 WEAK_PASSWORD`, com o motivo no `title`.

- de 8 caracteres a 72 bytes (acentos e emoji contam mais de 1 byte);
- ao menos 1 letra maiúscula, 1 minúscula, 1 número e 1 caractere especial (espaço não conta como especial);
- espaços no início ou no fim fazem parte da senha e não são cortados.

### 2.3 `POST /api/v1/auth/login`

Request:
```json
{ "cnpj": "20304050000170", "password": "Senha@123" }
```
- `cnpj`: obrigatório, de 14 a 18 caracteres. Aceita máscara (`20.304.050/0001-70`).
- `password`: obrigatório.

Resposta `200`:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "accessTokenExpiresAt": "2026-11-29T14:18:00Z",
  "passwordIsProvisional": true
}
```

Se `passwordIsProvisional = true`, o front deve **levar o usuário direto para a troca de senha do primeiro acesso** (2.5). A API **não bloqueia** as outras rotas enquanto a senha é provisória: quem garante isso é o front.

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Campo ausente ou tamanho inválido |
| 401 | `INVALID_CREDENTIALS` | CNPJ inexistente, CNPJ inválido, empresa sem credencial ou senha errada. É sempre o mesmo erro |
| 403 | `ENTERPRISE_INACTIVE` | Empresa desativada pela Jotanunes |
| 429 | `TOO_MANY_REQUESTS` | Rate limit |

> **Login de teste em dev:** CNPJ `11222333000181`, senha `Admin@123` (empresa "Admin", senha já definitiva). O seed dá a ela dados para testar todas as telas:
>
> | Obra | Workflows (vínculos) | Documentos | `pending-counts` |
> |---|---|---|---|
> | Residencial Jardim das Flores (`a2..01`) | Serviço padrão (`ad200000-...-000000000001`) | ASO aprovado **vencendo em 20 dias** · CTPS **reprovado** · RG **nunca enviado** | 2 |
> | Condomínio Parque das Águas (`a2..03`) | Serviço em altura v2 (`ad200000-...-000000000003`) · Material padrão (`ad200000-...-000000000004`) | ASO **vencido** · NR-35 **nunca enviado** · PGR (opcional) **reprovado** · NF **aprovada sem validade** | 2 |
> | Torre Empresarial Atlântico (`a2..04`) | Serviço padrão (`ad200000-...-000000000002`), **o mesmo workflow da obra 01, em outra lista** | ASO aprovado (com uma versão reprovada no histórico) · CTPS **aguardando validação** · RG **em análise** | 0 |
> | Galpão Logístico Norte (`a2..05`) | nenhum | — | 0 |
>
> `pending-summary` do admin: `pendingCount` 7, `upcomingExpirationCount` 1 (`["ASO"]`); com `requireAtention=true`, `pendingCount` 4. As datas são relativas ao dia em que o banco foi criado, então "a vencer" e "vencido" continuam valendo.

### 2.4 `POST /api/v1/auth/refresh`

Request:
```json
{ "refreshToken": "eyJhbGciOi..." }
```

Resposta `200`:
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi...",
  "accessTokenExpiresAt": "2026-11-29T14:33:00Z"
}
```

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | `refreshToken` ausente |
| 401 | `INVALID_REFRESH_TOKEN` | Token inválido, expirado ou de empresa sem credencial. Manda para o login |
| 403 | `ENTERPRISE_INACTIVE` | Empresa desativada |
| 429 | `TOO_MANY_REQUESTS` | Rate limit |

### 2.5 `POST /api/v1/auth/change-password-first-access` 🔒

Troca a senha provisória. Exige o access token recebido no login.

Request:
```json
{
  "currentPassword": "Provisoria@1",
  "newPassword": "MinhaSenha@2026",
  "newPasswordConfirmation": "MinhaSenha@2026"
}
```

Resposta: `204 No Content`. Os tokens atuais continuam válidos, então não é preciso logar de novo.

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Campo ausente ou confirmação diferente da nova senha (erro em `errors.NewPasswordConfirmation`) |
| 401 | `INVALID_CREDENTIALS` | Senha atual incorreta |
| 401 | `UNAUTHENTICATED` | Sem token ou token expirado |
| 403 | `ENTERPRISE_INACTIVE` | Empresa desativada |
| 409 | `PASSWORD_NOT_PROVISIONAL` | A senha já foi trocada antes |
| 422 | `NEW_PASSWORD_MUST_DIFFER` | Nova senha igual à provisória |
| 422 | `WEAK_PASSWORD` | Fora das regras do item 2.2 |

### 2.6 Esqueci minha senha (3 passos)

```
[tela CNPJ] --forgot-password--> e-mail com código de 6 dígitos (vale 15 min)
[tela código] --validate-code--> resetToken (vale 10 min, uso único)
[tela nova senha] --reset-password--> 204, volta para o login
```

#### `POST /api/v1/auth/forgot-password`

```json
{ "cnpj": "20304050000170" }
```

Resposta: **sempre `204`**, exista ou não o CNPJ. A resposta nunca revela se há cadastro.
- Um novo código só é gerado se tiver passado **60 s** desde o último pedido. Antes disso, a API também responde 204, mas não manda outro e-mail. O botão "reenviar" pode ter um contador de 60 s.
- Erros possíveis: `400 VALIDATION_ERROR` e `429 TOO_MANY_REQUESTS`.

> ⚠️ Em dev, o envio de e-mail ainda é um mock (`NoopEmailSender`): o código não chega por e-mail.

#### `POST /api/v1/auth/validate-code`

```json
{ "cnpj": "20304050000170", "code": "483920" }
```
- `code`: exatamente 6 dígitos.

Resposta `200`:
```json
{ "resetToken": "q8Vt3mZ...base64url...", "expiresInSeconds": 600 }
```

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Código fora do formato de 6 dígitos ou CNPJ ausente |
| 400 | `INVALID_CODE` | Código errado, expirado, esgotado (máximo de 5 tentativas) ou CNPJ sem cadastro. É sempre o mesmo erro |
| 429 | `TOO_MANY_REQUESTS` | Rate limit |

#### `POST /api/v1/auth/reset-password`

```json
{
  "resetToken": "q8Vt3mZ...",
  "newPassword": "NovaSenha@2026",
  "newPasswordConfirmation": "NovaSenha@2026"
}
```

Resposta: `204`. Em seguida, mande o usuário para o login.

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Campo ausente |
| 400 | `INVALID_RESET_TOKEN` | Token inválido, expirado ou já usado. Volta para "esqueci minha senha" |
| 403 | `ENTERPRISE_INACTIVE` | Empresa desativada |
| 404 | `CREDENTIAL_NOT_FOUND` | Empresa sem credencial |
| 422 | `PASSWORD_CONFIRMATION_MISMATCH` | A confirmação é diferente da nova senha. **O token não é gasto**: dá para corrigir e reenviar |
| 422 | `WEAK_PASSWORD` | Fora das regras do item 2.2. O token também não é gasto |
| 429 | `TOO_MANY_REQUESTS` | Rate limit |

---

## 3. Obras da empresa (`/api/v1/constructions`) 🔒

### 3.1 `GET /api/v1/constructions`

Lista as obras em que a empresa logada está, ordenadas pelo nome. A obra aparece **mesmo que a empresa ainda não tenha workflow nela**. Use esta rota para montar os filtros de obra do front, e passe o `constructionId` escolhido para `GET /api/v1/workflows?constructionId=`.

**Parâmetros:** nenhum. A empresa vem do token. A rota sempre devolve todas as obras da empresa.

Resposta `200`:
```json
[
  {
    "constructionId": "a2000000-0000-0000-0000-000000000001",
    "constructionName": "Residencial Jardim das Flores",
    "joinedAt": "2026-02-10T09:00:00Z"
  },
  {
    "constructionId": "a2000000-0000-0000-0000-000000000004",
    "constructionName": "Torre Empresarial Atlântico",
    "joinedAt": "2026-06-10T14:00:00Z"
  }
]
```

| Campo | Tipo | Descrição |
|---|---|---|
| `constructionId` | GUID | Id da obra. É o valor do filtro `constructionId` nas outras rotas |
| `constructionName` | string | Nome da obra |
| `joinedAt` | datetime | Quando a empresa entrou na obra |

- Empresa sem obras: `200 []`.
- Erros: só os gerais (401, 500).

### 3.2 `GET /api/v1/constructions/pending-counts`

Quantos documentos **obrigatórios** a empresa **ainda precisa enviar** em cada obra. Serve para badges e contadores nos filtros de obra.

**Parâmetros:** nenhum. A empresa vem do token. A rota sempre devolve todas as obras da empresa, e não tem filtro de obra: para uma obra só, pegue o item dela na lista.

O que conta como pendente de envio:

| Situação do documento (por vínculo) | Conta? |
|---|---|
| Nunca enviado (`documentSubmissionId == null` em `/documents`) | ✅ sim |
| Reprovado (status 3: a empresa precisa substituir) | ✅ sim |
| Aprovado e vencido (`"Vencido"`) | ✅ sim |
| Enviado e aguardando a validação (status 1) | ❌ não |
| Em análise pela Jotanunes (status 5) | ❌ não |
| Aprovado e válido (`"Atendido"`) | ❌ não |

- **Só documentos obrigatórios** (`required = true`) entram. Opcionais nunca contam, mesmo que não tenham sido enviados ou tenham sido reprovados.
- A conta é **por vínculo** (empresa + obra + workflow) e depois somada por obra. Se a mesma CND é exigida em duas obras e só foi enviada em uma, ela conta 1 na outra.
- **Toda obra da empresa aparece**, inclusive as que não têm workflow, com `pendingCount: 0`. A lista vem ordenada pelo nome da obra.

Resposta `200`:
```json
[
  {
    "constructionId": "a2000000-0000-0000-0000-000000000001",
    "constructionName": "Residencial Jardim das Flores",
    "pendingCount": 4
  },
  {
    "constructionId": "a2000000-0000-0000-0000-000000000004",
    "constructionName": "Torre Empresarial Atlântico",
    "pendingCount": 3
  }
]
```

| Campo | Tipo | Descrição |
|---|---|---|
| `constructionId` | GUID | Id da obra (o mesmo de `GET /constructions`) |
| `constructionName` | string | Nome da obra |
| `pendingCount` | number | Documentos obrigatórios nunca enviados, reprovados ou vencidos, somados em todos os workflows da obra |

- Empresa sem obras: `200 []`.
- Erros: só os gerais (401, 500).

> Não confunda com o `pending-summary` (5.5): lá, "pendente" é tudo que não está "Atendido", obrigatório ou opcional, inclusive o que está aguardando validação ou em análise.

---

## 4. Workflows da empresa (`/api/v1/workflows`) 🔒

### Conceitos

- **Workflow**: uma lista de documentos que a Jotanunes exige (ex.: "Serviço padrão" pede ASO, CTPS e RG).
- **Vínculo (`enterpriseWorkflowId`)**: a empresa segue um workflow **em uma obra**. Se a mesma empresa segue o mesmo workflow em duas obras, são **dois vínculos**, e cada um tem seus próprios envios. O mesmo documento em workflows ou obras diferentes é enviado e avaliado **separadamente**.
- A lista mostra só os vínculos **vigentes** (início ≤ hoje e fim vazio ou ≥ hoje).
- ⚠️ O `enterpriseWorkflowId` **muda quando o workflow ganha uma versão nova**: a Jotanunes encerra o vínculo antigo e abre outro. **Não guarde esse id por muito tempo**. A tela sempre parte da lista. Se a tela de documentos responder `404 WORKFLOW_NOT_FOUND`, recarregue a lista.

### 4.1 `GET /api/v1/workflows?constructionId={guid}`

Lista os workflows da empresa logada, ordenados por obra e, dentro de cada obra, pelo nome do workflow.

| Query | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `constructionId` | GUID | não | Restringe a uma obra. Uma obra sem vínculo da empresa devolve `[]` |

Resposta `200` (sem filtro):
```json
[
  {
    "enterpriseWorkflowId": "a5000000-0000-0000-0000-000000000002",
    "workflowId": 5,
    "workflowName": "Documentação da Empresa",
    "workflowVersion": 1.00,
    "constructionId": "a2000000-0000-0000-0000-000000000001",
    "constructionName": "Residencial Jardim das Flores",
    "limitExpiresDays": 30,
    "startDt": "2026-10-01",
    "endDt": null
  },
  {
    "enterpriseWorkflowId": "a5000000-0000-0000-0000-000000000004",
    "workflowId": 6,
    "workflowName": "Documentação de Funcionários",
    "workflowVersion": 1.00,
    "constructionId": "a2000000-0000-0000-0000-000000000001",
    "constructionName": "Residencial Jardim das Flores",
    "limitExpiresDays": 30,
    "startDt": "2026-10-01",
    "endDt": null
  },
  {
    "enterpriseWorkflowId": "a8000000-0000-0000-0000-000000000001",
    "workflowId": 2,
    "workflowName": "Serviço padrão",
    "workflowVersion": 1.00,
    "constructionId": "a2000000-0000-0000-0000-000000000001",
    "constructionName": "Residencial Jardim das Flores",
    "limitExpiresDays": 30,
    "startDt": "2026-02-10",
    "endDt": null
  },
  {
    "enterpriseWorkflowId": "a8000000-0000-0000-0000-000000000010",
    "workflowId": 2,
    "workflowName": "Serviço padrão",
    "workflowVersion": 1.00,
    "constructionId": "a2000000-0000-0000-0000-000000000004",
    "constructionName": "Torre Empresarial Atlântico",
    "limitExpiresDays": 20,
    "startDt": "2026-06-10",
    "endDt": null
  }
]
```

| Campo | Tipo | Descrição |
|---|---|---|
| `enterpriseWorkflowId` | GUID | Id do vínculo. É o que vai em `/documents` e no envio |
| `workflowId` | number | Id do workflow. Se repete quando a empresa segue o mesmo workflow em outra obra |
| `workflowName` | string | Título do workflow para a tela |
| `workflowVersion` | number | Versão vigente (ex.: `1.00`, `2.00`) |
| `constructionId` / `constructionName` | GUID / string | Obra do vínculo |
| `limitExpiresDays` | number | Prazo de entrega, em dias, para a empresa |
| `startDt` | date | Início do vínculo. O prazo conta a partir daqui |
| `endDt` | date \| null | Fim do vínculo. `null` = aberto |

- Empresa sem workflows: `200 []`.
- Erros: só os gerais (401, 500).

Exemplo com filtro: `GET /api/v1/workflows?constructionId=a2000000-0000-0000-0000-000000000004` → só o item da "Torre Empresarial Atlântico".

### 4.2 `GET /api/v1/workflows/{enterpriseWorkflowId}/documents?requireAtention=&approved=&pending=&optional=`

É **a rota principal da tela de documentos**. Lista os documentos exigidos por **um** workflow da empresa **numa obra** (o vínculo), com a situação de cada um **naquele vínculo**. A ordem é a de exibição definida pela Jotanunes.

**Parâmetro da URL:**

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `enterpriseWorkflowId` | GUID | O vínculo (workflow + obra), tirado de `GET /api/v1/workflows` (4.1). Não existe parâmetro de obra: o vínculo já é de uma obra só |

**Filtros** (query, todos boolean e opcionais, padrão `false`):

| Query | Devolve | Status do backend (item 5.7) |
|---|---|---|
| `requireAtention=true` | **O que a empresa precisa resolver**: obrigatório **nunca enviado**, ou **qualquer** documento (obrigatório ou opcional) **reprovado** ou **vencido**, porque precisa de correção | sem envio (só obrigatório), `Rejected` (3) ou `Approved` (2) vencido |
| `approved=true` | Aprovados **dentro da validade** | `Approved` (2) não vencido |
| `pending=true` | Enviados e **aguardando**, seja a validação automática ou a análise da Jotanunes | `Pending` (1) ou `RevisionRequired` (5) |
| `optional=true` | **Só os opcionais**, em qualquer situação | — |

- **Nenhum filtro:** devolve todos os documentos do vínculo.
- **Mais de um filtro:** devolve a **união**, ainda na ordem de exibição. Ex.: `?requireAtention=true&approved=true`.
- ⚠️ **Documento enviado e aguardando** (`Pending` ou `RevisionRequired`) **nunca** aparece em `requireAtention`, porque não depende da empresa. Ele aparece em `pending`.
- O `requireAtention` desta rota é **diferente** do `pending-counts` (3.2) e do `pending-summary?requireAtention` (5.5): aqui também entram **opcionais reprovados ou vencidos**, e lá só obrigatórios. Um opcional **nunca enviado** não está em `requireAtention`, só em `optional`.
- O cancelado (4) só aparece na lista sem filtro ou em `optional`. Nenhuma rota grava esse status hoje.
- Exemplo: `GET /api/v1/workflows/a8000000-0000-0000-0000-000000000001/documents?requireAtention=true` → só o que a Beta precisa enviar ou corrigir no "Serviço padrão" da obra "Residencial Jardim das Flores".

Resposta `200`:
```json
[
  {
    "documentDefinitionId": "a4000000-0000-0000-0000-000000000001",
    "documentDefinitionName": "ASO",
    "required": true,
    "status": "Atendido",
    "documentSubmissionId": "c1d2e3f4-0000-0000-0000-000000000001",
    "expiresAt": "2027-06-10T00:00:00Z"
  },
  {
    "documentDefinitionId": "a4000000-0000-0000-0000-000000000002",
    "documentDefinitionName": "CTPS",
    "required": true,
    "status": "Em análise",
    "documentSubmissionId": "c1d2e3f4-0000-0000-0000-000000000002",
    "expiresAt": null
  },
  {
    "documentDefinitionId": "a4000000-0000-0000-0000-000000000003",
    "documentDefinitionName": "RG",
    "required": true,
    "status": "Pendente",
    "documentSubmissionId": null,
    "expiresAt": null
  }
]
```

| Campo | Tipo | Descrição |
|---|---|---|
| `documentDefinitionId` | GUID | Tipo de documento. Vai no envio |
| `documentDefinitionName` | string | Nome para a tela |
| `required` | boolean | Obrigatório ou opcional |
| `status` | string | Ver a tabela abaixo |
| `documentSubmissionId` | GUID \| null | Envio **mais recente** desse documento neste workflow. `null` = nunca enviado. Usado em `/status` e `/replace` |
| `expiresAt` | datetime \| null | Validade do envio mais recente. `null` = sem validade ou nunca enviado |

Valores de `status`:

| `status` | Significado | Ação sugerida na tela |
|---|---|---|
| `"Pendente"` | **Falta o documento**: nunca enviado (`documentSubmissionId == null`), **ou** reprovado (`documentSubmissionId` preenchido: confirme com `/status` → `Rejected`) | Sem id → botão **Enviar**. Com id → mostre `rejectionReason` de `/status` e o botão **Substituir** |
| `"Em análise"` | Enviado e aguardando: a validação automática (`Pending` no backend) **ou** a análise da Jotanunes (`RevisionRequired`) | Só leitura |
| `"Atendido"` | Aprovado e dentro da validade | Só leitura. Mostrar `expiresAt` |
| `"Vencido"` | Foi aprovado, mas passou de `expiresAt` | Botão **Substituir** |

> ⚠️ **Exceção de nomenclatura (vale para o front inteiro):** o `Pending` do backend **não** é o "Pendente" do front. `Pending` (status 1) é um documento **já enviado e aguardando a validação**, e o front deve mostrá-lo como **"Em análise"**. No front, **"Pendente" significa a falta do documento**: nunca enviado ou reprovado e precisando ser enviado de novo. Esta rota já devolve `"Em análise"` para o `Pending`. Ao ler `GET /submissions/{id}/status`, que devolve `"Pending"`, o front faz a mesma tradução.

- Workflow sem documentos: `200 []`.

| Status | `code` | Quando |
|---|---|---|
| 404 | `WORKFLOW_NOT_FOUND` | Vínculo de outra empresa, encerrado (por exemplo, trocou de versão) ou inexistente. Recarregue a lista |

---

## 5. Documentos e envios (`/api/v1/submissions`) 🔒

### 5.1 Arquivos aceitos

O `Content-Type` **do arquivo** (a parte `file` do multipart) define o formato:

| Formato | Content-Type |
|---|---|
| PDF | `application/pdf` |
| PNG | `image/png` |
| JPEG | `image/jpeg` |
| DOCX | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |

- Cada tipo de documento aceita **só alguns** desses formatos e tem um **tamanho máximo** próprio, definidos pela Jotanunes. Hoje nenhuma rota da externa expõe essas regras, então o front só descobre a violação pelo erro (`INVALID_FILE_FORMAT` / `FILE_TOO_LARGE`).
- O limite absoluto do corpo da requisição é **20 MB**. Acima disso, o servidor recusa antes de processar.
- O mesmo arquivo (mesmo conteúdo, mesmo hash) não pode ser enviado duas vezes, nem para documentos diferentes: `409 DUPLICATE_FILE_ALREADY_SUBMITTED`.

### 5.2 `POST /api/v1/submissions` (enviar documento)

`Content-Type: multipart/form-data`

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `file` | arquivo | sim | O documento |
| `enterpriseWorkflowId` | GUID | sim | Vínculo da lista do item 4.1. Diz a qual workflow e a qual obra o envio pertence |
| `documentDefinitionId` | GUID | sim | Tipo de documento da lista do item 4.2 |
| `competency` | string (máx. 20) | condicional | Competência a que o documento se refere. **Obrigatória em tipo periódico**, no formato `AAAA-MM` (mensal) ou `AAAA` (anual), e para atender precisa ser o período anterior (item 5.8). Em tipo não periódico é livre e opcional, ex.: `"2026-11"` |
| Header `Idempotency-Key` | string | não | Aceito, mas ainda não tem efeito |


Exemplo (fetch):
```ts
const form = new FormData();
form.append("file", arquivo);                       // File do <input type="file">
form.append("enterpriseWorkflowId", "a8000000-0000-0000-0000-000000000001");
form.append("documentDefinitionId", "a4000000-0000-0000-0000-000000000003");
form.append("competency", "2026-11");

const res = await fetch(`${API}/api/v1/submissions`, {
  method: "POST",
  headers: { Authorization: `Bearer ${accessToken}` }, // NÃO defina Content-Type: o browser põe o boundary
  body: form,
});
```

Resposta `201 Created` (header `Location: /api/v1/submissions/{documentSubmissionId}/status`):
```json
{
  "workflowSubmissionId": "7b0e7c55-3d0f-4f5e-9d0b-6f1f2a9b1c01",
  "documentSubmissionId": "c1d2e3f4-0000-0000-0000-000000000003",
  "status": "Recebido"
}
```

- `"Recebido"` só confirma que o arquivo chegou. A **validação é assíncrona**: um worker confere o arquivo depois. Atualize a tela pelo `/documents` ou pelo `/status`.

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Falta `file`, `enterpriseWorkflowId` ou `documentDefinitionId`, um GUID é inválido ou um campo passou do tamanho |
| 404 | `DOCUMENT_DEFINITION_NOT_FOUND` | Tipo de documento inexistente |
| 404 | `WORKFLOW_NOT_FOUND` | Vínculo de outra empresa, encerrado ou inexistente. Recarregue a lista |
| 409 | `DUPLICATE_FILE_ALREADY_SUBMITTED` | Este arquivo já foi enviado antes |
| 422 | `DOCUMENT_NOT_REQUIRED_FOR_WORKFLOW` | Este workflow não pede esse tipo de documento |
| 422 | `UNSUPPORTED_CONTENT_TYPE` | O formato do arquivo não está entre os da tabela 5.1 |
| 422 | `INVALID_FILE_FORMAT` | O formato é conhecido, mas este tipo de documento não o aceita |
| 422 | `FILE_TOO_LARGE` | Passou do tamanho máximo do tipo |
| 422 | `COMPETENCY_REQUIRED` | Tipo periódico sem `competency` (item 5.8) |
| 422 | `INVALID_COMPETENCY_FORMAT` | `competency` fora do formato do tipo: `AAAA-MM` no mensal, `AAAA` no anual (item 5.8) |
| 413 | — | Corpo acima de 20 MB |
| 429 | `TOO_MANY_REQUESTS` | Mais de 30 envios por minuto |

### 5.3 `POST /api/v1/submissions/{documentSubmissionId}/replace` (substituir)

Envia uma versão nova de um documento **reprovado** ou **vencido**. O histórico é mantido, e a competência é copiada do envio original. A versão nova continua no **mesmo vínculo** (workflow + obra) do envio original, então não é preciso mandar `enterpriseWorkflowId`.

**Parâmetro da URL:** `documentSubmissionId` (GUID), o `documentSubmissionId` da linha em `/workflows/{id}/documents`. Não há parâmetros de query.

`Content-Type: multipart/form-data`

| Campo | Tipo | Obrigatório |
|---|---|---|
| `file` | arquivo | sim |

Resposta `200`:
```json
{
  "documentSubmissionVersionId": "e9a1b2c3-0000-0000-0000-000000000001",
  "status": "Recebido"
}
```

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Sem `file` |
| 404 | `DOCUMENT_SUBMISSION_NOT_FOUND` | Envio de outra empresa ou inexistente |
| 404 | `DOCUMENT_DEFINITION_NOT_FOUND` | O tipo do documento foi removido |
| 409 | `DUPLICATE_FILE_ALREADY_SUBMITTED` | Arquivo repetido |
| 409 | `DOCUMENT_SUBMISSION_CONCURRENT_UPDATE` | Outra substituição do mesmo documento foi feita ao mesmo tempo. Recarregue |
| 422 | `DOCUMENT_NOT_ELIGIBLE_FOR_REPLACEMENT` | O documento não está reprovado nem vencido (ex.: aprovado e válido, ou em análise) |
| 422 | `UNSUPPORTED_CONTENT_TYPE` / `INVALID_FILE_FORMAT` / `FILE_TOO_LARGE` | Iguais aos do envio |
| 429 | `TOO_MANY_REQUESTS` | Rate limit de upload |

### 5.4 `GET /api/v1/submissions/{documentSubmissionId}/status`

Situação detalhada da versão vigente de um envio. Use para mostrar o motivo de uma reprovação, ou para acompanhar um envio recém-feito.

**Parâmetro da URL:** `documentSubmissionId` (GUID), devolvido no envio (5.2) e em `/workflows/{id}/documents`. Não há parâmetros de query.

Resposta `200`:
```json
{
  "documentSubmissionId": "c1d2e3f4-0000-0000-0000-000000000002",
  "status": "Rejected",
  "rejectionReason": "Data de emissão pouco legível.",
  "iaScore": 0.45
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `status` | string | ⚠️ **Em inglês** (é o nome do enum), diferente do `/documents`. Ver a tabela abaixo |
| `rejectionReason` | string \| null | Só quando `status = "Rejected"`: a observação da validação automática. O motivo da análise humana ainda não aparece aqui |
| `iaScore` | number \| null | Confiança da validação automática, de 0 a 1 (2 casas decimais). `null` = ainda não avaliado |

| `status` (`/status`) | Equivale em `/documents` | Pode substituir? |
|---|---|---|
| `Pending` | **Em análise** (aguardando a validação). ⚠️ Mostre como "Em análise", nunca como "Pendente" | não |
| `RevisionRequired` | Em análise | não |
| `Approved` | Atendido (ou Vencido, se passou de `expiresAt`) | só se vencido |
| `Rejected` | Pendente (precisa enviar de novo) | **sim** |
| `Cancelled` | Pendente | não |

> A lista completa, com os ids e nomes gravados no banco e quem grava cada um, está no item 5.7.

| Status | `code` | Quando |
|---|---|---|
| 404 | `DOCUMENT_SUBMISSION_NOT_FOUND` | Envio de outra empresa, inexistente ou sem versão |

### 5.5 `GET /api/v1/submissions/pending-summary?constructionId={guid}&requireAtention={bool}`

Resumo de pendências da empresa para um dashboard ou um badge. A conta é feita **por vínculo** (empresa + obra + workflow): o mesmo workflow em duas obras são duas listas, com envios próprios. Se a mesma CND é exigida nas obras A e B e só foi aprovada na A, ela conta como pendente na B.

| Query | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `constructionId` | GUID | não | Só os vínculos daquela obra. Sem o parâmetro, soma todas as obras. Obra sem vínculo da empresa → tudo zero |
| `requireAtention` | boolean | não (padrão `false`) | `true` faz o `pendingCount` contar só o que **a empresa precisa enviar**, com a mesma regra do `pending-counts` (3.2), somado em todas as obras do filtro (geral, não por obra) |

Resposta `200`:
```json
{ "pendingCount": 3, "upcomingExpirationCount": 1, "nextExpiringDocumentNames": ["Certidão Negativa de Débitos"] }
```
- `pendingCount` depende de `requireAtention`:

| Situação (por vínculo) | `requireAtention=false` (padrão) | `requireAtention=true` |
|---|---|---|
| Nunca enviado | ✅ | ✅ só se obrigatório |
| Reprovado (3) | ✅ | ✅ só se obrigatório |
| Aprovado e vencido | ✅ | ✅ só se obrigatório |
| Aguardando validação (1) | ✅ | ❌ |
| Em análise (5) | ✅ | ❌ |
| Cancelado (4) | ✅ | ❌ |
| Aprovado e válido | ❌ | ❌ |
| Documento opcional | ✅ conta | ❌ nunca conta |

- Com `requireAtention=true` e sem `constructionId`, o `pendingCount` é a soma dos `pendingCount` de `GET /constructions/pending-counts`.

Campos da resposta:

| Campo | Tipo | O que é | Afetado por |
|---|---|---|---|
| `pendingCount` | number | Quantidade de pendências, pela regra da tabela acima | `constructionId` e `requireAtention` |
| `upcomingExpirationCount` | number | Quantos documentos **aprovados e ainda válidos** vencem nos **próximos 30 dias** (de agora até agora + 30 dias, inclusive). Não entram: os já vencidos, os sem validade (`expiresAt` nulo) e os que não estão aprovados. Entram obrigatórios e opcionais | só `constructionId` (`requireAtention` não muda) |
| `nextExpiringDocumentNames` | string[] | Nomes desses mesmos documentos, **até 5**, do vencimento mais próximo ao mais distante. Traz só o nome: sem data, sem workflow e sem obra. Sem filtro de obra, o mesmo nome pode aparecer mais de uma vez (um por obra) | só `constructionId` |
- Para o número de um workflow específico numa obra, conte os itens de `GET /api/v1/workflows/{enterpriseWorkflowId}/documents` que não estão `"Atendido"`.
- Erros: só os gerais (401, 500).

### 5.6 Rota antiga (evitar nas telas novas)

#### `GET /api/v1/submissions/checklist`

Esta rota **junta todos os workflows e todas as obras** da empresa: o mesmo documento aparece uma vez só, sem dizer de qual workflow ou de qual obra é. Para a tela de workflows, use os itens 4.1 e 4.2.

**Parâmetros:** nenhum, nem de obra nem de status. A rota sempre devolve a lista inteira. `required` fica `true` se algum vínculo exigir o documento, e o `status` vem do envio mais recente daquele tipo, em qualquer workflow ou obra. Num tipo **periódico**, só conta o envio da competência exigida (item 5.8).
```json
[
  {
    "documentDefinitionId": "a4000000-0000-0000-0000-000000000001",
    "documentSubmissionId": "ad400000-0000-0000-0000-000000000001",
    "documentDefinitionName": "ASO",
    "required": true,
    "status": "Atendido",
    "expiresAt": "2027-06-10T00:00:00Z"
  }
]
```

| Campo | Tipo | Descrição |
|---|---|---|
| `documentDefinitionId` | GUID | Tipo de documento |
| `documentSubmissionId` | GUID \| null | **Novo.** Envio que define o `status` do item, o mesmo usado em `/status` e `/replace`. `null` = não há envio que conte: nunca enviado, ou, num tipo periódico, nenhum envio da competência exigida. Aí o caminho é o `POST /submissions` |
| `documentDefinitionName` | string | Nome |
| `required` | boolean | `true` se algum vínculo exige |
| `status` | string | `"Pendente"`, `"Em análise"`, `"Atendido"` ou `"Vencido"`. ⚠️ Aqui o documento aguardando validação (status 1) ainda vem como `"Pendente"`. Para diferenciar, veja o `documentSubmissionId` e chame `/status` |
| `expiresAt` | datetime \| null | Validade do envio que conta |

Com `documentSubmissionId`: `"Pendente"` com id = reprovado, cancelado ou aguardando validação (confirme em `/status`). `"Pendente"` sem id = falta enviar.

### 5.7 Status do documento: a fonte da verdade é o banco

> **Regra para o front:** os nomes e ids de status abaixo são os que o **backend grava no banco** (`tb_document_submission_status`). O front deve **sempre seguir estes valores**. Se algum enum, constante, label, filtro ou mock do front estiver diferente, **substitua pelo que está aqui**. Não invente status novos nem renomeie os existentes no front. Se esta tabela mudar no backend, este arquivo é atualizado junto.

O status fica em cada **versão** do envio (`tb_document_submission_version.document_submission_status_id`). Só vale o da versão vigente.

| id (banco) | Nome no banco | Valor em `GET /submissions/{id}/status` | Valor em `/workflows/{id}/documents` | Valor em `checklist` | **Como o front mostra** | Quem grava | Significado |
|---|---|---|---|---|---|---|---|
| — | (sem envio) | — | `"Pendente"` | `"Pendente"` | **Pendente** | — | Documento ainda não enviado |
| 1 | `Pendente` | `"Pending"` | `"Em análise"` | `"Pendente"` | **Em análise** ⚠️ | api-externa, no envio e na substituição | Arquivo recebido, aguardando a validação automática |
| 2 | `Aprovado` | `"Approved"` | `"Atendido"`, ou `"Vencido"` se passou de `expiresAt` | igual | **Atendido** / **Vencido** | api-interna: o avaliador da Jotanunes aprova | Documento aceito |
| 3 | `Reprovado` | `"Rejected"` | `"Pendente"` | `"Pendente"` | **Pendente** (com motivo e botão Substituir) | api-interna: o avaliador da Jotanunes reprova | Documento recusado. A empresa precisa enviar de novo |
| 4 | `Cancelado` | `"Cancelled"` | `"Pendente"` | `"Pendente"` | **Pendente** | Nenhuma rota grava hoje | Reservado |
| 5 | `Revisao Solicitada` | `"RevisionRequired"` | `"Em análise"` | `"Em análise"` | **Em análise** | Worker de validação, depois da IA. Também a api-interna, ao reverter uma decisão | Aguardando a análise humana da Jotanunes |

> ⚠️ **Exceção do status 1:** o nome no banco é `Pendente` e o enum é `Pending`, mas **para o front é "Em análise"**: o arquivo já foi enviado e está aguardando. No front, "Pendente" é **só a falta do documento** (nunca enviado, ou reprovado e precisando ser reenviado). A rota principal (`/workflows/{id}/documents`) já devolve `"Em análise"` para o status 1. O `checklist`, rota antiga, ainda devolve `"Pendente"`.

> O nome no banco é `Revisao Solicitada`, **sem acento**, exatamente assim.

#### Como o documento anda

```
empresa envia (externa)
  └─> 1 Pendente ──worker/IA──> 5 Revisao Solicitada ──avaliador Jotanunes──> 2 Aprovado
                                        ▲                                  └─> 3 Reprovado
                                        │                                          │
                                        └──── reverter decisão (2 ou 3) ───────────┘
3 Reprovado ou 2 Aprovado vencido ──empresa substitui (externa)──> versão nova em 1 Pendente
```

- **Fila do avaliador** (api-interna): só versões vigentes em **5**.
- **Aprovar ou reprovar** (api-interna): só a partir de **1** ou **5**. Aprovar grava **2**, reprovar grava **3**.
- **Reverter** (api-interna): só a partir de **2** ou **3**, e a versão volta para **5**.
- **Substituir** (externa, `POST /submissions/{id}/replace`): só quando a versão vigente está em **3**, ou em **2** já vencida. Cria uma versão nova em **1**. As versões antigas ficam no histórico.
- Hoje o worker de validação ainda não existe. Por isso, no seed os envios já nascem em **5**.

#### Três jeitos de mostrar o mesmo status

O mesmo status chega ao front de três formas diferentes, conforme a rota:
1. **Id e nome no banco** (`1`–`5`, `Pendente`…`Revisao Solicitada`): a referência. Não aparece direto nas respostas da externa.
2. **Nome do enum em inglês**: em `GET /submissions/{id}/status` (`Pending`, `Approved`, `Rejected`, `Cancelled`, `RevisionRequired`).
3. **Situação da exigência em português**: em `/documents` e `checklist` (`Pendente`, `Em análise`, `Atendido`, `Vencido`). É calculada a partir do status 1–5 e de `expiresAt`. Não é gravada no banco.

O front sempre mostra a coluna **"Como o front mostra"** da tabela acima, venha o status de onde vier.

### 5.8 Documentos periódicos (mensal e anual) e a competência

Alguns tipos de documento são **periódicos** (RF62): a empresa precisa mandar um a cada mês, ou a cada ano. Exemplo no seed: **"Guia de Recolhimento do FGTS"**, mensal, no workflow "Documentação da Empresa". A periodicidade vem de `tb_document_definition.recurrence_period_id`:

| id (banco) | Nome no banco | Formato da `competency` | Competência exigida (período **anterior**, pela data UTC) |
|---|---|---|---|
| 1 | `Mensal` | `"AAAA-MM"` (ex.: `"2026-10"`) | Em 29/11/2026 → `"2026-10"`. Em 01/01/2027 → `"2026-12"` |
| 2 | `Anual` | `"AAAA"` (ex.: `"2025"`) | Em 2026 → `"2025"` |
| — | (sem periodicidade) | livre, opcional (ex.: `"2026-11"` ou vazio) | — |

**No envio (`POST /submissions`):**
- Tipo periódico: `competency` é **obrigatória**, no formato exato da tabela. Ela é validada **antes do upload**, e o erro não gasta o arquivo:
  - sem `competency` → `422 COMPETENCY_REQUIRED` ("A competência é obrigatória para este tipo de documento.");
  - formato errado (ex.: `"10/2026"` num mensal, ou `"2026-10"` num anual) → `422 INVALID_COMPETENCY_FORMAT` (o `title` diz o formato esperado: "A competência deve estar no formato AAAA-MM.").
- O backend aceita **qualquer** competência válida, inclusive de outro mês. Mas, para a exigência ficar atendida, ela precisa ser a **competência exigida** da tabela.
- Tipo não periódico: `competency` continua livre e opcional.

**Na substituição (`/replace`):** a competência da versão anterior é copiada. Não dá para trocar a competência substituindo: para mandar outra competência, faça um envio novo (`POST /submissions`).

**No status (como o documento aparece nas listas):**
- Só conta o envio **da competência exigida**. Se a empresa mandou o FGTS de setembro e agora a exigida é outubro, o item volta a `"Pendente"` com `documentSubmissionId: null`, e é preciso fazer um envio novo com `competency: "2026-10"`.
- Na virada do mês ou do ano, todo tipo periódico volta a ficar pendente até chegar o envio da competência nova.
- ⚠️ **Hoje isso vale no `checklist`** (5.6). Nas rotas novas (`/workflows/{id}/documents`, `pending-summary` e `pending-counts`), o backend **ainda não aplica** a regra da competência: lá, o envio mais recente conta, de qualquer competência. Isso é uma correção pendente no backend.

**O que o front precisa ter** (a lista com os arquivos do front está em "O que o front precisa alterar agora", no começo do contrato):
1. No formulário de envio, um campo **Competência** que vá no `competency` do `POST /submissions`, com máscara `AAAA-MM` (mensal) ou `AAAA` (anual).
2. Tratar `422 COMPETENCY_REQUIRED`: mostrar o campo, já que nenhuma rota diz hoje quais tipos são periódicos.
3. Tratar `422 INVALID_COMPETENCY_FORMAT`: mostrar o `title`, que traz o formato esperado.
4. Sugerir a competência exigida no campo. A regra é o mês anterior (`AAAA-MM`) ou o ano anterior (`AAAA`), pela data UTC.
5. Para substituir um periódico já em outra competência, usar `POST /submissions`, não o `/replace`.

---

## 6. Fluxos de tela

### 6.0 Preciso de… → uso qual rota

| Preciso de… | Rota | Observação |
|---|---|---|
| Lista de obras para um seletor ou filtro | `GET /constructions` | Todas as obras da empresa, com ou sem workflow |
| Contador de "a enviar" por obra | `GET /constructions/pending-counts` | Só obrigatórios: nunca enviados, reprovados ou vencidos |
| Contador geral de "a enviar" | `GET /submissions/pending-summary?requireAtention=true` | Mesma regra, somando todas as obras. Com `constructionId`, só daquela obra |
| Contador geral de "tudo que não está atendido" | `GET /submissions/pending-summary` | Inclui em análise e opcionais |
| Workflows da empresa (cards) | `GET /workflows` ou `GET /workflows?constructionId=` | Um item por workflow **por obra** |
| Todos os documentos de um workflow numa obra | `GET /workflows/{enterpriseWorkflowId}/documents` | Sem filtro |
| Documentos a enviar ou corrigir de um workflow | `…/documents?requireAtention=true` | Obrigatório nunca enviado, ou qualquer reprovado ou vencido |
| Documentos em análise de um workflow | `…/documents?pending=true` | Status 1 e 5 |
| Documentos aprovados de um workflow | `…/documents?approved=true` | Aprovados válidos |
| Documentos opcionais de um workflow | `…/documents?optional=true` | Qualquer situação |
| Documentos **próximos de vencer** (30 dias) | `GET /submissions/pending-summary` → `upcomingExpirationCount` e `nextExpiringDocumentNames` | ⚠️ Só a contagem e até 5 nomes. Para a lista completa de um workflow, use `…/documents?approved=true` e filtre no front por `expiresAt <= hoje + 30 dias`. Não há rota com a lista completa de todos os workflows |
| Motivo de uma reprovação | `GET /submissions/{documentSubmissionId}/status` → `rejectionReason` | — |
| Enviar um documento | `POST /submissions` | Com o `enterpriseWorkflowId` da tela. Tipo periódico exige `competency` (5.8) |
| Enviar a competência nova de um periódico (FGTS do mês) | `POST /submissions` com `competency` | Não use `/replace`, que copia a competência antiga |
| Reenviar um reprovado ou vencido | `POST /submissions/{documentSubmissionId}/replace` | Continua no mesmo vínculo |

### 6.1 Login e sessão
1. `POST /auth/login`. Guarde `accessToken`, `refreshToken` e `accessTokenExpiresAt`.
2. Se `passwordIsProvisional`, vá para a tela de troca de senha (2.5). Só libere o portal depois do `204`.
3. Em qualquer `401 UNAUTHENTICATED`, faça `POST /auth/refresh` uma vez e repita a chamada. Se o refresh der `401` ou `403`, limpe os tokens e volte para o login.
4. Em `403 ENTERPRISE_INACTIVE`, mostre "Empresa inativa. Entre em contato com a Jotanunes." e encerre a sessão.

### 6.2 Tela "Meus workflows"
0. Para o seletor de obra: `GET /api/v1/constructions`. Para o contador de pendências de envio ao lado de cada obra: `GET /api/v1/constructions/pending-counts`.
1. `GET /api/v1/workflows` (ou com `?constructionId=` quando uma obra estiver selecionada).
2. Agrupe por `constructionName`, ou use o filtro. Mostre `workflowName` como título do card, e `limitExpiresDays` e `startDt` como prazo.
3. Ao clicar, vá para a tela de documentos com o `enterpriseWorkflowId`.

### 6.3 Tela "Documentos do workflow"
1. `GET /api/v1/workflows/{enterpriseWorkflowId}/documents`. Para as abas ou filtros da tela, use `?requireAtention=true` (a enviar ou corrigir), `?pending=true` (em análise), `?approved=true` (aprovados) e `?optional=true` (opcionais).
2. Para cada documento:
   - `"Pendente"` sem `documentSubmissionId` → **Enviar**: `POST /submissions` com o `enterpriseWorkflowId` desta tela e o `documentDefinitionId` da linha.
   - `"Pendente"` com `documentSubmissionId` → foi **reprovado**: chame `/status`, mostre `rejectionReason` e o botão **Substituir** (`POST /submissions/{documentSubmissionId}/replace`).
   - `"Vencido"` → **Substituir**.
   - `"Em análise"` / `"Atendido"` → só leitura.
3. Depois de um envio ou substituição (`"Recebido"`), o documento passa a `"Em análise"`. Recarregue a lista, ou faça polling do `/status` até mudar de `Pending` (que o front mostra como "Em análise").
4. Em `404 WORKFLOW_NOT_FOUND`, volte para "Meus workflows" e recarregue.

---

## 7. Tipos TypeScript

```ts
// ---------- comuns ----------
export interface ApiProblem {
  type?: string;
  title: string;
  status: number;
  code: string;                         // decidir sempre por aqui
  traceId?: string;
  errors?: Record<string, string[]>;    // só em VALIDATION_ERROR
}

// ---------- auth ----------
export interface LoginRequest { cnpj: string; password: string; }
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;         // ISO UTC
  passwordIsProvisional: boolean;
}
export interface RefreshRequest { refreshToken: string; }
export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
}
export interface ChangePasswordFirstAccessRequest {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
}
export interface ForgotPasswordRequest { cnpj: string; }
export interface ValidateCodeRequest { cnpj: string; code: string; }   // code: 6 dígitos
export interface ValidateCodeResponse { resetToken: string; expiresInSeconds: number; }
export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
  newPasswordConfirmation: string;
}

// ---------- obras ----------
export interface EnterpriseConstruction {
  constructionId: string;
  constructionName: string;
  joinedAt: string;                     // ISO UTC
}
export interface ConstructionPendingCount {
  constructionId: string;
  constructionName: string;
  pendingCount: number;                 // obrigatórios: nunca enviados + reprovados + vencidos
}

// ---------- workflows ----------
export interface EnterpriseWorkflow {
  enterpriseWorkflowId: string;
  workflowId: number;
  workflowName: string;
  workflowVersion: number;
  constructionId: string;
  constructionName: string;
  limitExpiresDays: number;
  startDt: string;                      // "yyyy-MM-dd"
  endDt: string | null;
}

export type RequirementStatus = "Pendente" | "Em análise" | "Atendido" | "Vencido";

export interface WorkflowDocument {
  documentDefinitionId: string;
  documentDefinitionName: string;
  required: boolean;
  status: RequirementStatus;
  documentSubmissionId: string | null;
  expiresAt: string | null;
}

// Query de GET /workflows/{id}/documents. Nenhum = todos; mais de um = união.
export interface WorkflowDocumentsQuery {
  requireAtention?: boolean;            // obrigatório nunca enviado, ou qualquer reprovado/vencido
  approved?: boolean;                   // aprovados dentro da validade
  pending?: boolean;                    // aguardando validação (Pending) ou análise (RevisionRequired)
  optional?: boolean;                   // só os opcionais, qualquer situação
}

// Como o front mostra o status do backend (item 5.7). Pending é "Em análise": "Pendente" é só a falta do documento.
export const SUBMISSION_STATUS_LABEL: Record<SubmissionStatus, string> = {
  Pending: "Em análise",
  RevisionRequired: "Em análise",
  Approved: "Atendido",                 // ou "Vencido" se passou de expiresAt
  Rejected: "Pendente",
  Cancelled: "Pendente",
};

// ---------- submissions ----------
export interface SubmitDocumentResponse {
  workflowSubmissionId: string;
  documentSubmissionId: string;
  status: "Recebido";
}
export interface ReplaceDocumentResponse {
  documentSubmissionVersionId: string;
  status: "Recebido";
}

export type SubmissionStatus = "Pending" | "Approved" | "Rejected" | "Cancelled" | "RevisionRequired";

// Espelho de tb_document_submission_status (item 5.7). Não altere sem o backend mudar antes.
export const DOCUMENT_SUBMISSION_STATUS = {
  1: { db: "Pendente",           api: "Pending" },
  2: { db: "Aprovado",           api: "Approved" },
  3: { db: "Reprovado",          api: "Rejected" },
  4: { db: "Cancelado",          api: "Cancelled" },
  5: { db: "Revisao Solicitada", api: "RevisionRequired" },
} as const satisfies Record<number, { db: string; api: SubmissionStatus }>;

// Status de /status que permitem substituir (Approved só se já venceu: confira expiresAt em /documents).
export const REPLACEABLE_STATUSES: readonly SubmissionStatus[] = ["Rejected", "Approved"];

export interface SubmissionStatusResponse {
  documentSubmissionId: string;
  status: SubmissionStatus;
  rejectionReason: string | null;
  iaScore: number | null;
}

export interface ChecklistItem {
  documentDefinitionId: string;
  documentSubmissionId: string | null;  // envio que conta; null = falta enviar
  documentDefinitionName: string;
  required: boolean;
  status: RequirementStatus;
  expiresAt: string | null;
}

// Periodicidade (item 5.8). Formato da competency e competência exigida (período anterior, data UTC).
export type RecurrencePeriod = "Monthly" | "Yearly";
export const COMPETENCY_FORMAT: Record<RecurrencePeriod, string> = { Monthly: "AAAA-MM", Yearly: "AAAA" };
export function requiredCompetency(period: RecurrencePeriod, now = new Date()): string {
  const y = now.getUTCFullYear();
  if (period === "Yearly") return String(y - 1);
  const m = now.getUTCMonth();                  // 0 = janeiro
  return m === 0 ? `${y - 1}-12` : `${y}-${String(m).padStart(2, "0")}`;
}
export interface PendingSummary {
  pendingCount: number;
  upcomingExpirationCount: number;
  nextExpiringDocumentNames: string[];
}
```

---

## 8. Resumo das rotas

| Método | Rota | 🔒 | Sucesso |
|---|---|---|---|
| POST | `/api/v1/auth/login` | | 200 `LoginResponse` |
| POST | `/api/v1/auth/refresh` | | 200 `RefreshResponse` |
| POST | `/api/v1/auth/change-password-first-access` | 🔒 | 204 |
| POST | `/api/v1/auth/forgot-password` | | 204 (sempre) |
| POST | `/api/v1/auth/validate-code` | | 200 `ValidateCodeResponse` |
| POST | `/api/v1/auth/reset-password` | | 204 |
| GET | `/api/v1/constructions` | 🔒 | 200 `EnterpriseConstruction[]` |
| GET | `/api/v1/constructions/pending-counts` | 🔒 | 200 `ConstructionPendingCount[]` |
| GET | `/api/v1/workflows?constructionId=` | 🔒 | 200 `EnterpriseWorkflow[]` |
| GET | `/api/v1/workflows/{enterpriseWorkflowId}/documents?requireAtention=&approved=&pending=&optional=` | 🔒 | 200 `WorkflowDocument[]` |
| POST | `/api/v1/submissions` (multipart) | 🔒 | 201 `SubmitDocumentResponse` |
| POST | `/api/v1/submissions/{documentSubmissionId}/replace` (multipart) | 🔒 | 200 `ReplaceDocumentResponse` |
| GET | `/api/v1/submissions/{documentSubmissionId}/status` | 🔒 | 200 `SubmissionStatusResponse` |
| GET | `/api/v1/submissions/checklist` | 🔒 | 200 `ChecklistItem[]` (antiga) |
| GET | `/api/v1/submissions/pending-summary?constructionId=&requireAtention=` | 🔒 | 200 `PendingSummary` |

## 9. Limitações conhecidas (para o front não estranhar)

- **Reprovado aparece como "Pendente"** em `/documents`, igual ao nunca enviado. A diferença é o `documentSubmissionId`: reprovado tem, nunca enviado não. O motivo está em `/status`.
- `/status` usa status **em inglês**, e `/documents` e `checklist` usam **em português**. O `Pending` de `/status` é mostrado como **"Em análise"** (item 5.7).
- O `checklist` (rota antiga) ainda devolve `"Pendente"` para o documento aguardando validação (status 1). Só a rota principal já devolve `"Em análise"`.
- **Nenhuma rota diz se um tipo de documento é periódico** (mensal ou anual), nem qual é a competência exigida. O front só descobre pelo `422 COMPETENCY_REQUIRED`, ou calcula a competência pela regra do item 5.8.
- **Regra da competência só no `checklist`:** nas rotas novas (`/workflows/{id}/documents`, `pending-summary` e `pending-counts`), um periódico enviado em qualquer competência conta como atendido. Correção pendente no backend (item 5.8).
- `pending-summary.pendingCount` e `pending-counts.pendingCount` **contam coisas diferentes**, a não ser que o `pending-summary` receba `requireAtention=true`. Sem ele, o primeiro conta tudo que não está "Atendido", inclusive opcionais e documentos em análise. O segundo sempre conta só obrigatórios que a empresa precisa enviar.
- Nenhuma rota da externa expõe os formatos aceitos e o tamanho máximo de cada tipo de documento.
- **Não há lista completa de documentos próximos de vencer.** O `pending-summary` dá só a contagem e até 5 nomes, sem data, workflow ou obra. Na rota principal não existe filtro "a vencer": use `approved=true` e filtre por `expiresAt` no front. A janela de "a vencer" é fixa em 30 dias.
- `Idempotency-Key` é aceito, mas ignorado. Um reenvio do mesmo arquivo cai no `409`.
- E-mail de redefinição de senha é um mock em dev.
