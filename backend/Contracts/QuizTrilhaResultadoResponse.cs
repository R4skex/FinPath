namespace FinPath.Api.Contracts;

public record CorrecaoQuestaoTrilhaResponse(
    int QuestaoTentativaId,
    int Ordem,
    string ModuloTitulo,
    string Enunciado,
    string RespostaEscolhida,
    string RespostaCorreta,
    bool Correta,
    string Explicacao
);

public record QuizTrilhaResultadoResponse(
    int TentativaId,
    int QuizTrilhaId,
    string Titulo,
    int Acertos,
    int TotalQuestoes,
    decimal Percentual,
    int PercentualAprovacao,
    bool Aprovado,
    DateTime ConcluidoEm,
    List<CorrecaoQuestaoTrilhaResponse> Questoes
);