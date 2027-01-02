import { AxiosError, AxiosHeaders } from "axios";

import { ApiError } from "../api-error";
import { applyProblemToForm, getErrorMessage, toApiError } from "../problem-details";

const axiosErrorWith = (status: number, data: unknown) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe("toApiError", () => {
  it("parses problem details from the response body", () => {
    const error = toApiError(
      axiosErrorWith(409, { title: "Conflict", detail: "SKU already exists", status: 409 }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.message).toBe("SKU already exists");
  });

  it("marks requests without a response as network errors", () => {
    const error = toApiError(new AxiosError("Network Error", "ERR_NETWORK"));

    expect(error.isNetworkError).toBe(true);
  });

  it("describes timed out requests as network errors with a timeout message", () => {
    const error = toApiError(
      new AxiosError("timeout of 20000ms exceeded", AxiosError.ECONNABORTED),
    );

    expect(error.isNetworkError).toBe(true);
    expect(error.message).toBe("The server took too long to respond. Please try again.");
  });

  it("falls back to a generic title when the body is not problem details", () => {
    const error = toApiError(axiosErrorWith(502, "<html>Bad gateway</html>"));

    expect(error.status).toBe(502);
    expect(error.message).toBe("Request failed");
  });
});

describe("getErrorMessage", () => {
  it.each([
    ["attributes", "At most 10 attribute filters are supported."],
    ["attributes.color", "'Purple' is not a valid value for 'Color'."],
  ])("shows the validation message stored under %s", (key, message) => {
    const error = axiosErrorWith(400, {
      title: "One or more validation errors occurred.",
      status: 400,
      errors: { [key]: [message] },
    });

    expect(getErrorMessage(error)).toBe(message);
  });
});

describe("applyProblemToForm", () => {
  it("maps server field errors to camelCase form paths", () => {
    const setError = vi.fn();
    const error = new ApiError(400, {
      errors: {
        Name: ["Name is required."],
        "Variants[0].Sku": ["SKU is too long."],
        "Attributes.material": ["Material is required."],
        Unknown: ["Something else."],
      },
    });

    const unmatched = applyProblemToForm(error, setError, ["name", "variants", "attributes"]);

    expect(setError).toHaveBeenCalledWith(
      "name",
      { type: "server", message: "Name is required." },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenCalledWith(
      "variants.0.sku",
      { type: "server", message: "SKU is too long." },
      { shouldFocus: false },
    );
    expect(setError).toHaveBeenCalledWith(
      "attributes.material",
      { type: "server", message: "Material is required." },
      { shouldFocus: false },
    );
    expect(unmatched).toEqual(["Something else."]);
  });
});
