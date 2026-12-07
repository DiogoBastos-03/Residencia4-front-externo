import { DocumentTextIcon } from '@heroicons/react/24/outline';
import type { RequirementStatus, WorkflowDocument } from '@/shared/api';
import { formatDate } from '@/shared/lib';
import { strings, type StatusKey } from '@/shared/strings';
import { Badge, Icon, Mono, Table, Tag, type TableColumn } from '@/shared/ui';
import { acaoDoDocumento } from '../hooks/useFiltrosDocumentos';

const t = strings.pages.documentos;

const badgePorStatus: Record<RequirementStatus, StatusKey> = {
  Pendente: 'pendente',
  'Em análise': 'emAnalise',
  'Revisão solicitada': 'revisaoSolicitada',
  Rejeitado: 'reprovado',
  Atendido: 'aprovado',
  Vencido: 'vencido',
};

const colunas: readonly TableColumn<WorkflowDocument>[] = [
  {
    key: 'documento',
    header: t.colunas.documento,
    mobile: 'title',
    tone: 'strong',
    cell: (item) => (
      <span className="flex items-center gap-2.5 font-normal">
        <Icon icon={DocumentTextIcon} size={16} className="flex-none text-ink-4" />
        <span>{item.documentDefinitionName}</span>
      </span>
    ),
  },
  {
    key: 'obrigatoriedade',
    header: t.colunas.obrigatoriedade,
    width: 'w-36',
    cell: (item) => <Tag kind={item.required ? 'obrigatorio' : 'opcional'} />,
  },
  {
    key: 'situacao',
    header: t.colunas.situacao,
    width: 'w-37.5',
    mobile: 'badge',
    cell: (item) => <Badge status={badgePorStatus[item.status]}>{item.status}</Badge>,
  },
  {
    key: 'validade',
    header: t.colunas.validade,
    width: 'w-32.5',
    nowrap: true,
    cell: (item) => (item.expiresAt ? <Mono>{formatDate(item.expiresAt.slice(0, 10))}</Mono> : strings.common.emptyValue),
  },
];

/** Documentos de um workflow. Nunca enviado → Enviar; rejeitado, revisão solicitada ou vencido → Reenviar; o resto é só leitura. */
export function TabelaDocumentos({ itens, onEnvio }: { itens: readonly WorkflowDocument[]; onEnvio: (item: WorkflowDocument) => void }) {
  return (
    <Table
      caption={t.title}
      columns={colunas}
      rows={itens}
      rowKey={(item) => item.documentDefinitionId}
      rowClick={false}
      action={{
        visible: (item) => acaoDoDocumento(item) !== null,
        label: (item) => (acaoDoDocumento(item) === 'enviar' ? t.envio.enviar : t.envio.substituir),
        describe: (item) => item.documentDefinitionName,
        onClick: onEnvio,
        emphasis: () => true,
      }}
    />
  );
}
