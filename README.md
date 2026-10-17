# Habitus — Task Manager

Aplicação web de gestão de tarefas e hábitos com tema escuro, feita com **HTML, CSS e JavaScript puro**. Não há backend nem contas de utilizador: os dados ficam **localmente no navegador** (`localStorage`).

Este ficheiro é a **fonte de verdade** do produto para evolução futura (por exemplo, para uma app nativa ou PWA). **Sempre que acrescentares ou alterares uma funcionalidade, atualiza este README** na secção correspondente e, se fizer sentido, a estrutura de dados e a árvore de ficheiros.

---

## Visão geral

| Aspeto | Descrição |
|--------|-----------|
| **Stack** | HTML5, CSS3, JavaScript (ES6+), sem frameworks |
| **Persistência** | `localStorage` (chave principal `habitus_data`) |
| **i18n** | 9 idiomas; preferência em `habitus_language` |
| **UI** | Duas páginas em ecrã largo: a principal são as **listas** (**Hábitos** \| **Atividades** lado a lado, em pt-BR); o **calendário semanal** fica à direita e desliza para a vista com a seta **›** ou **F** (ver *Tela em duas páginas*). No código mantêm-se `task_type`: `daily` / `todo`. **Pesquisa global** na barra da app, no topo das listas. |

---

## Funcionalidades (catálogo)

### Atividades (tasks, `task_type: "todo"`)

- Na interface (pt-BR e i18n alinhado), a coluna chama-se **Atividades**; abaixo usa-se “task” no sentido técnico.
- Criar, editar e eliminar atividades
- Estados: pendente, em progresso, concluída
- Prioridade: nenhuma, baixa, média, alta
- **Data de vencimento** (`due_date`, formato `YYYY-MM-DD`)
- **Hora opcional** (`due_time`, formato `HH:MM`; na grelha do calendário o arrasto alinha a **30 em 30 minutos**)
- **Duração do bloco** (`meta.duration_minutes`, múltiplos de 15) — definida no calendário ou no modal, já não no cartão da lista
- Tags múltiplas
- Subtasks com progresso; no cartão o botão **＋☰** (barra de ações, visível no hover) abre um campo inline — Enter ou clique fora grava; Esc cancela. O contador **☰ feitas/total** ao lado do título expande e recolhe a lista
- Reordenação por **drag and drop** nas listas; botões **↑ / ↓** (**Para o topo** / **Para o fim**) na mesma sublista (ativas vs concluídas; em hábitos também secção agendada quando aplicável), ajustando `order_index`
- Filtro rápido acima da lista de atividades: **Todas / Hoje / Sem data / Futuras** — abre **sempre em «Todas»**, por desenho (combina com o filtro de tags) para reduzir o volume de itens visíveis no dia.
- **Definir para hoje** (botão no card, só atividades não concluídas): define `due_date` para o dia **calendário local** atual (`Utils.dateToYMD`) e `due_time` para a **hora atual** (`Utils.getLocalDueTimeNow()`). Toast de confirmação; a pessoa pode depois alterar data/hora (lista, modal ou calendário).
- **Finalização sem animação**: ao concluir uma **atividade**, ela vai imediatamente para concluídas e aparece um tooltip empilhável no canto superior direito: **“Atividade finalizada: <nome>”** (verde) por **2s**, com botão **Desfazer**. Se várias forem concluídas, empilham para baixo e vão desaparecendo (estilo “console”).
- Limite de **200** atividades (todos) ativas
- Secção de concluídas (oculta por defeito, com contagem no botão) e eliminar todas as concluídas
- **Eliminar não usa diálogos do navegador**: apagar uma tarefa (cartão, editor inline ou modal) ou todas as concluídas remove já e mostra um toast empilhável com **Desfazer** (~6 s), que restaura o objeto original na mesma posição
- Criação rápida pelo campo `+` e teclado (ver atalhos)
- Edição inline de título e dias da semana (quando aplicável) nas listas

### Listas: editor completo no cartão (Hábitos e Atividades)

- Com o **formulário completo** aberto no cartão (por exemplo clique no cartão ou, nos hábitos, no título — que abre este mesmo modo), **clicar em qualquer zona da página fora desse cartão** **guarda** as alterações, de forma equivalente ao botão **Guardar**. Se o título estiver vazio, o pedido é recusado (mensagem de erro) e o editor mantém-se aberto. O mesmo comportamento aplica-se a **atividades** (`todo`) e **hábitos** (`daily`), pois partilham o mesmo fluxo em `js/inline-edit.js` (`editFull`).
- Isto é **independente** do seletor **inline de dias da semana** no cartão dos hábitos (OK / clique fora / Esc), que continua com as regras descritas na secção seguinte.

### Hábitos (dailies, `task_type: "daily"`)

