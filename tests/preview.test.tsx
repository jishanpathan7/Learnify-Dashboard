import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Preview } from "@/components/preview";

const render = (value: string) => renderToStaticMarkup(<Preview value={value} />);

describe("Preview", () => {
  it.each([
    ["script", "<p>ok</p><script>alert(1)</script>"],
    ["event handler", '<p>ok</p><img src="x" onerror="alert(1)">'],
    ["javascript link", '<p>ok</p><a href="javascript:alert(1)">go</a>'],
    ["iframe", '<p>ok</p><iframe src="https://example.com"></iframe>'],
    ["svg handler", '<p>ok</p><svg onload="alert(1)"></svg>'],
  ])("removes a %s", (_name, html) => {
    const output = render(html);

    expect(output).toContain("<p>ok</p>");
    expect(output).not.toMatch(/<script|onerror|onload|javascript:|<iframe/i);
  });

  it("keeps what the editor produces", () => {
    const html =
      '<h1>Title</h1><p><strong>b</strong> <em>i</em> <u>u</u> <a href="https://example.com" rel="noopener noreferrer" target="_blank">link</a></p>' +
      '<ol><li data-list="bullet" class="ql-indent-1">one</li></ol><blockquote>q</blockquote>';

    expect(render(html)).toContain(html);
  });
});
