import { ArrowUpTrayIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { formatDate, paths } from '@/shared/lib';
import { strings } from '@/shared/strings';
import { Badge, Block, BlockRow, BlockRowLink, ButtonLink, Icon, Mono, Text } from '@/shared/ui';
import type { Inicio, ItemAtencao } from '../hooks/useInicio';

const t = strings.pages.inicio;

function linkVer(to: string, label: string) {
  return (
    <ButtonLink to={to} variant="tertiary" size="sm">
      {label}
      <Icon icon={ChevronRightIcon} size={16} />
    </ButtonLink>
  );
}

/** Vencido → renovar; "Pendente" com envio = reprovado → reenviar; sem envio → enviar. */
function textoAtencao({ doc, workflow }: ItemAtencao) {
  const acao = doc.status === 'Vencido' ? 'renovar' : doc.documentSubmissionId ? 'reenviar' : 'enviar';
  const situacao =
    doc.status === 'Vencido' && doc.expiresAt
      ? t.atencao.venceu(formatDate(doc.expiresAt.slice(0, 10)))
      : doc.documentSubmissionId
        ? t.atencao.reprovado
        : t.atencao.naoEnviado;
  return {
    acao,
    detalhe: [situacao, workflow.workflowName, workflow.constructionName].join(strings.dominio.separador),
    para: `${paths.workflow(workflow.enterpriseWorkflowId)}&filtro=pendentes`,
  } as const;
}

export function BlocoAtencao({ atencao }: { atencao: Inicio['atencao'] }) {
  return (
    <Block title={t.atencao.title} action={<Text size="support" tone="faint">{t.atencao.contagem(atencao.length)}</Text>}>
      {atencao.length === 0 ? (
        <div className="px-4 py-6">
          <Text weight="semibold">{t.atencao.vazioTitle}</Text>
          <Text size="support" tone="muted" className="mt-1">
            {t.atencao.vazioDescription}
          </Text>
        </div>
      ) : (
        <ul>
          {atencao.map((item) => {
            const { acao, detalhe, para } = textoAtencao(item);
            const titulo = item.doc.documentDefinitionName;
            return (
              <BlockRow as="li" key={`${item.workflow.enterpriseWorkflowId}/${item.doc.documentDefinitionId}`} className="flex-wrap">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="text-body">{titulo}</p>
                  <Text size="support" tone="muted" className="mt-0.5">
                    {detalhe}
                  </Text>
                </div>
                <Badge status={item.doc.status === 'Vencido' ? 'vencido' : 'pendente'} />
                <ButtonLink to={para} size="sm" icon={ArrowUpTrayIcon} aria-label={`${strings.dominio.acoes[acao]} — ${titulo}`}>
                  {strings.dominio.acoes[acao]}
                </ButtonLink>
              </BlockRow>
            );
          })}
        </ul>
      )}
    </Block>
  );
}

export function BlocoObras({ obras }: { obras: Inicio['obras'] }) {
  return (
    <Block title={t.obras.title} action={linkVer(paths.obras, t.obras.verTodas)}>
      {obras.length === 0 ? (
        <Text size="support" tone="muted" className="px-4 py-6">
          {t.obras.vazio}
        </Text>
      ) : (
        <ul className="divide-y divide-border">
          {obras.map((obra) => (
            <li key={obra.id}>
              <BlockRowLink to={paths.obra(obra.id)}>
                <div className="min-w-0 flex-1">
                  <p className="text-body">{obra.nome}</p>
                  <Text size="support" tone="muted" className="mt-0.5">
                    {strings.dominio.listas(obra.workflows)}
                  </Text>
                </div>
                {obra.pendencias > 0 && (
                  <Text size="support" className="flex-none text-warn">
                    {strings.dominio.pendencias(obra.pendencias)}
                  </Text>
                )}
              </BlockRowLink>
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

export function BlocoVencimentos({ resumo }: { resumo: Inicio['resumo'] }) {
  return (
    <Block title={t.vencimentos.title}>
      <Text size="support" tone="muted" className="px-4 py-3">
        {t.vencimentos.total(resumo.upcomingExpirationCount)}
      </Text>
      {resumo.nextExpiringDocumentNames.length > 0 && (
        <ul className="divide-y divide-border border-t border-border">
          {resumo.nextExpiringDocumentNames.map((nome, indice) => (
            <BlockRow as="li" key={`${nome}-${indice}`}>
              <p className="text-body">{nome}</p>
            </BlockRow>
          ))}
        </ul>
      )}
    </Block>
  );
}

export function BlocoAtualizacoes({ eventos }: { eventos: Inicio['eventos'] }) {
  return (
    <Block title={t.atualizacoes.title} action={linkVer(paths.historico, t.atualizacoes.verHistorico)}>
      {eventos.length === 0 ? (
        <Text size="support" tone="muted" className="px-4 py-6">
          {t.atualizacoes.vazio}
        </Text>
      ) : (
        <ul>
          {eventos.map((e) => (
            <BlockRow as="li" key={e.id} className="items-start">
              <Mono className="w-22 flex-none pt-0.5 text-label text-ink-4">{formatDate(e.quando)}</Mono>
              <div className="min-w-0 flex-1">
                <p className="text-body">{e.item}</p>
                <Text size="support" tone="muted" className="mt-0.5">
                  {strings.pages.historico.acoes[e.acao]}
                  {strings.dominio.separador}
                  {e.por.kind === 'voce' ? strings.common.voce : strings.dominio.daJotaNunes(e.por.nome)}
                </Text>
              </div>
            </BlockRow>
          ))}
        </ul>
      )}
    </Block>
  );
}
