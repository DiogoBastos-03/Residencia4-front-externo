import { useState } from 'react';
import { DocumentTextIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useSearchParams } from 'react-router';
import {
  buscarPorNome,
  EnvioDrawer,
  TabelaDocumentos,
  useDocumentosDoWorkflow,
  useFiltrosDocumentos,
  useListasDaEmpresa,
  type FiltroDocumentos,
} from '@/features/documentos';
import { statusDoEnvioDoWorkflow, type EnterpriseWorkflow, type WorkflowDocument } from '@/shared/api';
import { formatDate, paths, useDocumentTitle } from '@/shared/lib';
import { strings } from '@/shared/strings';
import {
  AsyncContent,
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  FilterBar,
  PageHeader,
  SearchInput,
  Select,
  Skeleton,
  SkeletonTable,
  Stack,
  Table,
} from '@/shared/ui';

const t = strings.pages.documentos;

export function DocumentosPage() {
  useDocumentTitle(t.title);
  const [params] = useSearchParams();
  const listaId = params.get('lista');
  // Volta às listas mantendo só a obra escolhida.
  const obra = params.get('obra');
  const voltar = obra ? `${paths.documentos}?obra=${obra}` : paths.documentos;

  return listaId ? <DocumentosDoWorkflow key={listaId} enterpriseWorkflowId={listaId} voltar={voltar} /> : <ListasDaEmpresa />;
}

function DocumentosDoWorkflow({ enterpriseWorkflowId, voltar }: { enterpriseWorkflowId: string; voltar: string }) {
  const { filtro, busca, atualizar } = useFiltrosDocumentos();
  const query = useDocumentosDoWorkflow(enterpriseWorkflowId, filtro);
  const [itemEnvio, setItemEnvio] = useState<WorkflowDocument | null>(null);
  const dados = query.data;

  return (
    <Stack>
      <PageHeader
        level="subpage"
        back={{ to: voltar, label: t.voltarListas }}
        title={dados?.workflow.workflowName ?? t.title}
        badges={dados?.envio ? <Badge status={statusDoEnvioDoWorkflow(dados.envio)} /> : undefined}
        subtitle={dados?.workflow.constructionName}
      />
      <AsyncContent
        query={query}
        skeleton={
          <Stack>
            <Skeleton className="h-8.5 w-96 max-w-full" />
            <SkeletonTable rows={6} columns={4} />
          </Stack>
        }
        isEmpty={(d) => d === null || d.contagem.todos === 0}
        empty={
          dados === null ? (
            <EmptyState
              icon={DocumentTextIcon}
              title={t.listaNaoEncontradaTitle}
              description={t.listaNaoEncontradaDescription}
              action={<ButtonLink to={voltar}>{t.voltarListas}</ButtonLink>}
            />
          ) : (
            <EmptyState icon={DocumentTextIcon} title={t.vazioTitle} description={t.vazioDescription} />
          )
        }
      >
        {(d) => {
          if (!d) return null;
          const itens = buscarPorNome(d.itens, busca);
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
                <TabelaDocumentos itens={itens} onEnvio={setItemEnvio} />
              )}
            </Stack>
          );
        }}
      </AsyncContent>
      {itemEnvio && <EnvioDrawer enterpriseWorkflowId={enterpriseWorkflowId} item={itemEnvio} onClose={() => setItemEnvio(null)} />}
    </Stack>
  );
}

function ListasDaEmpresa() {
  const [params, setParams] = useSearchParams();
  const obra = params.get('obra') ?? '';
  const query = useListasDaEmpresa(obra);

  function abrir(w: EnterpriseWorkflow) {
    const destino = new URLSearchParams(params);
    destino.set('lista', w.enterpriseWorkflowId);
    return `${paths.documentos}?${destino}`;
  }

  return (
    <Stack>
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <AsyncContent query={query} skeleton={<SkeletonTable rows={2} columns={3} />}>
        {({ obras, workflows, envios }) => (
          <Stack>
            <label className="grid w-full gap-1 text-label sm:max-w-xs">
              {t.obra}
              <Select
                value={obra}
                options={[{ value: '', label: t.todasObras }, ...obras.map((o) => ({ value: o.id, label: t.obraOpcao(o.nome, o.pendencias) }))]}
                onChange={(e) => {
                  const destino = new URLSearchParams(params);
                  if (e.target.value) destino.set('obra', e.target.value);
                  else destino.delete('obra');
                  setParams(destino, { replace: true });
                }}
              />
            </label>
            {workflows.length ? (
              <Table
                caption={t.title}
                rows={workflows}
                rowKey={(w) => w.enterpriseWorkflowId}
                columns={[
                  { key: 'lista', header: t.colunasListas.lista, mobile: 'title', cell: (w) => w.workflowName },
                  { key: 'obra', header: t.colunasListas.obra, cell: (w) => w.constructionName },
                  {
                    key: 'situacao',
                    header: t.colunasListas.situacao,
                    mobile: 'badge',
                    cell: (w) => {
                      const envio = envios.get(w.enterpriseWorkflowId);
                      return envio ? <Badge status={statusDoEnvioDoWorkflow(envio)} /> : strings.common.emptyValue;
                    },
                  },
                  {
                    key: 'ultimoEnvio',
                    header: t.colunasListas.ultimoEnvio,
                    nowrap: true,
                    cell: (w) => {
                      const envio = envios.get(w.enterpriseWorkflowId);
                      if (!envio) return strings.common.emptyValue;
                      return envio.lastSubmittedAt ? formatDate(envio.lastSubmittedAt.slice(0, 10)) : t.nadaEnviado;
                    },
                  },
                  { key: 'prazo', header: t.colunasListas.prazo, cell: (w) => t.prazo(w.limitExpiresDays, formatDate(w.startDt)) },
                ]}
                action={{ label: () => t.abrirLista, describe: (w) => w.workflowName, to: abrir, emphasis: () => true }}
              />
            ) : (
              <EmptyState
                icon={DocumentTextIcon}
                title={obra ? t.semListasObraTitle : t.semListasTitle}
                description={obra ? t.semListasObraDescription : t.semListasDescription}
              />
            )}
          </Stack>
        )}
      </AsyncContent>
    </Stack>
  );
}
