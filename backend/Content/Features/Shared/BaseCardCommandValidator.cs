using FluentValidation;

namespace Content.Features.Shared;

public abstract class BaseCardCommandValidator<TCommand> : AbstractValidator<TCommand>
    where TCommand : ICardCommand
{
    public const int FrontTextMaxLength = 120;
    public const int BackTextMaxLength = 120;
    public const int ContextExampleMaxLength = 200;
    public const int ImageUrlMaxLength = 2048;
    public const int TagNameMaxLength = 30;
    public const int MaxTagsPerCard = 5;

    protected BaseCardCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.DeckId).NotEmpty();

        RuleFor(x => x.ContextExample)
            .MaximumLength(ContextExampleMaxLength);

        When(x => !string.IsNullOrWhiteSpace(x.ImageUrl), () =>
        {
            RuleFor(x => x.ImageUrl!)
                .MaximumLength(ImageUrlMaxLength)
                .Must(BeValidHttpOrHttpsUrl)
                .WithMessage("ImageUrl must be a valid HTTP or HTTPS URL.");
        });

        RuleFor(x => x.TagNames)
            .Must(tags => tags == null || tags.Count <= MaxTagsPerCard)
            .WithMessage("A card cannot have more than 5 tags.");

        RuleForEach(x => x.TagNames)
            .NotEmpty()
            .MaximumLength(TagNameMaxLength);

        RuleFor(x => x.TagNames)
            .Must(tags =>
                tags == null ||
                tags.Select(t => t.Trim())
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .Count() == tags.Count)
            .WithMessage("Tag names must be unique within the request.");
    }

    private static bool BeValidHttpOrHttpsUrl(string url) =>
        Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
}
