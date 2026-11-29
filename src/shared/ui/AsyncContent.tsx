import type { ReactNode } from 'react';
import type { QueryResult } from '@/shared/lib';
import { strings } from '@/shared/strings';
import { ErrorState } from './ErrorState';
import { SkeletonRegion } from './SkeletonRegion';

type AsyncContentProps<T> = {
  query: QueryResult<T>;
  /** Esqueleto com a geometria final do conteúdo. */
  skeleton: ReactNode;
  /** compact: erro em uma linha, para caber dentro de um cartão pequeno. */
  errorVariant?: 'block' | 'compact';
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
};

/** Carregando → esqueleto; erro → tentar de novo; vazio → explicação; dados → conteúdo. */
export function AsyncContent<T>({ query, skeleton, errorVariant = 'block', isEmpty, empty, children }: AsyncContentProps<T>) {
  if (query.error) {
    const description = query.errorKind === 'conexao' ? strings.ui.errorState.descriptionConexao : undefined;
    return <ErrorState variant={errorVariant} description={description} onRetry={query.refetch} />;
  }
  if (query.isLoading || query.data === undefined) return <SkeletonRegion>{skeleton}</SkeletonRegion>;
  if (isEmpty?.(query.data) && empty) return <>{empty}</>;
  return <>{children(query.data)}</>;
}
