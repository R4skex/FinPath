# Aulas em HTML

Os textos das aulas ficam nos arquivos HTML desta pasta. Eles compartilham os estilos de `../styles/main.scss` e o comportamento de `../scripts/main.ts`.

## Organização

```text
aulas/
├── catalogo.json
└── iniciante/
    ├── 01-organizacao-financeira/
    ├── 02-matematica-financeira/
    ├── 03-economia-cotidiano/
    ├── 04-sistema-financeiro/
    ├── 05-primeiros-investimentos/
    └── 06-credito-consumo/
```

Cada arquivo representa uma aula. O número inicial indica sua ordem no módulo.

## Editar uma aula

1. Abra o HTML correspondente.
2. Edite a área `<div class="lesson-content" data-lesson-content hidden>`. Use HTML normal: `<h2>`, `<p>`, `<ul>`, `<li>`, `<strong>`, `<blockquote>` e outros elementos que precisar.
3. Preserve `data-lesson-id`, os atributos `data-*`, os links dos recursos compartilhados e o botão de conclusão.
4. Acesse a aula com a API rodando e atualize o navegador. Alterar o texto no HTML não exige compilar nem executar SQL.

Para mudar o visual, edite os estilos compartilhados de `.lesson-content` no `main.scss` e compile o Sass. Para mudar o comportamento, edite o `main.ts` e compile o TypeScript.

## Catálogo e banco

`catalogo.json` associa o ID original e o módulo da aula ao endereço da página. Renomear um HTML exige atualizar esse catálogo e reiniciar a API.

O banco continua guardando o cadastro das aulas, seus títulos, a ordem e o progresso dos usuários. Os quizzes e resultados também continuam no banco. Para alterar o título exibido nas listagens, atualize o cadastro correspondente.

As 30 aulas existentes foram exportadas sem mudar seus IDs ou o progresso. A coluna antiga `Aulas.Conteudo` foi preservada como segurança, mas a API já não a consulta. Não use os scripts antigos de estilização para editar estas páginas.

O módulo de Matemática financeira básica recebeu uma sexta aula, **Introdução aos
sistemas SAC e Price** (ID 31). O cadastro está em
`../../backend/Sql/iniciante-modulo-2-aula-sac-price.sql`; o conteúdo está no HTML.
Os exemplos comparativos usam tabelas com a classe compartilhada `lesson-table`.

Novas aulas precisam de cadastro no banco e de entrada no catálogo. Enquanto a coluna legada `Conteudo` existir como NOT NULL, esse cadastro pode usar uma string vazia nessa coluna; o texto deve ser escrito no HTML.

## Acesso

Use os endereços servidos pelo backend (`http://localhost:5050`). As páginas de aula exigem autenticação nesse servidor. Abrir o arquivo diretamente ou usar Live Server não executa a autenticação e a API do FinPath.

O endereço antigo `/aula.html?id=...` continua funcionando como redirecionamento para a página HTML correspondente.
