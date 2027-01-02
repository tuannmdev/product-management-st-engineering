import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ConfirmationDialog } from "../confirmation-dialog";

const renderDialog = (props: Partial<Parameters<typeof ConfirmationDialog>[0]> = {}) => {
  const handlers = { onConfirm: vi.fn(), onClose: vi.fn() };
  render(
    <ConfirmationDialog
      open
      title="Delete brand?"
      body="This cannot be undone."
      confirmText="Delete"
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, user: userEvent.setup() };
};

describe("ConfirmationDialog", () => {
  it("shows the title and body and confirms on click", async () => {
    const { onConfirm, onClose, user } = renderDialog();

    expect(screen.getByRole("dialog", { name: "Delete brand?" })).toBeInTheDocument();
    expect(screen.getByText("This cannot be undone.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on cancel and on Escape", async () => {
    const { onClose, user } = renderDialog();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("blocks both actions and Escape while loading", async () => {
    const { onConfirm, onClose, user } = renderDialog({ isLoading: true });

    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    await user.keyboard("{Escape}");

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("renders nothing when closed", () => {
    renderDialog({ open: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
