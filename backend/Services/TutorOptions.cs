namespace FinPath.Api.Services;

public sealed class TutorOptions
{
    public const string SectionName = "Tutor";

    public bool Habilitado { get; set; }

    public string Modelo { get; set; } = "qwen2.5:1.5b";
}
