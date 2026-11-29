import { paths } from '@/shared/lib';
import type { ChaveEstado, ChaveGrupoEstado } from '@/shared/strings';

type Entrada = { chave: ChaveEstado; para: string };

const comEstado = (caminho: string, estado: 'carregando' | 'erro' | 'vazio') => `${caminho}${caminho.includes('?') ? '&' : '?'}estado=${estado}`;

/** Todo estado do portal, com link direto. Os textos ficam em shared/strings/pages/estados.ts. */
export const CATALOGO: ReadonlyArray<{ chave: ChaveGrupoEstado; entradas: readonly Entrada[] }> = [
  {
    chave: 'acesso',
    entradas: [
      { chave: 'entrar', para: paths.entrar },
      { chave: 'esqueci', para: paths.esqueciSenha },
    ],
  },
  {
    chave: 'inicio',
    entradas: [
      { chave: 'inicio', para: paths.inicio },
      { chave: 'inicioCarregando', para: comEstado(paths.inicio, 'carregando') },
      { chave: 'inicioErro', para: comEstado(paths.inicio, 'erro') },
      { chave: 'modalSair', para: paths.inicio },
    ],
  },
  {
    chave: 'documentos',
    entradas: [
      { chave: 'documentos', para: paths.documentos },
      { chave: 'docVazio', para: comEstado(paths.documentos, 'vazio') },
      { chave: 'docCarregando', para: comEstado(paths.documentos, 'carregando') },
      { chave: 'docErro', para: comEstado(paths.documentos, 'erro') },
      { chave: 'listaNaoEncontrada', para: paths.workflow('lista-inexistente') },
    ],
  },
  {
    chave: 'obras',
    entradas: [
      { chave: 'obras', para: paths.obras },
      { chave: 'obrasVazio', para: comEstado(paths.obras, 'vazio') },
      { chave: 'obrasCarregando', para: comEstado(paths.obras, 'carregando') },
      { chave: 'obrasErro', para: comEstado(paths.obras, 'erro') },
      { chave: 'obraCarregando', para: comEstado(paths.obra('qualquer'), 'carregando') },
      { chave: 'obraNaoEncontrada', para: paths.obra('obra-inexistente') },
    ],
  },
  {
    chave: 'historico',
    entradas: [
      { chave: 'historico', para: paths.historico },
      { chave: 'historicoVazio', para: comEstado(paths.historico, 'vazio') },
      { chave: 'historicoCarregando', para: comEstado(paths.historico, 'carregando') },
      { chave: 'historicoErro', para: comEstado(paths.historico, 'erro') },
    ],
  },
  {
    chave: 'empresa',
    entradas: [
      { chave: 'empresa', para: paths.empresa },
      { chave: 'empresaCarregando', para: comEstado(paths.empresa, 'carregando') },
      { chave: 'empresaErro', para: comEstado(paths.empresa, 'erro') },
    ],
  },
  {
    chave: 'outros',
    entradas: [
      { chave: 'naoEncontrada', para: '/pagina-inexistente' },
      { chave: 'componentes', para: paths.componentes },
    ],
  },
];
