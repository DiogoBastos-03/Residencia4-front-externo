import { lerProblema, recursos, useConsulta, type EnterpriseWorkflow, type WorkflowSubmissionSummary } from '@/shared/api';
import type { DocumentosDoWorkflow, FiltroDocumentos } from '../types';
import { contarDocumentos, QUERY_DO_FILTRO } from './useFiltrosDocumentos';

export type ObraComPendencias = { id: string; nome: string; pendencias: number };

export type ListasDaEmpresa = {
  /** Obras para o seletor, com o contador de "a enviar" ao lado (item 6.2 do contrato). */
  obras: ObraComPendencias[];
  workflows: EnterpriseWorkflow[];
  /** Envio de cada workflow, por enterpriseWorkflowId. `null` se a rota falhou para ele. */
  envios: ReadonlyMap<string, WorkflowSubmissionSummary | null>;
};

/** GET /constructions + /constructions/pending-counts para o seletor, /workflows (filtrado pela obra, se houver) e o envio de cada um. */
export function useListasDaEmpresa(constructionId: string) {
  return useConsulta(
    `listas:${constructionId}`,
    async (): Promise<ListasDaEmpresa> => {
      const [obras, contagens, workflows] = await Promise.all([
        recursos.obras(),
        recursos.pendenciasPorObra(),
        recursos.workflows(constructionId || undefined),
      ]);
      const pendencias = new Map(contagens.map((c) => [c.constructionId, c.pendingCount]));
      const envios = await Promise.all(workflows.map((w) => recursos.envioDoWorkflow(w.enterpriseWorkflowId).catch(() => null)));
      return {
        obras: obras.map((o) => ({ id: o.constructionId, nome: o.constructionName, pendencias: pendencias.get(o.constructionId) ?? 0 })),
        workflows,
        envios: new Map(workflows.map((w, i) => [w.enterpriseWorkflowId, envios[i] ?? null])),
      };
    },
    { empty: { obras: [], workflows: [], envios: new Map() } },
  );
}

function naoEncontrado(erro: unknown) {
  return lerProblema(erro)?.status === 404;
}

/**
 * Documentos de um vínculo (workflow + obra). A aba escolhida vai como filtro da API;
 * os números das abas saem da lista completa. `null` = vínculo inexistente, encerrado ou de outra empresa.
 */
export function useDocumentosDoWorkflow(enterpriseWorkflowId: string, filtro: FiltroDocumentos) {
  return useConsulta(
    `documentos:${enterpriseWorkflowId}:${filtro}`,
    async (): Promise<DocumentosDoWorkflow | null> => {
      const workflow = (await recursos.workflows()).find((w) => w.enterpriseWorkflowId === enterpriseWorkflowId);
      if (!workflow) return null;
      try {
        const [todos, itens, envio] = await Promise.all([
          recursos.documentos(enterpriseWorkflowId),
          recursos.documentos(enterpriseWorkflowId, QUERY_DO_FILTRO[filtro]),
          recursos.envioDoWorkflow(enterpriseWorkflowId).catch(() => null),
        ]);
        return { workflow, envio, itens, contagem: contarDocumentos(todos) };
      } catch (erro) {
        if (naoEncontrado(erro)) return null;
        throw erro;
      }
    },
  );
}

/** O que a empresa precisa enviar, somado em todas as obras — o contador do item do menu. */
export function useContadorPendencias() {
  return useConsulta('contador-pendencias', async () => (await recursos.resumo({ requireAtention: true })).pendingCount, { simulate: false });
}
