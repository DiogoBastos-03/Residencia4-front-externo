import { createBrowserRouter } from 'react-router';
import { ComponentesPage } from '@/pages/componentes/ComponentesPage';
import { DocumentosPage } from '@/pages/documentos/DocumentosPage';
import { EmpresaPage } from '@/pages/empresa/EmpresaPage';
import { EntrarPage } from '@/pages/entrar/EntrarPage';
import { EsqueciSenhaPage } from '@/pages/esqueci-senha/EsqueciSenhaPage';
import { EstadosPage } from '@/pages/estados/EstadosPage';
import { HistoricoPage } from '@/pages/historico/HistoricoPage';
import { InicioPage } from '@/pages/inicio/InicioPage';
import { NaoEncontradaPage } from '@/pages/nao-encontrada/NaoEncontradaPage';
import { ObraPage } from '@/pages/obra/ObraPage';
import { ObrasPage } from '@/pages/obras/ObrasPage';
import { PrimeiroAcessoPage } from '@/pages/primeiro-acesso/PrimeiroAcessoPage';
import { paths } from '@/shared/lib';
import { apenasVisitante, exigirSenhaProvisoria, exigirSessao } from './guards';
import { AppLayout } from './layout/AppLayout';

/** Enquanto o guard confere a sessão (pode renovar o token), a tela fica vazia. */
const HydrateFallback = () => null;

export const router = createBrowserRouter([
  { path: paths.entrar, element: <EntrarPage />, loader: apenasVisitante, HydrateFallback },
  { path: paths.primeiroAcesso, element: <PrimeiroAcessoPage />, loader: exigirSenhaProvisoria, HydrateFallback },
  { path: paths.esqueciSenha, element: <EsqueciSenhaPage /> },
  // Vitrine do design system — disponível também no build durante a fase de revisão.
  { path: paths.componentes, element: <ComponentesPage /> },
  {
    element: <AppLayout />,
    // Todo o portal exige login: sem sessão válida, volta para /entrar.
    loader: exigirSessao,
    HydrateFallback,
    children: [
      { index: true, element: <InicioPage /> },
      // As listas e, com ?lista=<enterpriseWorkflowId>, os documentos de uma delas.
      { path: 'listas-de-exigencias', element: <DocumentosPage /> },
      { path: 'obras', element: <ObrasPage /> },
      { path: 'obras/:id', element: <ObraPage /> },
      { path: 'historico', element: <HistoricoPage /> },
      { path: 'dados-da-empresa', element: <EmpresaPage /> },
      // Ferramenta de revisão — disponível também no build durante a fase de revisão.
      { path: '_estados', element: <EstadosPage /> },
      { path: '*', element: <NaoEncontradaPage /> },
    ],
  },
]);
