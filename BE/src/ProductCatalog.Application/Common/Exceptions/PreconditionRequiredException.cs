namespace ProductCatalog.Application.Common.Exceptions;

public class PreconditionRequiredException : Exception
{
    public PreconditionRequiredException(string message)
        : base(message)
    {
    }
}
