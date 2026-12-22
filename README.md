# Massoco

Portal de comunicação, cultura e sociedade. A aplicação usa Next.js 16, React 19 e TypeScript. O servidor usa as APIs HTTP de Supabase Auth, PostgreSQL através de PostgREST e Storage. As imagens estáticas, as fontes e o conteúdo de demonstração são locais.

**Estado da migração** — Cópia de trabalho para a Vercel. É necessário configurar o Supabase, validar as funções SQL e transferir os dados antes de colocar o portal em produção. O código inclui sete exemplos identificados. O artigo real «Rungula», as visualizações e os ficheiros privados permanecem na plataforma de origem.

## Instalar e testar

Usar Node.js 24 e npm. Executar na raiz do repositório.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run test:integration
```

O último comando inicia a compilação local e um simulador HTTP, ambos temporários e limitados a 127.0.0.1. As credenciais de ensaio são aleatórias. Os testes cobrem as rotas, recursos, sessão, autorização, revisões, imagens e contadores. A pasta drizzle e lib/view-queries.ts mantêm o modelo SQLite de origem para ensaiar o comportamento histórico. A aplicação em execução usa PostgreSQL.

Para testar a interface, instalar opcionalmente Python 3 e Playwright num ambiente virtual, com um Chromium compatível.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
npm run test:browser
```

O ensaio percorre larguras de 390, 820 e 1440 píxeis e o fluxo editorial no computador. Não substitui os ensaios com serviços reais.

## Configurar Supabase

1. Reservar um projeto Supabase vazio para ensaio. Manter a produção isolada. Usar um projeto dedicado à Massoco, com a API de dados ativa. Não expor o esquema massoco_private.
2. Executar supabase/001_massoco.sql uma vez no SQL Editor. Cria o esquema, as tabelas com RLS, cinco funções limitadas a service_role e o armazenamento privado massoco-capas. Executar supabase/verificar.sql numa base de ensaio vazia. O ensaio termina com ROLLBACK.
3. Na autenticação, ativar o fornecedor de email. Desativar a inscrição aberta. Criar e confirmar apenas a conta editorial aprovada. Guardar o UUID de Auth e configurar regras de limitação de pedidos antes da abertura ao público.
4. Copiar .env.example para .env.local e preencher localmente. Na Vercel configurar os valores de cada ambiente pelo painel. Nunca copiar as chaves para o navegador, Git, mensagens ou registos.

| Variável | Origem |
| --- | --- |
| SUPABASE_URL | URL HTTPS do projeto no domínio supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Chave publicável do projeto para Auth |
| SUPABASE_SECRET_KEY | Chave secreta do servidor para a base de dados e o armazenamento |
| MASSOCO_EDITOR_ID | UUID do editor confirmado no Supabase Auth |

A identificação antiga do ChatGPT não serve para conceder acesso. Os cookies de sessão são HttpOnly, SameSite=Lax e Secure no alojamento. A autenticação é verificada no servidor, incluindo correspondência do UUID. O servidor devolve 503 se a configuração estiver em falta. As APIs usam a mesma origem que o portal. As imagens privadas só ficam disponíveis para leitura pública quando o artigo é publicado.

```sh
cp .env.example .env.local
# Preencher .env.local antes do arranque.
npm run dev
# Para testar a versão compilada, parar a sessão anterior e executar
npm run build
npm start
```

Abrir [a página inicial local](http://localhost:3000) e a [entrada editorial](http://localhost:3000/?editar=1). Uma conta sem o UUID de editor deve ser recusada. Verificar leitura, rascunhos, edição, carregamento de capa, pré-visualização e saída.

## Migrar o acervo

1. Obter uma exportação integral e autorizada da base de origem. Guardar encriptada fora do Git. A consulta administrativa truncada e o resultado da página pública não substituem a cópia integral. Manter os IDs originais e as revisões, incluindo alterações e eliminações de exemplos.
2. Preparar localmente backups/origem.json com dois arrays, artigos e visualizacoes. Cada elemento de artigos deve conter id, revision e item, em que item é a cadeia JSON integral da linha D1. Retirar o campo owner da origem após verificar a titularidade. Cada elemento de visualizacoes deve conter dia no formato AAAA-MM-DD, pagina e quantidade inteira. Copiar as capas enviadas para backups/capas com os nomes originais.
3. Executar npm run prepare:import. O comando valida os campos, duplicados e ficheiros referenciados, calcula o SHA-256 e gera exports/importar.sql. Não contacta serviços externos. Esse SQL contém dados privados recuperáveis. Não o publicar. Confirmar separadamente que não faltam linhas ou texto comparando com a exportação de referência.
4. Enviar as capas ao armazenamento privado massoco-capas. Executar o SQL gerado no projeto vazio de ensaio. O importador recusa um destino com artigos ou estatísticas. Comparar IDs, textos completos, estados, datas, capas, totais por página e por dia. Confirmar que «Rungula» abre pela ligação original com o novo domínio.
5. Na transição definitiva, obter uma cópia final, reconciliar quaisquer novas visualizações e evitar edições simultâneas nos dois sistemas. Manter a origem disponível durante a validação e conservar uma cópia antes da mudança. Os favoritos em localStorage e os intervalos de medição por separador não transitam automaticamente entre domínios.

## GitHub e Vercel

- Usar um repositório privado. Trabalhar num ramo de migração e rever as alterações antes da integração em main. A pasta raiz é a do package.json.
- Criar primeiro uma pré-visualização protegida. Evitar ligar um ramo que dispare uma publicação pública antes da validação. Escolher Next.js, Node.js 24, npm ci, npm run build e a pasta de saída predefinida. Não configurar exportação estática. As APIs requerem processamento no servidor.
- Configurar o Supabase de ensaio nas pré-visualizações e reservar os valores de produção para o ambiente correspondente. Verificar os registos, consola, segurança, sessões, rotas e estatísticas com utilizadores autorizados e anónimos. Comparar o portal com a origem em telemóvel, tablet e computador.
- Após validação, ligar a produção ao ramo principal e verificar um ciclo completo de pré-visualização e atualização. Confirmar HTTPS no endereço vercel.app antes de tocar no DNS. Preservar a opção de não indexação até decisão editorial. O domínio chatgpt.site não é transferido pela Vercel.
- Em caso de falha, manter os leitores na origem ou regressar à versão anterior. Rever novas escritas antes de qualquer reposição de dados.

## Referências

- [Chaves da API do Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
- [Sessões de autenticação](https://supabase.com/docs/guides/auth/sessions)
- [Permissões das funções SQL](https://supabase.com/docs/guides/database/functions)
- [Ficheiros privados](https://supabase.com/docs/guides/storage/serving/downloads)
- [Next.js na Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [GitHub na Vercel](https://vercel.com/docs/git/vercel-for-github)
