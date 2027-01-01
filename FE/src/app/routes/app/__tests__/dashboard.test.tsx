import { renderApp, screen, within } from "@/testing/test-utils";

const card = async (title: string) => {
  const heading = await screen.findByRole("heading", { name: title });
  const element = heading.closest(".MuiCard-root");
  if (!(element instanceof HTMLElement)) {
    throw new Error(`No card found for ${title}`);
  }
  return within(element);
};

describe("dashboard", () => {
  it("summarises products by status and the catalog setup", async () => {
    await renderApp("/app");

    expect(await (await card("Total products")).findByText("4")).toBeInTheDocument();
    expect(await (await card("Active")).findByText("2")).toBeInTheDocument();

    const draft = await card("Draft");
    expect(await draft.findByText("1")).toBeInTheDocument();
    expect(draft.getByText("1 archived")).toBeInTheDocument();

    const catalog = await card("Catalog setup");
    expect(await catalog.findByRole("link", { name: /categories\s*5/i })).toBeInTheDocument();
    expect(await catalog.findByRole("link", { name: /brands\s*3/i })).toBeInTheDocument();
    expect(await catalog.findByRole("link", { name: /attributes\s*5/i })).toBeInTheDocument();
  });

  it("links the status cards to the filtered product list", async () => {
    await renderApp("/app");

    expect(await screen.findByRole("link", { name: "View draft products" })).toHaveAttribute(
      "href",
      "/app/products?status=Draft",
    );
  });
});
