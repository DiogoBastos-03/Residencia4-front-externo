import { useEffect, useState } from 'react';
import {
  codigoDoErro,
  invalidarConsultas,
  lerProblema,
  portalApi,
  SUBMISSION_STATUS_LABEL,
  type SubmissionStatusResponse,
  type WorkflowDocument,
} from '@/shared/api';
import { cpfValido, formatCpf, formatDate, validarArquivo, type ArquivoEscolhido } from '@/shared/lib';
import { strings } from '@/shared/strings';
import { AlertBox, Button, Drawer, Field, Input, Stack, Text } from '@/shared/ui';
import { acaoDoDocumento } from '../hooks/useFiltrosDocumentos';
import { CampoArquivo } from './CampoArquivo';

const t = strings.pages.documentos.envio;

type Props = {
  enterpriseWorkflowId: string;
  item: WorkflowDocument;
  onClose: () => void;
};

/** Mensagem pelo `code` do erro (itens 5.2 e 5.3 do contrato). Sem resposta = falha de conexão. */
function mensagemDoErro(erro: unknown): string {
  const problema = lerProblema(erro);
  if (!problema) return t.erros.conexao;
  if (problema.status === 413) return t.erros.FILE_TOO_LARGE;
  const codigo = problema.code as keyof typeof t.erros | undefined;
  return (codigo && t.erros[codigo]) || t.erros.generico;
}

/**
 * Envio (nunca enviado) ou substituição (reprovado ou vencido) de um documento do workflow.
 * Depois do "Recebido", consulta /status para mostrar a situação e recarrega as listas.
 */
export function EnvioDrawer({ enterpriseWorkflowId, item, onClose }: Props) {
  const substituir = acaoDoDocumento(item) === 'substituir';
  const reprovado = substituir && item.status === 'Pendente';
  const [arquivo, setArquivo] = useState<(ArquivoEscolhido & { file: File }) | null>(null);
  const [pedeFuncionario, setPedeFuncionario] = useState(false);
  const [cpf, setCpf] = useState('');
  const [nome, setNome] = useState('');
  const [operacao, setOperacao] = useState<'post' | 'get' | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [recebido, setRecebido] = useState<string | null>(null);
  const [situacao, setSituacao] = useState<SubmissionStatusResponse | null>(null);
  const [motivo, setMotivo] = useState<string | null>(null);

  // Reprovado chega como "Pendente" com envio: o motivo está em /status.
  useEffect(() => {
    if (!reprovado || !item.documentSubmissionId) return;
    let ativo = true;
    portalApi.consultarEnvio(item.documentSubmissionId).then(
      (s) => ativo && setMotivo(s.rejectionReason),
      () => undefined,
    );
    return () => {
      ativo = false;
    };
  }, [reprovado, item.documentSubmissionId]);

  const funcionarioInvalido = pedeFuncionario && (!cpfValido(cpf) || nome.trim().length === 0);
  const podeEnviar = arquivo !== null && !validarArquivo(arquivo) && !funcionarioInvalido && !operacao;

  async function consultar(documentSubmissionId: string) {
    setOperacao('get');
    setErro(null);
    try {
      setSituacao(await portalApi.consultarEnvio(documentSubmissionId));
    } catch {
      setErro(t.erroConsulta);
    } finally {
      setOperacao(null);
    }
  }

  async function confirmar() {
    if (!arquivo || !podeEnviar) return;
    setOperacao('post');
    setErro(null);
    try {
      let documentSubmissionId: string;
      if (substituir && item.documentSubmissionId) {
        await portalApi.substituirDocumento(item.documentSubmissionId, arquivo.file);
        documentSubmissionId = item.documentSubmissionId;
      } else {
        const resposta = await portalApi.enviarDocumento({
          file: arquivo.file,
          enterpriseWorkflowId,
          documentDefinitionId: item.documentDefinitionId,
          ...(pedeFuncionario && { employeeCpf: cpf, employeeName: nome.trim() }),
        });
        documentSubmissionId = resposta.documentSubmissionId;
      }
      setArquivo(null);
      setRecebido(documentSubmissionId);
      invalidarConsultas();
      await consultar(documentSubmissionId);
    } catch (falha) {
      if (codigoDoErro(falha) === 'EMPLOYEE_IDENTIFICATION_REQUIRED') setPedeFuncionario(true);
      if (codigoDoErro(falha) === 'WORKFLOW_NOT_FOUND') invalidarConsultas();
      setErro(mensagemDoErro(falha));
      setOperacao(null);
    }
  }

  function fechar() {
    if (!operacao) onClose();
  }

  const titulo = recebido ? t.recebido : substituir ? t.substituir : t.enviar;
  const situacaoTela = situacao
    ? situacao.status === 'Approved' && item.expiresAt && Date.parse(item.expiresAt) < Date.now()
      ? 'Vencido'
      : SUBMISSION_STATUS_LABEL[situacao.status]
    : null;

  return (
    <Drawer
      open
      onClose={fechar}
      title={titulo}
      subtitle={item.documentDefinitionName}
      footer={
        <>
          <Button disabled={Boolean(operacao)} onClick={fechar}>
            {strings.ui.drawer.close}
          </Button>
          {recebido ? (
            <Button variant="primary" disabled={Boolean(operacao)} onClick={() => void consultar(recebido)}>
              {operacao === 'get' ? t.consultando : t.consultar}
            </Button>
          ) : (
            <Button variant="primary" disabled={!podeEnviar} onClick={() => void confirmar()}>
              {operacao === 'post' ? t.enviando : substituir ? t.confirmarSubstituicao : t.confirmar}
            </Button>
          )}
        </>
      }
    >
      <Stack gap="lg">
        {recebido ? (
          <div role="status">
            <Text weight="semibold">{t.recebidoTexto}</Text>
            <Text size="support" tone="muted">
              {t.protocolo(recebido)}
            </Text>
            {situacaoTela && <Text className="mt-2">{t.situacao(situacaoTela)}</Text>}
          </div>
        ) : (
          <>
            {reprovado && (
              <AlertBox variant="error" withIcon>
                {motivo ? t.motivo(motivo) : t.reprovadoSemMotivo}
              </AlertBox>
            )}
            {item.status === 'Vencido' && item.expiresAt && (
              <AlertBox variant="warning" withIcon>
                {t.vencido(formatDate(item.expiresAt.slice(0, 10)))}
              </AlertBox>
            )}
            <fieldset disabled={operacao === 'post'} className="grid gap-4">
              <CampoArquivo
                value={arquivo}
                onChange={(metadados, file) => {
                  setArquivo(metadados && file ? { ...metadados, file } : null);
                  setErro(null);
                }}
              />
              {pedeFuncionario && (
                <>
                  <Field label={t.funcionario.cpf} error={cpf && !cpfValido(cpf) ? t.funcionario.cpfInvalido : undefined}>
                    {(control) => (
                      <Input {...control} mono inputMode="numeric" value={cpf} onChange={(e) => setCpf(formatCpf(e.target.value))} />
                    )}
                  </Field>
                  <Field label={t.funcionario.nome}>
                    {(control) => <Input {...control} maxLength={255} value={nome} onChange={(e) => setNome(e.target.value)} />}
                  </Field>
                </>
              )}
            </fieldset>
          </>
        )}
        {erro && (
          <AlertBox variant="error" withIcon>
            {erro}
          </AlertBox>
        )}
      </Stack>
    </Drawer>
  );
}
