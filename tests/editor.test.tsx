// @vitest-environment jsdom
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { Editor } from "@/components/editor";

let container: HTMLElement;
let root: Root;

beforeEach(() => {
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(() => root.unmount());

const open = async (value: string, onChange: (value: string) => void = () => {}) => {
  root.render(<Editor value={value} onChange={onChange} />);
  return vi.waitFor(
    () => {
      const field = container.querySelector(".ql-editor");
      expect(field).not.toBeNull();
      return field!;
    },
    { timeout: 5000 }
  );
};

it("shows the saved description in an editable field", async () => {
  const field = await open("<p>Hello</p>");

  expect(field.getAttribute("contenteditable")).toBe("true");
  expect(field.textContent).toBe("Hello");
});

it("reports text with normal spaces, so that it can wrap", async () => {
  const onChange = vi.fn();
  await open("", onChange);
  const { Quill } = await import("react-quill-new");
  const quill = Quill.find(container.querySelector(".ql-container")!) as InstanceType<typeof Quill>;

  quill.insertText(0, "one two three", "user");

  expect(onChange.mock.lastCall?.[0]).toBe("<p>one two three</p>");
});
