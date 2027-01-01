using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using ProductCatalog.Api.Filters;

namespace ProductCatalog.Api.ErrorHandling;

public static class InvalidModelStateResponseFactory
{
    private const string JsonPathRoot = "$.";

    public static IActionResult Create(ActionContext context)
    {
        var httpContext = context.HttpContext;
        var problemDetailsFactory = httpContext.RequestServices.GetRequiredService<ProblemDetailsFactory>();

        if (IsPayloadTooLarge(httpContext))
        {
            var problem = problemDetailsFactory.CreateProblemDetails(
                httpContext,
                StatusCodes.Status413PayloadTooLarge,
                "Payload too large",
                detail: "The request body exceeds the maximum allowed size.");
            problem.Extensions["code"] = "payload_too_large";
            return new ObjectResult(problem) { StatusCode = StatusCodes.Status413PayloadTooLarge };
        }

        var validationProblem = problemDetailsFactory.CreateValidationProblemDetails(httpContext, context.ModelState, StatusCodes.Status400BadRequest);
        var errors = validationProblem.Errors
            .GroupBy(entry => NormalizeKey(entry.Key))
            .ToDictionary(group => group.Key, group => group.SelectMany(entry => entry.Value).ToArray());
        validationProblem.Errors.Clear();
        foreach (var (key, messages) in errors)
        {
            validationProblem.Errors[key] = messages;
        }

        return new BadRequestObjectResult(validationProblem);
    }

    private static string NormalizeKey(string key)
    {
        var trimmed = key.StartsWith(JsonPathRoot, StringComparison.Ordinal) ? key[JsonPathRoot.Length..] : key;
        return PropertyPathFormatter.ToCamelCase(trimmed);
    }

    private static bool IsPayloadTooLarge(HttpContext httpContext)
    {
        var limit = httpContext.Features.Get<IHttpMaxRequestBodySizeFeature>()?.MaxRequestBodySize;
        var length = httpContext.Request.ContentLength;
        return limit is not null && length is not null && length > limit;
    }
}
