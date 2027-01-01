using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProductCatalog.Api.Authentication;
using ProductCatalog.Api.Http;
using ProductCatalog.Application.Features.AttributeDefinitions;

namespace ProductCatalog.Api.Controllers;

[Route(ApiRoutes.Prefix + "/attribute-definitions")]
public class AttributeDefinitionsController(AttributeDefinitionService attributeDefinitionService) : ApiControllerBase
{
    private const string GetAttributeDefinitionRouteName = "GetAttributeDefinition";

    [HttpGet]
    [ProducesResponseType<IReadOnlyList<AttributeDefinitionResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AttributeDefinitionResponse>>> List(CancellationToken cancellationToken)
    {
        return Ok(await attributeDefinitionService.ListAsync(cancellationToken));
    }

    [HttpGet("{id:guid}", Name = GetAttributeDefinitionRouteName)]
    [ProducesResponseType<AttributeDefinitionResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<AttributeDefinitionResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var definition = await attributeDefinitionService.GetAsync(id, cancellationToken);
        SetEntityTag(definition.Version);
        return Ok(definition);
    }

    [HttpPost]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<AttributeDefinitionResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    public async Task<ActionResult<AttributeDefinitionResponse>> Create(CreateAttributeDefinitionRequest request, CancellationToken cancellationToken)
    {
        var definition = await attributeDefinitionService.CreateAsync(request, cancellationToken);
        SetEntityTag(definition.Version);
        return CreatedAtRoute(GetAttributeDefinitionRouteName, new { id = definition.Id }, definition);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.Admin)]
    [ProducesResponseType<AttributeDefinitionResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status412PreconditionFailed, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status428PreconditionRequired, "application/problem+json")]
    public async Task<ActionResult<AttributeDefinitionResponse>> Update(
        Guid id,
        UpdateAttributeDefinitionRequest request,
        [FromHeader(Name = ApiHeaders.IfMatch)] string? ifMatch,
        CancellationToken cancellationToken)
    {
        var definition = await attributeDefinitionService.UpdateAsync(id, request, ParseIfMatch(ifMatch), cancellationToken);
        SetEntityTag(definition.Version);
        return Ok(definition);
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
        await attributeDefinitionService.DeleteAsync(id, ParseIfMatch(ifMatch), cancellationToken);
        return NoContent();
    }
}
