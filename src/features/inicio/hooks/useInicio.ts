import { datasetStore } from '@/mocks';
import { recursos, useConsulta, type EnterpriseWorkflow, type PendingSummary, type WorkflowDocument } from '@/shared/api';

export type ItemAtencao = { doc: WorkflowDocument; workflow: EnterpriseWorkflow };

export type ObraInicio = { id: string; nome: string; workflows: number; pendencias: number };

export type Inicio = {
  metricas: { emDia: number; obrigatorios: number; emAnalise: number; vencidos: number };
  /** Tudo o que não está "Atendido" (pending-summary sem filtro). */
  resumo: PendingSummary;
  atencao: ItemAtencao[];
  obras: ObraInicio[];
  /** O histórico ainda não tem rota na API: as últimas atualizações vêm dos dados de exemplo. */
  eventos: ReturnType<typeof datasetStore.get>['eventos'];
};

/**
 * Junta as rotas do Início: /workflows e os /documents de cada um (métricas e, com requireAtention,
 * o que precisa de atenção), /constructions com /pending-counts (obras) e /pending-summary (vencimentos).
 */
async function carregarInicio(): Promise<Inicio> {
  const [workflows, obras, contagens, resumo] = await Promise.all([
    recursos.workflows(),
    recursos.obras(),
    recursos.pendenciasPorObra(),
    recursos.resumo(),
  ]);
  const [todos, atencao] = await Promise.all([
    Promise.all(workflows.map((w) => recursos.documentos(w.enterpriseWorkflowId))),
    Promise.all(workflows.map((w) => recursos.documentos(w.enterpriseWorkflowId, { requireAtention: true }))),
  ]);
  const docs = todos.flat();
  const obrigatorios = docs.filter((d) => d.required);
  const pendencias = new Map(contagens.map((c) => [c.constructionId, c.pendingCount]));

  return {
    metricas: {
      emDia: obrigatorios.filter((d) => d.status === 'Atendido').length,
      obrigatorios: obrigatorios.length,
      emAnalise: docs.filter((d) => d.status === 'Em análise').length,
      vencidos: docs.filter((d) => d.status === 'Vencido').length,
    },
    resumo,
    atencao: workflows.flatMap((workflow, i) => (atencao[i] ?? []).map((doc) => ({ doc, workflow }))),
    obras: obras.map((o) => ({
      id: o.constructionId,
      nome: o.constructionName,
      workflows: workflows.filter((w) => w.constructionId === o.constructionId).length,
      pendencias: pendencias.get(o.constructionId) ?? 0,
    })),
    eventos: datasetStore.get().eventos.slice(0, 4),
  };
}

const VAZIO: Inicio = {
  metricas: { emDia: 0, obrigatorios: 0, emAnalise: 0, vencidos: 0 },
  resumo: { pendingCount: 0, upcomingExpirationCount: 0, nextExpiringDocumentNames: [] },
  atencao: [],
  obras: [],
  eventos: [],
};

export function useInicio() {
  return useConsulta('inicio', carregarInicio, { empty: VAZIO });
}
