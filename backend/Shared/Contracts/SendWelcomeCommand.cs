using MediatR;

namespace Shared.Contracts
{
    public record SendWelcomeCommand(
        string Email,
        string Username) : IRequest;
}
