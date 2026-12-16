import React from "react";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "./contexts/ThemeContext";
import Onboarding from "./components/onboarding/Onboarding";

test("renders onboarding brand", () => {
  const { getByText } = render(
    <MemoryRouter>
      <ThemeProvider>
        <Onboarding history={{ push: () => {} }} />
      </ThemeProvider>
    </MemoryRouter>
  );
  expect(getByText(/Track money both ways/i)).toBeInTheDocument();
});
