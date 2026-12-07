import type { StatusKey } from '@/shared/strings';
import { api } from './client';

/** Rotas do portal (obras, workflows e envios) — contrato em api-contract.md. */

// ---------- obras ----------
export type EnterpriseConstruction = {
  constructionId: string;
  constructionName: string;
  /** ISO, em UTC. */
  joinedAt: string;
};

export type ConstructionPendingCount = {
  constructionId: string;
  constructionName: string;
  /** Obrigatórios nunca enviados, reprovados ou vencidos, somados em todos os workflows da obra. */
  pendingCount: number;
};

// ---------- workflows ----------
export type EnterpriseWorkflow = {
  /** Id do vínculo (workflow + obra). Muda quando o workflow ganha versão nova: não guarde por muito tempo. */
  enterpriseWorkflowId: string;
  workflowId: number;
  workflowName: string;
  workflowVersion: number;
  constructionId: string;
  constructionName: string;
  limitExpiresDays: number;
  /** "yyyy-MM-dd". */
  startDt: string;
  endDt: string | null;
};

/**
 * "Pendente" é a falta do documento (nunca enviado); o `Pending` do backend chega como "Em análise".
 * "Revisão solicitada" aguarda a análise da Jotanunes; "Rejeitado" foi reprovado e precisa ser substituído.
 */
export type RequirementStatus = 'Pendente' | 'Em análise' | 'Revisão solicitada' | 'Rejeitado' | 'Atendido' | 'Vencido';

const REQUIREMENT_STATUS: readonly RequirementStatus[] = ['Pendente', 'Em análise', 'Revisão solicitada', 'Rejeitado', 'Atendido', 'Vencido'];

