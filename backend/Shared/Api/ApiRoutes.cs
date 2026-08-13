namespace Shared.Api;

public static class ApiRoutes
{
    public const string Version = "v1";

    public const string ContentBase = $"/api/{Version}/content";
    public const string StudyBase = $"/api/{Version}/study";
    public const string IdentityBase = $"/api/{Version}/identity";
    public const string ProfileBase = $"/api/{Version}/profile";
    public const string NotificationsBase = $"/api/{Version}/notifications";
}
