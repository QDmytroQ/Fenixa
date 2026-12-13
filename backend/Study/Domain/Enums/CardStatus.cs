using System.Text.Json.Serialization;

namespace Study.Domain.Enums;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum CardStatus
{
    New = 0,
    Learning = 1,
    Review = 2,
    Relearning = 3
}
