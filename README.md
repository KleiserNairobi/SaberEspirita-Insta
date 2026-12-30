# Saber Espírita — Calendário Editorial Instagram

Aplicação web local para planejar, organizar e acompanhar as postagens do Instagram da **Comunidade Saber Espírita**.

## Funcionalidades

- **Geração assistida de calendário (`/gerar`)**: gera o calendário mensal completo via **DeepSeek (`deepseek-chat`)** seguindo o prompt editorial v3.1 (diretriz 70/20/10, efemérides espíritas, recursos reais do app e histórico anti-repetição), com tela de **revisão em staging** para selecionar, editar e importar em lote.
- **CRUD completo de postagens**: criar, editar, duplicar e excluir postagens com validação via Zod compartilhada entre frontend e backend.
- **Filtros combinados e busca**: filtre por texto (hook, legenda, CTA, métrica ou data), Mês/Ano, Status, Pilar de Conteúdo, Formato, Objetivo (TOFU/MOFU/BOFU) e Responsável (`E1`–`E5`).
- **Ordenação cronológica**: alterne entre datas crescentes e decrescentes.
- **Painel de acompanhamento e Diretriz 70/20/10**: resumo automático de postagens publicadas, programadas e em aberto, além da distribuição real entre Conteúdo de Valor (70%), Prova/Autoridade (20%) e Oferta/App (10%).
- **Cópia rápida**: botão no modal de detalhes para copiar Hook + Legenda + CTA prontos para publicação.
- **Persistência local em JSON**: dados armazenados em `server/data/events.json` com escrita atômica.

## Tecnologias

- **Frontend (`client/`)**: React 19, Vite, Tailwind CSS v4, Radix UI / shadcn, TanStack Query, React Hook Form, Zod, Wouter e Sonner.
- **Backend (`server/`)**: Node.js + Express com API REST (`/api/events`).
- **Compartilhado (`shared/`)**: schemas Zod, tipos TypeScript, constantes e utilitários de data/diretriz.

## Pré-requisitos

- **Node.js** v20+ (LTS)
- **pnpm** (ou npm)

## Como Rodar

### Desenvolvimento (Frontend + Backend juntos)

```bash
pnpm install
pnpm run dev
```

- Frontend: `http://localhost:5173`
- API local: `http://localhost:3000/api/events`

### Produção

```bash
pnpm run build
pnpm run start
```

### Verificação de tipos

```bash
pnpm run check
```

## Configuração do `.env` (Geração de Calendário)

Copie `.env.example` para `.env` na raiz do projeto e informe sua chave da DeepSeek:

```env
DEEPSEEK_API_KEY=sk-...
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_BASE_URL=https://api.deepseek.com
```

## Endpoints da API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/calendar/status` | Verifica se o provedor de IA está configurado |
| `POST` | `/api/calendar/generate` | Gera prévia do calendário mensal (sem gravar no disco) |
| `GET` | `/api/events` | Lista todas as postagens ordenadas por data |
| `POST` | `/api/events` | Cria uma nova postagem (validada via Zod) |
| `POST` | `/api/events/bulk` | Salva um lote de postagens aprovadas em staging |
| `PUT` | `/api/events/:id` | Atualiza uma postagem existente |
| `DELETE` | `/api/events/:id` | Remove uma postagem |

## Estrutura do Projeto

- `client/`: código-fonte do frontend React.
- `server/`: servidor Express e persistência local em `server/data/events.json`.
- `shared/`: schemas, tipos e constantes compartilhados (`shared/events.ts`).
- `scripts/`: utilitário de execução simultânea em desenvolvimento (`scripts/dev.mjs`).
