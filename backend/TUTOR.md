# Tutor local do FinPath

Usa Ollama em `http://localhost:11434/api/chat` e `qwen2.5:1.5b`, sem chave ou créditos.
Instale o Ollama e execute `ollama pull qwen2.5:1.5b`.

Na pasta `FinPath/backend`, inicie a API:

```powershell
dotnet run
```

O appsettings.json habilita o tutor e define o modelo local. Para desativar,
defina `Tutor:Habilitado` como `false`. Mantenha o Ollama aberto.

Faça login e teste na aula de fundamentos dos derivativos (151).
A rota POST /api/tutor/perguntar exige login, CSRF e limita a cinco perguntas
por minuto por usuário nesta instância. Lê o HTML pelo catálogo no servidor
e envia o conteúdo como contexto. Não persiste histórico.

O primeiro carregamento pode demorar. O backend espera 60 segundos, a interface
75 segundos. Respostas cortadas pelo limite de geração são recusadas.
O tutor usa seleção de trechos: a IA retorna até três IDs em JSON validado,
com pré-seleção de até dez parágrafos por palavras da pergunta para reduzir latência,
e o servidor exibe apenas os parágrafos originais correspondentes, com referências.
Não produz explicações livres. Sem trechos selecionados, informa que não encontrou
uma resposta no material. IDs inválidos e respostas cortadas são recusados.
Isso evita texto inventado na saída, mas não garante relevância da seleção nem
correção do material original. Revise perguntas dentro e fora do assunto antes
de expandir o uso.
O filtro por palavras pode perder sinônimos e a seleção pode ser incompleta.

## Referências públicas

O servidor lê os links na lista de referências do HTML da aula. Nesta versão,
somente as duas páginas da CVM e a página pública do CFA Institute indicadas
na aula de derivativos estão aprovadas. Novas referências precisam ser revisadas
e incluídas na lista do TutorReferenciasService; URLs fornecidas pelo aluno
não são aceitas. Não segue redirecionamentos nem acessa conteúdo autenticado.

Consulta páginas em paralelo, com timeout de cinco segundos e limite de 2 MB
por página. Mantém os textos em memória por seis horas e falhas por um minuto.
Falhas externas não impedem usar o texto local. A interface mostra o estado
de cada referência. "Consultada" indica que a página foi lida, não que um
trecho dela necessariamente entrou na resposta; os trechos externos incluem
nome e URL da fonte. A geração limita citações a 80 palavras por página.

O livro sem link não é lido. No CFA, apenas o texto público é acessado,
preservando o inglês original. A IA continua local e sem créditos; buscar
páginas externas exige internet. A consulta inicial pode acrescentar até
cinco segundos à espera. A qualidade da seleção ainda precisa de revisão.

Ollama precisa rodar no mesmo computador do backend. Publicar o frontend
não disponibiliza automaticamente o modelo. O acesso às aulas segue a API atual.
