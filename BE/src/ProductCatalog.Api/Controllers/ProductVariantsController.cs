using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Api.Authentication;
using ProductCatalog.Api.Http;
using ProductCatalog.Application.Common.Idempotency;
using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.Api.Controllers;

[Route(ApiRoutes.Prefix + "/products/{productId:guid}/variants")]
[Authorize(Policy = AuthorizationPolicies.Admin)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden, "application/problem+json")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
public class ProductVariantsController(ProductVariantService variantService, IdempotencyService idempotencyService) : ApiControllerBase
{
    [HttpPost]
    [ProducesResponseType<ProductVariantResponse>(StatusCodes.Status201Created)]
    public async Task<ActionResult<ProductVariantResponse>> Create(Guid productId, CreateVariantRequest request, CancellationToken cancellationToken)
    {
        var variant = await variantService.CreateAsync(productId, request, cancellationToken);
        SetEntityTag(variant.Version);
        return CreatedAtRoute(ProductsController.GetProductRouteName, new { id = productId }, variant);
    }

    [HttpPut("{variantId:guid}")]
    [ProducesResponseType<ProductVariantResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<ActionResult<ProductVariantResponse>> Update(
        Guid productId,
        Guid variantId,
        UpdateVariantRequest request,
        [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch,
        CancellationToken cancellationToken)
    {
        var variant = await variantService.UpdateAsync(productId, variantId, request, ParseIfMatch(ifMatch), cancellationToken);
        SetEntityTag(variant.Version);
        return Ok(variant);
    }

    [HttpDelete("{variantId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<IActionResult> Delete(Guid productId, Guid variantId, [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch, CancellationToken cancellationToken)
    {
        await variantService.DeleteAsync(productId, variantId, ParseIfMatch(ifMatch), cancellationToken);
        return NoContent();
    }

    [HttpPost("{variantId:guid}/stock-adjustments")]
    [ProducesResponseType<ProductVariantResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity, "application/problem+json")]
    public async Task<ActionResult<ProductVariantResponse>> AdjustStock(
        Guid productId,
        Guid variantId,
        AdjustStockRequest request,
        [FromHeader(Name = ApiHeaders.IdempotencyKey)] string? idempotencyKey,
        CancellationToken cancellationToken)
    {
        var result = await idempotencyService.ExecuteAsync(
            idempotencyKey,
            $"variants:{variantId}:stock",
            request,
            StatusCodes.Status200OK,
            token => variantService.AdjustStockAsync(productId, variantId, request, token),
            cancellationToken);

        if (result.IsReplay)
        {
            Response.Headers[ApiHeaders.IdempotentReplayed] = "true";
        }

        SetEntityTag(result.Value.Version);
        return Ok(result.Value);
    }
}
