import { dominio } from '../dominio';

/** Obras (/obras) e detalhe da obra (/obras/:id). */
export const obrasPage = {
  title: 'Obras',
  subtitle: 'Obras da JotaNunes em que a sua empresa está contratada.',
  caption: 'Suas obras',
  desde: (data: string) => `Na obra desde ${data}`,
  abrir: 'Abrir obra',
  abrirDescricao: (obra: string) => `Abrir ${obra}`,
  vazioTitle: 'Nenhuma obra vinculada',
  vazioDescription: 'Quando a JotaNunes contratar sua empresa para uma obra, ela aparece aqui com o que é exigido.',
  detalhe: {
    voltar: 'Obras',
    subtitulo: (desde: string) => `Na obra desde ${desde}`,
    metricas: {
      exigidos: 'Documentos exigidos',
      exigidosHint: (listas: number) => `de ${dominio.listas(listas)}`,
      pendencias: 'Pendências nesta obra',
      pendenciasNenhuma: 'nenhuma — tudo em dia',
      /** "ASO vencido e RG pendente". */
      pendenciasLista: (itens: ReadonlyArray<{ nome: string; status: string }>) => {
        const partes = itens.map((i) => `${i.nome} ${i.status.toLowerCase()}`);
        return partes.length <= 1 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1] ?? ''}`;
      },
    },
    exige: {
      title: 'O que esta obra exige da sua empresa',
      itens: (obrigatorios: number, opcionais: number) =>
        [
          `${obrigatorios} ${obrigatorios === 1 ? 'documento obrigatório' : 'documentos obrigatórios'}`,
          opcionais > 0 ? `${opcionais} ${opcionais === 1 ? 'opcional' : 'opcionais'}` : '',
        ]
          .filter(Boolean)
          .join(dominio.separador),
      /** "Último envio em 06/12/2026". */
      ultimoEnvio: (data: string) => `Último envio em ${data}`,
      nadaEnviado: 'Nada enviado ainda',
      verDocumentos: 'Ver documentos',
      verDocumentosDescricao: (lista: string) => `Ver documentos de ${lista}`,
      vazio: 'Esta obra ainda não tem lista de exigências atribuída à sua empresa.',
    },
    naoEncontradaTitle: 'Obra não encontrada',
    naoEncontradaDescription: 'O endereço pode estar incorreto. Volte para a lista de obras.',
    naoEncontradaAction: 'Ver obras',
  },
} as const;
