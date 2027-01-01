import { renderApp, screen, waitFor } from "@/testing/test-utils";

describe("Login route", () => {
  it("redirects anonymous users to the login page and keeps the target path", async () => {
    const { router } = await renderApp("/app?ref=email", { user: null });

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/auth/login");
    expect(router.state.location.search).toBe(
      `?redirectTo=${encodeURIComponent("/app?ref=email")}`,
    );
  });

  it("validates required fields on the client", async () => {
    const { user } = await renderApp("/auth/login", { user: null });

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("shows an error for wrong credentials", async () => {
    const { user } = await renderApp("/auth/login", { user: null });

    await user.type(screen.getByLabelText("Email"), "admin@productcatalog.local");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Incorrect email or password.")).toBeInTheDocument();
  });

  it("signs in and opens the dashboard", async () => {
    const { user, router } = await renderApp("/auth/login", { user: null });

    await user.type(screen.getByLabelText("Email"), "admin@productcatalog.local");
    await user.type(screen.getByLabelText("Password"), "Admin@123456");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe("/app"));
  });

  it("ignores external redirect targets", async () => {
    const { user, router } = await renderApp(
      `/auth/login?redirectTo=${encodeURIComponent("//evil.example.com")}`,
      { user: null },
    );

    await user.type(screen.getByLabelText("Email"), "admin@productcatalog.local");
    await user.type(screen.getByLabelText("Password"), "Admin@123456");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/app"));
  });
});
