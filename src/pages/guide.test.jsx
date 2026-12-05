import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ phone: true }));
vi.mock("../hooks/useMediaQuery", () => ({ useIsPhone: () => st.phone }));

import UserGuide from "./UserGuide";

describe("UserGuide", () => {
  it("phones: sections as tabs, one column, current facts", () => {
    st.phone = true;
    const { container } = render(<UserGuide />);
    expect(container.firstChild).toHaveClass("sb-guide", "is-phone");
    fireEvent.click(screen.getByRole("tab", { name: /The Main Tabs/ }));
    expect(screen.getByRole("tab", { name: /The Main Tabs/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Home on phones/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Limits/ }));
    expect(screen.getByText("50 symbols")).toBeInTheDocument();
  });

  it("desktop keeps the sidebar layout", () => {
    st.phone = false;
    const { container } = render(<UserGuide />);
    expect(container.firstChild).not.toHaveClass("is-phone");
  });
});
