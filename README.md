# Estudo Foco

Aplicação web simples e responsiva feita em **HTML, CSS e JavaScript puro** para ajudar universitários a organizar o que precisam estudar antes das provas.

## Funcionalidades

- **Cadastro de tarefas:** informe matéria, assunto e data limite, com validação dos campos.
- **Ordenação automática:** exibe as tarefas pendentes no topo, começando pelo prazo mais próximo, e as concluídas abaixo.
- **Indicadores de prazo:** badges de urgência (*Atrasada*, *Vence hoje*, *Amanhã*, *Em X dias* e *Concluída*).
- **Ações rápidas:** concluir, reabrir e excluir tarefas (com opção de *Desfazer* temporária após a exclusão).
- **Filtros com contadores:** abas **Todas**, **Pendentes** e **Concluídas** atualizadas imediatamente.
- **Persistência local:** salva as tarefas automaticamente no navegador com `localStorage`.
- **Tema escuro responsivo:** leitura confortável e botões fáceis de tocar no celular e no computador.

## Tecnologias

- HTML5
- CSS3
- JavaScript (Vanilla JS + `localStorage`)

## Como abrir o app

Não é necessário instalar dependências nem rodar servidor:

1. Baixe ou clone este repositório.
2. Abra a pasta do projeto e dê um **duplo clique** em `index.html` para abri-lo no seu navegador.
3. Mantenha `index.html`, `styles.css` e `app.js` na mesma pasta.

## Arquivos do projeto

- `index.html` — Estrutura da página, formulário e lista de tarefas
- `styles.css` — Tema escuro, badges e layout responsivo
- `app.js` — Validação, ordenação, filtros, ações e persistência em `localStorage`
