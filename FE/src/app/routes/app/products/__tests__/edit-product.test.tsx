import { http, HttpResponse } from "msw";

import { queryKeys } from "@/lib/query-keys";
import { server } from "@/testing/mocks/server";
import { apiUrl, problem } from "@/testing/mocks/utils";
import { renderApp, screen, waitFor, within } from "@/testing/test-utils";
import type { ProductDetails } from "@/types/catalog";
import { ifMatch } from "@/utils/http-headers";

const PRODUCT_ID = "5f0c2a8e-3b1d-4c7a-9e21-6d4b8f0a1c35";
const CATEGORY_ID = "a3e9d7c1-52f4-4b8e-8a06-9c1f2e7b4d60";
const VARIANT_ID = "c81b4e2f-7a95-4d3c-b6e0-2f8a1d9c5e74";
const ATTRIBUTE_ID = "e47a9b3d-1c6f-4e2a-a8d5-7b0c3f9e1a26";

const createProduct = (): ProductDetails => ({
  id: PRODUCT_ID,
  name: "Trail Runner",
  slug: "trail-runner",
  description: null,
  categoryId: CATEGORY_ID,
  categoryName: "Shoes",
  brandId: null,
  brandName: null,
  status: "Draft",
  basePrice: 1200000,
  currency: "VND",
  attributes: {},
  variants: [
    {
      id: VARIANT_ID,
      productId: PRODUCT_ID,
      sku: "TR-001",
      price: 1200000,
      stockQuantity: 5,
      options: {},
      updatedAt: "2027-01-01T00:00:00Z",
      version: 1,
    },
  ],
  images: [],
  createdAt: "2027-01-01T00:00:00Z",
  updatedAt: "2027-01-01T00:00:00Z",
  version: 10,
});

const setupCatalog = () => {
  const state = { product: createProduct(), ifMatchReceived: [] as string[] };

  server.use(
    http.get(apiUrl("/categories"), () =>
      HttpResponse.json([
        {
          id: CATEGORY_ID,
          name: "Shoes",
          slug: "shoes",
          parentId: null,
          version: 1,
          children: [],
        },
      ]),
    ),
    http.get(apiUrl("/categories/:id/attributes"), () =>
      HttpResponse.json([
        {
          attributeDefinitionId: ATTRIBUTE_ID,
          code: "material",
          name: "Material",
          dataType: "Text",
          allowedValues: [],
          isVariantAxis: false,
          isRequired: false,
          displayOrder: 0,
        },
      ]),
    ),
    http.get(apiUrl("/brands"), () => HttpResponse.json([])),
    http.get(apiUrl("/products/:id"), () => HttpResponse.json(state.product)),
    http.patch(apiUrl("/products/:id/status"), async ({ request }) => {
      const { status } = (await request.json()) as { status: ProductDetails["status"] };
      state.product = { ...state.product, status, version: state.product.version + 1 };
      return HttpResponse.json(state.product);
    }),
    http.put(apiUrl("/products/:id"), async ({ request }) => {
      const ifMatch = request.headers.get("If-Match") ?? "";
      state.ifMatchReceived.push(ifMatch);
      if (ifMatch !== `"${state.product.version}"`) {
        return problem(412, "Precondition Failed");
      }
      const body = (await request.json()) as { name: string };
      state.product = { ...state.product, name: body.name, version: state.product.version + 1 };
      return HttpResponse.json(state.product);
    }),
  );

  return state;
};

const nameField = () => screen.getByRole("textbox", { name: /^name/i });
const statusButton = () => screen.getByRole("button", { name: "Change status" });

describe("edit product page", () => {
  it("disables status changes while the form has unsaved changes", async () => {
    setupCatalog();
    const { user } = await renderApp(`/app/products/${PRODUCT_ID}/edit`);

    expect(await screen.findByDisplayValue("Trail Runner")).toBeInTheDocument();
    expect(statusButton()).toBeEnabled();

    await user.type(nameField(), " Pro");

    expect(statusButton()).toBeDisabled();
  });

  it("reloads the form after a status change when nothing is being edited", async () => {
    const state = setupCatalog();
    const { user } = await renderApp(`/app/products/${PRODUCT_ID}/edit`);
    await screen.findByDisplayValue("Trail Runner");

    await user.click(statusButton());
    await user.click(await screen.findByRole("menuitem", { name: /activate/i }));

    await waitFor(() => expect(state.product.status).toBe("Active"));
    expect(await screen.findByText("Product is now active")).toBeInTheDocument();
    expect(nameField()).toHaveValue("Trail Runner");
    expect(screen.queryByText(/updated after you started editing/i)).not.toBeInTheDocument();
  });

  it("keeps unsaved input when a newer version arrives and reports a conflict on save", async () => {
    const state = setupCatalog();
    const { user, queryClient } = await renderApp(`/app/products/${PRODUCT_ID}/edit`);
    await screen.findByDisplayValue("Trail Runner");

    await user.clear(nameField());
    await user.type(nameField(), "Trail Runner Pro");

    state.product = { ...state.product, name: "Renamed elsewhere", version: 11 };
    await queryClient.refetchQueries({ queryKey: queryKeys.products.detail(PRODUCT_ID) });

    expect(await screen.findByText(/updated after you started editing/i)).toBeInTheDocument();
    expect(nameField()).toHaveValue("Trail Runner Pro");

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/changed by someone else/i)).toBeInTheDocument();
    expect(state.ifMatchReceived).toEqual([ifMatch(10)["If-Match"]]);
    expect(state.product.name).toBe("Renamed elsewhere");

    await user.click(within(dialog).getByRole("button", { name: "Reload latest" }));

    await waitFor(() => expect(nameField()).toHaveValue("Renamed elsewhere"));
    expect(screen.queryByText(/updated after you started editing/i)).not.toBeInTheDocument();
    expect(statusButton()).toBeEnabled();
  });
});