- Na interface (pt-BR e i18n alinhado), a coluna chama-se **Hábitos**; o modelo de dados continua a usar “daily” / diária no código.
- Criar, editar e eliminar hábitos (diárias)
- **Streak** (`streak_count`) e **max streak** (`max_streak`) — mantidos no modelo de dados e mostrados nas **estatísticas** (melhor sequência); **já não aparecem como badges no cartão**. Ao concluir, a sequência incrementa se a última conclusão (`last_completed_date`) foi no **último dia civil anterior em que o hábito estava agendado** (`getPreviousScheduledYmdBefore` + `isScheduledCalendarDay` em `js/tasks.js`). Caso contrário, a sequência volta a **1**. Isto cobre hábitos só em alguns dias da semana (ex.: seg/qua) sem exigir conclusão em dias “em branco” entre elas.
- **Dias da semana** em que a diária conta (meta `days_of_week`); no cartão, o seletor inline permite marcar **vários dias** de seguida — **OK** ou clique **fora** grava; **Esc** descarta
- Reset lógico diário (estado “hoje” / conclusão)
- Limite de **20** hábitos (diárias) ativos
- Secções: ativas, concluídas, agendadas (quando aplicável à UI)
- Integração com o mesmo modelo de dados que tasks (`task_type: "daily"`)

### Densidade e cartão silencioso (visão padrão)

> **Por desenho**: quando não há hábitos para hoje, a coluna **fica vazia** — é o sinal de que não há mais nada a fazer nesse dia e de que se pode focar nas atividades (e o espaço convida a acrescentar um hábito novo). Não colapsar a coluna é intencional.


- **O cartão em repouso mostra só o que tem conteúdo.** As ações (**Definir para hoje**, **＋☰** subtarefa, ↑, ↓, 🍅, 🗑) vivem numa **barra sobreposta** (`position: absolute`), que aparece no **hover**, no **foco** ou quando o cartão está **selecionado pelo teclado** (`.keyboard-selected`). Como está fora do fluxo, não ocupa espaço nem desloca a lista.
- **Marcadores de campos vazios** (`+ Prioridade`, `+ Data`, `+ Tags`, `+ Dias`, seletor de hora) têm a classe `is-hint` e seguem a mesma regra. A `.task-info-row` tem `min-height` para o hover não empurrar os cartões seguintes.
- **Subtarefas colapsadas**: o cartão mostra um contador **☰ 2/3** ao lado do título (`.task-subtasks-badge`); a lista só entra no DOM quando é expandida (`RenderManager.expandedSubtasks`). Adicionar uma subtarefa abre automaticamente a lista desse cartão.
- **O stepper de duração saiu das listas** — a duração define-se no **calendário** (arrastar a aresta do bloco) ou no **modal** (campo *Tempo no calendário*).
- **Uma só densidade** (compacta). A escolha compacta/confortável foi removida: uma única maneira de ver tudo, igual no modo foco.
- **Cartão numa linha** (compacta, > 640px): `.task-content` é um flex row — título à esquerda, badges à direita, com `padding-right` reservado para a barra de ações não os tapar. **Definir para hoje** passou a ser o ícone **📌** (tooltip mantido) para encurtar a barra.
- Medido: cartão de **105 px → 38 px**, **6 → 15** cartões visíveis no ecrã, e a página de **7.307 px → ~3.000 px**.

### Menu **⋯** do header

- O header fica com: título, alternar vista, **Hoje** + data + relógio, **pesquisa global**, **F** (modo foco) e **⋯**.
- Dentro do **⋯**: **Ver** — alternar **Concluídas (n)** e **Hábitos agendados (n)**, e **apagar concluídas** (com Desfazer) —, **Idioma**, **lembretes** (🔔), **exportar** (📋) e **importar** (📥). Fecha com clique fora ou **Esc**.
- Os botões **Mostrar concluídas** / **Deletar concluídas** **saíram das colunas**: ocupavam duas linhas por coluna para algo que não se usa todos os dias. As contagens vivem agora nos próprios botões do menu.
- **No modo foco** o header perde `pointer-events`, por isso o **⋯** passa a botão flutuante no canto inferior direito, ao lado do **⇅** e do **F**, com o painel a abrir **para cima**.

### Render e eventos (desempenho)

- **Delegação de eventos em todo o lado**: nem os cartões das listas nem os itens do calendário levam `addEventListener`.
  - Listas: cada container (`#dailies-list`, `#tasks-list`, concluídas/agendadas) liga **um** par (`click` + `change`) uma vez — `RenderManager.bindListDelegation` / `onListClick` / `onListChange`; o drag and drop segue o mesmo padrão em `DragDropManager.setup`.
  - Calendário: **tudo** vive em `WeekCalendarManager.bindRootDelegation(root)`, ligado uma vez ao `#week-calendar-root` — arrastar (`dragstart`/`dragend` pelo ⋮), zonas de largar (`dragover`/`dragleave`/`drop`, resolvidas por `closest('.week-cal-timeline, .week-cal-untimed')`), redimensionar (`mousedown` no `.week-cal-resize-handle`), duplo clique para nova tarefa, cliques (✓, títulos, ＋/☀, abrir modal) e a gravação do título inline por `focusout` (o `blur` não borbulha).
  - Antes eram ~33 listeners por cartão e ~12 por item de calendário, recriados a cada render.
