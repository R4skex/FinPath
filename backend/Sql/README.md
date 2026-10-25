# Atualizações de cadastro e quizzes

As aulas continuam nos arquivos HTML em `frontend/aulas/`. Estes scripts cadastram
metadados de aulas e questões dos quizzes no SQL Server; não contêm o texto das aulas.

## Nova aula de Matemática financeira básica

`iniciante-modulo-2-aula-sac-price.sql` cadastra a sexta aula do módulo 2, com ID 31,
e atualiza a descrição desse módulo. O HTML fica em
`frontend/aulas/iniciante/02-matematica-financeira/06-introducao-aos-sistemas-sac-e-price.html`.
O script não altera as cinco aulas anteriores ou suas conclusões. A nova aula começa
pendente para cada usuário e passa a compor o total de aulas do módulo e da trilha.

O cadastro pode ser executado novamente sem duplicar a aula. Caso o ID ou a ordem
já esteja em uso por outra aula, o script interrompe a transação. Reinicie a API
depois de atualizar `frontend/aulas/catalogo.json` para carregar o novo endereço.
O quiz desse módulo é complementado pelo script descrito abaixo.

## Quiz de Matemática financeira básica

`iniciante-modulo-2-quiz.sql` mantém as cinco questões originais e acrescenta cinco,
totalizando dez. Mantém a aprovação em 80% e o formato de uma pergunta por tela.
As questões, seus gabaritos e as explicações ficam no banco; não há quiz por aula.

| Aula | Questões | Assuntos |
| --- | --- | --- |
| Porcentagem e variações percentuais | 1 e 7 | Desconto, pontos percentuais e variação relativa |
| Juros simples e compostos | 2 e 6 | Montante nos dois regimes de capitalização |
| Taxas e equivalência | 3 | Taxa efetiva anual equivalente à mensal |
| Valor presente e valor futuro | 4 | Cálculo do valor presente |
| Inflação e rentabilidade real | 5 | Retorno ajustado pela inflação |
| Introdução aos sistemas SAC e Price | 8, 9 e 10 | Prestação no SAC, funcionamento do Price e amortização |

Para aplicar em outra instalação, selecione o banco do FinPath no SQL Server
Management Studio e execute `iniciante-modulo-2-quiz.sql` inteiro. O script usa uma
transação e pode ser reaplicado sem duplicar perguntas. Os cinco registros originais
e as tentativas anteriores são preservados. Não altera outros módulos ou a avaliação
final da trilha.

Após fazer login, abra `/quiz.html?moduloId=2` e atualize a página para carregar as dez
questões. Não é necessário recompilar o frontend ou reiniciar a API para atualizar
as questões, pois elas são consultadas no banco a cada abertura do quiz.

## Quiz de Economia para o cotidiano

`iniciante-modulo-3-quiz.sql` mantém as cinco questões originais e acrescenta cinco,
totalizando dez, com aprovação de 80% e uma pergunta por tela.

| Aula | Questões | Assuntos |
| --- | --- | --- |
| Inflação e poder de compra | 1 e 6 | Desinflação, IPCA e cesta de consumo |
| Selic e CDI | 2 e 7 | Remuneração vinculada ao CDI e efeitos da Selic no crédito |
| Política monetária e política fiscal | 3 e 8 | Instrumentos de política econômica e composição do M1 |
| Câmbio e seus efeitos no cotidiano | 4 e 9 | Conversão de valores e perspectiva da taxa de venda |
| PIB e atividade econômica | 5 e 10 | Definição do PIB e variação nominal com quantidade constante |

Para aplicar em outra instalação, selecione o banco do FinPath no SQL Server
Management Studio e execute `iniciante-modulo-3-quiz.sql` inteiro. A atualização usa
uma transação e pode ser reaplicada sem duplicar perguntas ou alternativas. Preserva
os registros originais, as tentativas anteriores e os demais módulos.

Após fazer login, abra `/quiz.html?moduloId=3` e atualize a página. A API consulta as
questões no banco a cada abertura, sem exigir recompilação ou reinício nesta etapa.

## Quiz de Sistema Financeiro Nacional

`iniciante-modulo-4-quiz.sql` mantém as cinco questões originais e acrescenta cinco,
totalizando dez, com aprovação de 80% e uma pergunta por tela.

| Aula | Questões | Assuntos |
| --- | --- | --- |
| Para que serve o Sistema Financeiro Nacional | 1 e 6 | Intermediação e agentes superavitários e deficitários |
| Órgãos normativos e entidades supervisoras | 2 e 3 | Funções do CMN, do Banco Central e da Previc |
| Bancos, corretoras e distribuidoras | 7 e 8 | Emissor, intermediário e atividades autorizadas |
| Negociação, liquidação e custódia | 4 e 9 | Liquidação e distinção entre Sistema Selic e taxa Selic |
| Autorregulação e proteção do investidor | 5 e 10 | Autorregulação, supervisão e riscos dos investimentos |

Para aplicar em outra instalação, selecione o banco do FinPath no SQL Server
Management Studio e execute `iniciante-modulo-4-quiz.sql` inteiro. O script usa uma
transação e pode ser reaplicado sem duplicar perguntas ou alternativas. Se as novas
ordens já estiverem ocupadas por perguntas ou alternativas diferentes, a transação
é interrompida para permitir a revisão do cadastro.

