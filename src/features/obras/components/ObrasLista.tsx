import { formatDate, paths } from '@/shared/lib';
import { strings } from '@/shared/strings';
import { ButtonLink, Text } from '@/shared/ui';
import type { ResumoObra } from '../hooks/useObras';

const t = strings.pages.obras;

/** Obras da empresa: desde quando está nela, quantas listas tem e, se houver, o que falta enviar. */
export function ObrasLista({ obras }: { obras: readonly ResumoObra[] }) {
  return (
    <ul aria-label={t.caption} className="divide-y divide-border rounded-control border border-border">
      {obras.map((obra) => (
        <li key={obra.id} className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-block font-semibold">{obra.nome}</p>
            <Text tone="soft" className="mt-1">
              {t.desde(formatDate(obra.desde.slice(0, 10)))}
            </Text>
          </div>
          <div className="flex flex-col gap-2 border-border md:w-72 md:flex-none md:border-l md:pl-5">
            <Text size="support" tone="muted">
              {strings.dominio.listas(obra.workflows)}
            </Text>
            {obra.pendencias > 0 && (
              <Text size="support" className="text-warn">
                {strings.dominio.pendencias(obra.pendencias)}
              </Text>
            )}
            <ButtonLink to={paths.obra(obra.id)} size="sm" className="self-start max-md:self-stretch" aria-label={t.abrirDescricao(obra.nome)}>
              {t.abrir}
            </ButtonLink>
          </div>
        </li>
      ))}
    </ul>
  );
}