- **Secções colapsáveis não geram DOM**: concluídas e agendadas só constroem cartões quando estão **abertas** (`RenderManager.sectionOpen` + `renderCollapsibleSection`). O rótulo do botão mostra a **contagem** (ex.: «Mostrar concluídas (12)») para não ser preciso abrir. O estado de aberto/fechado **sobrevive** aos re-renders (antes, qualquer ação voltava a fechar a secção).
- **Cartão com um só caminho de template**: `infoRowHtml()` monta a linha de info para hábitos e atividades (antes eram dois blocos quase idênticos em `createTaskCard`).
- Referência medida com 200 atividades + 20 hábitos: `renderAll()` passou de **~78 ms para ~37 ms** e de **~3.600 listeners por render para 0** — nenhum listener é criado ao renderizar. Duas armadilhas encontradas por medição: recalcular os itens de cada dia várias vezes por render, e **ler `offsetHeight` logo a seguir a um `innerHTML`** (reflow síncrono da página inteira, ~40 ms) — a leitura passou para `requestAnimationFrame`.

### Tags e filtros

- Adicionar/remover tags em atividades e hábitos
- Filtro por tags com lógica **OR**
- Destaque visual das tags selecionadas
- Clicar numa tag num card aplica o filtro
- **Pesquisa global** (`#global-search-input` no header, entre a área esquerda e os controlos à direita): filtra por **substring** no **título** ou em **qualquer tag** (sem distinção de maiúsculas/minúsculas). Combina com os filtros de tags e, nas atividades, com o filtro rápido de data (**Todas / Hoje / …**). Atualização com debounce (~200 ms) em `app.js`; estado em `FiltersManager.globalSearchQuery` / `matchesGlobalSearch` (`js/filters.js`). A mesma regra aplica-se ao **calendário semanal** e à vista derivada (itens por dia filtrados em `js/week-calendar.js`, `itemsForDay`).

### Calendário semanal

- Em **largura ≤640px**, a grelha do calendário na página principal mostra **apenas o dia de hoje** (equivalente a “só hoje”; botão de alternar semana/só hoje oculto). Em ecrãs maiores mantém-se a semana **segunda a domingo** e o toggle **Só hoje** / semana completa.
- Vista **segunda a domingo** para a semana corrente (navegação ‹ / Hoje / ›)
- **Todos com `due_date`** no dia aparecem nesse dia; **dailies** aparecem nos dias em que estão agendadas (`days_of_week`). Diárias **para todos os dias** (`days_of_week` vazio ou os 7 dias) aparecem **só na coluna do dia de hoje** (data real), para não repetir em toda a semana
- **Faixa superior (sem hora)**: itens **sem** `due_time` — **sem scroll interno**; a grelha de horas começa **só depois** de toda essa faixa (altura uniforme entre colunas via CSS Grid)
- **Grelha de tempo** (5:00–24:00 / meia-noite, linhas ~1 h): itens **com** `due_time` posicionados por hora (a posição indica o horário; edição fina pelo lápis/modal ou arrastando; largar na grelha com snap de **30 min**)
- **Diárias concluídas na semana**: só as **diárias** com estado **concluído** deixam de aparecer nas colunas e são listadas num painel **abaixo** da grelha, **à esquerda** (ao lado do painel de atividades concluídas à direita, em ecrã largo), com **data** e os mesmos controlos (⋮, lápis, ✓). Cada diária entra **uma vez** na lista (primeiro dia da semana em que entra na vista)
- **Atividades (todos) concluídas na semana**: painel **adicional** com **todos** com `due_date` nos dias visíveis e estado **concluído**; resumo **abaixo** da grelha, **à direita**, ao lado do painel de diárias (**à esquerda**), em ecrãs largos; em ecrãs estreitos voltam a empilhar. Continuam **também** visíveis no calendário no respetivo dia
- **Drag and drop**: arrastar desde as listas ou desde o calendário; largar na grelha define **data + hora** com snap de **30 em 30 minutos**; durante o arrasto sobre a grelha aparece **pré-visualização** semitransparente do cartão na posição alinhada; largar na faixa superior mantém só o **dia** e **limpa** a hora
- **Arrastar no calendário**: usar o identificador **⋮** no card (não o título nem o lápis)
- **Duplo clique** em espaço vazio na grelha abre modal de **nova task** com data/hora pré-preenchidas
- Botões **+** (nova task na data) e **☀** (nova diária para aquele dia da semana) no cabeçalho de cada dia
- **Edição no calendário**:
  - **Título**: clique no texto do título (chip ou bloco) para edição **inline**; Enter ou blur grava
  - **Hora**: definida pela **posição** na grelha; ajustar **arrastando** o cartão ou pelo **lápis** (modal com campo de hora)
  - **Lápis**: abre o **modal completo** de edição da atividade
  - **Ícone ✓ (concluir)**: alterna pendente/concluída (`TasksManager.toggleTaskStatus`), igual às listas
