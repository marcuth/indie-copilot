<div align="center">

<img src="./public/logo-wordmark.svg" alt="Indie Copilot" height="80" />

# Indie Copilot

**Planeje seu produto e converse com uma IA que conhece o seu projeto, tudo no seu computador.**

[Baixar](https://github.com/marcuth/indie-copilot/releases) · [Primeiros passos](#-primeiros-passos) · [Funcionalidades](#-o-que-você-pode-fazer) · [Perguntas frequentes](#-perguntas-frequentes)

</div>

![Visão geral do Indie Copilot](./docs/screenshots/hero.png)

---

## 💡 O que é

O **Indie Copilot** é um aplicativo de desktop para quem está criando um produto sozinho (ou com uma equipe pequena). Ele junta duas coisas:

1. **Um caderno de planejamento estruturado**, que guia você do problema que quer resolver até o roadmap e a infraestrutura.
2. **Um chat com IA** que lê tudo o que você escreveu e responde com base no _seu_ projeto, sem você precisar explicar o contexto toda vez.

Você escolhe qual IA usar, e seus dados nunca saem do seu computador (exceto as mensagens que você mesmo envia ao provedor de IA escolhido).

## ✨ O que você pode fazer

### 🗂 Organizar vários projetos

Crie um projeto para cada ideia, com nome, descrição e logo. Acompanhe quanto do planejamento de cada um já está preenchido.

![Tela inicial e lista de projetos](./docs/screenshots/projects.png)

### 📝 Planejar em seções guiadas

Em vez de uma página em branco, você preenche seções pensadas para indie hackers, agrupadas por etapa:

| Etapa                      | Seções                                                                 |
| -------------------------- | ---------------------------------------------------------------------- |
| **Descoberta & Validação** | Problema & Solução, Público-Alvo, Mercado & Concorrência, Análise SWOT |
| **Negócio & Finanças**     | Modelo de Negócio, Finanças, Riscos                                    |
| **Crescimento**            | Aquisição de Usuários, Marketing                                       |
| **Execução**               | Roadmap, Equipe, Infraestrutura                                        |

Além delas, há a **Visão geral** do projeto e as **Notas**, para ideias soltas e anotações.

![Seção de planejamento](./docs/screenshots/planning-section.png)

![Análise SWOT](./docs/screenshots/swot.png)

![Roadmap](./docs/screenshots/financials-roadmap.png)

### 📊 Ver seu progresso

A visão geral mostra quantas seções você já preencheu, no total e por etapa, para você saber o que ainda falta pensar antes de lançar.

![Progresso do planejamento](./docs/screenshots/progress.png)

### 📄 Exportar o plano em PDF

Com o planejamento em **100%**, a visão geral libera a exportação de um PDF com capa na marca do projeto (logo, nome e cor), sumário clicável e todas as seções. A cor é sugerida a partir da logo e pode ser ajustada na hora de exportar. Notas e conversas ficam de fora. O documento termina com a assinatura do Indie Copilot.

### 🤖 Conversar com o Copilot

Abra o chat em qualquer página do projeto e pergunte o que quiser: "Quais são os pontos fracos do meu modelo de negócio?", "Sugira 3 canais de aquisição para o meu público", "Revise meu roadmap". O Copilot enxerga todo o seu planejamento, então as respostas são específicas para o seu produto.

- Respostas em tempo real, com formatação (listas, tabelas, código, links).
- Painel lateral que pode ser **expandido para tela cheia** sem perder a conversa.
- **Busca na web** opcional, com o [Firecrawl](https://www.firecrawl.dev): o Copilot pesquisa concorrentes, preços e mercado, lê páginas e é orientado a citar as fontes. Configure em **Configurações > Busca na web** com a sua chave de API; para usar uma instância própria (com a API v2), altere a URL base. O botão no campo de mensagem liga e desliga a busca. O modelo precisa ter suporte a ferramentas (_tool calling_).

![Chat com o Copilot](./docs/screenshots/copilot-chat.png)

![Chat expandido](./docs/screenshots/copilot-expanded.png)

### 📚 Referências em cada página

Cada seção tem uma lista de links e vídeos selecionados para ajudar você a preencher aquela etapa. Os vídeos tocam dentro do próprio app.

![Referências](./docs/screenshots/references.png)

### 🔌 Use a IA que você preferir

O Indie Copilot funciona com qualquer provedor compatível com a API da OpenAI:

- **Na nuvem:** OpenAI, DeepSeek, Groq, OpenRouter e similares.
- **Locais e offline:** Ollama, LM Studio e similares, sem enviar nada para a internet.

Você pode cadastrar vários provedores e alternar entre eles quando quiser.

![Provedores de IA](./docs/screenshots/settings-providers.png)

### 🔗 Conectar agentes de IA (MCP)

O **servidor MCP** permite que assistentes como Claude Code, Claude Desktop e Cursor trabalhem no seu planejamento: ler os projetos, preencher e revisar seções e cuidar das notas. Com o app aberto, as mudanças aparecem em cerca de um segundo.

O passo a passo, com os comandos prontos para copiar, também está no app em **Configurações > MCP**.

**Precisa de:** [Node.js](https://nodejs.org/) 22.13 ou mais novo.

1. Baixe o `indie-copilot-mcp.mjs` na página de [Releases](https://github.com/marcuth/indie-copilot/releases) (ou gere com `npm install && npm run mcp:build`; o arquivo fica em `mcp/dist/`).
2. Abra o app ao menos uma vez, para o banco de dados ser criado.
3. Registre o servidor no seu cliente. No Claude Code:

```bash
claude mcp add --scope user indie-copilot -- node /caminho/para/indie-copilot-mcp.mjs
```

Em clientes configurados por JSON (Claude Desktop, Cursor):

```json
{
    "mcpServers": {
        "indie-copilot": {
            "command": "node",
            "args": ["C:\\caminho\\para\\indie-copilot-mcp.mjs"]
        }
    }
}
```

| Para      | Ferramentas                                                              |
| --------- | ------------------------------------------------------------------------ |
| Consultar | `list_projects`, `get_project`, `get_planning_schema`, `list_categories` |
| Planejar  | `create_project`, `update_project`, `update_planning_section`            |
| Notas     | `list_notes`, `create_note`, `update_note`, `delete_note`                |

Suas chaves de API, as conversas do chat, as configurações e os logos **não** são acessíveis pelo MCP, e projetos só podem ser excluídos no app. O que o assistente lê (projetos e notas) vai para o modelo que ele usa.

Se você estiver editando uma seção no app enquanto o assistente grava nela, ao salvar vale a sua versão. Se o seu banco fica em outro lugar, defina a variável `INDIE_COPILOT_DB_PATH` na configuração do servidor.

### 🔒 Seus dados, no seu computador

Tudo fica salvo em um banco de dados local. Não existe conta, login ou servidor do Indie Copilot. Você também pode fazer **backup** e **restaurar** tudo em um arquivo, escolhendo onde salvá-lo.

![Backup e restauração](./docs/screenshots/settings-backup.png)

### 🎨 Tema claro e escuro

![Temas claro e escuro](./docs/screenshots/themes.png)

---

## 🚀 Primeiros passos

### 1. Instalar

Baixe o instalador mais recente na página de [**Releases**](https://github.com/marcuth/indie-copilot/releases) e execute-o.

> Prefere compilar você mesmo? Veja [Para desenvolvedores](#-para-desenvolvedores).

### 2. Configurar a IA

Abra **Configurações** e cadastre um provedor de IA:

| Campo            | O que colocar                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------- |
| **URL base**     | O endereço da API do provedor (ex.: `https://api.openai.com/v1` ou `http://localhost:11434/v1` para o Ollama) |
| **Chave de API** | A chave gerada no site do provedor (modelos locais normalmente não exigem)                                    |
| **Modelo**       | O nome do modelo que você quer usar (ex.: `gpt-4o-mini`, `llama3`)                                            |

### 3. Criar seu primeiro projeto

Clique para criar um projeto, dê um nome e comece pela seção **Problema & Solução**. Quando tiver algo escrito, abra o Copilot e peça uma opinião.

![Criando um projeto](./docs/screenshots/create-project.png)

### Dica de fluxo

1. Preencha as seções de **Descoberta & Validação** primeiro.
2. Peça ao Copilot para apontar lacunas e contradições.
3. Siga para **Negócio & Finanças**, depois **Crescimento** e **Execução**.
4. Use as **Notas** para guardar o que surgir no caminho.

---

## ❓ Perguntas frequentes

**Meus dados são enviados para algum lugar?**
Seu planejamento fica só no seu computador. Se você conectar um assistente pelo MCP, o que ele ler vai para o modelo dele. Quando você conversa com o Copilot, o conteúdo do projeto e a sua mensagem são enviados ao provedor de IA que você configurou, e a política de privacidade dele passa a valer. Com a busca na web ligada, os termos pesquisados e os endereços lidos vão para o Firecrawl (ou para a sua instância), e podem conter detalhes do projeto. Para que nada saia do seu computador, use um modelo local (Ollama, LM Studio) e deixe a busca na web desligada.

**Preciso pagar alguma coisa?**
O Indie Copilot é gratuito e open source. Provedores de IA na nuvem podem cobrar pelo uso da API; modelos locais são gratuitos.

**Onde ficam guardadas as minhas chaves de API?**
No banco de dados local, em texto simples, no seu computador. Não use o app em um computador compartilhado com chaves que você não queira expor.

**O app funciona sem internet?**
Sim, desde que você use um modelo local. O planejamento em si não depende de internet.

**Como troco de computador ou não perco meus projetos?**
Em **Configurações > Backup**, salve um arquivo de backup e restaure-o no outro computador. Atenção: restaurar substitui todos os dados atuais.

**A IA respondeu algo errado.**
Ela é uma ajudante, não uma fonte de verdade. Valide números, mercado e concorrência por conta própria antes de decidir.

---

## 🧑‍💻 Para desenvolvedores

Stack: [Tauri v2](https://tauri.app/) (Rust) + React 19 + TypeScript + Vite 7 + Tailwind CSS 4, com SQLite local e o SDK `openai` com `baseURL` configurável.

**Pré-requisitos:** [Node.js](https://nodejs.org/) 20+, [Rust](https://www.rust-lang.org/tools/install) e as [dependências do Tauri](https://tauri.app/start/prerequisites/) para o seu sistema.

```bash
npm install
npm run tauri dev     # app em modo desenvolvimento
npm run tauri build   # gera o instalador
```

> Use sempre `npm run tauri dev`: rodar só o Vite no navegador não funciona, pois o app precisa do Tauri para abrir o banco de dados.

Mais detalhes de arquitetura e convenções em [`CLAUDE.md`](./CLAUDE.md).

```bash
npm run ci                    # lint + checagem de formatação
cd src-tauri && cargo test    # testes do backend
npm run mcp:test              # testes do servidor MCP
```

## 📄 Licença

[MIT](./LICENSE) © [Marcuth](https://marcuth.dev)

---

<div align="center">

Feito com ❤️ por Marcuth.

</div>
