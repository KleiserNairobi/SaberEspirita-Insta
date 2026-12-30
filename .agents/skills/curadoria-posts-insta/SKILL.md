---
name: curadoria-posts-insta
description: Faz curadoria doutrinária, editorial, de UX e de prompts de imagem diretamente no arquivo server/data/events.json do projeto SaberEspirita-Insta (@comunidade.saberespirita). Use esta skill sempre que o usuário pedir "faça a curadoria", "revise os posts", "audite o calendário", "revise o events.json", "faça curadoria antes de gerar as artes" ou pedir para validar citações de Allan Kardec, qualidade dos slides e prompts do BestContent Social antes da produção visual.
---

# Curadoria Editorial, Doutrinária e de UX — SaberEspirita-Insta

Audita e corrige diretamente as postagens e Kits de Produção salvos em `server/data/events.json` antes da geração das artes no BestContent Social, eliminando a necessidade de revisão manual pelo usuário.

## Arquivos de Referência
- Base principal a auditar e editar: `/Users/nairobi/Documents/Projetos/SaberEspirita-Insta/server/data/events.json`
- Histórico de publicações do Instagram (anti-repetição): `/Users/nairobi/Documents/Projetos/SaberEspirita-Insta/server/data/publishedTopics.json`
- Schema de validação: `/Users/nairobi/Documents/Projetos/SaberEspirita-Insta/shared/events.ts`

## Escopo da Curadoria
Antes de editar, identifique o recorte pedido pelo usuário (ex.: um mês específico como `01/2027`, um post específico por ID/data, apenas posts com `productionKit` gerado, ou todos os posts pendentes). Se o usuário não especificar, priorize os posts do mês futuro mais recente ou todos os que possuam `productionKit` ainda não publicado.

## Checklist Obrigatório de Curadoria (6 Pilares)

### 1. Precisão Doutrinária — Tradução de Guillon Ribeiro (FEB)
- Referência oficial: Codificação de Allan Kardec na tradução de **Guillon Ribeiro (FEB)** (*O Livro dos Espíritos*, *O Livro dos Médiuns*, *O Evangelho segundo o Espiritismo* — 3ª edição definitiva, *O Céu e o Inferno* e *A Gênese*).
- **Trava anti-alucinação de citações:** verifique TODO número de questão, item ou capítulo citado em `descricao`, `slides` e `promptBestContent`.
  - Se o número estiver errado ou houver qualquer dúvida sobre corresponder literalmente ao assunto na tradução de Guillon Ribeiro (FEB), **corrija para o número exato comprovado** ou **remova o número e mantenha apenas o nome da obra/capítulo**. Nunca deixe um número suspeito passar.
- **Aspas apenas em citações literais:** se uma frase atribuída a Kardec ou aos Espíritos for paráfrase, remova as aspas e escreva em texto corrido.
- **Terminologia kardequiana:**
  - Use **faculdade mediúnica / faculdade natural** (nunca *"dom"*).
  - Grafia **Espíritos** com inicial maiúscula ao referir-se aos seres inteligentes da criação.

### 2. Ética, Voz da Marca e Regras da Conta
- **Nunca atacar outras religiões ou instituições religiosas:** substitua frases acusatórias (ex.: *"a Igreja preferiu condenar"*) por enquadramento histórico sereno (ex.: *"a ignorância das leis espirituais na Idade Média"*).
- **Proibições da marca:** zero promessas de cura espiritual/instantânea, zero aconselhamento médico, zero promessa de gratuidade perpétua do app (o app evolui para freemium), zero enquetes/quizzes nos Stories e zero CTAs *"comente X"* (exceto no quadro *Sessão Saber Espírita*).

### 3. Anti-Repetição (Janela de 6 Meses) & Sessão Saber Espírita
- Cruze os temas de `events.json` com `publishedTopics.json`:
  - Temas publicados há **menos de 6 meses** em relação à data do post devem ser sinalizados ou reescritos sob uma pauta inédita.
  - No **último sábado do mês**, valide se há o quadro fixo **Sessão Saber Espírita** (Post Estático com indicação de filme real, estrutura *"Para refletir à luz do Espiritismo:"* com 3 pontos) e garanta que o filme **nunca** foi indicado antes em `publishedTopics.json` ou `events.json`.

### 4. Qualidade Editorial e Densidade dos Slides (`productionKit.slides`)
Quando o post tiver `productionKit`:
- **Fidelidade ao Hook escolhido:** o texto principal do Slide 1 (Capa) — tanto em `slides[0].texto` quanto em `promptBestContent` — deve reproduzir literalmente o `hookText` escolhido (`selectedHook`), ignorando qualquer título divergente no `brief`.
- **Quantidade ideal de slides (Carrossel):** padrão-ouro de **7 slides** (faixa aceita: **6 a 8**, salvo instrução explícita diferente).
- **Controle rígido de palavras (acessibilidade 45+):** cada slide interno (2 ao penúltimo) deve ter **25 a 40 palavras no corpo** (fora o título), em **2 parágrafos curtos** separados por `\n\n`. Se algum slide passar de ~45 palavras, enxugue preservando o conteúdo ou divida em 2 slides.
- **Progressão sem redundância:** elimine repetições entre slides consecutivos; cada slide deve trazer um avanço real (fato histórico, caso concreto, conceito doutrinário, distinção clara).

### 5. Design, UX, Acessibilidade e Limpeza do `promptBestContent`
- **Não sobrescrever o Brand Kit do BestContent Social:** o `promptBestContent` deve ser limpo e curto na parte visual (sem microgerenciar fontes, códigos de cor, aquarelas ou repetir direções visuais em cada slide), trazendo apenas os guardrails essenciais de UX: *"Siga estritamente o Brand Kit oficial da marca. Mantenha o mesmo fundo claro uniforme em todos os slides internos (sem alternar claro/escuro), texto em coluna única com fonte grande e alto contraste, sem layout em 2 colunas e sem ícones de clipart."*
- **Limpeza do `promptBestContent`:** remova qualquer meta-instrução ou marcação crua que possa vazar para a arte final (ex.: `(25-40 palavras)`, barras `" / "`, asteriscos markdown `**`, aspas sobrando). Garanta que `promptBestContent` traga a numeração editorial (`01`, `02`, `03`...) nos slides internos e esteja 100% sincronizado com os textos revisados de `slides`.

### 6. Coerência Temática do `promptImagem`
- O `promptImagem` deve traduzir visualmente o **tema específico do post** — nunca usar cenário genérico de "mesa de estudo com manuscrito/pena" quando o tema não for sobre estudo.
- Remova elementos fúnebres/melancólicos (ex.: *"vela apagada"*) e substitua listas de negações (*"sem sombrio, sem assustador, sem azul, sem dourado"*) por descrições positivas da cena, luz natural serena e paleta terrosa em verde-musgo, sálvia, bege e creme, sem texto embutido.

## Execução e Validação
1. Aplique as correções diretamente em `server/data/events.json` (preservando IDs, datas e estrutura JSON válida).
2. Execute a suíte de validação para confirmar a integridade do `events.json` contra o schema Zod:
   ```bash
   cd /Users/nairobi/Documents/Projetos/SaberEspirita-Insta && ./node_modules/.bin/vitest run --root .
   ```
3. Apresente ao usuário um **relatório objetivo e curto** por post auditado:
   - O que estava bom (aprovado direto).
   - Cada correção feita (citações corrigidas/removidas, termos ajustados, palavras enxugadas, prompt de imagem trocado, etc.).
   - Confirmação de que o `events.json` foi salvo e validado — pronto para copiar e gerar as artes no BestContent Social.
