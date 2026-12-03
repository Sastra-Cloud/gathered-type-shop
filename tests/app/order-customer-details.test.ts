import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { OrderCustomerDetails } from "../../src/components/order-customer-details";

const render = (
  customer?: Parameters<typeof OrderCustomerDetails>[0]["customer"],
) =>
  renderToStaticMarkup(
    createElement(OrderCustomerDetails, { customer, empty: "Guest" }),
  );

it("labels every saved customer field, including email", () => {
  const html = render({
    name: "Family Bookstore",
    phone: "012459002",
    email: "buyer@example.test",
    organization: "Store",
    address: "Street 1",
    city: "Phnom Penh",
    notes: "Call first",
  });
  for (const [label, value] of [
    ["Name", "Family Bookstore"],
    ["Phone", "012459002"],
    ["Email", "buyer@example.test"],
    ["Church / organization", "Store"],
    ["Address", "Street 1"],
    ["City / province", "Phnom Penh"],
    ["Customer notes", "Call first"],
  ])
    expect(html).toContain(`<dt>${label}</dt><dd>${value}</dd>`);
});

it("omits blank fields and does not invent details a role cannot see", () => {
  const html = render({ name: "Walk-in", phone: "012", email: "  ", city: "" });
  expect(html).toContain("<dd>Walk-in</dd>");
  expect(html).not.toContain("Email");
  expect(html).not.toContain("City");
  expect(render()).toBe("<p>Guest</p>");
  expect(render({ email: "" })).toBe("<p>Guest</p>");
});
