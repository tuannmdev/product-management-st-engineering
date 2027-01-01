using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Api.Authentication;
using ProductCatalog.Api.Http;
using ProductCatalog.Application.Features.Brands;

namespace ProductCatalog.Api.Controllers;

[Route(ApiRoutes.Prefix + "/brands")]
public class BrandsController(BrandService brandService) : ApiControllerBase
{
    private const string GetBrandRouteName = "GetBrand";

    [HttpGet]
    [ProducesResponseType<IReadOnlyList<BrandResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BrandResponse>>> List(CancellationToken cancellationToken)
    {
        return Ok(await brandService.ListAsync(cancellationToken));
    }

    [HttpGet("{id:guid}", Name = GetBrandRouteName)]
    [ProducesResponseType<BrandResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<BrandResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var brand = await brandService.GetAsync(id, cancellationToken);
        SetEntityTag(brand.Version);
        return Ok(brand);
    }

    [HttpPost]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<BrandResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    public async Task<ActionResult<BrandResponse>> Create(SaveBrandRequest request, CancellationToken cancellationToken)
    {
        var brand = await brandService.CreateAsync(request, cancellationToken);
        SetEntityTag(brand.Version);
        return CreatedAtRoute(GetBrandRouteName, new { id = brand.Id }, brand);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<BrandResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<ActionResult<BrandResponse>> Update(
        Guid id,
        SaveBrandRequest request,
        [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch,
        CancellationToken cancellationToken)
    {
        var brand = await brandService.UpdateAsync(id, request, ParseIfMatch(ifMatch), cancellationToken);
        SetEntityTag(brand.Version);
        return Ok(brand);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<IActionResult> Delete(Guid id, [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch, CancellationToken cancellationToken)
    {
        await brandService.DeleteAsync(id, ParseIfMatch(ifMatch), cancellationToken);
        return NoContent();
    }
}
