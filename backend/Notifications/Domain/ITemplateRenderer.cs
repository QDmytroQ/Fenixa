using System;
using System.Collections.Generic;
using System.Text;

namespace Notifications.Domain
{
    public interface ITemplateRenderer
    {
        Task<string> RenderAsync<TModel>(string templatePath, TModel model);
    }
}
