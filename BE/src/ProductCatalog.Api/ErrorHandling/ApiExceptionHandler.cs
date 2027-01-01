using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Domain.Exceptions;

namespace ProductCatalog.Api.ErrorHandling;

public class ApiExceptionHandler(IProblemDetailsService problemDetailsService, ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    private const string CodeExtension = "code";
    private const string ErrorsExtension = "errors";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var problem = CreateProblem(exception);
        var status = problem.Status ?? StatusCodes.Status500InternalServerError;

        if (status >= StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled exception while processing {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);
        }
        else
        {
            logger.LogInformation("Request {Method} {Path} failed with {StatusCode}: {Message}", httpContext.Request.Method, httpContext.Request.Path, status, exception.Message);
        }

        httpContext.Response.StatusCode = status;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails = problem,
            Exception = exception
        });
    }

    private static ProblemDetails CreateProblem(Exception exception)
    {
        return exception switch
        {
            RequestValidationException validation => new ValidationProblemDetails(validation.Errors.ToDictionary(e => e.Key, e => e.Value))
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "One or more validation errors occurred."
            },
            UniqueConstraintViolationException unique => CreateUniqueViolation(unique),
            ConflictException conflict => Create(StatusCodes.Status409Conflict, "Conflict", conflict.Message, conflict.Code),
            DomainException domain => Create(StatusCodes.Status409Conflict, "Business rule violation", domain.Message, domain.Code),
            NotFoundException notFound => Create(StatusCodes.Status404NotFound, "Resource not found", notFound.Message, "not_found"),
            PreconditionFailedException failed => Create(StatusCodes.Status412PreconditionFailed, "Precondition failed", failed.Message, "precondition_failed"),
            PreconditionRequiredException required => Create(StatusCodes.Status428PreconditionRequired, "Precondition required", required.Message, "precondition_required"),
            IdempotencyKeyReuseException reuse => Create(StatusCodes.Status422UnprocessableEntity, "Idempotency key reused", reuse.Message, "idempotency_key_reused"),
            UnauthorizedException unauthorized => Create(StatusCodes.Status401Unauthorized, "Unauthorized", unauthorized.Message, "unauthorized"),
            BadHttpRequestException badRequest => Create(badRequest.StatusCode, "Bad request", badRequest.Message, "bad_request"),
            _ => Create(StatusCodes.Status500InternalServerError, "An unexpected error occurred.", null, "internal_error")
        };
    }

    private static ProblemDetails CreateUniqueViolation(UniqueConstraintViolationException exception)
    {
        var (field, message) = UniqueConstraintMessages.Describe(exception.ConstraintName);
        var problem = Create(StatusCodes.Status409Conflict, "Conflict", message, exception.Code);

        if (field is not null)
        {
            problem.Extensions[ErrorsExtension] = new Dictionary<string, string[]> { [field] = [message] };
        }

        return problem;
    }

    private static ProblemDetails Create(int status, string title, string? detail, string code)
    {
        var problem = new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = detail
        };
        problem.Extensions[CodeExtension] = code;
        return problem;
    }
}
