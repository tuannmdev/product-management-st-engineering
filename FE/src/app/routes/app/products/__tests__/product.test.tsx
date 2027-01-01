import { db } from "@/testing/mocks/db";
import { server } from "@/testing/mocks/server";
import { renderApp, screen, waitFor, within } from "@/testing/test-utils";

const TEE_ID = "8e4f5061-7283-4d94-9ea5-c6d7e8f90a01";
const BAG_ID = "8e4f5061-7283-4d94-9ea5-c6d7e8f90a03";

const variantRow = (sku: string) => {
  const row = screen.getByText(sku).closest("tr");
  if (!row) {
    throw new Error(`No row for ${sku}`);
  }
  return within(row);
};

const captureIdempotencyKeys = () => {
  const keys: (string | null)[] = [];
  server.events.on("request:start", ({ request }) => {
    if (request.url.includes("/stock-adjustments")) {
      keys.push(request.headers.get("Idempotency-Key"));
    }
  });
  return keys;
};

describe("product details page", () => {
  afterEach(() => {
    server.events.removeAllListeners();
  });

  it("adjusts stock with an idempotency key", async () => {
    const keys = captureIdempotencyKeys();
    const { user } = await renderApp(`/app/products/${TEE_ID}`);
    await screen.findByText("TEE-CREW-M-BLACK");
    expect(variantRow("TEE-CREW-M-BLACK").getByText("24")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Adjust stock of TEE-CREW-M-BLACK" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("spinbutton", { name: /quantity/i }), "5");
    await user.click(within(dialog).getByRole("button", { name: "Apply adjustment" }));

    await waitFor(() => expect(variantRow("TEE-CREW-M-BLACK").getByText("29")).toBeInTheDocument());
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(db.products.find((product) => product.id === TEE_ID)?.variants[0].stockQuantity).toBe(
      29,
    );
  });

  it("does not offer activation for a product without variants", async () => {
    const { user } = await renderApp(`/app/products/${BAG_ID}`);
    await screen.findByRole("heading", { name: "Leather Crossbody Bag" });

    await user.click(screen.getByRole("button", { name: "Change status" }));

    expect(
      await screen.findByRole("menuitem", { name: "Activate (needs a variant)" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("archives a product after confirmation", async () => {
    const { user } = await renderApp(`/app/products/${TEE_ID}`);
    await screen.findByText("TEE-CREW-M-BLACK");

    await user.click(screen.getByRole("button", { name: "Change status" }));
    await user.click(await screen.findByRole("menuitem", { name: "Archive" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Archive" }));

    expect(await screen.findByText("Product is now archived")).toBeInTheDocument();
    expect(db.products.find((product) => product.id === TEE_ID)?.status).toBe("Archived");
  });
});
