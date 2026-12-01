import { BuildingOffice2Icon } from '@heroicons/react/24/outline';
import { useParams } from 'react-router';
import { ExigenciasDaObra, useObra } from '@/features/obras';
import { formatDate, paths, useDocumentTitle } from '@/shared/lib';
import { strings } from '@/shared/strings';
import {
  AsyncContent,
  ButtonLink,
  EmptyState,
  Metric,
  MetricStrip,
  PageHeader,
  Skeleton,
  SkeletonBlock,
  SkeletonMetricStrip,
  Stack,
} from '@/shared/ui';

const t = strings.pages.obras.detalhe;

export function ObraPage() {
  const { id = '' } = useParams();
  const query = useObra(id);
  useDocumentTitle(query.data?.nome ?? strings.pages.obras.title);

  return (
    <AsyncContent
      query={query}
      skeleton={
        <Stack>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-96 max-w-full" />
          <SkeletonMetricStrip columns={2} />
          <SkeletonBlock rows={2} />
        </Stack>
      }
      isEmpty={(ficha) => ficha === null}
      empty={
        <EmptyState
          icon={BuildingOffice2Icon}
          title={t.naoEncontradaTitle}
          description={t.naoEncontradaDescription}
          action={<ButtonLink to={paths.obras}>{t.naoEncontradaAction}</ButtonLink>}
        />
      }
    >
      {(ficha) =>
        ficha && (
          <Stack>
            <PageHeader
              level="subpage"
              back={{ to: paths.obras, label: t.voltar }}
              title={ficha.nome}
              subtitle={t.subtitulo(formatDate(ficha.desde.slice(0, 10), 'monthYear'))}
            />
            <MetricStrip columns={2}>
              <Metric tone="pending" label={t.metricas.exigidos} value={ficha.documentosExigidos} hint={t.metricas.exigidosHint(ficha.listas.length)} />
              <Metric
                tone="primary"
                label={t.metricas.pendencias}
                value={<span className={ficha.pendencias > 0 ? 'text-primary' : undefined}>{ficha.pendencias}</span>}
                hint={ficha.pendencias > 0 ? t.metricas.pendenciasLista(ficha.pendenciasCurtas) : t.metricas.pendenciasNenhuma}
              />
            </MetricStrip>
            <ExigenciasDaObra workflows={ficha.listas} />
          </Stack>
        )
      }
    </AsyncContent>
  );
}
