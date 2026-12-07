import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { WorkflowDocument, WorkflowDocumentsQuery } from '@/shared/api';
import type { AcaoDocumento, FiltroDocumentos } from '../types';

const FILTROS: readonly FiltroDocumentos[] = ['todos', 'pendentes', 'analise', 'aprovados'];

/** Cada aba vira o filtro da rota /documents (item 4.2 do contrato). */
export const QUERY_DO_FILTRO: Record<FiltroDocumentos, WorkflowDocumentsQuery> = {
  todos: {},
  pendentes: { requireAtention: true },
  analise: { pending: true },
  aprovados: { approved: true },
};

export function acaoDoDocumento(doc: WorkflowDocument): AcaoDocumento {
  if (doc.status === 'Vencido') return doc.documentSubmissionId ? 'substituir' : null;
  if (doc.status === 'Rejeitado' || doc.status === 'Revisão solicitada') return 'substituir';
  if (doc.status !== 'Pendente') return null;
  return doc.documentSubmissionId ? 'substituir' : 'enviar';
}

/** Mesma regra dos filtros da API, para os números das abas saírem da lista completa. */
function emFiltro(doc: WorkflowDocument, filtro: Exclude<FiltroDocumentos, 'todos'>): boolean {
  if (filtro === 'analise') return doc.status === 'Em análise' || doc.status === 'Revisão solicitada';
  if (filtro === 'aprovados') return doc.status === 'Atendido';
  // requireAtention: obrigatório nunca enviado, ou qualquer reprovado ou vencido.
  if (doc.status === 'Vencido' || doc.status === 'Rejeitado') return true;
  return doc.status === 'Pendente' && (doc.documentSubmissionId !== null || doc.required);
}

export function contarDocumentos(docs: readonly WorkflowDocument[]): Record<FiltroDocumentos, number> {
  return {
    todos: docs.length,
    pendentes: docs.filter((d) => emFiltro(d, 'pendentes')).length,
    analise: docs.filter((d) => emFiltro(d, 'analise')).length,
    aprovados: docs.filter((d) => emFiltro(d, 'aprovados')).length,
  };
}

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** A aba já vem filtrada da API; aqui só a busca por nome. */
export function buscarPorNome(docs: readonly WorkflowDocument[], busca: string): WorkflowDocument[] {
  const termo = normalizar(busca.trim());
  return termo ? docs.filter((d) => normalizar(d.documentDefinitionName).includes(termo)) : [...docs];
}

/** Filtro e busca na URL (?filtro=&busca=), para o painel abrir e fechar sem perder a lista. */
export function useFiltrosDocumentos() {
  const [params, setParams] = useSearchParams();
  const filtro = FILTROS.find((f) => f === params.get('filtro')) ?? 'todos';
  const busca = params.get('busca') ?? '';
  const atualizar = useCallback(
    (parcial: { filtro?: FiltroDocumentos; busca?: string }) =>
      setParams(
        (atual) => {
          const p = new URLSearchParams(atual);
          if (parcial.filtro !== undefined) {
            if (parcial.filtro === 'todos') p.delete('filtro');
            else p.set('filtro', parcial.filtro);
          }
          if (parcial.busca !== undefined) {
            if (parcial.busca) p.set('busca', parcial.busca);
            else p.delete('busca');
          }
          return p;
        },
        { replace: true },
      ),
    [setParams],
  );
  return useMemo(() => ({ filtro, busca, atualizar }), [filtro, busca, atualizar]);
}
