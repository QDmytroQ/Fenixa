using Scriban;
using Notifications.Domain;
using System.Threading.Tasks;

public class ScribanTemplateRenderer : ITemplateRenderer
{
    public async Task<string> RenderAsync<TModel>(string templatePath, TModel model)
    {
        // Перевіряємо чи існує файл, щоб дати зрозумілу помилку
        if (!File.Exists(templatePath))
        {
            throw new FileNotFoundException($"Шаблон не знайдено за шляхом: {templatePath}");
        }

        var templateContent = await File.ReadAllTextAsync(templatePath);
        var template = Template.Parse(templateContent);

        return await template.RenderAsync(model);
    }
}