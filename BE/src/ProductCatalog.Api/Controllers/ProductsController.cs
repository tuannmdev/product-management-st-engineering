using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Api.Authentication;
using ProductCatalog.Api.Http;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Common.Idempotency;
using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.Api.Controllers;

[Route(ApiRoutes.Prefix + "/products")]
public class ProductsController(ProductService productService, IdempotencyService idempotencyService) : ApiControllerBase
{
    public const string GetProductRouteName = "GetProduct";

    [HttpGet]
    [ProducesResponseType<PagedResult<ProductListItemResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<ProductListItemResponse>>> List([FromQuery] ProductListQuery query, CancellationToken cancellationToken)
    {
        return Ok(await productService.ListAsync(query, cancellationToken));
    }

    [HttpGet("{id:guid}", Name = GetProductRouteName)]
    [ProducesResponseType<ProductDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status304NotModified)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<ProductDetailsResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var product = await productService.GetAsync(id, cancellationToken);
        SetEntityTag(product.Version);
        return IsNotModified(product.Version) ? StatusCode(StatusCodes.Status304NotModified) : Ok(product);
    }

    [HttpGet("by-slug/{slug}")]
    [ProducesResponseType<ProductDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<ProductDetailsResponse>> GetBySlug(string slug, CancellationToken cancellationToken)
    {
        var product = await productService.GetBySlugAsync(slug, cancellationToken);
        SetEntityTag(product.Version);
        return Ok(product);
    }

    [HttpPost]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<ProductDetailsResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity, "application/problem+json")]
    public async Task<ActionResult<ProductDetailsResponse>> Create(
        CreateProductRequest request,
        [FromHeader(Name = ApiHeaders.IdempotencyKey)] string? idempotencyKey,
        CancellationToken cancellationToken)
    {
        var result = await idempotencyService.ExecuteAsync(
            idempotencyKey,
            "products:create",
            request,
            StatusCodes.Status201Created,
            token => productService.CreateAsync(request, token),
            cancellationToken);

        if (result.IsReplay)
        {
            Response.Headers[ApiHeaders.IdempotentReplayed] = "true";
        }

        SetEntityTag(result.Value.Version);
        return CreatedAtRoute(GetProductRouteName, new { id = result.Value.Id }, result.Value);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<ProductDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<ActionResult<ProductDetailsResponse>> Update(
        Guid id,
        UpdateProductRequest request,
        [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch,
        CancellationToken cancellationToken)
    {
        var product = await productService.UpdateAsync(id, request, ParseIfMatch(ifMatch), cancellationToken);
        SetEntityTag(product.Version);
        return Ok(product);
    }

    [HttpPatch("{id:guid}/status")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<ProductDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<ActionResult<ProductDetailsResponse>> ChangeStatus(
        Guid id,
        ChangeProductStatusRequest request,
        [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch,
        CancellationToken cancellationToken)
    {
        var product = await productService.ChangeStatusAsync(id, request, ParseIfMatch(ifMatch), cancellationToken);
        SetEntityTag(product.Version);
        return Ok(product);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<IActionResult> Delete(Guid id, [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch, CancellationToken cancellationToken)
    {
        await productService.DeleteAsync(id, ParseIfMatch(ifMatch), cancellationToken);
        return NoContent();
    }
}
