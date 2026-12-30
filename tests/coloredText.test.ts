import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ColoredText } from "@/components/ColoredText";

it("highlights a single-letter player name only when it stands alone", () => {
  const seats = ["k", "William", "Siddh"].map((name) => ({ name }));
  const text = "You checked William and Siddh. Then k.";
  const html = renderToStaticMarkup(createElement(ColoredText, { text, seats }));

  expect(html).toContain("You checked ");
  expect(html).toContain(">William</span>");
  expect(html).toContain(">Siddh</span>");
  expect(html).toContain(">k</span>.");
});
