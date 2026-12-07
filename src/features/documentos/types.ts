import type { EnterpriseWorkflow, WorkflowDocument, WorkflowSubmissionSummary } from '@/shared/api';

/** Abas da tela de documentos. Cada uma, menos "todos", é um filtro da rota /documents. */
export type FiltroDocumentos = 'todos' | 'pendentes' | 'analise' | 'aprovados';

export type DocumentosDoWorkflow = {
  workflow: EnterpriseWorkflow;
  /** Envio do workflow inteiro. `null` se a rota falhou: a tela segue sem a situação. */
  envio: WorkflowSubmissionSummary | null;
  /** Documentos da aba escolhida, como a API devolveu. */
  itens: readonly WorkflowDocument[];
  contagem: Record<FiltroDocumentos, number>;
};

/**
 * O que a empresa pode fazer com o documento (item 6.3 do contrato).
 * enviar: nunca enviado. substituir: rejeitado, revisão solicitada, "Pendente" com envio ou vencido. null: só leitura.
 */
export type AcaoDocumento = 'enviar' | 'substituir' | null;
