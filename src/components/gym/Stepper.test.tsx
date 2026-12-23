import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Stepper } from "./Stepper";

afterEach(cleanup);
function WeightInput() {
  const [value, setValue] = useState(60);
  return <><Stepper label="Peso" value={value} onChange={setValue} decimals /><output aria-label="Valor confirmado">{value}</output></>;
}
it("preserves an empty field and a trailing comma while typing 62,5", () => {
  render(<WeightInput />);
  const input = screen.getByLabelText("Peso");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "" } });
  expect(input).toHaveValue("");
  fireEvent.change(input, { target: { value: "62," } });
  expect(input).toHaveValue("62,");
  fireEvent.change(input, { target: { value: "62,5" } });
  fireEvent.blur(input);
  expect(input).toHaveValue("62,5");
  expect(screen.getByLabelText("Valor confirmado")).toHaveTextContent("62.5");
});
it("still respects the configured maximum", () => {
  render(<WeightInput />);
  const input = screen.getByLabelText("Peso");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "10000" } });
  fireEvent.blur(input);
  expect(screen.getByLabelText("Valor confirmado")).toHaveTextContent("9999");
});