Após fazer login, abra `/quiz.html?moduloId=1002` e atualize a página para carregar as
dez questões. São necessários oito acertos para aprovação. A API consulta o banco
a cada abertura; esta atualização não exige recompilação ou reinício.

## Quiz de Primeiros investimentos

`iniciante-modulo-5-quiz.sql` mantém as cinco questões originais e acrescenta cinco,
totalizando dez, com aprovação de 80% e uma pergunta por tela.

| Aula | Questões | Assuntos |
| --- | --- | --- |
| Objetivos e perfil do investidor | 1 e 6 | Prazo, liquidez, capacidade financeira e distinção entre diagnóstico educacional e perfil de risco |
| Risco, retorno e diversificação | 2 e 7 | Concentração e limites da proteção diante da necessidade de liquidez |
| Renda fixa e títulos públicos | 3 e 8 | Venda antecipada e remuneração híbrida |
| Títulos bancários e comparação de resultados | 4 e 9 | Comparação no mesmo horizonte e cálculo da rentabilidade líquida |
| Fundos, ações e previdência: primeiros conceitos | 5 e 10 | Rentabilidade passada e classificação de PGBL e VGBL |

A questão 7 também retoma o conteúdo sobre o FGC da aula de títulos bancários.
As questões novas incluem explicações para a correção, e os valores da questão 9
são hipotéticos, sem representar alíquotas ou condições de uma aplicação real.

Para aplicar em outra instalação, selecione o banco do FinPath no SQL Server
Management Studio e execute `iniciante-modulo-5-quiz.sql` inteiro. A transação pode
ser reaplicada sem duplicar registros. Se houver conflito com questões ou
alternativas já cadastradas nas novas ordens, a atualização é interrompida.

Após fazer login, abra `/quiz.html?moduloId=1003` e atualize a página. São necessários
oito acertos em dez para aprovação. Como a API consulta o banco a cada abertura,
esta etapa não exige recompilação do frontend ou do backend.

## Quiz de Crédito e consumo consciente

`iniciante-modulo-6-quiz.sql` mantém as cinco questões originais e acrescenta cinco,
totalizando dez, com aprovação de 80% e uma pergunta por tela.

| Aula | Questões | Assuntos |
| --- | --- | --- |
| Consumo consciente e planejamento de compras | 1 e 6 | Sobreposição de parcelas e custo de oportunidade |
| Cartão de crédito e controle da fatura | 2 e 7 | Limite distinto da renda e saldo após pagamento parcial |
| Cheque especial, empréstimo e financiamento | 3 e 8 | Uso do limite e diferença entre empréstimo pessoal e financiamento |
| Custo Efetivo Total e comparação de propostas | 4 e 9 | Total dos pagamentos e comparação entre juros anunciados e CET |
| Renegociação de dívidas e prevenção a golpes | 5 e 10 | Conferência de cobranças e compatibilidade do acordo com o orçamento |

As questões novas têm quatro alternativas, uma resposta correta e uma explicação
para a correção. As situações numéricas são simulações educacionais.

Para aplicar em outra instalação, selecione o banco do FinPath no SQL Server
Management Studio e execute `iniciante-modulo-6-quiz.sql` inteiro. O script usa uma
transação e pode ser reaplicado sem duplicar perguntas ou alternativas. Conflitos
com registros existentes nas ordens de 6 a 10 interrompem a atualização.

Após fazer login, abra `/quiz.html?moduloId=1004` e atualize a página. São necessários
oito acertos em dez para aprovação. Como as questões são consultadas no banco a
cada abertura, esta atualização não exige recompilação ou reinício da API.

## Organização financeira pessoal

`iniciante-modulo-1-quiz.sql` mantém as cinco questões existentes e acrescenta cinco,
totalizando dez. Não altera a nota mínima de aprovação, os outros módulos, a avaliação
final da trilha ou as conclusões de aulas.

| Aula | Questões | Assuntos |
| --- | --- | --- |
| Receitas, despesas e saldo mensal | 1 e 6 | Resultado mensal e fluxo de caixa por data |
| Como montar e acompanhar um orçamento | 2 e 7 | Registro sem duplicação, necessidades e despesas variáveis |
| Patrimônio, ativos e passivos | 3 e 8 | Patrimônio líquido e liquidez |
| Endividamento e capacidade de pagamento | 4 e 9 | Custo da dívida e orçamento com novas parcelas |
| Metas financeiras e reserva de emergência | 5 e 10 | Gastos previsíveis, emergência e contribuição para uma meta |

Para aplicar em outra instalação, selecione o banco do FinPath no SQL Server
Management Studio e execute o arquivo inteiro. A atualização usa uma transação e
pode ser executada novamente sem duplicar as questões. As tentativas anteriores
mantêm as notas e os totais registrados na época.

Com a API rodando, abra `/quiz.html?moduloId=1` após fazer login. A página já usa a
quantidade recebida da API, mostra uma questão por vez e permite revisar as respostas
antes do envio. Com aprovação de 80%, são necessários oito acertos em dez questões.

O limite de dez questões vale para quizzes de módulo. A avaliação final da trilha
continua com suas 25 questões. Não há quizzes individuais por aula.
