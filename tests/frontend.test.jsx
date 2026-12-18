import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import MovieCard from "../src/components/movie/MovieCard";
import PasswordStrengthMeter from "../src/components/forms/PasswordStrengthMeter";
import { evaluatePasswordStrength } from "../src/utils/password";
import NotFoundPage from "../src/pages/NotFoundPage";
import ProtectedRoute from "../src/components/common/ProtectedRoute";
import ErrorBoundary from "../src/components/common/ErrorBoundary";
import { useThemeStore } from "../src/store/themeStore";
import { useAuthStore } from "../src/store/authStore";
import { getApiErrorMessage } from "../src/services/api";

describe("AtoZ Movies Frontend Unit & Integration Suite", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, loading: false });
  });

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

  it("renders MovieCard with title, year, rating, and fallback when poster is missing", () => {
    const { rerender } = render(
      <MemoryRouter>
        <MovieCard
          movie={{
            _id: "m1",
            title: "Inception",
            slug: "inception",
            poster: "https://placehold.co/300x450",
            releaseYear: 2010,
            rating: 8.8,
            quality: ["4K"],
            category: "hollywood",
          }}
        />
      </MemoryRouter>
    );
    expect(screen.getByText("Inception")).toBeInTheDocument();
    expect(screen.getByText("2010")).toBeInTheDocument();
    expect(screen.getByText("8.8")).toBeInTheDocument();
    expect(screen.getByText("4K")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/movies/inception");

    rerender(
      <MemoryRouter>
        <MovieCard
          movie={{
            _id: "m2",
            title: "No Poster Film",
            slug: "no-poster-film",
            poster: "",
            releaseYear: 2025,
            category: "bollywood",
          }}
        />
      </MemoryRouter>
    );
    expect(screen.getByText("No Poster")).toBeInTheDocument();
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

  it("toggles and persists theme preference in localStorage", () => {
    useThemeStore.getState().setTheme("light");
    expect(useThemeStore.getState().theme).toBe("light");
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe("dark");
    expect(localStorage.getItem("atoz-theme")).toBe("dark");
  });

  it("protects routes for unauthenticated and unauthorized users", () => {
    render(
      <MemoryRouter initialEntries={["/profile?tab=watchlist"]}>
        <Routes>
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <div>Private Profile</div>
              </ProtectedRoute>
            }
          />
          <Route path="/auth/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Login Page")).toBeInTheDocument();

    useAuthStore.setState({
      user: { _id: "u1", name: "User", role: "user" },
      loading: false,
    });
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["admin"]}>
                <div>Admin Secret</div>
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<div>Home Redirect</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Home Redirect")).toBeInTheDocument();
  });

  it("formats API timeout, network, and server errors consistently", () => {
    expect(getApiErrorMessage({ code: "ECONNABORTED" })).toMatch(/timed out/i);
    expect(getApiErrorMessage({})).toMatch(/Network error/i);
    expect(
      getApiErrorMessage({ response: { data: { error: "Invalid OTP" } } })
    ).toBe("Invalid OTP");
  });

  it("renders ErrorBoundary fallback when a child component throws", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    function Broken() {
      throw new Error("Boom");
    }
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>
    );
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reload Page/i }));
    spy.mockRestore();
  });
});
