// @vitest-environment jsdom
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

import { Editor } from "@/components/editor";

it("shows the saved description in an editable field", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  root.render(<Editor value="<p>Hello</p>" onChange={() => {}} />);

  await vi.waitFor(
    () => {
      const field = container.querySelector(".ql-editor");
      expect(field?.getAttribute("contenteditable")).toBe("true");
      expect(field?.textContent).toBe("Hello");
    },
    { timeout: 5000 }
  );
  root.unmount();
});
