# Massoco

Portal de comunicação, cultura e sociedade. A aplicação usa Next.js 16, React 19 e TypeScript. O servidor usa as APIs HTTP de Supabase Auth, PostgreSQL através de PostgREST e Storage. As imagens estáticas, as fontes e o conteúdo de demonstração são locais.

## Publicar sem uma base de dados nova

Enquanto o Supabase estiver por configurar, a página inicial e o acervo usam a [edição original da Massoco](https://massoco.carefulseal128.chatgpt.site/). O servidor lê exclusivamente artigos publicados, sem cookies de visitantes. A pesquisa, os filtros e os guardados continuam disponíveis. O botão de gestão abre a área editorial original. As alterações públicas aparecem na próxima abertura da página, quando a origem está acessível. Não apagar esse projeto.

O contador consulta o mesmo serviço da publicação original. Só transmite a chave da página ou do artigo. A área editorial local permanece bloqueada. Nesta fase o portal da Vercel trata também o editor como leitor, uma vez que a sessão editorial pertence a outro domínio. Uma falha do contador não bloqueia a leitura.

Para preparar uma publicação manual, executar na raiz após instalar as dependências.

```sh
node scripts/snapshot.mjs
npm run build
node scripts/check-public.mjs
```

O primeiro comando guarda apenas os artigos públicos em `lib/acervo-publico.json`, excluído do Git para manter os textos fora do histórico. O último compara a página inicial e a API de leitura com essa cópia, sem gravar visualizações. Se o acervo mudar entre os dois momentos, repetir a preparação. O pacote de lançamento deve incluir esse JSON, as pastas `app`, `lib`, `public`, `scripts`, `tests` e `drizzle`, bem como `package.json`, `package-lock.json` e `tsconfig.json` na raiz. Excluir .env, cópias privadas, .git, .next e node_modules.

Em caso de falha de ligação, erro 5xx ou limite de pedidos, é apresentada a edição incluída no pacote com um aviso. Sem essa cópia há apenas sete exemplos locais. A cópia não é usada se a origem negar o acesso ou responder com uma lista vazia. Atualizar o pacote após mudar ou retirar textos para que uma falha futura não mostre uma edição antiga. As capas locais acompanham o pacote. As novas imagens enviadas pelos editores dependem da origem até à migração.

Para criar um projeto, iniciar sessão e enviar o ZIP no [Vercel Drop](https://vercel.com/drop). Confirmar a equipa e o nome. Esta operação publica em produção. Para atualizar um projeto Drop existente, arrastar a pasta extraída para o projeto no painel. A instalação da aplicação GitHub é opcional. Neste modo os novos commits não são publicados automaticamente. Consultar a [documentação da Vercel](https://vercel.com/docs/drop).

## Instalar e testar

Usar Node.js 24 e npm. Executar na raiz do repositório.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run test:integration
```

O último comando inicia a compilação local e um simulador HTTP, ambos temporários e limitados a 127.0.0.1. As credenciais de ensaio são aleatórias. Os testes cobrem as rotas, recursos, sessão, autorização, revisões, imagens e contadores. A pasta drizzle e lib/view-queries.ts mantêm o modelo SQLite de origem para ensaiar o comportamento histórico. O modo com Supabase usa PostgreSQL.

Para testar a interface, instalar opcionalmente Python 3 e Playwright num ambiente virtual, com um Chromium compatível.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
npm run test:browser
```

O ensaio percorre larguras de 390, 820 e 1440 píxeis nos dois modos, com dados simulados, e o fluxo editorial no computador. Não substitui os ensaios com serviços reais.

## Configurar Supabase para gestão independente

A ligação à base de dados substitui a leitura da origem. Migrar e validar todos os artigos, capas e contagens antes de ativar as quatro variáveis em produção. Uma base de dados vazia mostra apenas as demonstrações. Uma configuração completa com credenciais inválidas pode causar um erro 503. Nessa situação a aplicação não mistura dados dos dois sistemas.

1. Num projeto existente, executar primeiro apenas `supabase/000_diagnostico.sql`. É uma consulta de leitura. Verificar os nomes e as versões das estruturas existentes e fazer uma cópia antes da migração. Se as tabelas forem diferentes, adaptar a migração à origem antes de ativar a ligação. Reservar uma base temporária para ensaio. Manter a produção isolada. Usar um projeto dedicado à Massoco, com a API de dados ativa. Não expor o esquema massoco_private.
2. Apenas quando o esquema, as funções e o balde da Massoco ainda não existirem, executar `supabase/001_massoco.sql` uma vez no SQL Editor. Cria o esquema, as tabelas com RLS, cinco funções limitadas a service_role e o armazenamento privado massoco-capas. Com o esquema 001 confirmado, aplicar `supabase/002_autores.sql` uma só vez se os perfis ainda não existirem. A migração regista as assinaturas reais existentes. Executar `supabase/verificar.sql` exclusivamente numa base de ensaio vazia com as duas migrações. O ensaio termina com ROLLBACK.
3. Em Authentication → Users, identificar a conta de proprietário com email confirmado e acesso por palavra-passe. Criar a conta apenas se necessário. Não modificar outras contas nem as opções globais de registo de um projeto partilhado. Guardar o UUID de Auth e configurar regras de limitação de pedidos antes da abertura ao público.
4. Copiar .env.example para .env.local e preencher localmente. Na Vercel configurar os valores de cada ambiente pelo painel. Nunca copiar as chaves para o navegador, Git, mensagens ou registos.

| Variável | Origem |
| --- | --- |
| SUPABASE_URL | URL HTTPS do projeto no domínio supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Chave publicável do projeto para Auth |
| SUPABASE_SECRET_KEY | Chave secreta do servidor para a base de dados e o armazenamento |
| MASSOCO_EDITOR_ID | UUID do editor confirmado no Supabase Auth |

A identificação antiga do ChatGPT não serve para conceder acesso. Os cookies de sessão são HttpOnly, SameSite=Lax e Secure no alojamento. A autenticação é verificada no servidor, incluindo correspondência do UUID. As APIs usam a mesma origem que o portal. As imagens privadas só ficam disponíveis para leitura pública quando o artigo é publicado.

```sh
cp .env.example .env.local
# Preencher .env.local antes do arranque.
npm run dev
# Para testar a versão compilada, parar a sessão anterior e executar
npm run build
npm start
```

Abrir [a página inicial local](http://localhost:3000) e a [entrada editorial](http://localhost:3000/admin). Uma conta sem o UUID de editor deve ser recusada. Verificar leitura, rascunhos, edição, carregamento de capa, pré-visualização e saída.

## Gestão e recuperação

- O proprietário entra em `/admin`. O painel mostra publicados, rascunhos, exemplos, totais por período e visualizações por texto. Uma conta de autor é uma ficha editorial e não permite iniciar sessão.
- Em **Gerir autores**, criar ou editar o nome e o país. Uma assinatura exata identifica um autor. Usar assinaturas diferentes para homónimos. Guardar a ficha atualiza os artigos e rascunhos associados. A ficha só pode ser eliminada quando já não tiver textos. O público vê apenas autores com textos publicados.
- No editor de artigos, selecionar uma assinatura ou escrever uma nova, escolher uma imagem ou carregar JPEG, PNG ou WebP, e usar **Destacar na página inicial**. Entre destaques reais, o mais recente tem prioridade. Para mudar o destaque para um artigo antigo, desmarcar primeiro os mais recentes.
- Em **Authentication → URL Configuration → Redirect URLs**, adicionar apenas a ligação exata `https://massoco-edition.vercel.app/admin/recuperar` sem remover destinos existentes. O modelo de recuperação deve usar a ligação de confirmação do Supabase (`{{ .ConfirmationURL }}`). Se o projeto usar outro modelo, adaptar o fluxo antes de alterar qualquer modelo partilhado. Confirmar a entrega ao endereço do proprietário. O serviço de email padrão do Supabase limita os destinatários à equipa do projeto, salvo configuração de SMTP próprio.
- O botão **Esqueci-me da palavra-passe** usa Supabase Auth. A página retira a credencial temporária do endereço, sem a guardar em armazenamento local. O servidor valida o utilizador confirmado, compara o UUID e altera a palavra-passe com a credencial da própria pessoa. A seguir pede nova entrada. A resposta ao pedido inicial é igual para endereços conhecidos e desconhecidos. Em caso de falha de envio, consultar os registos de Auth e as limitações de envio.
- Usar as chaves atuais `sb_publishable_…` e `sb_secret_…` apenas no servidor. A chave secreta dá acesso privilegiado ao projeto. Nunca a enviar por mensagem ou colocar no código. Numa instalação com dados de outra aplicação, avaliar o isolamento antes de conceder esse acesso.
- Depois da ativação, verificar a entrada, a recuperação real do email, a edição de um rascunho e as estatísticas. A Vercel Drop sem integração Git exige o envio manual da pasta atualizada para o mesmo projeto. Não usar o painel da versão anterior enquanto se alteram as variáveis de produção.

## Migrar o acervo

1. Obter uma exportação integral e autorizada da base de origem. Guardar encriptada fora do Git. A consulta administrativa truncada e o resultado da página pública não substituem a cópia integral. Manter os IDs originais e as revisões, incluindo alterações e eliminações de exemplos.
2. Preparar localmente backups/origem.json com dois arrays, artigos e visualizacoes. Cada elemento de artigos deve conter id, revision e item, em que item é a cadeia JSON integral da linha D1. Retirar o campo owner da origem após verificar a titularidade. Cada elemento de visualizacoes deve conter dia no formato AAAA-MM-DD, pagina e quantidade inteira. Copiar as capas enviadas para backups/capas com os nomes originais.
3. Executar npm run prepare:import. O comando valida os campos, duplicados e ficheiros referenciados, calcula o SHA-256 e gera exports/importar.sql. Não contacta serviços externos. Esse SQL contém dados privados recuperáveis. Não o publicar. Confirmar separadamente que não faltam linhas ou texto comparando com a exportação de referência.
4. Enviar as capas ao armazenamento privado massoco-capas. Executar o SQL gerado no projeto vazio de ensaio. O importador recusa um destino com artigos ou estatísticas. Comparar IDs, textos completos, estados, datas, capas, totais por página e por dia. Confirmar que «Rungula» abre pela ligação original com o novo domínio.
5. Na transição definitiva, obter uma cópia final, reconciliar quaisquer novas visualizações e evitar edições simultâneas nos dois sistemas. Manter a origem disponível durante a validação e conservar uma cópia antes da mudança. Os favoritos em localStorage e os intervalos de medição por separador não transitam automaticamente entre domínios.

## Opção de publicação automática com GitHub e Vercel

- Manter as credenciais, exportações e textos privados fora do repositório. Trabalhar num ramo de migração e rever as alterações antes da integração em main. A pasta raiz é a do package.json.
- Criar primeiro uma pré-visualização protegida. Evitar ligar um ramo que dispare uma publicação pública antes da validação. Escolher Next.js, Node.js 24, npm ci, npm run build e a pasta de saída predefinida. Não configurar exportação estática. As APIs requerem processamento no servidor.
- Configurar o Supabase de ensaio nas pré-visualizações e reservar os valores de produção para o ambiente correspondente. Verificar os registos, consola, segurança, sessões, rotas e estatísticas com utilizadores autorizados e anónimos. Comparar o portal com a origem em telemóvel, tablet e computador.
- Após validação, ligar a produção ao ramo principal e verificar um ciclo completo de pré-visualização e atualização. Confirmar HTTPS no endereço vercel.app antes de tocar no DNS. Preservar a opção de não indexação até decisão editorial. O domínio chatgpt.site não é transferido pela Vercel.
- Em caso de falha, manter os leitores na origem ou regressar à versão anterior. Rever novas escritas antes de qualquer reposição de dados.

## Referências

- [Recuperação por email](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail)
- [Endereços de retorno](https://supabase.com/docs/guides/auth/redirect-urls)
- [Entrega de email](https://supabase.com/docs/guides/auth/auth-smtp)
- [Chaves da API do Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
- [Sessões de autenticação](https://supabase.com/docs/guides/auth/sessions)
- [Permissões das funções SQL](https://supabase.com/docs/guides/database/functions)
- [Ficheiros privados](https://supabase.com/docs/guides/storage/serving/downloads)
- [Next.js na Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [GitHub na Vercel](https://vercel.com/docs/git/vercel-for-github)
