import { buscar } from './consulta';
import {
  consultarEnvioDoWorkflow,
  contarPendenciasPorObra,
  listarDocumentos,
  listarObras,
  listarWorkflows,
  resumoPendencias,
  type WorkflowDocumentsQuery,
} from './portal';

function filtrosDaChave(query: object) {
  return Object.entries(query)
    .filter(([, ligado]) => ligado === true)
    .map(([nome]) => nome)
    .sort()
    .join(',');
}

/** Cada rota de leitura com o cache compartilhado: telas diferentes que pedem o mesmo dado fazem uma chamada só. */
export const recursos = {
  obras: () => buscar('obras', listarObras),
  pendenciasPorObra: () => buscar('obras:pending-counts', contarPendenciasPorObra),
  workflows: (constructionId?: string) => buscar(`workflows:${constructionId ?? ''}`, () => listarWorkflows(constructionId)),
  documentos: (enterpriseWorkflowId: string, query: WorkflowDocumentsQuery = {}) =>
    buscar(`documentos:${enterpriseWorkflowId}:${filtrosDaChave(query)}`, () => listarDocumentos(enterpriseWorkflowId, query)),
  envioDoWorkflow: (enterpriseWorkflowId: string) => buscar(`envio:${enterpriseWorkflowId}`, () => consultarEnvioDoWorkflow(enterpriseWorkflowId)),
  resumo: (query: { constructionId?: string; requireAtention?: boolean } = {}) =>
    buscar(`resumo:${query.constructionId ?? ''}:${query.requireAtention ? 'atencao' : ''}`, () => resumoPendencias(query)),
};
