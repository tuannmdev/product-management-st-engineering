import { db } from "@/testing/mocks/db";
import { renderApp, screen, waitFor, within } from "@/testing/test-utils";

const T_SHIRTS_ID = "7d3e4f50-6172-4c83-8d94-b5c6d7e8f902";

describe("products page", () => {
  it("narrows the list by the status in the URL", async () => {
    await renderApp("/app/products?status=Draft");

    expect(await screen.findByText("Leather Crossbody Bag")).toBeInTheDocument();
    expect(screen.queryByText("Essential Crew Neck Tee")).not.toBeInTheDocument();
    expect(screen.queryByText("Canvas Low-Top Sneakers")).not.toBeInTheDocument();
  });

  it("finds products by variant SKU", async () => {
    const { user, router } = await renderApp("/app/products");
    expect(await screen.findByText("Essential Crew Neck Tee")).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Search" }), "SNK-CANVAS");

    await waitFor(() => expect(router.state.location.search).toContain("search=SNK-CANVAS"));
    await waitFor(() =>
      expect(screen.queryByText("Essential Crew Neck Tee")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Canvas Low-Top Sneakers")).toBeInTheDocument();
  });

  it("filters by a variant attribute from the URL", async () => {
    await renderApp(`/app/products?categoryId=${T_SHIRTS_ID}&attributes[color]=Navy`);

    expect(await screen.findByText("Heritage Oxford Tee")).toBeInTheDocument();
    expect(screen.queryByText("Essential Crew Neck Tee")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Color" })).toHaveTextContent("Navy");
  });

  it("shows the server message for an invalid attribute filter", async () => {
    await renderApp(`/app/products?categoryId=${T_SHIRTS_ID}&attributes[color]=Purple`);

    expect(await screen.findByText("Unable to load products")).toBeInTheDocument();
    expect(screen.getByText("'Purple' is not a valid value for 'Color'.")).toBeInTheDocument();
  });

  it("applies and clears attribute filters for the selected category", async () => {
    const { user, router } = await renderApp(`/app/products?categoryId=${T_SHIRTS_ID}`);
    expect(await screen.findByText("Heritage Oxford Tee")).toBeInTheDocument();

    await user.click(await screen.findByRole("combobox", { name: "Sustainable material" }));
    await user.click(await screen.findByRole("option", { name: "Yes" }));

    await waitFor(() =>
      expect(decodeURIComponent(router.state.location.search)).toContain(
        "attributes[sustainable]=true",
      ),
    );
    await waitFor(() => expect(screen.queryByText("Heritage Oxford Tee")).not.toBeInTheDocument());
    expect(screen.getByText("Essential Crew Neck Tee")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear" }));

    await waitFor(() => expect(router.state.location.search).toBe(""));
    await waitFor(() =>
      expect(
        screen.queryByRole("combobox", { name: "Sustainable material" }),
      ).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("Heritage Oxford Tee")).toBeInTheDocument();
  });

  it("hides write actions from viewers", async () => {
    await renderApp("/app/products", { user: "viewer" });
    expect(await screen.findByText("Essential Crew Neck Tee")).toBeInTheDocument();

    expect(screen.queryByRole("link", { name: /new product/i })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Edit Essential Crew Neck Tee" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Essential Crew Neck Tee" })).toBeInTheDocument();
  });

  it("deletes a product after confirmation", async () => {
    const { user } = await renderApp("/app/products");
    await screen.findByText("Leather Crossbody Bag");

    await user.click(screen.getByRole("button", { name: "Delete Leather Crossbody Bag" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole("link", { name: "Leather Crossbody Bag" })).not.toBeInTheDocument(),
    );
    expect(db.products.some((product) => product.slug === "leather-crossbody-bag")).toBe(false);
  });
});
