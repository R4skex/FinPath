# Tutor local do FinPath

Usa Ollama em `http://localhost:11434/api/chat` e `qwen2.5:7b`, sem chave ou créditos.
Instale o Ollama, execute `ollama pull qwen2.5:7b` e mantenha o serviço aberto.
Na pasta `FinPath/backend`, execute `dotnet run`.

`Tutor:Habilitado` controla a disponibilidade. A interface é compartilhada entre
as aulas estáticas compatíveis do catálogo. O painel lateral adapta-se ao celular,
fecha com Escape e preserva a resposta ao fechar. Não há histórico de conversa.
A API exige login, CSRF e limita cinco perguntas por minuto por usuário nesta
instância. Mantém as mesmas regras de acesso às aulas da API existente.

## Interface compartilhada

O HTML do botão e do painel está centralizado em `frontend/scripts/tutor.js`.
O script cria a interface e carrega seu CSS apenas em páginas com
`data-lesson-page` e um `data-lesson-id` inteiro positivo. Protege contra
inicialização duplicada e usa o ID da própria página para enviar a pergunta.
O script comum `main.ts` carrega o tutor após buscar a aula com sucesso.
A função `carregarTutorAula` habilita o painel nas aulas com ID válido que
coincida com o retornado pela API. Não é necessário copiar o HTML ou adicionar
scripts individuais. Páginas de quizzes, listagens e outras páginas não recebem
o painel. O backend e o RAG permanecem os mesmos.

## Base compartilhada — RAG

Os documentos ficam em `Knowledge/base.json`, com título, URL, idioma,
data de coleta e trechos. A base é carregada em memória e compartilhada
por todas as aulas. As páginas não são baixadas durante as perguntas.

Para coletar ou atualizar, a partir da pasta `FinPath`:

```powershell
dotnet run --project tools/TutorIndexador -- backend
```

Esse comando separado precisa de internet. Lê `Knowledge/fontes.json`, consulta
somente URLs aprovadas no leitor e grava a base somente se todas as fontes forem
importadas. Se falhar, preserva o arquivo anterior. Depois da atualização,
reinicie o backend. O JSON gerado pode ser versionado para reproduzir a
demonstração sem depender da internet.

A versão inicial inclui quatro páginas da CVM (derivativos, objetivos dos
derivativos, títulos públicos e características dos investimentos) e a parte
pública de uma página do CFA. O Banco Central ainda não foi importado: requer
selecionar páginas públicas e revisar a extração antes de incluí-las.
Não segue novos links, acessa login nem atualiza documentos automaticamente.

Para acrescentar uma fonte, revise a URL e a estrutura da página, adicione
o título, URL e idioma ao manifesto e aprove a URL no TutorReferenciasService.
O leitor anterior é utilizado pelo indexador; não faz parte da rota de perguntas.
Livros sem texto disponível não são importados.

## Busca e geração

Busca textual BM25 com prioridade heurística para definições: combina os
documentos da base com trechos da aula atual, normaliza acentos e plurais simples
e ranqueia a relevância. Não usa embeddings
nem banco vetorial. Até cinco trechos, dois por fonte e cerca de 4.200 caracteres
são fornecidos ao modelo; não envia a base inteira.

O modelo gera uma explicação curta apoiada nesses trechos e retorna JSON com
`explicacao` e até três IDs. O backend rejeita IDs inexistentes e respostas
cortadas. Sem evidência, informa que não há informação suficiente.
Sem base.json, busca somente na aula e registra aviso no terminal.

O terminal registra separadamente tempo da busca RAG e da geração, quantidade
de trechos e tamanho do contexto. Não registra perguntas ou dados pessoais.
O backend espera até 150 segundos pela IA; a interface, até 165 segundos.

A API retorna `resposta`, `trechos` (texto, fonte, URL) e `referencias`
(somente fontes usadas, com data da coleta). A interface simplificada exibe
a explicação e as referências, sem lista de trechos originais ou fontes de apoio.
Todo texto é inserido com textContent e somente links HTTPS são habilitados.
Citações externas devolvidas pela API têm limite de 80 palavras por página.

## Limitações do protótipo

RAG não elimina erros da IA. IDs válidos não garantem que cada afirmação esteja
correta. A busca textual pode perder sinônimos ou selecionar passagens incompletas.
Os documentos são cópias coletadas em uma data: não representam necessariamente
taxas, regras ou informações atuais. Revise as respostas antes de ampliar o uso.

Ollama precisa rodar no mesmo computador do backend; publicar apenas o frontend
não disponibiliza o modelo. Novas aulas podem reutilizar a mesma base, mas a
disponibilidade do painel não significa que a base externa cobre todos os
assuntos; cada pergunta também utiliza o texto da aula atual.

## Verificações

A partir da pasta `FinPath`, execute:

```powershell
dotnet run --project tests/TutorRag.Checks -- backend
```

Verifica busca entre assuntos, definição de renda fixa, acentos/plurais, pergunta
fora do material, orçamento de contexto, rastreabilidade e rejeição de IDs
inventados. O modelo é simulado nessas verificações. Para uma geração real
com o Ollama local, acrescente `--real` depois de `backend`. Esse modo exige
o modelo instalado e não certifica correção factual de todas as respostas.
