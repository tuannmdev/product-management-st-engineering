using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Api.Authentication;
using ProductCatalog.Api.Http;
using ProductCatalog.Application.Features.Categories;

namespace ProductCatalog.Api.Controllers;

[Route(ApiRoutes.Prefix + "/categories")]
public class CategoriesController(CategoryService categoryService) : ApiControllerBase
{
    private const string GetCategoryRouteName = "GetCategory";

    [HttpGet]
    [ProducesResponseType<IReadOnlyList<CategoryTreeNodeResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<CategoryTreeNodeResponse>>> GetTree(CancellationToken cancellationToken)
    {
        return Ok(await categoryService.GetTreeAsync(cancellationToken));
    }

    [HttpGet("{id:guid}", Name = GetCategoryRouteName)]
    [ProducesResponseType<CategoryResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<CategoryResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var category = await categoryService.GetAsync(id, cancellationToken);
        SetEntityTag(category.Version);
        return Ok(category);
    }

    [HttpGet("{id:guid}/attributes")]
    [ProducesResponseType<IReadOnlyList<CategoryAttributeResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<IReadOnlyList<CategoryAttributeResponse>>> GetAttributes(Guid id, CancellationToken cancellationToken)
    {
        return Ok(await categoryService.GetAttributesAsync(id, cancellationToken));
    }

    [HttpPost]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<CategoryResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    public async Task<ActionResult<CategoryResponse>> Create(SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        var category = await categoryService.CreateAsync(request, cancellationToken);
        SetEntityTag(category.Version);
        return CreatedAtRoute(GetCategoryRouteName, new { id = category.Id }, category);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<CategoryResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<ActionResult<CategoryResponse>> Update(
        Guid id,
        SaveCategoryRequest request,
        [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch,
        CancellationToken cancellationToken)
    {
        var category = await categoryService.UpdateAsync(id, request, ParseIfMatch(ifMatch), cancellationToken);
        SetEntityTag(category.Version);
        return Ok(category);
    }

    [HttpPut("{id:guid}/attributes")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<IReadOnlyList<CategoryAttributeResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<IReadOnlyList<CategoryAttributeResponse>>> SetAttributes(Guid id, SetCategoryAttributesRequest request, CancellationToken cancellationToken)
    {
        return Ok(await categoryService.SetAttributesAsync(id, request, cancellationToken));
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
        await categoryService.DeleteAsync(id, ParseIfMatch(ifMatch), cancellationToken);
        return NoContent();
    }
}
