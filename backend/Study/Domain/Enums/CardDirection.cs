using System;
using System.Collections.Generic;
using System.Text;
using System.Text.Json.Serialization;

namespace Study.Domain.Enums
{
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public enum CardDirection
    {
        FrontToBack = 0, 
        BackToFront = 1  
    }
}
