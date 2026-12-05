import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, Card, Change, Pill, Sheet, Skeleton } from "./index";

describe("Button", () => {
  it("renders a non-submit button with variant classes", () => {
    render(<Button variant="secondary" size="lg">Buy</Button>);
    const btn = screen.getByRole("button", { name: "Buy" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn).toHaveClass("sb-btn", "sb-btn--secondary", "sb-btn--lg");
  });

  it("calls onClick", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is disabled and busy while loading", () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Card / Pill / Skeleton", () => {
  it("Card renders as another element", () => {
    render(<Card as="section" aria-label="stats">x</Card>);
    expect(screen.getByRole("region", { name: "stats" })).toHaveClass("sb-card");
  });

  it("Pill applies its tone", () => {
    render(<Pill tone="amber">Trial · 3 days</Pill>);
    expect(screen.getByText("Trial · 3 days")).toHaveClass("sb-pill--amber");
  });

  it("Skeleton is hidden from screen readers", () => {
    const { container } = render(<Skeleton width={80} />);
    expect(container.firstChild).toHaveAttribute("aria-hidden");
  });
});

describe("Change", () => {
  it("shows amount and percent, coloured up", () => {
    render(<Change amount={3.1} pct={1.234} />);
    const el = screen.getByText("+$3.10 (+1.23%)");
    expect(el).toHaveClass("sb-change--up");
  });

  it("colours down and can show percent only", () => {
    render(<Change pct={-0.5} show="pct" />);
    expect(screen.getByText("-0.50%")).toHaveClass("sb-change--down");
  });

  it("shows a dash for missing data", () => {
    render(<Change show="pct" />);
    expect(screen.getByText("—")).toHaveClass("sb-change--flat");
  });
});

describe("Sheet", () => {
  function Demo({ onClose = () => {} }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        <Sheet open={open} title="Buy AAPL" onClose={() => { onClose(); setOpen(false); }}>
          <p>body</p>
        </Sheet>
      </>
    );
  }

  it("renders nothing when closed", () => {
    render(<Sheet open={false} title="x">body</Sheet>);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens as a labelled modal dialog and locks scroll", () => {
    render(<Demo />);
    fireEvent.click(screen.getByText("Open"));
    const dialog = screen.getByRole("dialog", { name: "Buy AAPL" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("closes on Escape, restores scroll and focus", () => {
    const onClose = vi.fn();
    render(<Demo onClose={onClose} />);
    const opener = screen.getByText("Open");
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(opener).toHaveFocus();
  });

  it("closes on the close button and on the scrim, not on the panel", () => {
    const onClose = vi.fn();
    render(<Sheet open title="t" onClose={onClose}><p>body</p></Sheet>);
    fireEvent.mouseDown(screen.getByText("body"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByRole("dialog").parentElement);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
