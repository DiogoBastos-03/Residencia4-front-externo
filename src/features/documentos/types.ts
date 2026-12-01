import type { EnterpriseWorkflow, WorkflowDocument } from '@/shared/api';

/** Abas da tela de documentos. Cada uma, menos "todos", é um filtro da rota /documents. */
export type FiltroDocumentos = 'todos' | 'pendentes' | 'analise' | 'aprovados';

export type DocumentosDoWorkflow = {
  workflow: EnterpriseWorkflow;
  /** Documentos da aba escolhida, como a API devolveu. */
  itens: readonly WorkflowDocument[];
  contagem: Record<FiltroDocumentos, number>;
};

/**
 * O que a empresa pode fazer com o documento (item 6.3 do contrato).
 * enviar: nunca enviado. substituir: reprovado ("Pendente" com envio) ou vencido. null: só leitura.
 */
export type AcaoDocumento = 'enviar' | 'substituir' | null;
