using FluentValidation;

namespace Study.Features.GetStudySession;

public sealed class GetStudySessionQueryValidator : AbstractValidator<GetStudySessionQuery>
{
    public GetStudySessionQueryValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.ActiveLanguagePair).NotEmpty().MaximumLength(16);
        RuleFor(x => x.MaxCards).InclusiveBetween(1, 12);
    }
}
