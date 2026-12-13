using MediatR;
using Shared.OperationResults;

namespace Profile.Features.LanguagePairs;

public sealed record LanguagePairResponse(
    Guid Id,
    string LearningLanguage,
    string TranslationLanguage);

public sealed record LanguagePairsResponse(
    string ActiveLanguagePair,
    string AppLanguage,
    IReadOnlyList<LanguagePairResponse> Items);

public sealed record GetLanguagePairsQuery(Guid UserId) : IRequest<Result<LanguagePairsResponse>>;

public sealed record CreateLanguagePairCommand(
    Guid UserId,
    string LearningLanguage,
    string TranslationLanguage) : IRequest<Result<LanguagePairsResponse>>;

public sealed record SetCurrentLanguagePairCommand(
    Guid UserId,
    Guid LanguagePairId) : IRequest<Result<LanguagePairsResponse>>;
