using BergamotTranslatorSharp;
using Microsoft.Extensions.Hosting;

public interface ILocalTranslator
{
    string TranslateToEnglish(string text, string sourceLang);
}

public sealed class BergamotLocalTranslator : ILocalTranslator, IDisposable
{
    private readonly Dictionary<string, (BlockingService Service, object Lock)> _engines = new();

    public BergamotLocalTranslator(IHostEnvironment env)
    {
        var modelsRoot = Path.Combine(env.ContentRootPath, "models");
        if (!Directory.Exists(modelsRoot))
            return;

        // Знаходимо всі папки з config.yml (наприклад, uk-en, de-en)
        foreach (var dir in Directory.GetDirectories(modelsRoot))
        {
            var configPath = Path.Combine(dir, "config.yml");
            if (File.Exists(configPath))
            {
                var direction = Path.GetFileName(dir).ToLowerInvariant();
                _engines[direction] = (new BlockingService(configPath), new object());
            }
        }
    }

    public string TranslateToEnglish(string text, string sourceLang)
    {
        var lang = sourceLang.Trim().ToLowerInvariant();
        if (lang == "en" || string.IsNullOrWhiteSpace(text))
            return text;

        if (!_engines.TryGetValue($"{lang}-en", out var engine))
            throw new NotSupportedException($"Модель для мови '{lang}' не знайдена.");

        lock (engine.Lock)
        {
            return engine.Service.Translate(text);
        }
    }

    public void Dispose()
    {
        foreach (var entry in _engines.Values)
            entry.Service.Dispose();

        _engines.Clear();
    }
}