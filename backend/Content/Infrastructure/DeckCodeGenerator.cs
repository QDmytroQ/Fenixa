using System.Security.Cryptography;

public static class DeckCodeGenerator
{
    private const string Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    public static string Generate(int length = 8)
    {
        return RandomNumberGenerator.GetString(Chars, length);
    }
}
