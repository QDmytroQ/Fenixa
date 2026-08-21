using MediatR;

namespace Study.Features.CardProgressRegistration
{
    public sealed record RegisterCardsProgressCommand(
        Guid UserId,
        IReadOnlyList<CardRegistrationInfo> Cards) : IRequest;

    public sealed record CardRegistrationInfo(Guid CardId, string ActiveLanguagePair);
}
