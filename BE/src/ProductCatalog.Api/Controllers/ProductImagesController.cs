using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Api.Authentication;
using ProductCatalog.Api.Http;
using ProductCatalog.Api.Models;
using ProductCatalog.Application.Features.Products;
using ProductCatalog.Application.Features.Products.Images;

namespace ProductCatalog.Api.Controllers;

[Route(ApiRoutes.Prefix + "/products/{productId:guid}/images")]
[Authorize(Policy = AuthorizationPolicies.Admin)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden, "application/problem+json")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
public class ProductImagesController(ProductImageService imageService) : ApiControllerBase
{
    private const long MultipartOverheadBytes = 64 * 1024;

    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(ProductImageRules.MaxFileSizeBytes + MultipartOverheadBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = ProductImageRules.MaxFileSizeBytes + MultipartOverheadBytes)]
    [ProducesResponseType<ProductImageResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status413PayloadTooLarge, "application/problem+json")]
    public async Task<ActionResult<ProductImageResponse>> Upload(Guid productId, [FromForm] UploadProductImageForm form, CancellationToken cancellationToken)
    {
        var file = form.File!;
        await using var stream = file.OpenReadStream();
        var image = await imageService.UploadAsync(productId, stream, file.Length, file.ContentType, cancellationToken);
        return CreatedAtRoute(ProductsController.GetProductRouteName, new { id = productId }, image);
    }

    [HttpPut("order")]
    [ProducesResponseType<IReadOnlyList<ProductImageResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ProductImageResponse>>> Reorder(Guid productId, ReorderImagesRequest request, CancellationToken cancellationToken)
    {
        return Ok(await imageService.ReorderAsync(productId, request, cancellationToken));
    }

    [HttpDelete("{imageId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid productId, Guid imageId, CancellationToken cancellationToken)
    {
        await imageService.DeleteAsync(productId, imageId, cancellationToken);
        return NoContent();
    }
}
