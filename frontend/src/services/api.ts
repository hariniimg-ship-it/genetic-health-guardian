const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

export async function api<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem("token");
  const headers = new Headers(options.headers || {});

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Cannot connect to backend. Please make sure FastAPI is running on port 8000."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  let data: any;

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({
      detail: "Server returned invalid JSON.",
    }));
  } else {
    const text = await response.text();
    data = {
      detail: text || "Server returned an empty response.",
    };
  }

  if (!response.ok) {
    const message =
      data?.detail ||
      data?.message ||
      `Request failed with status ${response.status}`;

    throw new Error(
      typeof message === "string" ? message : JSON.stringify(message)
    );
  }

  return data as T;
}

/* Authentication */
export const login = (data: any) =>
  api("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const register = (data: any) =>
  api("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });

/* Profile */
export const profile = () => api("/profile");

export const saveProfile = (data: any) =>
  api("/profile", {
    method: "PUT",
    body: JSON.stringify(data),
  });

/* ML */
export const predict = (data: any) =>
  api("/predict", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const recs = (data: any) =>
  api("/recommendations", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const explain = (data: any) =>
  api("/explain", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const whatIf = (data: any) =>
  api("/what-if", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const history = () => api("/history");

/* Doctors */
export const doctors = () => api("/doctors");

/* Medical records */
export const uploadMedicalRecord = (file: File) => {
  const formData = new FormData();
  formData.append("file", file);

  return api("/medical-records/upload", {
    method: "POST",
    body: formData,
  });
};

export const medicalRecords = () =>
  api("/medical-records");

export const medicalRecord = (recordId: number | string) =>
  api(`/medical-records/${recordId}`);

/* Tracking */
export const tracking = () => api("/tracking");

export const saveTracking = (data: any) =>
  api("/tracking", {
    method: "POST",
    body: JSON.stringify(data),
  });

/* Care search */
export const searchCare = (
  location: string,
  specialty: string
) => {
  const params = new URLSearchParams({
    location,
    specialty,
  });

  return api(`/care/search?${params.toString()}`);
};