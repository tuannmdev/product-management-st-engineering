import { db } from "@/testing/mocks/db";
import { server } from "@/testing/mocks/server";
import { renderApp, screen, waitFor, within } from "@/testing/test-utils";

const captureCreateRequests = () => {
  const keys: (string | null)[] = [];
  server.events.on("request:start", ({ request }) => {
    if (request.method === "POST" && new URL(request.url).pathname.endsWith("/products")) {
      keys.push(request.headers.get("Idempotency-Key"));
    }
  });
  return keys;
};

const fillBasics = async (
  user: Awaited<ReturnType<typeof renderApp>>["user"],
  name: string,
  categoryLabel: string,
) => {
  await user.type(screen.getByRole("textbox", { name: /^name/i }), name);
  await user.click(screen.getByRole("combobox", { name: /^category/i }));
  await user.click(await screen.findByRole("option", { name: categoryLabel }));
  const basePrice = screen.getByRole("spinbutton", { name: /^base price/i });
  await user.clear(basePrice);
  await user.type(basePrice, "350000");
};

describe("create product page", () => {
  afterEach(() => {
    server.events.removeAllListeners();
  });

  it("creates a draft product and opens it for editing", async () => {
    const keys = captureCreateRequests();
    const { user, router } = await renderApp("/app/products/new");
    await screen.findByRole("textbox", { name: /^name/i });

    await fillBasics(user, "Canvas Tote", "Accessories");
    expect(await screen.findByRole("textbox", { name: /^material/i })).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: /^material/i }), "Canvas");
    await user.click(screen.getByRole("button", { name: "Create product" }));

    expect(await screen.findByText("Product created")).toBeInTheDocument();
    const created = db.products.find((product) => product.slug === "canvas-tote");
    expect(created).toMatchObject({
      status: "Draft",
      basePrice: 350000,
      attributes: { material: "Canvas" },
    });
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/app/products/${created?.id}/edit`),
    );
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("shows a slug conflict returned by the server on the slug field", async () => {
    const { user } = await renderApp("/app/products/new");
    await screen.findByRole("textbox", { name: /^name/i });

    await fillBasics(user, "Leather Crossbody Bag", "Accessories");
    await user.click(screen.getByRole("button", { name: "Create product" }));

    const slugField = screen
      .getByRole("textbox", { name: /^slug/i })
      .closest(".MuiFormControl-root");
    expect(slugField).not.toBeNull();
    expect(
      await within(slugField as HTMLElement).findByText("A product with this slug already exists."),
    ).toBeInTheDocument();
    expect(db.products.filter((product) => product.slug === "leather-crossbody-bag")).toHaveLength(
      1,
    );
  });
});
