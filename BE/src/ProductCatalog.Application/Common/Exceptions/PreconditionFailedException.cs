namespace ProductCatalog.Application.Common.Exceptions;

public class PreconditionFailedException : Exception
{
    public PreconditionFailedException(string message)
        : base(message)
    {
    }
}
