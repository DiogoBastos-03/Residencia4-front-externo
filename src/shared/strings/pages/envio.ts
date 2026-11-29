import { dominio } from '../dominio';

/** Campo de arquivo do envio e da substituição (no painel lateral). */
export const envioPage = {
  arquivo: 'Arquivo',
  arraste: 'Arraste o arquivo aqui',
  formatos: 'PDF, JPG, PNG ou DOCX, até 20 MB',
  escolher: 'Escolher arquivo',
  remover: (nome: string) => `Remover ${nome}`,
  pronto: (tamanho: string) => `${tamanho}${dominio.separador}pronto para enviar`,
  erroFormato: 'Formato não aceito. Envie PDF, JPG, PNG ou DOCX.',
  erroTamanho: 'Arquivo maior que 20 MB. Reduza o tamanho e tente de novo.',
} as const;
