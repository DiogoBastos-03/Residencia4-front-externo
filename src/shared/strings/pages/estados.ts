/** Revisão dos estados (/_estados). Cada estado: [nome, o que mostra, como chegar clicando]. */
export const estadosPage = {
  title: 'Estados para revisão',
  subtitle: (n: number) => `${n} estados com link direto. Cada um também é alcançável clicando — o caminho está descrito ao lado.`,
  caminho: 'Clicando:',
  grupos: {
    acesso: 'Acesso',
    inicio: 'Início',
    documentos: 'Lista de exigências',
    obras: 'Obras',
    empresa: 'Dados da empresa',
    outros: 'Outros',
  },
  estados: {
    entrar: ['Entrar', 'CNPJ e senha, validados pela API (POST /auth/login). Com sessão ativa, redireciona para o Início.', '"Sair" no rodapé da sidebar e confirmar.'],
    esqueci: ['Esqueci a senha', 'CNPJ, depois o código de 6 dígitos do e-mail e, por fim, a nova senha (API).', '"Esqueci a senha" na tela de entrar.'],
    inicio: ['Com dados', 'Métricas, o que precisa de atenção, obras e vencimentos.', '"Início" no menu.'],
    inicioCarregando: ['Carregando', 'Esqueleto das métricas e dos três blocos.', 'só pela URL.'],
    inicioErro: ['Erro', 'Falha ao carregar, com "Tentar de novo".', 'só pela URL.'],
    modalSair: ['Modal: sair do portal', 'Confirmação de saída. O botão "Sair" é grafite (não é destrutivo).', 'ícone de sair no rodapé da sidebar.'],
    documentos: ['Listas', 'As listas de exigências da empresa (GET /workflows), com o seletor de obra e o contador de pendências.', '"Lista de exigências" no menu.'],
    listaNaoEncontrada: ['Lista não encontrada', 'Vínculo encerrado, de outra empresa ou inexistente, com o link de volta às listas.', 'só pela URL.'],
    docVazio: ['Vazio', 'Nenhuma lista atribuída à empresa — diz quando elas aparecem.', 'só pela URL.'],
    docCarregando: ['Carregando', 'Esqueleto da tabela de listas.', 'só pela URL.'],
    docErro: ['Erro', 'Falha ao carregar, com "Tentar de novo".', 'só pela URL.'],
    obras: ['Lista', 'Obras da empresa (GET /constructions) com as listas e, se houver, as pendências (pending-counts).', '"Obras" no menu.'],
    obrasVazio: ['Vazio', 'Nenhuma obra vinculada.', 'só pela URL.'],
    obrasCarregando: ['Carregando', 'Esqueleto da lista.', 'só pela URL.'],
    obrasErro: ['Erro', 'Falha ao carregar, com "Tentar de novo".', 'só pela URL.'],
    obraCarregando: ['Detalhe carregando', 'Esqueleto da ficha da obra.', 'só pela URL.'],
    obraNaoEncontrada: ['Obra não encontrada', 'Endereço inválido, com o link para a lista.', 'só pela URL.'],
    empresa: ['Com dados', 'Cadastro (só leitura) e contato e acesso (editável).', 'nome da empresa no rodapé da sidebar.'],
    empresaCarregando: ['Carregando', 'Esqueleto dos dois blocos.', 'só pela URL.'],
    empresaErro: ['Erro', 'Falha ao carregar, com "Tentar de novo".', 'só pela URL.'],
    naoEncontrada: ['Página não encontrada', 'Endereço que não existe, com o link para o início.', 'só pela URL.'],
    componentes: ['Vitrine do design system', 'Todos os componentes base em uma página.', 'só pela URL.'],
  },
} as const;

export type ChaveEstado = keyof typeof estadosPage.estados;
export type ChaveGrupoEstado = keyof typeof estadosPage.grupos;
