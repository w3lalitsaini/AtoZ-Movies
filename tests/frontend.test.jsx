import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import MovieCard from "../src/components/movie/MovieCard";
import PasswordStrengthMeter, {
  evaluatePasswordStrength,
} from "../src/components/forms/PasswordStrengthMeter";
import NotFoundPage from "../src/pages/NotFoundPage";

describe("AtoZ Movies Frontend Components", () => {
  it("evaluates password strength rules accurately before OTP", () => {
    expect(evaluatePasswordStrength("123").isValid).toBe(false);
    expect(evaluatePasswordStrength("weakpass").isValid).toBe(false);
    expect(evaluatePasswordStrength("Str0ngPass!").isValid).toBe(true);
  });

  it("renders PasswordStrengthMeter checklist when password is entered", () => {
    render(<PasswordStrengthMeter password="abc" />);
    expect(screen.getByText(/Password Strength/i)).toBeInTheDocument();
    expect(screen.getByText(/8\+ characters/i)).toBeInTheDocument();
  });

  it("renders MovieCard with title, year, and link", () => {
    render(
      <MemoryRouter>
        <MovieCard
          movie={{
            _id: "m1",
            title: "Inception",
            slug: "inception",
            poster: "https://placehold.co/300x450",
            releaseYear: 2010,
            rating: 8.8,
            category: "hollywood",
          }}
        />
      </MemoryRouter>
    );
    expect(screen.getByText("Inception")).toBeInTheDocument();
    expect(screen.getByText("2010")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/movies/inception");
  });

  it("renders 404 NotFoundPage with navigation links", () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/404/i)).toBeInTheDocument();
    expect(screen.getByText(/Go Home/i)).toBeInTheDocument();
  });
});
