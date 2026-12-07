import { recursos, useConsulta, type RequirementStatus, type WorkflowSubmissionSummary } from '@/shared/api';

export type ResumoObra = {
  id: string;
  nome: string;
  /** ISO, em UTC: quando a empresa entrou na obra. */
  desde: string;
  workflows: number;
  /** Obrigatórios que a empresa ainda precisa enviar (nunca enviados, reprovados ou vencidos). */
  pendencias: number;
};

/** GET /constructions + /constructions/pending-counts + /workflows, juntados por obra. */
export async function carregarObras(): Promise<ResumoObra[]> {
  const [obras, contagens, workflows] = await Promise.all([recursos.obras(), recursos.pendenciasPorObra(), recursos.workflows()]);
  const pendencias = new Map(contagens.map((c) => [c.constructionId, c.pendingCount]));
  return obras.map((o) => ({
    id: o.constructionId,
    nome: o.constructionName,
    desde: o.joinedAt,
    workflows: workflows.filter((w) => w.constructionId === o.constructionId).length,
    pendencias: pendencias.get(o.constructionId) ?? 0,
  }));
}

export function useObras() {
  return useConsulta('obras', carregarObras, { empty: [] });
}

export type WorkflowDaObra = {
  id: string;
  nome: string;
  obrigatorios: number;
  opcionais: number;
  /** Envio do workflow inteiro. `null` se a rota falhou: a lista aparece sem a situação. */
  envio: WorkflowSubmissionSummary | null;
};

export type FichaObra = ResumoObra & {
  documentosExigidos: number;
  listas: WorkflowDaObra[];
  /** "ASO vencido", "RG pendente"… para o resumo da métrica. */
  pendenciasCurtas: Array<{ nome: string; status: RequirementStatus }>;
};

async function carregarObra(id: string): Promise<FichaObra | null> {
  const [obras, contagens, workflows] = await Promise.all([recursos.obras(), recursos.pendenciasPorObra(), recursos.workflows(id)]);
  const obra = obras.find((o) => o.constructionId === id);
  if (!obra) return null;
  const [documentos, envios] = await Promise.all([
    Promise.all(workflows.map((w) => recursos.documentos(w.enterpriseWorkflowId))),
    Promise.all(workflows.map((w) => recursos.envioDoWorkflow(w.enterpriseWorkflowId).catch(() => null))),
  ]);
  const listas = workflows.map((w, i) => {
    const obrigatorios = documentos[i]?.filter((d) => d.required).length ?? 0;
    return {
      id: w.enterpriseWorkflowId,
      nome: w.workflowName,
      obrigatorios,
      opcionais: (documentos[i]?.length ?? 0) - obrigatorios,
      envio: envios[i] ?? null,
    };
  });
  // Mesma regra do pending-counts: obrigatório nunca enviado, reprovado ou vencido.
  const pendentes = documentos.flat().filter((d) => d.required && (d.status === 'Pendente' || d.status === 'Rejeitado' || d.status === 'Vencido'));
  return {
    id: obra.constructionId,
    nome: obra.constructionName,
    desde: obra.joinedAt,
    workflows: workflows.length,
    pendencias: contagens.find((c) => c.constructionId === id)?.pendingCount ?? 0,
    documentosExigidos: listas.reduce((total, l) => total + l.obrigatorios, 0),
    listas,
    pendenciasCurtas: pendentes.map((d) => ({ nome: d.documentDefinitionName, status: d.status })),
  };
}

export function useObra(id: string) {
  return useConsulta(`obra:${id}`, () => carregarObra(id));
}
