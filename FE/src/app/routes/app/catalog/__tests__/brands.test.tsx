import { db } from "@/testing/mocks/db";
import { renderApp, screen, waitFor, within } from "@/testing/test-utils";

describe("brands page", () => {
  it("creates a brand with a generated slug", async () => {
    const { user } = await renderApp("/app/catalog/brands");
    await screen.findByText("Urban Loom");

    await user.click(screen.getByRole("button", { name: /new brand/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("textbox", { name: /^name/i }), "Saigon Thread");
    await user.click(within(dialog).getByRole("button", { name: "Create brand" }));

    expect(await screen.findByText("Brand created")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await screen.findByText("saigon-thread")).toBeInTheDocument();
    expect(db.brands.some((brand) => brand.slug === "saigon-thread")).toBe(true);
  });

  it("shows the server error next to the slug when it is already taken", async () => {
    const { user } = await renderApp("/app/catalog/brands");
    await screen.findByText("Urban Loom");

    await user.click(screen.getByRole("button", { name: /new brand/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("textbox", { name: /^name/i }), "Urban Loom Kids");
    await user.type(within(dialog).getByRole("textbox", { name: /^slug/i }), "urban-loom");
    await user.click(within(dialog).getByRole("button", { name: "Create brand" }));

    expect(
      await within(dialog).findByText("A brand with this slug already exists."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(db.brands.filter((brand) => brand.slug === "urban-loom")).toHaveLength(1);
  });
});