- Títulos dos botões e textos traduzíveis (`weekCalendar*`, `weekCalendarDragHandle`, `weekCalendarNowLine`, `weekCalendarCompletedTitle`, `weekCalendarCompletedTodosTitle`, etc.); **não** há parágrafo de dicas longas abaixo do calendário (só os painéis opcionais de concluídas, quando houver)

### Tela em duas páginas: listas | calendário

Em ecrã largo (**≥1024px**) a tela deixou de mostrar listas e calendário ao mesmo tempo. A **vista principal são as listas** — **Hábitos e Atividades lado a lado** (como antes do workspace), cada coluna com a largura de meia tela e scroll próprio. O **calendário vive numa segunda página, à direita**, com a largura toda, e só aparece quando se pede:

| Para ir ao calendário | Para voltar às listas |
|---|---|
| faixa **›** na borda direita das listas | faixa **‹** à esquerda da barra do calendário |
| **F** | **F** |
| **→** com a coluna Atividades (a mais à direita) selecionada, ou no campo *Adicionar atividade* vazio | **←** |
| **⋯ → Tela → Calendário (F)** | **Esc** |

- **Deslizar, não trocar**: os filhos do `.container` ficam numa grelha com **200%** da largura — `[listas | ›] [‹ | calendário]` — e deslizam juntos com `translate: -100cqw` (o `.container` é `container-type: inline-size`, por isso `100cqw` é exatamente a largura de uma página). Transição de **0,44s**; com `prefers-reduced-motion` é instantânea. O HTML não ganhou embrulhos: abaixo de 1024px o layout é o de sempre.
- **A página fora da tela fica `inert`** (`CalendarPagerManager.syncInert`): o Tab não entra nela, não recebe cliques nem é lida por leitores de ecrã. O `.container` usa `overflow: clip` (e não `hidden`) para que nenhum `focus()`/`scrollIntoView()` consiga "rolar" a página escondida para a vista.
- **Arrastar entre páginas**: ao arrastar um cartão, as faixas ganham contorno tracejado; parar **450ms** em cima da faixa **›** desliza para o calendário e larga-se na grelha (agendar). O mesmo pela faixa **‹** leva um item do calendário de volta às listas (desagendar). Durante o arrasto nenhuma página fica `inert`, para o cartão poder ser largado do outro lado.
- **Atalhos a partir do calendário**: **/**, **N** e **H** voltam primeiro às listas e depois focam o campo.
- **Ao abrir a app começa-se sempre nas listas** (o estado da página não é gravado). O calendário já vem centrado na hora atual (`scrollCalendarToNow`).
- **Cartões um pouco maiores** nesta vista, já que cada lista tem meia tela: título **13 → 15px**, `padding` **5/10 → 9/14px**, ✓ **30 → 34px**, badges **11 → 12px**, intervalo entre cartões **4 → 7px**, campos de adicionar e pesquisa a **15px**. Um cartão de uma linha passa de 42px para ~53px, com título e badges centrados no ✓. Telemóvel e tablet mantêm a densidade compacta.
- **Estatísticas**: a faixa fina passou para o fundo das listas (antes ficava por baixo do calendário).
- **Saíram**: o **divisor arrastável** e o **Trocar lados** — não fazem sentido com páginas inteiras. As chaves `habitus-workspace-split` e `habitus-workspace-side` são apagadas do `localStorage` no arranque.
- **Telemóvel (≤640px)**: tudo igual (separadores + swipe); o **F** troca para o separador do calendário e volta ao anterior. **Tablet (641–1023px)**: listas lado a lado e calendário por baixo, como antes; o **F** rola até ao calendário e volta ao topo.
- Código: `js/calendar-pager.js` (`CalendarPagerManager`), integração das setas em `js/keyboard-nav.js` e dos atalhos em `setupShortcuts` (`app.js`). Textos: `calendarPageLabel`, `calendarPageOpenTitle`, `calendarPageBackTitle` nos 9 idiomas.

### Sem header: barra da app + barra do calendário

O **header fixo foi removido**. O que havia nele foi redistribuído:

- **Barra da app** (`.app-bar`, topo da página das listas): apenas a **pesquisa global** e o menu **⋯**.
- **Data, relógio e a etiqueta «Hoje»** mudaram-se para a **barra do calendário**, ao lado do intervalo da semana e da navegação (‹ Hoje ›) — é onde a informação de «agora» faz sentido. Mesmos IDs (`header-today-date`, `header-today-clock`), atualizados por `WeekCalendarManager`.
- Saíram de vez: o título **Habitus** e os botões flutuantes **F** e **⇅**. A passagem listas ↔ calendário faz-se pelas faixas **›** / **‹** (ver *Tela em duas páginas*).
- **Ecrãs estreitos (≤640px)**: barra de **três separadores** (Hábitos / Atividades / **Hoje**) e **swipe** horizontal; o separador ativo fica em `sessionStorage` (`habitus-mobile-tab`).

### Tudo o que é ocasional vive no **⋯**

| Grupo | Conteúdo |
|---|---|
| **Tela** | **Calendário (F)** — desliza para a página do calendário |
| **Filtros** | **Todas / Hoje / Sem data / Futuras** e as **tags** (por Atividades e por Hábitos) |
| **Ver** | **Concluídas (n)**, **Hábitos agendados (n)** e **Apagar concluídas** (com Desfazer) |
| **Idioma** | seletor dos 9 idiomas |
| — | lembretes 🔔, exportar 📋, importar 📥 |

- As colunas ficaram sem **nenhum** botão de filtro ou de concluídas: sobra o título com a contagem, o campo de adicionar e os cartões.
- Como os filtros ficam escondidos, o botão **⋯** ganha um **ponto azul** quando há algum filtro ativo (`RenderManager.syncFilterIndicator`).
- O painel fecha ao entrar/sair do modo foco, com **Esc** ou com um clique fora. Um clique **dentro** do painel que provoque um re-render (tags, filtros) já não o fecha por engano.

### Código de cor das listas

Os cartões usam a mesma linguagem do calendário: **hábitos amarelos** (`--streak`) e **atividades azuis** (`--blue-primary`) — barra à esquerda, fundo em gradiente muito leve e título tingido. Os concluídos ficam dessaturados.

### Grelha adaptativa, carga do dia e atrasadas

- **A grelha já não é fixa em 05:00–24:00.** A cada render, `WeekCalendarManager.computeVisibleHourRange()` calcula a janela: nunca começa depois das **09:00** nem acaba antes das **19:00**, alarga-se **uma hora** antes do primeiro item e depois do último da semana, e inclui sempre a **hora atual**. Numa agenda típica passa de **19 para ~10–12 horas visíveis** — quase o dobro de altura por hora, sem esconder nada.
- **Carga do dia**: cada cabeçalho mostra o **tempo agendado** desse dia (`1h30`, `6h`), somando as durações dos itens com hora — dá para ver de relance se o dia está cheio.
- **Filtro «Atrasadas (n)»**: aparece nos filtros do menu só quando existem atividades por fazer com data passada, e destaca-se a vermelho.
- **A faixa de itens sem hora fica fixa** por baixo dos cabeçalhos ao percorrer as horas (antes desaparecia no scroll); o `--week-cal-header-h` é medido em `requestAnimationFrame` para o encaixe ser exato.
- **A faixa mostra no máximo 2 itens** (`--week-cal-untimed-rows: 2` sobre `--week-cal-chip-h: 36px`, com scroll interno para os restantes). Antes crescia com o número de itens: num dia com 7 itens sem hora ocupava **198px**; agora são **88px** fixos e os 110px voltaram para a grelha.
- **Cache por render** (`itemsForDayCached`): cada dia era recalculado 4× (janela horária, carga, itens sem hora, itens com hora).

### Concluir, adiar e desagendar

- **Concluir deixou de ser um checkbox**: é um **✓** que só aparece no hover, no foco ou no cartão selecionado pelo teclado. Concluída, o ✓ fica **verde e permanente** — é ele o indicador de estado (`.task-done-btn.is-done`). O <kbd>Enter</kbd> da navegação por teclado carrega nesse botão.
- **Adiar um dia** (**→** na barra de ações): numa atividade empurra a `due_date` um dia (ou marca amanhã, se não tinha data); num hábito **move os dias da semana** um dia para a frente (seg/qua/sex → ter/qui/sáb). A hora mantém-se.
- **Desagendar arrastando**: largar na lista um item vindo do **calendário** tira-o da grelha — a atividade perde data e hora, o hábito perde a hora. A lista destaca-se a tracejado durante o arrasto e a ação tem **Desfazer**. `DragDropManager.isCalendarDrag()` distingue a origem pelo tipo `application/x-habitus-source-ymd`, que só o calendário envia.

### Editor do cartão em grelha

O editor inline passou de uma linha por campo para uma **grelha de 4 colunas**: título · (prioridade + data + hora + duração numa linha) · (tags + ações). Nos hábitos, os dias da semana são **chips** compactos em vez de sete caixas com rótulo. Altura do cartão em edição: **~350px → 158px**.

### Página «Sobre»

`about.html` — página estática com o mesmo tema, ligada a partir do menu **⋯** (`ⓘ Sobre o Habitus`, abre em novo separador). Cobre a diferença entre hábitos e atividades, a tela, a escrita rápida, as ações do cartão, o calendário, os atalhos, o menu e onde ficam os dados.

### Uma só vista

O **modo foco foi removido** (com ele, o botão e todo o CSS de um segundo layout). Ficou só a vista padrão, com a densidade compacta que o foco usava — título de cartão a 13px, `padding` de 5px e listas com 4px de intervalo (em ecrã largo os cartões são um pouco maiores; ver *Tela em duas páginas*). A tecla **F** passou a mostrar / esconder o calendário; o **Trocar lados** saiu com a tela em duas páginas.

### Ajuda no sítio certo (botões «?»)

- **Ao lado de cada título** (`Hábitos` / `Atividades`) há um **?** que abre um cartão curto a explicar a diferença, com exemplos:
  - **Hábitos** — coisas que se repetem; voltam todos os dias (ou nos dias escolhidos) e acumulam sequência. *Escovar os dentes · treinar · verificar os e-mails · ler 20 páginas.*
  - **Atividades** — tarefas com fim; conclui-se e saem da lista. *Pagar o boleto · enviar a proposta · marcar o dentista.*
- **Dentro do menu ⋯**, o grupo **Ajuda** tem **«? Como escrever ao adicionar»**, que abre a explicação do interpretador com exemplos separados para atividades e para hábitos, e a lista do que ele reconhece (datas, horas, `#tag`, `!prioridade`).
- Chaves: `hintDailies*`, `hintTasks*`, `helpQuickAdd*` — traduzidas nos 9 idiomas. Um popover fecha o outro; **Esc** e o clique fora fecham todos (`setupHints` em `app.js`).

### Mais espaço para o que interessa

- **Título e campo de adicionar na mesma linha**: `.column-topline` junta `Hábitos (3) ?` e o campo — poupa uma linha inteira por coluna.
- **Título discreto**: 20px → **13px**, maiúsculas, com a **cor do tipo** (amarelo nos hábitos, azul nas atividades) — a coluna identifica-se pela cor, não pelo tamanho da letra.
- **Botões + / ☀ dos dias só no hover** da respetiva coluna, e o **cabeçalho de cada dia numa única linha** (`SÁB. 29/08 · HOJE · 7h`, com data sem o ano — que já está no intervalo da barra): de ~90px para **25px**, ou seja, 65px que viraram grelha útil.
- Resultado no mesmo ecrã: **13 atividades e 3 hábitos** visíveis sem rolar, e ~15 horas de grelha.

### Criação rápida com linguagem natural

O texto dos campos **Adicionar atividade / hábito** passa por `Utils.parseQuickAdd()` antes de criar. O que é reconhecido sai do título:

| Escrito | Resultado |
|---|---|
| `Reunião com o time amanhã 14h #trabalho !alta` | título «Reunião com o time», data de amanhã, 14:00, tag `trabalho`, prioridade alta |
| `Pagar boleto dia 12/09` | título «Pagar boleto», 12/09 |
| `Treino seg qua sex 07h` (hábito) | título «Treino», `days_of_week` seg/qua/sex, 07:00 |
| `Standup seg a sex 9:15` | intervalo de dias, 09:15 |
| `Ligar para a Ana hoje às 9` | hoje, 09:00 |

- **Datas**: `hoje`, `amanhã`, `depois de amanhã`, `today`, `tomorrow`, dias da semana (`seg`, `segunda`, `monday`…), intervalos (`seg a sex`), `dd/mm` e `dd/mm/aaaa` (com `dia` opcional à frente).
- **Horas**: `14h`, `14h30`, `14:30`, `às 9`.
- **Tags**: `#tag` (várias). **Prioridade**: `!alta`, `!media`, `!baixa` (e `!high` / `!medium` / `!low`).
- Num **hábito**, os dias da semana vão para `meta.days_of_week`; numa **atividade**, viram `due_date`.

### Atalhos globais

| Tecla | Ação |
|---|---|
| `/` | ir para a pesquisa |
| `N` | novo campo de atividade |
| `H` | novo campo de hábito |
| `F` | mostrar / esconder o calendário |
| `Ctrl/Cmd + Z` | desfazer a última ação (a mesma do aviso com **Desfazer**) |
| `Esc` | limpar a pesquisa (no campo de pesquisa); no calendário, voltar às listas |

Ignorados dentro de campos de texto e com modais abertos (`setupShortcuts` em `app.js`).

### Título da aba

**`Habitus | Rotina e Atividades`**, com o subtítulo **localizado** (chave `appSubtitle`: *Routine & Activities*, *Rutina y Actividades*, *ルーティンとアクティビティ*, …). Quando há pendências para hoje, o número vem à frente: **`(3) Habitus | Rotina e Atividades`** — atividades com `due_date` até hoje por concluir mais hábitos agendados para hoje ainda não feitos (`RenderManager.updateDocumentTitle`). O `<title>` no HTML serve de fallback até o idioma carregar.

### Teclado (listas)

- **Setas ↑↓**: mover seleção entre cards na coluna ativa
- **Setas ←→**: alternar coluna Hábitos / Atividades (labels conforme idioma). Em ecrã largo, **→** já na coluna Atividades segue para o **calendário** e **←** no calendário volta às listas
- **Enter** (com card selecionado): alternar conclusão (checkbox)
- Nos campos de adicionar: **↓** para o primeiro card; **←→** para mudar de coluna de adição (**→** no campo de atividades **vazio** abre o calendário)
- Ignorado quando modais estão abertos, em inputs, ou durante edição inline específica

### Pomodoro

- Timer configurável (predefinição 15 minutos)
- Iniciar, pausar, continuar, reiniciar
- Barra de progresso
- Notificação e som ao terminar
- Associado a uma atividade (task) específica
- Cada conclusão do timer incrementa `appData.stats.pomodoroMinutesCompleted` (duração da sessão em minutos, mínimo 1) e `pomodoroSessionsCompleted` em `habitus_data`

### Estatísticas (rodapé da vista principal)

- Secção **no fim do `.container`** (`#stats-section`); em ecrã largo é uma faixa fina no **fundo da página das listas**, abaixo das duas colunas: grelha com totais da **semana civil segunda–domingo** (hora local), **hoje**, e agregados de **Pomodoro** (ver acima).
- **Atividades concluídas (semana / hoje)**: contagens com base em `completed_at` (ISO) para `task_type === "todo"` e `status === "done"`.
- **Hábitos concluídos hoje** e **melhor sequência (recorde)**: derivados dos hábitos ativos; o recorde usa o máximo entre `streak_count` e `max_streak` nos cartões.
- Módulo: `js/stats.js` (`StatsManager.render`, chamado no final de `RenderManager.renderAll`).

### Lembretes na hora (notificações do sistema)

- Botão **🔕 / 🔔** no header (`#reminders-toggle-btn`, classe `reminders-toggle-btn`): liga ou desliga lembretes por **Notification API** quando o **minuto atual** coincide com `due_time` (hora definida na atividade ou hábito).
- **Atividades (`todo`)**: só se `due_date` for **o dia de hoje** (calendário local), a tarefa **não** está concluída e existe `due_time`.
- **Hábitos (`daily`)**: só se estiverem **agendados para hoje** (`isDailyScheduledForToday`), **não** concluídos hoje e tiverem `due_time`.
- Uma notificação por combinação **tarefa + dia + hora** (evita repetições no mesmo minuto); estado em `localStorage` na chave `habitus_reminder_fired_v1`. A preferência **Lembretes ativos** guarda-se em `appData.settings.remindersEnabled` (ver `habitus_data`).
- É necessária **permissão de notificações** no navegador; se estiver bloqueada, o utilizador vê um toast (`remindersPermissionDenied`). Com o separador em segundo plano, o intervalo de verificação (~30 s) pode ser **limitado** pelo navegador ou SO (comportamento típico das PWAs sem service worker dedicado a lembretes).
- Módulo: `js/reminders.js` (`RemindersManager`).

### Internacionalização (i18n)

- Idiomas: EN, ES, ZH, JA, DE, IT, PT-BR, PT, FR
- **Carregamento por idioma**: `i18n.js` traz só o **pt-BR** (idioma base e fallback de `t()`) mais o motor; os outros oito vivem em `i18n/<lang>.js` e são carregados **a pedido** (`loadLanguageAssets`, `setLanguage`). Como o idioma pode estar noutro ficheiro, o arranque da app corre no callback de `initI18n(startApp)` em `app.js`. O ficheiro passou de ~58 KB para ~9 KB + ~5 KB do idioma ativo.
- Deteção pelo idioma do sistema
- `updateUI` estendido na app para títulos de botões export/import, secções de concluídas, **toggle de vista**, etc.
- Chaves de rótulos principais: `dailies` / `tasks` (ex.: pt-BR **Hábitos** / **Atividades**); ações do card: `setForToday`, `setForTodayDone`.

### Exportação / importação

- Exportar dados (JSON) e copiar para a área de transferência
- Importar ficheiro JSON com validação
- Botões no canto superior direito

### Identificadores e relógio

- **IDs**: `DataManager.generateId()` devolve **UUID** (`crypto.randomUUID()`, com fallback). O anterior era `Date.now() + Math.random()` — um float que podia colidir ao importar dados de outro dispositivo. Os IDs numéricos antigos continuam válidos: todas as comparações passam por `DataManager.sameId(a, b)` (`String(a) === String(b)`), e o mesmo vale para os IDs de subtarefas.
- **Relógio do header**: `HH:MM` (sem segundos) e atualização a cada **15 s** — antes repintava o header e reconstruía a linha do «agora» 60 vezes por minuto.

### Robustez e dados

- `tasks` em memória tratado como **array** (fallback se JSON corromper)
- Calendário: `ensureWeekStart()` evita estado inválido da segunda-feira da semana; utilitários de data toleram valores inválidos onde aplicável
- Inicialização do calendário envolvida em `try/catch` na app para não bloquear o resto

---

## Como usar (rápido)

1. Clonar ou descarregar o repositório e abrir `index.html` num navegador moderno.
2. **Atividades / Hábitos**: usar `+` ou os campos de texto e Enter; nas atividades pendentes, **Definir para hoje** agenda para hoje à hora corrente. Com o **editor completo** do cartão aberto (hábitos ou atividades), **clicar fora do cartão** guarda.
3. **Calendário**: navegar a semana, arrastar itens, editar título inline ou abrir o modal com o lápis para hora e outros campos.
4. **Calendário**: a faixa **›** na borda direita (ou **F**) desliza para ele; a faixa **‹**, **F**, **←** ou **Esc** voltam às listas.
5. **Lembretes**: ativar o sininho no header (🔔), aceitar notificações; com `due_time` definido, o navegador pode avisar no minuto correspondente (atividades com data **hoje**; hábitos agendados para **hoje**).
6. **Estatísticas**: faixa fina no fundo das listas, com o resumo da semana, conclusões de hoje e totais de Pomodoro (acumulados).

---

## Estrutura do projeto

```
HabitusWeb/
├── index.html           # Marcação principal (barra da app, listas, calendário, modais)
├── about.html           # Página «Sobre»: o que a app faz, ligada a partir do menu ⋯
├── styles.css           # Tema, layout, calendário, responsivo
├── i18n.js              # Motor i18n + pt-BR (fallback); carrega i18n/<lang>.js a pedido
├── i18n/                # en, es, zh, ja, de, it, pt, fr — um ficheiro por idioma
├── app.js               # DOMContentLoaded, listeners globais, atalhos, `window.updateUI`
├── README.md            # Este documento (fonte de verdade)
├── LICENSE
└── js/
    ├── data.js          # Persistência, limites MAX_TASKS / MAX_DAILIES
    ├── utils.js         # Datas (incl. getMondayOfWeek, dateToYMD, due_time, getLocalDueTimeNow)
    ├── tasks.js         # CRUD e regras de tasks/dailies
    ├── subtasks.js
    ├── filters.js
    ├── drag-drop.js     # Reordenar nas listas (delegação por container)
    ├── pomodoro.js
    ├── export-import.js
    ├── reminders.js     # Lembretes por hora (Notification API, due_time)
    ├── stats.js         # Secção de estatísticas (semana, Pomodoro)
    ├── inline-edit.js   # Criação rápida e edição inline nas listas
    ├── keyboard-nav.js  # Navegação por teclado nas listas
    ├── mobile-views.js  # ≤640px: tabs + swipe entre hábitos, atividades e calendário (hoje)
    ├── week-calendar.js # Vista semanal, DnD, edição inline, hora
    ├── calendar-pager.js # ≥1024px: tela em duas páginas (listas | calendário), faixas › ‹, F, inert
    ├── render.js        # RenderManager.renderAll(), cartões sem listeners + delegação por lista
    ├── modal.js         # Modal de task/daily e Pomodoro (referência)
    └── README.md        # Notas técnicas dos módulos
```

Ordem de scripts em `index.html`: i18n e dados primeiro; `mobile-views.js` antes de `week-calendar.js`; `week-calendar.js` e `calendar-pager.js` antes de `render.js`; `app.js` por último.

---

## Estrutura de dados (referência)

Persistência na chave **`habitus_data`**. Exemplo simplificado de um item em `tasks`:

```json
{
  "id": 1234567890,
  "title": "Título",
  "status": "pending",
  "task_type": "todo",
  "due_date": "2026-12-31",
  "due_time": "14:30",
  "priority": "high",
  "completed_at": null,
  "last_completed_date": null,
  "streak_count": 0,
  "max_streak": 0,
  "order_index": 0,
  "meta": {
    "tags": ["tag1"],
    "days_of_week": ["monday", "wednesday"],
    "duration_minutes": 30
  },
  "is_deleted": false,
  "created_at": "2026-01-01T00:00:00.000Z",
  "updated_at": "2026-01-01T00:00:00.000Z",
  "subtasks": []
}
```

- **`task_type`**: `"todo"` | `"daily"`
- **`due_time`**: `null` ou string `HH:MM` (normalizada nos updates)
- **`meta.days_of_week`**: nomes em inglês minúsculos (`monday` … `sunday`)

Preferência de idioma: chave separada **`habitus_language`** (ex.: `pt_BR`).

Definições de aplicação em `appData.settings` (ex.: `language`, `remindersEnabled`, `density`) e totais em `appData.stats` (ex.: `pomodoroMinutesCompleted`, `pomodoroSessionsCompleted`) persistem em **`habitus_data`** junto com `tasks`.

---

## Personalização

- **Tema**: variáveis em `:root` em `styles.css` (`--bg-primary`, `--blue-primary`, etc.)
- **Limites**: `MAX_TASKS` e `MAX_DAILIES` em `js/data.js`

---

## Tecnologias e APIs

- HTML5, CSS3 (Grid, Flexbox, variáveis CSS)
- JavaScript ES6+
- `localStorage`
- Web Audio (Pomodoro)
- Drag and Drop API
- Notificações (quando permitidas)

---

## Limitações atuais

- Dados apenas no navegador/dispositivo atual
- Sem sincronização entre dispositivos
- Limite prático do `localStorage` (~5–10 MB)
- Navegadores muito antigos podem ter limitações em DnD ou `input type="time"`

---

## Manutenção deste README

Ao implementar algo novo:

1. Acrescentar à secção **Funcionalidades (catálogo)** ou criar subsecção clara.
2. Atualizar **Estrutura do projeto** se ficheiros ou responsabilidades mudarem.
3. Atualizar **Estrutura de dados** se campos ou chaves mudarem.
4. Se alterar atalhos ou fluxos críticos, refletir em **Como usar** ou nas subsecções relevantes.

Assim o repositório continua pronto para evoluir para PWA, app embutida ou backend opcional sem perder o mapa do produto.

---

## Licença

Este projeto está sob a licença MIT (ver ficheiro `LICENSE`).
