import { statusDoEnvioDoWorkflow } from '@/shared/api';
import { formatDate, paths } from '@/shared/lib';
import { strings } from '@/shared/strings';
import { Badge, Block, BlockRow, ButtonLink, Text } from '@/shared/ui';
import type { WorkflowDaObra } from '../hooks/useObras';

const t = strings.pages.obras.detalhe.exige;

/** Cada workflow (lista de exigências) da obra atribuído à empresa, com o atalho para os documentos dele. */
export function ExigenciasDaObra({ workflows }: { workflows: readonly WorkflowDaObra[] }) {
  return (
    <Block title={t.title}>
      {workflows.length === 0 ? (
        <Text size="support" tone="muted" className="px-4 py-6">
          {t.vazio}
        </Text>
      ) : (
        <ul>
          {workflows.map((w) => (
            <BlockRow as="li" key={w.id} className="flex-wrap">
              <div className="min-w-0 flex-1 basis-60">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-body">{w.nome}</p>
                  {w.envio && <Badge status={statusDoEnvioDoWorkflow(w.envio)} />}
                </div>
                <Text size="support" tone="muted" className="mt-0.5">
                  {t.itens(w.obrigatorios, w.opcionais)}
                  {w.envio && strings.dominio.separador}
                  {w.envio && (w.envio.lastSubmittedAt ? t.ultimoEnvio(formatDate(w.envio.lastSubmittedAt.slice(0, 10))) : t.nadaEnviado)}
                </Text>
              </div>
              <ButtonLink to={paths.workflow(w.id)} size="sm" aria-label={t.verDocumentosDescricao(w.nome)}>
                {t.verDocumentos}
              </ButtonLink>
            </BlockRow>
          ))}
        </ul>
      )}
    </Block>
  );
}
