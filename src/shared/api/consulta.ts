import { isAxiosError } from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { createStore, PARAM_ESTADO, useStore, type EstadoSimulado, type QueryResult } from '@/shared/lib';
import { sessaoStore } from './sessao';

/**
 * Respostas da API guardadas por chave (ex.: "workflows", "documentos:<id>:requireAtention").
 * Uma página pode juntar várias chamadas; cada uma vem do cache se outra tela já buscou.
 */
const cache = new Map<string, Promise<unknown>>();

/** Muda a cada invalidação: as consultas abertas buscam de novo, mostrando os dados antigos até chegar a resposta. */
const geracao = createStore(0);

/** Busca uma vez e reaproveita. Uma falha sai do cache, para o "Tentar de novo" buscar de novo. */
export function buscar<T>(chave: string, fetcher: () => Promise<T>): Promise<T> {
  let promessa = cache.get(chave) as Promise<T> | undefined;
  if (!promessa) {
    promessa = fetcher();
    cache.set(chave, promessa);
    promessa.catch(() => {
      if (cache.get(chave) === promessa) cache.delete(chave);
    });
  }
  return promessa;
}

/** Depois de um envio, tudo pode ter mudado (situação, contadores): descarta o cache e recarrega as telas abertas. */
export function invalidarConsultas() {
  cache.clear();
  geracao.set((g) => g + 1);
}

// Ao sair, nada do que foi buscado vale para a próxima empresa que entrar.
sessaoStore.subscribe(() => {
  if (!sessaoStore.get()) cache.clear();
});

function lerEstado(valor: string | null): EstadoSimulado | null {
  return valor === 'carregando' || valor === 'erro' || valor === 'vazio' ? valor : null;
}

type Options<T> = {
  /** Valor devolvido quando a URL pede ?estado=vazio (revisão em /_estados). */
  empty?: T;
  /** Desligue para dados de apoio que não devem obedecer à simulação (ex.: contador da sidebar). */
  simulate?: boolean;
};

type Resultado<T> = { chave: string; data?: T; error?: Error };

/**
 * Consulta à API com o formato { data, isLoading, error, refetch } que o AsyncContent usa.
 * `chave` null espera (ex.: falta um id). O `loader` pode juntar várias chamadas com `buscar`.
 */
export function useConsulta<T>(chave: string | null, loader: () => Promise<T>, options: Options<T> = {}): QueryResult<T> {
  const [params] = useSearchParams();
  const estado = options.simulate === false ? null : lerEstado(params.get(PARAM_ESTADO));
  const g = useStore(geracao);
  const [tentativa, setTentativa] = useState(0);
  const [resultado, setResultado] = useState<Resultado<T> | null>(null);
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const simulaErro = estado === 'erro' && tentativa === 0;
  const simulaVazio = estado === 'vazio' && 'empty' in options;

  useEffect(() => {
    if (!chave || estado === 'carregando' || simulaErro || simulaVazio) return;
    let ativo = true;
    loaderRef.current().then(
      (data) => ativo && setResultado({ chave, data }),
      (erro: unknown) => ativo && setResultado({ chave, error: erro instanceof Error ? erro : new Error(String(erro)) }),
    );
    return () => {
      ativo = false;
    };
  }, [chave, estado, simulaErro, simulaVazio, tentativa, g]);

  const refetch = useCallback(() => {
    setResultado((atual) => (atual?.error ? null : atual));
    setTentativa((t) => t + 1);
  }, []);

  if (simulaErro) return { data: undefined, isLoading: false, error: new Error('Falha simulada ao carregar.'), refetch };
  if (simulaVazio) return { data: options.empty, isLoading: false, error: null, refetch };
  if (!chave || estado === 'carregando' || !resultado || resultado.chave !== chave) {
    return { data: undefined, isLoading: true, error: null, refetch };
  }
  // Sem resposta (servidor fora do ar, rede, CORS) é falha de conexão; um 404 ou 500 não é.
  const semResposta = isAxiosError(resultado.error) && !resultado.error.response;
  return { data: resultado.data, isLoading: false, error: resultado.error ?? null, ...(semResposta && { errorKind: 'conexao' as const }), refetch };
}
