import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import AdminSelectPage from "@/pages/AdminSelectPage";

// Mock the hooks
vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

describe("AdminSelectPage Department Auto-Detection", () => {
  const mockNavigate = vi.fn();
  const mockSetSelectedDepartment = vi.fn();
  const mockSetFacultyLoginType = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    (useNavigate as any).mockReturnValue(mockNavigate);
  });

  const setupTest = (profile: any, user: any, isLoading = false) => {
    (useAuth as any).mockReturnValue({
      profile,
      user,
      isLoading,
      setSelectedDepartment: mockSetSelectedDepartment,
      setFacultyLoginType: mockSetFacultyLoginType,
    });
    render(<AdminSelectPage />);
  };

  it("should do nothing when auth is loading", () => {
    setupTest(null, null, true);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockSetSelectedDepartment).not.toHaveBeenCalled();
  });

  it("should direct to the matched department from profile.department directly (Step 1)", () => {
    setupTest(
      { department: "security", full_name: "John Doe" },
      { email: "john@example.com" }
    );
    expect(mockSetSelectedDepartment).toHaveBeenCalledWith("security");
    expect(mockNavigate).toHaveBeenCalledWith("/admin/security", { replace: true });
  });

  it("should fallback to auto-detection (Step 2) and correctly detect security without matching 'it' inside", () => {
    setupTest(
      { department: null, full_name: "Campus Security Officer" },
      { email: "security@school.edu" }
    );
    expect(mockSetSelectedDepartment).toHaveBeenCalledWith("security");
    expect(mockNavigate).toHaveBeenCalledWith("/admin/security", { replace: true });
  });

  it("should fallback to auto-detection (Step 2) and correctly detect CSE for computer science", () => {
    setupTest(
      { department: null, full_name: "CSE HOD" },
      { email: "computer.science@school.edu" }
    );
    expect(mockSetSelectedDepartment).toHaveBeenCalledWith("cse");
    expect(mockNavigate).toHaveBeenCalledWith("/admin/cse", { replace: true });
  });

  it("should fallback to auto-detection (Step 2) and correctly detect CSE for IT department email", () => {
    setupTest(
      { department: null, full_name: "IT Support" },
      { email: "it.admin@school.edu" }
    );
    expect(mockSetSelectedDepartment).toHaveBeenCalledWith("cse");
    expect(mockNavigate).toHaveBeenCalledWith("/admin/cse", { replace: true });
  });

  it("should fallback to auto-detection (Step 2) and correctly detect Mech for Mechanical Engineering without matching 'ee' inside 'engineering'", () => {
    setupTest(
      { department: null, full_name: "Mechanical Engineering Prof" },
      { email: "mech.dept@school.edu" }
    );
    expect(mockSetSelectedDepartment).toHaveBeenCalledWith("mech");
    expect(mockNavigate).toHaveBeenCalledWith("/admin/mech", { replace: true });
  });

  it("should fallback to auto-detection (Step 2) and correctly detect EE for Electrical Engineering", () => {
    setupTest(
      { department: null, full_name: "Electrical Eng Prof" },
      { email: "ee.dept@school.edu" }
    );
    expect(mockSetSelectedDepartment).toHaveBeenCalledWith("ee");
    expect(mockNavigate).toHaveBeenCalledWith("/admin/ee", { replace: true });
  });

  it("should fallback to superadmin when no identity matches", () => {
    setupTest(
      { department: null, full_name: "Unknown Staff" },
      { email: "staff@school.edu" }
    );
    expect(mockSetSelectedDepartment).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/admin/superadmin", { replace: true });
  });
});
