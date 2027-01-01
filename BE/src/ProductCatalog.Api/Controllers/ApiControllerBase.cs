using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Api.Http;
using ProductCatalog.Application.Common.Exceptions;

namespace ProductCatalog.Api.Controllers;

[ApiController]
[Produces("application/json")]
[ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized, "application/problem+json")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests, "application/problem+json")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status500InternalServerError, "application/problem+json")]
public abstract class ApiControllerBase : ControllerBase
{
    protected void SetEntityTag(uint version)
    {
        Response.Headers.ETag = EntityTagHeader.Format(version);
    }

    protected bool IsNotModified(uint version)
    {
        var header = Request.Headers.IfNoneMatch.ToString();
        return !string.IsNullOrWhiteSpace(header)
            && header.Split(',').Any(tag => EntityTagHeader.TryParse(tag, out var candidate) && candidate == version);
    }

    protected static uint ParseIfMatch(string? ifMatch)
    {
        if (string.IsNullOrWhiteSpace(ifMatch))
        {
            throw new PreconditionRequiredException("The If-Match header is required for this operation. Send the ETag returned by the latest GET.");
        }

        if (!EntityTagHeader.TryParse(ifMatch, out var version))
        {
            throw new PreconditionFailedException("The If-Match header is not a valid entity tag.");
        }

        return version;
    }
}