function chaveStatus(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

/** O back pode mandar sem acento ou com outra caixa ("Revisao Solicitada"): a tela usa sempre a grafia daqui. */
function lerStatus(status: string): RequirementStatus {
  return REQUIREMENT_STATUS.find((s) => chaveStatus(s) === chaveStatus(status)) ?? (status as RequirementStatus);
}

/** Situação do envio do workflow inteiro (GET /workflows/{id}/submission). */
export type WorkflowSubmissionStatus = 'Pendente' | 'Aprovado' | 'Postergado' | 'Rejeitado';

const WORKFLOW_SUBMISSION_STATUS: readonly WorkflowSubmissionStatus[] = ['Pendente', 'Aprovado', 'Postergado', 'Rejeitado'];

export type WorkflowSubmissionSummary = {
  /** `null` = nada enviado ainda neste vínculo (status vem "Pendente"). */
  workflowSubmissionId: string | null;
  status: WorkflowSubmissionStatus;
  /** ISO. `null` sem envio. */
  lastSubmittedAt: string | null;
};

export type WorkflowDocument = {
  documentDefinitionId: string;
  documentDefinitionName: string;
  required: boolean;
  status: RequirementStatus;
  /** Envio mais recente neste vínculo. `null` = nunca enviado. */
  documentSubmissionId: string | null;
  expiresAt: string | null;
};

/** Nenhum filtro = todos; mais de um = união. */
export type WorkflowDocumentsQuery = {
  /** Obrigatório nunca enviado, ou qualquer documento reprovado ou vencido. */
  requireAtention?: boolean;
  /** Aprovados dentro da validade. */
  approved?: boolean;
  /** Enviados e aguardando a validação ou a análise. */
  pending?: boolean;
  /** Só os opcionais, em qualquer situação. */
  optional?: boolean;
};

// ---------- envios ----------
export type SubmitDocumentResponse = {
  workflowSubmissionId: string;
  documentSubmissionId: string;
  status: 'Recebido';
};

export type ReplaceDocumentResponse = {
  documentSubmissionVersionId: string;
  status: 'Recebido';
};

/** Em inglês: é o nome do enum. Ver SUBMISSION_STATUS_LABEL para o que a tela mostra. */
export type SubmissionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | 'RevisionRequired';

export type SubmissionStatusResponse = {
  documentSubmissionId: string;
  status: SubmissionStatus;
  rejectionReason: string | null;
  iaScore: number | null;
};

export type PendingSummary = {
  pendingCount: number;
  upcomingExpirationCount: number;
  nextExpiringDocumentNames: string[];
};

/** Como o front mostra o status de /status (item 5.7). `Approved` vira "Vencido" se passou de expiresAt. */
export const SUBMISSION_STATUS_LABEL: Record<SubmissionStatus, RequirementStatus> = {
  Pending: 'Em análise',
  RevisionRequired: 'Revisão solicitada',
  Approved: 'Atendido',
  Rejected: 'Rejeitado',
  Cancelled: 'Pendente',
};

/** Só os filtros ligados vão na query: `false` é o padrão da API. */
function filtros(query: object): Record<string, true> {
  return Object.fromEntries(Object.entries(query).filter(([, ligado]) => ligado === true));
}

export async function listarObras(): Promise<EnterpriseConstruction[]> {
  const { data } = await api.get<EnterpriseConstruction[]>('/api/v1/constructions');
  return data;
}

export async function contarPendenciasPorObra(): Promise<ConstructionPendingCount[]> {
  const { data } = await api.get<ConstructionPendingCount[]>('/api/v1/constructions/pending-counts');
  return data;
}

export async function listarWorkflows(constructionId?: string): Promise<EnterpriseWorkflow[]> {
  const { data } = await api.get<EnterpriseWorkflow[]>('/api/v1/workflows', { params: constructionId ? { constructionId } : undefined });
  return data;
}

export async function listarDocumentos(enterpriseWorkflowId: string, query: WorkflowDocumentsQuery = {}): Promise<WorkflowDocument[]> {
  const { data } = await api.get<WorkflowDocument[]>(`/api/v1/workflows/${enterpriseWorkflowId}/documents`, { params: filtros(query) });
  return data.map((doc) => ({ ...doc, status: lerStatus(doc.status) }));
}

/**
 * Badge do envio do workflow. O back manda "Pendente" tanto sem envio quanto com envio
 * aguardando análise; com envio, a tela mostra "Em análise", como nos documentos.
 */
export function statusDoEnvioDoWorkflow(envio: WorkflowSubmissionSummary): StatusKey {
  if (envio.status === 'Aprovado') return 'aprovado';
  if (envio.status === 'Rejeitado') return 'reprovado';
  if (envio.status === 'Postergado') return 'postergado';
  return envio.workflowSubmissionId ? 'emAnalise' : 'pendente';
}

/** Envio do workflow. 404 WORKFLOW_NOT_FOUND: vínculo de outra empresa ou encerrado. */
export async function consultarEnvioDoWorkflow(enterpriseWorkflowId: string): Promise<WorkflowSubmissionSummary> {
  const { data } = await api.get<WorkflowSubmissionSummary>(`/api/v1/workflows/${enterpriseWorkflowId}/submission`);
  const status = WORKFLOW_SUBMISSION_STATUS.find((s) => chaveStatus(s) === chaveStatus(data.status)) ?? data.status;
  return { ...data, status };
}

export type DadosEnvio = {
  file: File;
  enterpriseWorkflowId: string;
  documentDefinitionId: string;
  competency?: string;
  /** Só em workflow de empregado (a API avisa com EMPLOYEE_IDENTIFICATION_REQUIRED). */
  employeeCpf?: string;
  employeeName?: string;
};

export async function enviarDocumento(dados: DadosEnvio): Promise<SubmitDocumentResponse> {
  const form = new FormData();
  for (const [campo, valor] of Object.entries(dados)) if (valor) form.append(campo, valor);
  // Sem Content-Type: o navegador põe o boundary do multipart.
  const { data } = await api.post<SubmitDocumentResponse>('/api/v1/submissions', form, { headers: { 'Content-Type': undefined } });
  return data;
}

export async function substituirDocumento(documentSubmissionId: string, file: File): Promise<ReplaceDocumentResponse> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<ReplaceDocumentResponse>(`/api/v1/submissions/${documentSubmissionId}/replace`, form, {
    headers: { 'Content-Type': undefined },
  });
  return data;
}

export async function consultarEnvio(documentSubmissionId: string): Promise<SubmissionStatusResponse> {
  const { data } = await api.get<SubmissionStatusResponse>(`/api/v1/submissions/${documentSubmissionId}/status`);
  return data;
}

export async function resumoPendencias(query: { constructionId?: string; requireAtention?: boolean } = {}): Promise<PendingSummary> {
  const { constructionId, requireAtention } = query;
  const { data } = await api.get<PendingSummary>('/api/v1/submissions/pending-summary', {
    params: { ...(constructionId && { constructionId }), ...(requireAtention && { requireAtention }) },
  });
  return data;
}
