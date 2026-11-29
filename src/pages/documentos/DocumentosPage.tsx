import { useState } from 'react';
import { DocumentTextIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { DocumentoDrawer, filtrarLinhas, PrimeiroEnvioDrawer, TabelaDocumentos, useDocumentos, useFiltrosDocumentos, type FiltroDocumentos, type ItemChecklist } from '@/features/documentos';
import { obrasDaEmpresa, vinculosWorkflow, type VinculoWorkflow } from '@/features/documentos/checklistMock';
import { focarDepois, paths, useMockQuery, useDocumentTitle } from '@/shared/lib';
import { strings } from '@/shared/strings';
import { AsyncContent, Button, ButtonLink, Select, Table, EmptyState, FilterBar, PageHeader, SearchInput, Skeleton, SkeletonTable, Stack } from '@/shared/ui';

const t = strings.pages.documentos;

function lerExemplo(valor: string | null): 'valido' | 'invalido' | null {
  return valor === 'valido' || valor === 'invalido' ? valor : null;
}

export function DocumentosPage() {
  useDocumentTitle(t.title);
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const listaId = params.get('lista');
  const vinculo = vinculosWorkflow.find((v) => v.id === listaId);
  const retorno = new URLSearchParams(params);
  for (const chave of ['lista', 'busca', 'filtro', 'acao', 'exemplo']) retorno.delete(chave);
  const voltar = retorno.size ? `${paths.documentos}?${retorno}` : paths.documentos;

  function fechar() {
    const p = new URLSearchParams(params);
    p.delete('acao');
    p.delete('exemplo');
    const qs = p.toString();
    navigate(`${paths.documentos}${qs ? `?${qs}` : ''}`);
    if (id) focarDepois(`a[href^="${paths.documento(id)}"]`);
  }

  function trocarModo(enviar: boolean) {
    setParams(
      (atual) => {
        const p = new URLSearchParams(atual);
        if (enviar) p.set('acao', 'enviar');
        else p.delete('acao');
        return p;
      },
      { replace: true },
    );
  }

  return (
    <Stack>
      {listaId === null ? <ListasWorkflow /> : vinculo ? (
        <ChecklistWorkflow key={vinculo.id} vinculo={vinculo} voltar={voltar} />
      ) : (
        <Stack>
          <PageHeader title={t.title} />
          <EmptyState icon={DocumentTextIcon} title="Lista não encontrada" description="Este vínculo não está disponível para a empresa." action={<ButtonLink to={voltar}>Voltar às listas</ButtonLink>} />
        </Stack>
      )}
      <DocumentoDrawer id={id} enviar={params.get('acao') === 'enviar'} exemplo={lerExemplo(params.get('exemplo'))} onClose={fechar} onModo={trocarModo} />
    </Stack>
  );
}

function ChecklistWorkflow({ vinculo, voltar }: { vinculo: VinculoWorkflow; voltar: string }) {
  const [params] = useSearchParams();
  const query = useDocumentos(vinculo);
  const { filtro, busca, atualizar } = useFiltrosDocumentos();
  const [itemEnvio, setItemEnvio] = useState<ItemChecklist | null>(null);

  return (
    <Stack>
      <ButtonLink to={voltar} size="sm" className="self-start">Voltar às listas</ButtonLink>
      <PageHeader title={vinculo.workflow} subtitle={obrasDaEmpresa.find((o) => o.id === vinculo.obraId)?.nome} />
      <AsyncContent
        query={query}
        skeleton={
          <Stack>
            <Skeleton className="h-8.5 w-96 max-w-full" />
            <SkeletonTable rows={6} columns={5} />
          </Stack>
        }
        isEmpty={(d) => d.itens.length === 0}
        empty={<EmptyState icon={DocumentTextIcon} title={t.vazioTitle} description={t.vazioDescription} />}
      >
        {(d) => {
          const itens = filtrarLinhas(d.itens, filtro, busca);
          const opcoes: Array<{ value: FiltroDocumentos; label: string; count: number }> = [
            { value: 'todos', label: t.filtros.todos, count: d.contagem.todos },
            { value: 'pendentes', label: t.filtros.pendentes, count: d.contagem.pendentes },
            { value: 'analise', label: t.filtros.analise, count: d.contagem.analise },
            { value: 'aprovados', label: t.filtros.aprovados, count: d.contagem.aprovados },
          ];
          return (
            <Stack gap="lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <FilterBar label={t.filtrosLabel} options={opcoes} value={filtro} onChange={(f) => atualizar({ filtro: f })} />
                <SearchInput
                  label={t.buscaLabel}
                  placeholder={t.buscaPlaceholder}
                  value={busca}
                  onChange={(e) => atualizar({ busca: e.target.value })}
                  wrapperClassName="md:w-65"
                />
              </div>
              {itens.length === 0 ? (
                <EmptyState
                  icon={MagnifyingGlassIcon}
                  title={t.semResultadoTitle}
                  description={t.semResultadoDescription}
                  action={<Button onClick={() => atualizar({ filtro: 'todos', busca: '' })}>{t.limparFiltros}</Button>}
                />
              ) : (
                <TabelaDocumentos vinculoId={vinculo.id} itens={itens} onEnvio={setItemEnvio} />
              )}
            </Stack>
          );
        }}
      </AsyncContent>
      {itemEnvio && (
        <PrimeiroEnvioDrawer vinculoId={vinculo.id} item={itemEnvio} cenario={params.get('primeiroEnvio')} onClose={() => setItemEnvio(null)} />
      )}
    </Stack>
  );
}

function ListasWorkflow() {
  const [params, setParams] = useSearchParams();
  const obra = params.get('obra') ?? '';
  const query = useMockQuery('listas-exigencias', () => vinculosWorkflow, { empty: [] as readonly VinculoWorkflow[] });
  function abrir(v: VinculoWorkflow) {
    const destino = new URLSearchParams(params);
    destino.set('lista', v.id);
    return `${paths.documentos}?${destino}`;
  }
  return (
    <Stack>
      <PageHeader title={t.title} subtitle="Listas atribuídas à sua empresa." />
      <label className="grid w-full gap-1 text-label sm:max-w-xs">
        Obra
        <Select value={obra} options={[{ value: '', label: 'Todas as obras' }, ...obrasDaEmpresa.map((o) => ({ value: o.id, label: o.nome }))]}
          onChange={(e) => {
            const destino = new URLSearchParams(params);
            if (e.target.value) destino.set('obra', e.target.value);
            else destino.delete('obra');
            setParams(destino, { replace: true });
          }} />
      </label>
      <AsyncContent query={query} skeleton={<SkeletonTable rows={2} columns={3} />}>
        {(listas) => {
          const linhas = listas.filter((v) => !obra || v.obraId === obra);
          return linhas.length ? (
            <Table caption={t.title} rows={linhas} rowKey={(v) => v.id}
              columns={[
                { key: 'workflow', header: 'Lista', mobile: 'title', cell: (v) => v.workflow },
                { key: 'obra', header: 'Obra', cell: (v) => obrasDaEmpresa.find((o) => o.id === v.obraId)?.nome ?? strings.common.emptyValue },
              ]}
              action={{ label: () => 'Abrir lista', describe: (v) => v.workflow, to: abrir, emphasis: () => true }} />
          ) : (
            <EmptyState icon={DocumentTextIcon} title={listas.length ? 'Nenhuma lista para esta obra' : 'Nenhuma lista atribuída à empresa'}
              description={listas.length ? 'Selecione outra obra ou todas as obras.' : 'As listas aparecerão aqui quando forem atribuídas.'} />
          );
        }}
      </AsyncContent>
    </Stack>
  );
}
