/** Endereços das rotas. Use estas funções em vez de montar URL à mão. */
export const paths = {
  entrar: '/entrar',
  esqueciSenha: '/entrar/esqueci-a-senha',
  primeiroAcesso: '/entrar/primeiro-acesso',
  inicio: '/',
  documentos: '/listas-de-exigencias',
  /** Documentos de um workflow (lista de exigências). */
  workflow: (id: string) => `/listas-de-exigencias?lista=${id}`,
  obras: '/obras',
  obra: (id: string) => `/obras/${id}`,
  historico: '/historico',
  empresa: '/dados-da-empresa',
  estados: '/_estados',
  componentes: '/_componentes',
} as const;
